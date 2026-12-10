-- Progreso de cada usuario (guía 100% + coleccionables encontrados en el mapa)
create table if not exists public.progreso (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.progreso enable row level security;

drop policy if exists progreso_sel on public.progreso;
create policy progreso_sel on public.progreso for select to authenticated using (auth.uid() = user_id);
drop policy if exists progreso_ins on public.progreso;
create policy progreso_ins on public.progreso for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists progreso_upd on public.progreso;
create policy progreso_upd on public.progreso for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists progreso_del on public.progreso;
create policy progreso_del on public.progreso for delete to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on public.progreso to authenticated;
