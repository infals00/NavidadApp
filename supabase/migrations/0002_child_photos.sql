-- Fotos de Marco y Clara, guardadas en un bucket privado:
-- solo las ven los familiares con sesión iniciada.

alter table public.children add column if not exists photo_path text;

create policy "familia actualiza niños" on public.children
  for update to authenticated using (true) with check (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "familia ve fotos" on storage.objects
  for select to authenticated using (bucket_id = 'fotos');

create policy "familia sube fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'fotos');

create policy "familia cambia fotos" on storage.objects
  for update to authenticated using (bucket_id = 'fotos');
