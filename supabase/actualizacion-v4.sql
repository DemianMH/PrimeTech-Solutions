-- PrimeTech · Actualización v4 (10 dic 2026)
-- Pegar completo en Supabase > SQL Editor > New query > Run. Se puede correr varias veces sin duplicar nada.
-- 1) Archivos del portal solo para su dueño   2) Cobros y pagos en un solo paso
-- 3) Moneda en Contabilidad                   4) Módulo de Marketing
begin;

-- ---------- 1. Portal de clientes ----------
-- Antes, cualquiera con la llave pública podía listar los adjuntos de todos los clientes.
-- Ahora el portal manda su enlace en el encabezado «x-portal-token» y solo ve su carpeta.
create or replace function public.portal_header_token() returns text
language sql stable set search_path = '' as $$
  select nullif(current_setting('request.headers', true), '')::json ->> 'x-portal-token';
$$;
revoke all on function public.portal_header_token() from public;
grant execute on function public.portal_header_token() to anon, authenticated;

-- Puede abrir su carpeta y los archivos de sus propios tickets (aunque después se renueve el enlace).
create or replace function public.portal_can_read(p_path text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.clients c
     where c.portal_token = public.portal_header_token() and c.status <> 'inactivo'
       and (split_part(p_path, '/', 1) = c.portal_token
         or exists (select 1 from public.ticket_files f join public.tickets t on t.id = f.ticket_id where t.client_id = c.id and f.path = p_path)));
$$;
revoke all on function public.portal_can_read(text) from public;
grant execute on function public.portal_can_read(text) to anon, authenticated;

drop policy if exists adjuntos_portal_read on storage.objects;
create policy adjuntos_portal_read on storage.objects for select to anon
  using (bucket_id = 'adjuntos' and public.portal_can_read(name));

drop policy if exists adjuntos_portal_insert on storage.objects;
create policy adjuntos_portal_insert on storage.objects for insert to anon
  with check (bucket_id = 'adjuntos'
     and (storage.foldername(name))[1] = (select public.portal_header_token())
     and public.portal_token_ok((storage.foldername(name))[1]));

-- Un cliente inactivo o un ticket cerrado ya no reciben respuestas. Devuelve el número real del ticket.
drop function if exists public.portal_reply(text, uuid, text);
create function public.portal_reply(p_token text, p_ticket uuid, p_body text) returns int
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_num int;
begin
  if coalesce(trim(p_body), '') = '' then return null; end if;
  select t.id, t.number into v_id, v_num from public.tickets t join public.clients c on c.id = t.client_id
   where c.portal_token = p_token and c.status <> 'inactivo' and t.id = p_ticket and t.status <> 'cerrado';
  if v_id is null then return null; end if;
  -- Freno contra abuso: máximo 10 respuestas por ticket cada 10 minutos.
  if (select count(*) from public.ticket_messages where ticket_id = v_id and author = 'cliente' and created_at > now() - interval '10 minutes') >= 10 then
    raise exception 'Espera unos minutos antes de enviar otra respuesta.';
  end if;
  insert into public.ticket_messages(ticket_id, author, body) values (v_id, 'cliente', left(p_body, 4000));
  update public.tickets set status = case when status in ('en_espera','resuelto') then 'en_proceso' else status end where id = v_id;
  return v_num;
end $$;
revoke all on function public.portal_reply(text, uuid, text) from public;
grant execute on function public.portal_reply(text, uuid, text) to anon, authenticated;

-- Freno para tickets nuevos: máximo 8 por cliente por hora (solo desde el portal, no desde el panel).
create or replace function public.ticket_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and
     (select count(*) from public.tickets where client_id = new.client_id and created_at > now() - interval '1 hour') >= 8 then
    raise exception 'Ya recibimos varios tickets en la última hora. Escríbenos por WhatsApp si es urgente.';
  end if;
  return new;
end $$;
revoke all on function public.ticket_rate_limit() from public;
drop trigger if exists ticket_rate_limit on public.tickets;
create trigger ticket_rate_limit before insert on public.tickets for each row execute function public.ticket_rate_limit();

-- ---------- 2 y 3. Moneda, cobros y pagos ----------
alter table public.transactions add column if not exists currency text not null default 'MXN';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'transactions_currency_check') then
    alter table public.transactions add constraint transactions_currency_check check (currency in ('MXN','USD'));
  end if;
end $$;
-- Corrige los movimientos que ya venían de una suscripción o pago en dólares.
update public.transactions t set currency = 'USD' from public.subscriptions s
 where t.subscription_id = s.id and s.currency = 'USD' and t.currency = 'MXN' and t.amount = s.amount;
