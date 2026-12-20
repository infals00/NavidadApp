-- Datos extra de cada regalo. Requiere haber ejecutado antes 0002_child_photos.sql
-- (las fotos de los regalos se guardan en el mismo almacén privado "fotos").

alter table public.gifts
  add column if not exists store text check (store is null or char_length(store) <= 80),
  add column if not exists purchase_mode text check (purchase_mode in ('online', 'tienda')),
  add column if not exists product_url text check (product_url is null or product_url ~* '^https?://'),
  add column if not exists photo_path text,
  add column if not exists comment text check (comment is null or char_length(comment) <= 1000);
