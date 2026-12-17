-- PrimeTech · Conector de Meta: cada cliente conecta su Facebook, Instagram o WhatsApp y los mensajes llegan a n8n.
-- Se puede volver a ejecutar sin perder datos. Solo agrega tablas y funciones que empiezan con «cx_».
--
-- Quién entra a qué:
--   · El panel (usuario administrador) ve los proyectos y los canales, pero nunca el permiso de Meta.
--   · El servidor del sitio entra por las funciones cx_*, que piden una clave. Aquí solo se guarda su hash.
--   · El permiso (token) de Meta llega ya cifrado; la base de datos no puede leerlo.

begin;

-- ---------- Tablas ----------
create table if not exists public.cx_proyectos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,                                   -- lo ve el cliente en la página de conexión
  client_id uuid references public.clients(id) on delete set null,
  enlace text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  webhook_url text check (webhook_url is null or webhook_url ~ '^https://'),
  webhook_clave text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  api_hash text unique,                                   -- hash de la clave que usa n8n para enviar
  bandeja boolean not null default false,                 -- permite leer y contestar desde el enlace
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.cx_canales (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references public.cx_proyectos(id) on delete cascade,
  tipo text not null check (tipo in ('facebook','instagram','whatsapp')),
  externo_id text not null,                               -- página, cuenta de Instagram o número
  cuenta_id text,                                         -- página dueña (Instagram) o cuenta de WhatsApp
  nombre text not null,
  token_cifrado text not null,
  coexistencia boolean not null default false,            -- el número sigue en la app del celular
  estado text not null default 'conectado' check (estado in ('conectado','revisar','desconectado')),
  detalle text,
  conectado_at timestamptz not null default now(),
  unique (tipo, externo_id)
);
create index if not exists cx_canales_proyecto on public.cx_canales(proyecto_id);

create table if not exists public.cx_eventos (
  id bigint generated always as identity primary key,
  proyecto_id uuid not null references public.cx_proyectos(id) on delete cascade,
  canal_id uuid references public.cx_canales(id) on delete cascade,
  clave text not null unique,                             -- evita procesar dos veces el mismo mensaje
  salida boolean not null default false,
  contacto text,
  texto text,
  datos jsonb not null,
  estado text not null default 'pendiente' check (estado in ('pendiente','entregado','fallido')),
  intentos int not null default 0,
  proximo timestamptz not null default now(),
  error text,
  created_at timestamptz not null default now()
);
create index if not exists cx_eventos_pendientes on public.cx_eventos(proximo) where estado = 'pendiente';
create index if not exists cx_eventos_bandeja on public.cx_eventos(proyecto_id, id desc);