update public.transactions t set currency = 'USD' from public.scheduled_expenses e
 where t.scheduled_expense_id = e.id and e.currency = 'USD' and t.currency = 'MXN' and t.amount = e.amount;

create or replace view public.v_month_summary with (security_invoker = true) as
select date_trunc('month', date)::date as month,
       sum(amount) filter (where kind = 'ingreso' and paid) as ingresos,
       sum(amount) filter (where kind = 'gasto' and paid) as gastos,
       sum(amount) filter (where kind = 'ingreso' and not paid) as por_cobrar
from public.transactions where currency = 'MXN' group by 1 order by 1 desc;

-- Registra el movimiento y avanza la fecha en un solo paso. Si la fecha ya cambió, no cobra dos veces.
create or replace function public.registrar_vencimiento(p_kind text, p_id uuid, p_date date) returns json
language plpgsql security invoker set search_path = public as $$
declare e public.scheduled_expenses; s public.subscriptions; m int; nxt date;
        hoy date := (now() at time zone 'America/Mexico_City')::date;
begin
  if p_kind = 'pago' then
    select * into e from public.scheduled_expenses where id = p_id for update;
    if not found then return json_build_object('ok', false, 'msg', 'No encontrado'); end if;
    if e.next_date <> p_date or e.status <> 'activo' then return json_build_object('ok', true, 'msg', 'Ya estaba registrado', 'repetido', true); end if;
    insert into public.transactions(date, kind, amount, currency, concept, category, client_id, method, paid, scheduled_expense_id, scope)
    values (hoy, 'gasto', e.amount, e.currency, e.concept || coalesce(' · ' || e.provider, ''),
            coalesce(e.category, 'Otro gasto'), e.client_id, e.method, true, e.id, e.scope);
    m := case e.period when 'mensual' then 1 when 'bimestral' then 2 when 'trimestral' then 3 when 'semestral' then 6 when 'anual' then 12 else 0 end;
    if m > 0 then nxt := (e.next_date + make_interval(months => m))::date; update public.scheduled_expenses set next_date = nxt where id = e.id;
    else update public.scheduled_expenses set status = 'terminado' where id = e.id; end if;
    return json_build_object('ok', true, 'msg', 'Pago registrado: ' || e.concept, 'next', nxt);
  elsif p_kind = 'cobro' then
    select * into s from public.subscriptions where id = p_id for update;
    if not found then return json_build_object('ok', false, 'msg', 'No encontrado'); end if;
    if s.next_charge is distinct from p_date or s.status <> 'activa' then return json_build_object('ok', true, 'msg', 'Ya estaba registrado', 'repetido', true); end if;
    insert into public.transactions(date, kind, amount, currency, concept, category, client_id, subscription_id, paid, method, scope)
    values (hoy, 'ingreso', s.amount, s.currency, s.name || coalesce(' · ' || to_char(s.next_charge, 'DD/MM/YYYY'), ''),
            'Suscripción', s.client_id, s.id, true, 'Transferencia', 'negocio');
    m := case s.period when 'mensual' then 1 when 'bimestral' then 2 when 'trimestral' then 3 when 'semestral' then 6 when 'anual' then 12 else 0 end;
    if m > 0 then nxt := (coalesce(s.next_charge, hoy) + make_interval(months => m))::date; update public.subscriptions set next_charge = nxt where id = s.id;
    else update public.subscriptions set status = 'cancelada' where id = s.id; end if;
    return json_build_object('ok', true, 'msg', 'Cobro registrado: ' || s.name, 'next', nxt);
  end if;
  return json_build_object('ok', false, 'msg', 'Tipo no válido');
end $$;
revoke all on function public.registrar_vencimiento(text, uuid, date) from public, anon;
grant execute on function public.registrar_vencimiento(text, uuid, date) to authenticated;  -- respeta RLS: solo el admin ve filas

create or replace function public.alert_mark(p_secret text, p_kind text, p_id uuid, p_date date) returns json
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.app_secrets where key = 'digest' and value = p_secret) then
    raise exception 'no autorizado';
  end if;
  return public.registrar_vencimiento(p_kind, p_id, p_date);
end $$;
revoke all on function public.alert_mark(text, text, uuid, date) from public;
grant execute on function public.alert_mark(text, text, uuid, date) to anon;

-- ---------- 4. Marketing ----------
create table if not exists public.mk_videos (
  id text primary key,                       -- mismo id que usa la producción: tv-consumo-fantasma
  title text not null,
  pillar text not null default 'otro' check (pillar in ('truco','alerta','casa','ia','vende','historia','otro')),
  published_on date not null,
  duration_s int,
  url_youtube text, url_tiktok text, url_facebook text,
  why text,                                  -- por qué funcionó o no
  next_step text,                            -- qué hacer con ese aprendizaje
  updated_at timestamptz not null default now()
);
create index if not exists mk_videos_published_idx on public.mk_videos (published_on desc);

