-- PrimeTech · Prospectos del panel (29 dic 2026). Se puede correr varias veces. Los datos nunca van en el repositorio.
create table if not exists public.prospectos (
  id uuid primary key default gen_random_uuid(),
  clave text not null unique,                 -- dominio del negocio, o sa-NÚMERO si solo tiene ficha en el directorio
  negocio text not null,
  giro text not null,
  zona text not null default 'Por verificar',
  prioridad text not null default 'B' check (prioridad in ('A','B')),
  num text not null unique check (num ~ '^[0-9]{10,15}$'),
  contacto text,
  sitio text check (sitio is null or sitio ~* '^https?://'),
  tipo text not null,
  dolor text not null,
  servicio text not null,
  mensaje text not null,
  alcance text,
  diagnostico jsonb not null default '[]',
  estado text not null default 'Pendiente' check (estado in ('Pendiente','Enviado','Respondió','Cliente','No contactar')),
  estado_on date,
  notas text,
  fuente text not null default 'Lista inicial',
  created_at timestamptz not null default now()
);
-- Lo que ya se revisó y no sirvió: así el generador avanza en lugar de repetir.
create table if not exists public.prospectos_vistos (
  clave text primary key,
  motivo text not null,
  visto_on date not null default current_date
);
alter table public.prospectos enable row level security;
alter table public.prospectos_vistos enable row level security;
drop policy if exists admin_all on public.prospectos;
create policy admin_all on public.prospectos for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists admin_all on public.prospectos_vistos;
create policy admin_all on public.prospectos_vistos for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.prospectos, public.prospectos_vistos from anon;
grant select, insert, update, delete on public.prospectos, public.prospectos_vistos to authenticated;
-- Seguimiento (29 dic 2026): cuándo se le escribió, qué toca después y el historial de etapas.
alter table public.prospectos
  add column if not exists enviado_on date,
  add column if not exists proximo_on date,
  add column if not exists historial jsonb not null default '[]';
alter table public.prospectos drop constraint if exists prospectos_estado_check;
alter table public.prospectos add constraint prospectos_estado_check check (estado in ('Pendiente','Enviado','Seguimiento','Respondió','Cotización','Cliente','Sin respuesta','No contactar'));
-- Avisos al celular (30 dic 2026): el mensaje que toca mandar y las alertas de las 8 a. m.
alter table public.prospectos add column if not exists siguiente text;

create or replace function public.daily_digest(p_secret text) returns json
language plpgsql stable security definer set search_path to 'public' as $function$
declare hoy date := (now() at time zone 'America/Mexico_City')::date;
begin
  if not exists (select 1 from public.app_secrets where key = 'digest' and value = p_secret) then
    raise exception 'no autorizado';
  end if;
  return json_build_object(
    'hoy', hoy,
    'cobros', coalesce((select json_agg(json_build_object('id', s.id, 'cliente', c.name, 'telefono', c.phone, 'servicio', s.name,
        'monto', s.amount, 'moneda', s.currency, 'fecha', s.next_charge) order by s.next_charge)
       from public.subscriptions s join public.clients c on c.id = s.client_id
       where s.status = 'activa' and s.next_charge <= hoy + s.remind_days), '[]'),
    'pagos', coalesce((select json_agg(json_build_object('id', e.id, 'concepto', e.concept, 'proveedor', e.provider, 'monto', e.amount,
        'moneda', e.currency, 'fecha', e.next_date, 'pay_url', e.pay_url, 'scope', e.scope) order by e.next_date)
       from public.scheduled_expenses e where e.status = 'activo' and e.next_date <= hoy + e.remind_days), '[]'),
    'entregas', coalesce((select json_agg(json_build_object('proyecto', p.name, 'cliente', c.name, 'fecha', p.due_date) order by p.due_date)
       from public.projects p left join public.clients c on c.id = p.client_id
       where p.stage in ('prospecto','diagnostico','propuesta','construccion','entrega') and p.due_date <= hoy + 2), '[]'),
    'tickets_abiertos', (select count(*) from public.tickets where status in ('nuevo','en_proceso','en_espera')),
    'tickets_urgentes', (select count(*) from public.tickets where status in ('nuevo','en_proceso') and priority in ('alta','urgente')),
    'prospectos', coalesce((select json_agg(json_build_object('id', r.id, 'negocio', r.negocio, 'contacto', r.contacto, 'num', r.num,
        'estado', r.estado, 'siguiente', r.siguiente, 'fecha', r.proximo_on) order by r.proximo_on, r.negocio)
       from public.prospectos r where r.estado in ('Enviado','Seguimiento','Respondió','Cotización') and r.proximo_on <= hoy), '[]')
  );
end $function$;

-- «Ya le escribí» desde la notificación: deja el siguiente aviso para tres días hábiles después.
create or replace function public.alert_mark(p_secret text, p_kind text, p_id uuid, p_date date) returns json
language plpgsql security definer set search_path to 'public' as $function$
declare hoy date := (now() at time zone 'America/Mexico_City')::date; r public.prospectos; f date := hoy; n int := 3;
begin
  if not exists (select 1 from public.app_secrets where key = 'digest' and value = p_secret) then
    raise exception 'no autorizado';
  end if;
  if p_kind = 'prospecto' then
    select * into r from public.prospectos where id = p_id for update;
    if not found then raise exception 'Ese negocio ya no está en tu lista'; end if;
    if r.proximo_on is distinct from p_date or r.estado not in ('Respondió','Cotización') then
      return json_build_object('ok', true, 'repetido', true, 'msg', r.negocio || ' ya estaba registrado');
    end if;
    while n > 0 loop
      f := f + 1;
      if extract(isodow from f) < 6 and to_char(f, 'MM-DD') not in ('01-01','05-01','09-16','12-25') then n := n - 1; end if;
    end loop;
    update public.prospectos set proximo_on = f, siguiente = null,
      historial = historial || jsonb_build_array(jsonb_build_object('on', hoy, 'que', 'Le volví a escribir')) where id = p_id;
    return json_build_object('ok', true, 'msg', r.negocio, 'next', to_char(f, 'DD/MM/YYYY'));
  end if;
  return public.registrar_vencimiento(p_kind, p_id, p_date);
end $function$;
