-- PrimeTech · Marketing en vivo (17 dic 2026). Se puede correr varias veces.
-- 1) Temas nuevos   2) Hora de cada lectura   3) Puerta para que el sitio guarde las vistas de YouTube
begin;

alter table public.mk_videos drop constraint if exists mk_videos_pillar_check;
alter table public.mk_videos add constraint mk_videos_pillar_check check (pillar in
  ('humor','whatsapp','marca','secretos','ianegocio','vende','productos',   -- desde el 17 dic
   'truco','alerta','casa','ia','historia','otro'));                         -- los de antes, para el historial

create or replace view public.mk_latest with (security_invoker = true) as
select distinct on (video_id, platform) video_id, platform, read_on, views, likes, comments, shares, saves, avg_seconds, stay_pct, updated_at
from public.mk_readings order by video_id, platform, read_on desc;
revoke all on public.mk_latest from anon;
grant select on public.mk_latest to authenticated;

-- Solo actualiza videos que ya están en el panel. Las vistas son acumuladas: nunca bajan por una copia vieja de YouTube.
create or replace function public.mk_youtube(p_secret text, p jsonb) returns json
language plpgsql security definer set search_path = '' as $$
declare n int; nuevos int;
        hoy date := (now() at time zone 'America/Mexico_City')::date;
begin
  if coalesce(p_secret, '') = '' or not exists (select 1 from public.app_secrets where key = 'digest' and value = p_secret) then
    raise exception 'no autorizado';
  end if;
  with x as (
    select v.id, j.views, j.likes
      from jsonb_to_recordset(coalesce(p, '[]')) as j(yt text, views int, likes int)
      join public.mk_videos v on substring(v.url_youtube from '[A-Za-z0-9_-]{11}$') = j.yt
     where j.views >= 0
  ), y as (
    select x.id, greatest(x.views, coalesce(max(r.views), 0)) as views, x.likes
      from x left join public.mk_readings r on r.video_id = x.id and r.platform = 'youtube'
     group by x.id, x.views, x.likes
  )
  insert into public.mk_readings as r (video_id, platform, read_on, views, likes)
  select y.id, 'youtube', hoy, y.views, y.likes from y
  on conflict (video_id, platform, read_on) do update
    set views = excluded.views, likes = coalesce(excluded.likes, r.likes), updated_at = now();
  get diagnostics n = row_count;
  select count(*) into nuevos from jsonb_to_recordset(coalesce(p, '[]')) as j(yt text)
   where not exists (select 1 from public.mk_videos v where substring(v.url_youtube from '[A-Za-z0-9_-]{11}$') = j.yt);
  return json_build_object('ok', true, 'actualizados', n, 'sin_registrar', nuevos);
end $$;
revoke all on function public.mk_youtube(text, jsonb) from public, authenticated;
grant execute on function public.mk_youtube(text, jsonb) to anon;

commit;