-- Una lectura por video, plataforma y día (la última del día gana).
create table if not exists public.mk_readings (
  video_id text not null references public.mk_videos(id) on delete cascade,
  platform text not null check (platform in ('youtube','tiktok','facebook')),
  read_on date not null,
  views int not null check (views >= 0),
  likes int, comments int, shares int, saves int,
  avg_seconds numeric(6,1),                  -- segundos vistos en promedio
  stay_pct numeric(5,1),                     -- % que se quedó a ver (YouTube)
  updated_at timestamptz not null default now(),
  primary key (video_id, platform, read_on)
);

-- Totales oficiales de cada plataforma por mes.
create table if not exists public.mk_months (
  month date not null check (extract(day from month) = 1),
  platform text not null check (platform in ('youtube','tiktok','facebook')),
  views int not null default 0,
  new_followers int,
  approx boolean not null default false,     -- la plataforma solo muestra «4.8K»
  read_on date not null,
  updated_at timestamptz not null default now(),
  primary key (month, platform)
);

create table if not exists public.mk_followers (
  platform text not null check (platform in ('youtube','tiktok','facebook')),
  read_on date not null,
  total int not null check (total >= 0),
  updated_at timestamptz not null default now(),
  primary key (platform, read_on)
);

create table if not exists public.mk_notes (
  id text primary key,
  kind text not null check (kind in ('funciona','no_funciona','probar')),
  title text not null,
  evidence text,
  position int not null default 0,
  updated_at timestamptz not null default now()
);

