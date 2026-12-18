-- ES-1000TON · perfil público (nick + avatar), puntos por actividad, ranking y registro de clics
-- Se ejecuta una vez en el editor SQL de Supabase. Se puede volver a ejecutar sin problema.

-- ===== Perfil público: solo nick y avatar (nunca el correo) =====
create table if not exists public.perfiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  nick text not null check (nick ~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñÇç_.\- ]{3,20}$'),
  avatar text not null default 'a1' check (avatar ~ '^a([1-9]|1[0-6])$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists perfiles_nick_uq on public.perfiles (lower(trim(nick)));
alter table public.perfiles enable row level security;

drop policy if exists pf_select on public.perfiles;
create policy pf_select on public.perfiles for select using (true);
drop policy if exists pf_insert on public.perfiles;
create policy pf_insert on public.perfiles for insert to authenticated with check (user_id = auth.uid());
drop policy if exists pf_update on public.perfiles;
create policy pf_update on public.perfiles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
-- borrar: el propio usuario o un administrador (por ejemplo, un nick ofensivo)
drop policy if exists pf_delete on public.perfiles;
create policy pf_delete on public.perfiles for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

grant select on public.perfiles to anon, authenticated;
grant insert, update, delete on public.perfiles to authenticated;

-- ===== Puntos: se calculan en el servidor solo con actividad revisada =====
--  📷 foto del mapa aprobada ........ 10
--  🖼 captura para la guía aprobada . 15
--  🚗 estadística de vehículo aprobada 10
--  ✅ confirmar una ubicación ......... 1 (máximo 100)
--  👤 crear tu perfil ................. 5
create or replace function public.puntos_de(u uuid)
returns table(fotos int, capturas int, stats int, verifs int, puntos int)
language plpgsql stable security definer set search_path = public as $$
declare f int := 0; c int := 0; s int := 0; v int := 0;
begin
  if to_regclass('public.fotos') is not null then
    select count(*) into f from public.fotos x where x.user_id = u and x.status = 'approved'; end if;
  if to_regclass('public.capturas_web') is not null then
    select count(*) into c from public.capturas_web x where x.user_id = u and x.status = 'approved'; end if;
  if to_regclass('public.stats_aportes') is not null then
    execute 'select count(*) from public.stats_aportes where user_id = $1 and status = ''approved''' into s using u; end if;
  if to_regclass('public.verificaciones') is not null then
    select count(*) into v from public.verificaciones x where x.user_id = u; end if;
  return query select f, c, s, v, (5 + f*10 + c*15 + s*10 + least(v,100))::int;
end $$;
revoke all on function public.puntos_de(uuid) from public, anon, authenticated;

-- Top N público (por defecto 10): puesto, nick, avatar y puntos
create or replace function public.ranking(lim int default 10)
returns table(pos int, nick text, avatar text, puntos int, fotos int, capturas int, stats int, verifs int)
language sql stable security definer set search_path = public as $$
  select (row_number() over (order by t.puntos desc, p.created_at))::int as pos,
         p.nick, p.avatar, t.puntos, t.fotos, t.capturas, t.stats, t.verifs
  from public.perfiles p cross join lateral public.puntos_de(p.user_id) t
  order by 1 limit least(greatest(coalesce(lim,10),1),50);
$$;

-- Mi puesto y mis puntos (solo con sesión)
create or replace function public.mi_puesto()
returns table(pos int, nick text, avatar text, puntos int, fotos int, capturas int, stats int, verifs int, total int)
language sql stable security definer set search_path = public as $$
  with r as (
    select p.user_id, p.nick, p.avatar, t.*,
           (row_number() over (order by t.puntos desc, p.created_at))::int as pos,
           (count(*) over ())::int as total
    from public.perfiles p cross join lateral public.puntos_de(p.user_id) t)
  select pos, nick, avatar, puntos, fotos, capturas, stats, verifs, total from r where user_id = auth.uid();
$$;
grant execute on function public.ranking(int) to anon, authenticated;
grant execute on function public.mi_puesto() to authenticated;

-- ===== Registro de clics (botón de Discord y otros enlaces) =====
create table if not exists public.clics (
  id uuid primary key default gen_random_uuid(),
  evento text not null check (evento ~ '^[a-z0-9_-]{2,30}$'),
  origen text check (char_length(origen) <= 40),
  pagina text check (char_length(pagina) <= 80),
  lang text check (char_length(lang) <= 5),
  user_id uuid default auth.uid(),
  created_at timestamptz not null default now()
);
alter table public.clics enable row level security;
drop policy if exists ck_insert on public.clics;
create policy ck_insert on public.clics for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());
drop policy if exists ck_select on public.clics;
create policy ck_select on public.clics for select to authenticated using (public.is_admin());
grant insert on public.clics to anon, authenticated;
grant select on public.clics to authenticated;

-- Resumen para administradores: clics por evento y origen
create or replace function public.clics_resumen()
returns table(evento text, origen text, total bigint, ultimos_7_dias bigint, ultimo timestamptz)
language sql stable security definer set search_path = public as $$
  select evento, coalesce(origen,'-'), count(*), count(*) filter (where created_at > now() - interval '7 days'), max(created_at)
  from public.clics where public.is_admin() group by 1,2 order by 3 desc;
$$;
grant execute on function public.clics_resumen() to authenticated;
