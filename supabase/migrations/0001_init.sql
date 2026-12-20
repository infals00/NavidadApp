-- Esquema inicial de la app de regalos de Navidad.
-- Ejecutar una vez en Supabase: SQL Editor > New query > pegar y "Run".

create table public.children (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort int not null default 0
);

insert into public.children (slug, name, sort) values
  ('marco', 'Marco', 1),
  ('clara', 'Clara', 2);

-- Familiares que regalan. Pueden existir sin cuenta (pendientes de invitar).
create table public.givers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  email text unique check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  user_id uuid unique references auth.users (id) on delete set null,
  invited_at timestamptz,
  created_at timestamptz not null default now()
);

create type public.occasion as enum ('papa_noel', 'reyes');

create table public.gifts (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  giver_id uuid references public.givers (id) on delete set null,
  occasion public.occasion not null default 'reyes',
  purchased boolean not null default false,
  purchased_at timestamptz,
  brand text,
  price_eur numeric(10, 2),
  details jsonb not null default '{}'::jsonb,
  links jsonb not null default '[]'::jsonb,
  enrichment_status text not null default 'pending'
    check (enrichment_status in ('pending', 'done', 'failed')),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index gifts_child_idx on public.gifts (child_id);
create index gifts_giver_idx on public.gifts (giver_id);

create or replace function public.touch_gift()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  if new.purchased and not coalesce(old.purchased, false) then
    new.purchased_at := now();
  elsif not new.purchased then
    new.purchased_at := null;
  end if;
  return new;
end $$;

create trigger gifts_touch before update on public.gifts
  for each row execute function public.touch_gift();

-- Cuando un familiar invitado crea su cuenta, se enlaza con su ficha por email.
create or replace function public.link_giver_to_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.givers
     set user_id = new.id
   where user_id is null and lower(email) = lower(new.email);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.link_giver_to_user();

-- Seguridad: solo usuarios con sesión pueden leer o escribir.
alter table public.children enable row level security;
alter table public.givers enable row level security;
alter table public.gifts enable row level security;

create policy "familia lee niños" on public.children
  for select to authenticated using (true);

create policy "familia gestiona familiares" on public.givers
  for all to authenticated using (true) with check (true);

create policy "familia gestiona regalos" on public.gifts
  for all to authenticated using (true) with check (true);
