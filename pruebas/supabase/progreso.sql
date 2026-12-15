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

-- Capturas privadas del progreso (cada usuario solo ve y borra las suyas)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('capturas', 'capturas', false, 3145728, array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public = false, file_size_limit = 3145728, allowed_mime_types = array['image/webp','image/jpeg','image/png'];


drop policy if exists capturas_ins on storage.objects;
create policy capturas_ins on storage.objects for insert to authenticated
  with check (bucket_id = 'capturas' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists capturas_upd on storage.objects;
create policy capturas_upd on storage.objects for update to authenticated
  using (bucket_id = 'capturas' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists capturas_del on storage.objects;
create policy capturas_del on storage.objects for delete to authenticated
  using (bucket_id = 'capturas' and (storage.foldername(name))[1] = auth.uid()::text);

-- Capturas que el usuario ofrece a ES-1000TON para ilustrar la guía (opcional, con su firma)
create table if not exists public.capturas_web (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  path text not null unique check (char_length(path) between 1 and 300),
  req text not null check (char_length(req) between 1 and 40),
  nick text not null check (char_length(nick) between 1 and 30),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
alter table public.capturas_web enable row level security;
drop policy if exists cw_select on public.capturas_web;
create policy cw_select on public.capturas_web for select
  using (status = 'approved' or user_id = auth.uid() or public.is_admin());
drop policy if exists cw_insert on public.capturas_web;
create policy cw_insert on public.capturas_web for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and path like auth.uid()::text || '/%');
drop policy if exists cw_update on public.capturas_web;
create policy cw_update on public.capturas_web for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists cw_delete on public.capturas_web;
create policy cw_delete on public.capturas_web for delete to authenticated
  using (public.is_admin() or user_id = auth.uid());
grant select on public.capturas_web to anon, authenticated;
grant insert, update, delete on public.capturas_web to authenticated;

-- quién puede ver cada archivo: su dueño, los admins si se ofreció, y todo el mundo si está aprobado
drop policy if exists capturas_sel on storage.objects;
create policy capturas_sel on storage.objects for select
  using (bucket_id = 'capturas' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.capturas_web w where w.path = name and (w.status = 'approved' or public.is_admin()))
  ));
