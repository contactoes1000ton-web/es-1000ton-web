-- ES-1000TON · fotos de la comunidad para el mapa
-- Se ejecuta una vez en el editor SQL de Supabase.

-- administradores por id de usuario (se añaden a mano tras su primer inicio de sesión)
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.admins a where a.user_id = auth.uid());
$$;

create table if not exists public.fotos (
  id uuid primary key default gen_random_uuid(),
  point_id text not null check (char_length(point_id) between 1 and 120),
  path text not null check (char_length(path) between 1 and 300),
  nick text not null check (char_length(nick) between 1 and 30),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create index if not exists fotos_point_idx on public.fotos(point_id) where status = 'approved';
alter table public.fotos enable row level security;
alter table public.admins enable row level security;

-- cualquiera ve las aprobadas; cada usuario ve las suyas; los administradores ven todo
drop policy if exists fotos_select on public.fotos;
create policy fotos_select on public.fotos for select
  using (status = 'approved' or user_id = auth.uid() or public.is_admin());

-- un usuario con sesión solo puede crear fotos suyas y siempre pendientes
drop policy if exists fotos_insert on public.fotos;
create policy fotos_insert on public.fotos for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and path like auth.uid()::text || '/%');

-- solo los administradores aprueban o rechazan; borrar: administrador o el propio autor
drop policy if exists fotos_update on public.fotos;
create policy fotos_update on public.fotos for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists fotos_delete on public.fotos;
create policy fotos_delete on public.fotos for delete to authenticated
  using (public.is_admin() or user_id = auth.uid());

-- máximo 20 fotos al día por usuario
create or replace function public.fotos_limite() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.fotos where user_id = new.user_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Has llegado al máximo de 20 fotos al día';
  end if;
  return new;
end $$;
drop trigger if exists fotos_limite on public.fotos;
create trigger fotos_limite before insert on public.fotos for each row execute function public.fotos_limite();

grant select on public.fotos to anon, authenticated;
grant insert, update, delete on public.fotos to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- almacén de imágenes: lectura pública, subida solo a la carpeta propia, máx. 2 MB, solo JPEG/WebP
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 2097152, array['image/jpeg','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg','image/webp'];

drop policy if exists fotos_up on storage.objects;
create policy fotos_up on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists fotos_del on storage.objects;
create policy fotos_del on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
