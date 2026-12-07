-- ES-1000TON · confirmaciones de los jugadores: "está aquí" / "no está"
create table if not exists public.verificaciones (
  point_id text not null check (char_length(point_id) between 1 and 120),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ok boolean not null,
  created_at timestamptz not null default now(),
  primary key (point_id, user_id)
);
alter table public.verificaciones enable row level security;

-- cada usuario ve, crea, cambia y borra solo su voto; los administradores ven todo
drop policy if exists verif_sel on public.verificaciones;
create policy verif_sel on public.verificaciones for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists verif_ins on public.verificaciones;
create policy verif_ins on public.verificaciones for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists verif_upd on public.verificaciones;
create policy verif_upd on public.verificaciones for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists verif_del on public.verificaciones;
create policy verif_del on public.verificaciones for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- resumen público sin datos personales
create or replace view public.verif_resumen as
  select point_id,
         count(*) filter (where ok)     as si,
         count(*) filter (where not ok) as no,
         max(created_at)                as ultima
  from public.verificaciones group by point_id;

grant select on public.verif_resumen to anon, authenticated;
grant select, insert, update, delete on public.verificaciones to authenticated;