create table if not exists public.cx_bajas (
  codigo text primary key,
  usuario_meta text,
  origen text not null,
  atendida boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Permisos ----------
do $$ declare t text;
begin
  foreach t in array array['cx_proyectos','cx_canales','cx_eventos','cx_bajas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists admin_all on public.%I', t);
    execute format('create policy admin_all on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
grant select, delete on public.cx_proyectos to authenticated;
grant insert (nombre, client_id, webhook_url, bandeja, activo), update (nombre, client_id, webhook_url, bandeja, activo) on public.cx_proyectos to authenticated;
-- Sin «token_cifrado»: ni el panel lo puede pedir.
grant select (id, proyecto_id, tipo, externo_id, cuenta_id, nombre, coexistencia, estado, detalle, conectado_at) on public.cx_canales to authenticated;
grant select on public.cx_eventos to authenticated;
grant select, update on public.cx_bajas to authenticated;

-- ---------- Llave del servidor ----------
create or replace function public.cx_pide_llave(p_llave text) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.app_secrets where key = 'conector_sha256'
                 and value = encode(sha256(convert_to(coalesce(p_llave, ''), 'UTF8')), 'hex')) then
    raise exception 'no autorizado';
  end if;
end $$;

-- La registra el panel una vez, con la sesión del administrador.
create or replace function public.cx_activar(p_hash text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'no autorizado'; end if;
  if p_hash !~ '^[0-9a-f]{64}$' then raise exception 'llave no válida'; end if;
  insert into public.app_secrets(key, value) values ('conector_sha256', p_hash)
  on conflict (key) do update set value = excluded.value;
end $$;

-- Clave nueva para que n8n envíe mensajes. Solo se muestra una vez; la anterior deja de servir.
create or replace function public.cx_nueva_clave(p_proyecto uuid) returns text
language plpgsql security definer set search_path = public as $$
declare k text := 'pt_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not public.is_admin() then raise exception 'no autorizado'; end if;
  update public.cx_proyectos set api_hash = encode(sha256(convert_to(k, 'UTF8')), 'hex') where id = p_proyecto;
  if not found then raise exception 'Proyecto no encontrado'; end if;
  return k;
end $$;

-- Enlace nuevo para el cliente (el anterior deja de servir).
create or replace function public.cx_nuevo_enlace(p_proyecto uuid) returns text
language plpgsql security definer set search_path = public as $$
declare t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not public.is_admin() then raise exception 'no autorizado'; end if;
  update public.cx_proyectos set enlace = t where id = p_proyecto;
  if not found then raise exception 'Proyecto no encontrado'; end if;
  return t;
end $$;

-- ---------- Página de conexión ----------
create or replace function public.cx_enlace(p_llave text, p_enlace text) returns json
language plpgsql security definer set search_path = public as $$
declare p public.cx_proyectos;
begin
  perform public.cx_pide_llave(p_llave);
  select * into p from public.cx_proyectos where enlace = p_enlace and activo;
  if not found then return null; end if;
  return json_build_object('id', p.id, 'nombre', p.nombre, 'bandeja', p.bandeja, 'canales', coalesce((
    select json_agg(json_build_object('id', c.id, 'tipo', c.tipo, 'nombre', c.nombre, 'estado', c.estado,
      'detalle', c.detalle, 'coexistencia', c.coexistencia) order by c.tipo, c.nombre)
      from public.cx_canales c where c.proyecto_id = p.id), '[]'));
end $$;

create or replace function public.cx_guardar_canal(p_llave text, p_enlace text, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare pid uuid; otro uuid; r uuid;
begin
  perform public.cx_pide_llave(p_llave);
  select id into pid from public.cx_proyectos where enlace = p_enlace and activo;
  if not found then raise exception 'Enlace no válido'; end if;
  select proyecto_id into otro from public.cx_canales where tipo = p->>'tipo' and externo_id = p->>'externo_id';
  if otro is not null and otro <> pid then raise exception 'ya_conectado_en_otro_proyecto'; end if;
  insert into public.cx_canales as c (proyecto_id, tipo, externo_id, cuenta_id, nombre, token_cifrado, coexistencia, estado, detalle)
  values (pid, p->>'tipo', p->>'externo_id', p->>'cuenta_id', p->>'nombre', p->>'token_cifrado',
          coalesce((p->>'coexistencia')::boolean, false), coalesce(p->>'estado', 'conectado'), p->>'detalle')
  on conflict (tipo, externo_id) do update set cuenta_id = excluded.cuenta_id, nombre = excluded.nombre, token_cifrado = excluded.token_cifrado,
    coexistencia = excluded.coexistencia, estado = excluded.estado, detalle = excluded.detalle, conectado_at = now()
    where c.proyecto_id = excluded.proyecto_id
  returning c.id into r;
  if r is null then raise exception 'ya_conectado_en_otro_proyecto'; end if;
  return r;
end $$;

-- Un canal con su permiso cifrado, para enviar o desconectar. Se llega por el enlace o por la clave de n8n, nunca solo con el id.
create or replace function public.cx_canal(p_llave text, p_canal uuid, p_enlace text default null, p_api_hash text default null) returns json
language plpgsql security definer set search_path = public as $$
begin
  perform public.cx_pide_llave(p_llave);
  return (select json_build_object('id', c.id, 'proyecto_id', p.id, 'tipo', c.tipo, 'externo_id', c.externo_id, 'cuenta_id', c.cuenta_id,
            'nombre', c.nombre, 'token_cifrado', c.token_cifrado, 'estado', c.estado, 'bandeja', p.bandeja)
          from public.cx_canales c join public.cx_proyectos p on p.id = c.proyecto_id
          where c.id = p_canal and p.activo
            and ((p_enlace is not null and p.enlace = p_enlace) or (p_api_hash is not null and p.api_hash = p_api_hash)));
end $$;

-- Borra el canal y devuelve lo necesario para avisarle a Meta. «quedan» cuenta los canales que usan la misma página o cuenta.
create or replace function public.cx_quitar_canal(p_llave text, p_enlace text, p_canal uuid) returns json
language plpgsql security definer set search_path = public as $$
declare c public.cx_canales;
begin
  perform public.cx_pide_llave(p_llave);
  delete from public.cx_canales x using public.cx_proyectos p
   where x.id = p_canal and p.id = x.proyecto_id and p.enlace = p_enlace and p.activo returning x.* into c;
  if c.id is null then return null; end if;
  return json_build_object('tipo', c.tipo, 'externo_id', c.externo_id, 'cuenta_id', c.cuenta_id, 'token_cifrado', c.token_cifrado,
    'quedan', (select count(*) from public.cx_canales o where o.cuenta_id = c.cuenta_id and (o.tipo = 'whatsapp') = (c.tipo = 'whatsapp')));
end $$;

create or replace function public.cx_bandeja(p_llave text, p_enlace text) returns json
language plpgsql security definer set search_path = public as $$
begin
  perform public.cx_pide_llave(p_llave);
  return coalesce((select json_agg(x order by x.id) from (
    select e.id, e.canal_id, e.salida, e.contacto, e.texto, e.datos->>'tipo' as tipo, e.datos->>'nombre' as nombre, e.created_at
      from public.cx_eventos e join public.cx_proyectos p on p.id = e.proyecto_id
     where p.enlace = p_enlace and p.activo and p.bandeja and e.contacto is not null
     order by e.id desc limit 300) x), '[]');
end $$;

-- ---------- Mensajes ----------
-- Guarda lo que llega de Meta y dice a dónde mandarlo. Devuelve null si el canal no existe o el mensaje ya se había recibido.
create or replace function public.cx_recibir(p_llave text, p_tipo text, p_externo text, p_clave text, p_datos jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare c public.cx_canales; p public.cx_proyectos; n bigint; d jsonb;
begin
  perform public.cx_pide_llave(p_llave);
  select * into c from public.cx_canales where tipo = p_tipo and externo_id = p_externo;
  if not found then return null; end if;
  select * into p from public.cx_proyectos where id = c.proyecto_id and activo;
  if not found then return null; end if;
  d := p_datos || jsonb_build_object('canal_id', c.id, 'cuenta', c.nombre, 'proyecto', p.nombre);
  insert into public.cx_eventos(proyecto_id, canal_id, clave, salida, contacto, texto, datos, proximo)
  values (p.id, c.id, p_clave, coalesce((p_datos->>'eco')::boolean, false), p_datos->>'contacto', p_datos->>'texto', d, now() + interval '2 minutes')
  on conflict (clave) do nothing returning id into n;
  if n is null then return null; end if;
  return json_build_object('id', n, 'url', p.webhook_url, 'clave', p.webhook_clave, 'datos', d);
end $$;

-- Lo que enviamos nosotros: queda en la bandeja y evita que el eco de Meta regrese a n8n.
create or replace function public.cx_enviado(p_llave text, p_canal uuid, p_clave text, p_datos jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.cx_pide_llave(p_llave);
  insert into public.cx_eventos(proyecto_id, canal_id, clave, salida, contacto, texto, datos, estado)
  select c.proyecto_id, c.id, p_clave, true, p_datos->>'contacto', p_datos->>'texto', p_datos, 'entregado' from public.cx_canales c where c.id = p_canal
  on conflict (clave) do nothing;
end $$;

-- Resultado de la entrega a n8n. Si falla, se intenta otra vez: 2 min, 10 min, 1 h, 6 h y 24 h.
create or replace function public.cx_resultado(p_llave text, p_id bigint, p_error text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.cx_pide_llave(p_llave);
  update public.cx_eventos set
    intentos = intentos + 1,
    error = left(p_error, 300),
    estado = case when p_error is null then 'entregado' when intentos >= 5 then 'fallido' else 'pendiente' end,
    proximo = now() + (array['2 minutes','10 minutes','1 hour','6 hours','24 hours'])[least(intentos, 4) + 1]::interval
  where id = p_id and estado = 'pendiente';
end $$;

-- Aparta los que toca reintentar y borra lo viejo (30 días).
create or replace function public.cx_pendientes(p_llave text) returns json
language plpgsql security definer set search_path = public as $$
declare r json;
begin
  perform public.cx_pide_llave(p_llave);
  delete from public.cx_eventos where created_at < now() - interval '30 days';
  with t as (
    select e.id from public.cx_eventos e where e.estado = 'pendiente' and e.proximo <= now() order by e.id limit 40 for update skip locked
  ), u as (
    update public.cx_eventos e set proximo = now() + interval '5 minutes' from t where e.id = t.id returning e.id, e.proyecto_id, e.datos
  )
  select json_agg(json_build_object('id', u.id, 'url', p.webhook_url, 'clave', p.webhook_clave, 'datos', u.datos) order by u.id)
    into r from u join public.cx_proyectos p on p.id = u.proyecto_id;
  return coalesce(r, '[]');
end $$;

-- ---------- Bajas ----------
create or replace function public.cx_baja(p_llave text, p_codigo text, p_usuario text, p_origen text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.cx_pide_llave(p_llave);
  insert into public.cx_bajas(codigo, usuario_meta, origen) values (p_codigo, p_usuario, p_origen) on conflict do nothing;
end $$;

-- El permiso de un canal dejó de servir (o volvió a servir).
create or replace function public.cx_estado_canal(p_llave text, p_canal uuid, p_estado text, p_detalle text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.cx_pide_llave(p_llave);
  update public.cx_canales set estado = p_estado, detalle = left(p_detalle, 300) where id = p_canal;
end $$;

-- Meta avisa que un cliente quitó la app de su cuenta de WhatsApp.
create or replace function public.cx_marcar_cuenta(p_llave text, p_cuenta text, p_detalle text) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform public.cx_pide_llave(p_llave);
  update public.cx_canales set estado = 'desconectado', detalle = p_detalle where tipo = 'whatsapp' and cuenta_id = p_cuenta;
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------- Quién puede llamar cada función ----------
do $$ declare f record;
begin
  for f in select p.oid::regprocedure as firma, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname like 'cx\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.firma);
    if f.proname in ('cx_activar','cx_nueva_clave','cx_nuevo_enlace') then
      execute format('grant execute on function %s to authenticated', f.firma);
    elsif f.proname <> 'cx_pide_llave' then
      execute format('grant execute on function %s to anon', f.firma);
    end if;
  end loop;
end $$;

commit;