-- Estrategia: pilares, semana, receta, metas. Un renglón por bloque.
create table if not exists public.mk_strategy (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Plan de contenido con avance.
create table if not exists public.mk_plan (
  id text primary key default gen_random_uuid()::text,
  day date not null,
  title text not null,
  kind text not null default 'video' check (kind in ('video','foto','tarea')),
  pillar text,
  hook text,
  status text not null default 'idea' check (status in ('idea','en_proceso','publicado','descartado')),
  video_id text references public.mk_videos(id) on delete set null,
  notes text,
  updated_at timestamptz not null default now()
);
create index if not exists mk_plan_day_idx on public.mk_plan (day);
create index if not exists mk_plan_video_idx on public.mk_plan (video_id);

do $$ declare t text; begin
  foreach t in array array['mk_videos','mk_readings','mk_months','mk_followers','mk_notes','mk_strategy','mk_plan'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists admin_all on public.%I', t);
    execute format('create policy admin_all on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
       and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- Última lectura de cada video en cada plataforma.
create or replace view public.mk_latest with (security_invoker = true) as
select distinct on (video_id, platform) video_id, platform, read_on, views, likes, comments, shares, saves, avg_seconds, stay_pct
from public.mk_readings order by video_id, platform, read_on desc;
revoke all on public.mk_latest from anon;
grant select on public.mk_latest to authenticated;

-- Carga en bloque. Los datos que no vengan se conservan como estaban.
create or replace function public.mk_load(p jsonb) returns json
language plpgsql security invoker set search_path = public as $$
declare nv int; nr int; nm int; nf int; nn int; ns int; np int;
begin
  insert into public.mk_videos as v (id, title, pillar, published_on, duration_s, url_youtube, url_tiktok, url_facebook, why, next_step)
  select x.id, x.title, coalesce(x.pillar, 'otro'), x.published_on, x.duration_s, x.url_youtube, x.url_tiktok, x.url_facebook, x.why, x.next_step
    from jsonb_to_recordset(coalesce(p->'videos', '[]')) as x(id text, title text, pillar text, published_on date, duration_s int, url_youtube text, url_tiktok text, url_facebook text, why text, next_step text)
  on conflict (id) do update set title = excluded.title,
    pillar = case when excluded.pillar = 'otro' then v.pillar else excluded.pillar end,
    published_on = excluded.published_on, duration_s = coalesce(excluded.duration_s, v.duration_s),
    url_youtube = coalesce(excluded.url_youtube, v.url_youtube), url_tiktok = coalesce(excluded.url_tiktok, v.url_tiktok),
    url_facebook = coalesce(excluded.url_facebook, v.url_facebook), why = coalesce(excluded.why, v.why),
    next_step = coalesce(excluded.next_step, v.next_step), updated_at = now();
  get diagnostics nv = row_count;

  insert into public.mk_readings as r (video_id, platform, read_on, views, likes, comments, shares, saves, avg_seconds, stay_pct)
  select x.video_id, x.platform, x.read_on, x.views, x.likes, x.comments, x.shares, x.saves, x.avg_seconds, x.stay_pct
    from jsonb_to_recordset(coalesce(p->'readings', '[]')) as x(video_id text, platform text, read_on date, views int, likes int, comments int, shares int, saves int, avg_seconds numeric, stay_pct numeric)
  on conflict (video_id, platform, read_on) do update set views = excluded.views, likes = coalesce(excluded.likes, r.likes),
    comments = coalesce(excluded.comments, r.comments), shares = coalesce(excluded.shares, r.shares), saves = coalesce(excluded.saves, r.saves),
    avg_seconds = coalesce(excluded.avg_seconds, r.avg_seconds), stay_pct = coalesce(excluded.stay_pct, r.stay_pct), updated_at = now();
  get diagnostics nr = row_count;

  insert into public.mk_months as m (month, platform, views, new_followers, approx, read_on)
  select x.month, x.platform, x.views, x.new_followers, coalesce(x.approx, false), x.read_on
    from jsonb_to_recordset(coalesce(p->'months', '[]')) as x(month date, platform text, views int, new_followers int, approx boolean, read_on date)
  on conflict (month, platform) do update set views = excluded.views, new_followers = coalesce(excluded.new_followers, m.new_followers),
    approx = excluded.approx, read_on = excluded.read_on, updated_at = now() where excluded.read_on >= m.read_on;
  get diagnostics nm = row_count;

  insert into public.mk_followers (platform, read_on, total)
  select x.platform, x.read_on, x.total from jsonb_to_recordset(coalesce(p->'followers', '[]')) as x(platform text, read_on date, total int)
  on conflict (platform, read_on) do update set total = excluded.total, updated_at = now();
  get diagnostics nf = row_count;

  insert into public.mk_notes as n (id, kind, title, evidence, position)
  select x.id, x.kind, x.title, x.evidence, coalesce(x.position, 0) from jsonb_to_recordset(coalesce(p->'notes', '[]')) as x(id text, kind text, title text, evidence text, position int)
  on conflict (id) do update set kind = excluded.kind, title = excluded.title, evidence = coalesce(excluded.evidence, n.evidence), position = excluded.position, updated_at = now();
  get diagnostics nn = row_count;

  insert into public.mk_strategy (key, value) select k, val from jsonb_each(coalesce(p->'strategy', '{}')) as j(k, val)
  on conflict (key) do update set value = excluded.value, updated_at = now();
  get diagnostics ns = row_count;

  -- El avance que marques a mano en el panel no se pisa, salvo que la carga diga que ya se publicó.
  insert into public.mk_plan as pl (id, day, title, kind, pillar, hook, status, video_id, notes)
  select x.id, x.day, x.title, coalesce(x.kind, 'video'), x.pillar, x.hook, coalesce(x.status, 'idea'), x.video_id, x.notes
    from jsonb_to_recordset(coalesce(p->'plan', '[]')) as x(id text, day date, title text, kind text, pillar text, hook text, status text, video_id text, notes text)
  on conflict (id) do update set day = excluded.day, title = excluded.title, kind = excluded.kind, pillar = excluded.pillar,
    hook = coalesce(excluded.hook, pl.hook), status = case when excluded.status = 'publicado' then 'publicado' else pl.status end,
    video_id = coalesce(excluded.video_id, pl.video_id), notes = coalesce(excluded.notes, pl.notes), updated_at = now();
  get diagnostics np = row_count;

  return json_build_object('ok', true, 'videos', nv, 'lecturas', nr, 'meses', nm, 'seguidores', nf, 'notas', nn, 'estrategia', ns, 'plan', np);
end $$;
revoke all on function public.mk_load(jsonb) from public, anon, authenticated;

-- Puerta de entrada para la tarea automática: pide una clave que solo se guarda cifrada (hash) aquí.
create or replace function public.mk_ingest(p_secret text, p jsonb) returns json
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.app_secrets where key = 'marketing_sha256'
                 and value = encode(sha256(convert_to(coalesce(p_secret, ''), 'UTF8')), 'hex')) then
    raise exception 'no autorizado';
  end if;
  return public.mk_load(p);
end $$;
revoke all on function public.mk_ingest(text, jsonb) from public;
grant execute on function public.mk_ingest(text, jsonb) to anon;

-- Enlace nuevo para el portal de un cliente (el anterior deja de servir).
create or replace function public.renovar_portal(p_client uuid) returns text
language plpgsql security invoker set search_path = public as $$
declare t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  update public.clients set portal_token = t where id = p_client;
  if not found then raise exception 'Cliente no encontrado'; end if;
  return t;
end $$;
revoke all on function public.renovar_portal(uuid) from public, anon;
grant execute on function public.renovar_portal(uuid) to authenticated;

commit;
