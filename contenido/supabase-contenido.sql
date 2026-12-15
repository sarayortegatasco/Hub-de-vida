-- Planeador de Contenido: pega esto en Supabase → SQL Editor → New query → Run (solo una vez).
create table if not exists public.contenido_datos (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  datos jsonb not null default '{}'::jsonb,
  actualizado timestamptz not null default now()
);
alter table public.contenido_datos enable row level security;
drop policy if exists "leer mis datos" on public.contenido_datos;
drop policy if exists "crear mis datos" on public.contenido_datos;
drop policy if exists "editar mis datos" on public.contenido_datos;
create policy "leer mis datos" on public.contenido_datos for select using (auth.uid() = user_id);
create policy "crear mis datos" on public.contenido_datos for insert with check (auth.uid() = user_id);
create policy "editar mis datos" on public.contenido_datos for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update on table public.contenido_datos to authenticated;
