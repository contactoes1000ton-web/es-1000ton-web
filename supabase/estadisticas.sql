-- ES-1000TON · estadísticas de vehículos aportadas por los jugadores (captura WAiNK + valores)
create table if not exists public.stats_aportes (
  id uuid primary key default gen_random_uuid(),
  veh text not null check (char_length(veh) between 1 and 80),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nick text not null default 'Anónimo' check (char_length(nick) between 1 and 30),
  path text not null check (char_length(path) between 1 and 300),
  spd numeric(3,1) not null check (spd between 0 and 10),
  acc numeric(3,1) not null check (acc between 0 and 10),
  asf numeric(3,1) not null check (asf between 0 and 10),
  off numeric(3,1) check (off between 0 and 10),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
alter table public.stats_aportes enable row level security;

-- cada usuario ve sus envíos; los administradores ven todo
drop policy if exists sa_select on public.stats_aportes;
create policy sa_select on public.stats_aportes for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- solo se crean envíos propios, siempre pendientes y con la captura en su carpeta
drop policy if exists sa_insert on public.stats_aportes;
create policy sa_insert on public.stats_aportes for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and path like auth.uid()::text || '/%');

-- solo los administradores aprueban o rechazan
drop policy if exists sa_update on public.stats_aportes;
create policy sa_update on public.stats_aportes for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- borrar: administrador o el propio autor
drop policy if exists sa_delete on public.stats_aportes;
create policy sa_delete on public.stats_aportes for delete to authenticated
  using (public.is_admin() or user_id = auth.uid());

-- máximo 15 envíos al día por usuario
create or replace function public.stats_limite() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.stats_aportes where user_id = new.user_id and created_at > now() - interval '1 day') >= 15 then
    raise exception 'Has llegado al máximo de 15 envíos al día';
  end if;
  return new;
end $$;
drop trigger if exists stats_limite on public.stats_aportes;
create trigger stats_limite before insert on public.stats_aportes
  for each row execute function public.stats_limite();

-- lista pública: solo lo aprobado y sin datos personales (ni correo ni id de usuario)
create or replace view public.stats_publicas as
  select veh, spd, acc, asf, off, nick, created_at
  from public.stats_aportes where status = 'approved';

grant select on public.stats_publicas to anon, authenticated;
grant select, insert, update, delete on public.stats_aportes to authenticated;
