-- ES-1000TON · vinculación con Discord: rango «Colaborador Web», +10 puntos y avatar de Discord
-- Se ejecuta una vez en el editor SQL de Supabase (después de puntos.sql). Se puede repetir sin problema.

-- Una fila por cuenta vinculada. Solo la escribe la función del servidor «discord-vincular».
create table if not exists public.discord_vinculos (
  user_id uuid primary key references auth.users(id) on delete cascade,
  discord_id text not null unique check (discord_id ~ '^[0-9]{5,25}$'),
  usuario text check (char_length(usuario) <= 64),
  avatar_url text check (avatar_url is null or avatar_url like 'https://cdn.discordapp.com/%'),
  en_servidor boolean not null default false,
  rol_ok boolean not null default false,
  vinculado_at timestamptz not null default now(),
  actualizado_at timestamptz not null default now()
);
alter table public.discord_vinculos enable row level security;
drop policy if exists dv_select on public.discord_vinculos;
create policy dv_select on public.discord_vinculos for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
-- borrar (desvincular): el propio usuario o un administrador
drop policy if exists dv_delete on public.discord_vinculos;
create policy dv_delete on public.discord_vinculos for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());
grant select, delete on public.discord_vinculos to authenticated;
-- la función del servidor (discord-vincular) es la única que escribe
grant select, insert, update, delete on public.discord_vinculos to service_role;

-- El avatar del perfil puede ser uno de los 16 iconos o la foto de Discord
alter table public.perfiles drop constraint if exists perfiles_avatar_check;
alter table public.perfiles add constraint perfiles_avatar_check check (avatar ~ '^(a([1-9]|1[0-6])|discord)$');

-- Puntos: se añade +10 por tener Discord vinculado
drop function if exists public.ranking(int);
drop function if exists public.mi_puesto();
drop function if exists public.puntos_de(uuid);
create function public.puntos_de(u uuid)
returns table(fotos int, capturas int, stats int, verifs int, discord int, puntos int)
language plpgsql stable security definer set search_path = public as $$
declare f int := 0; c int := 0; s int := 0; v int := 0; d int := 0;
begin
  if to_regclass('public.fotos') is not null then
    select count(*) into f from public.fotos x where x.user_id = u and x.status = 'approved'; end if;
  if to_regclass('public.capturas_web') is not null then
    select count(*) into c from public.capturas_web x where x.user_id = u and x.status = 'approved'; end if;
  if to_regclass('public.stats_aportes') is not null then
    execute 'select count(*) from public.stats_aportes where user_id = $1 and status = ''approved''' into s using u; end if;
  if to_regclass('public.verificaciones') is not null then
    select count(*) into v from public.verificaciones x where x.user_id = u; end if;
  select count(*) into d from public.discord_vinculos x where x.user_id = u;
  return query select f, c, s, v, d, (5 + f*10 + c*15 + s*10 + least(v,100) + d*10)::int;
end $$;
revoke all on function public.puntos_de(uuid) from public, anon, authenticated;

create function public.ranking(lim int default 10)
returns table(pos int, nick text, avatar text, avatar_url text, puntos int, fotos int, capturas int, stats int, verifs int, discord int)
language sql stable security definer set search_path = public as $$
  select (row_number() over (order by t.puntos desc, p.created_at))::int as pos,
         p.nick, p.avatar, case when p.avatar = 'discord' then dv.avatar_url end,
         t.puntos, t.fotos, t.capturas, t.stats, t.verifs, t.discord
  from public.perfiles p cross join lateral public.puntos_de(p.user_id) t
  left join public.discord_vinculos dv on dv.user_id = p.user_id
  order by 1 limit least(greatest(coalesce(lim,10),1),50);
$$;

create function public.mi_puesto()
returns table(pos int, nick text, avatar text, avatar_url text, puntos int, fotos int, capturas int, stats int, verifs int, discord int, total int)
language sql stable security definer set search_path = public as $$
  with r as (
    select p.user_id, p.nick, p.avatar, case when p.avatar = 'discord' then dv.avatar_url end as avatar_url, t.*,
           (row_number() over (order by t.puntos desc, p.created_at))::int as pos,
           (count(*) over ())::int as total
    from public.perfiles p cross join lateral public.puntos_de(p.user_id) t
    left join public.discord_vinculos dv on dv.user_id = p.user_id)
  select pos, nick, avatar, avatar_url, puntos, fotos, capturas, stats, verifs, discord, total from r where user_id = auth.uid();
$$;
grant execute on function public.ranking(int) to anon, authenticated;
grant execute on function public.mi_puesto() to authenticated;
