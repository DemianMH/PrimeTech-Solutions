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
