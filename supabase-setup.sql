-- Pega esto en Supabase → SQL Editor → New query → Run (solo una vez).
create table if not exists public.hub_datos (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  datos jsonb not null default '{}'::jsonb,
  actualizado timestamptz not null default now()
);
alter table public.hub_datos enable row level security;
create policy "leer mis datos" on public.hub_datos for select using (auth.uid() = user_id);
create policy "crear mis datos" on public.hub_datos for insert with check (auth.uid() = user_id);
create policy "editar mis datos" on public.hub_datos for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- Permiso para que tu cuenta (ya conectada) pueda leer y guardar sus datos:
grant select, insert, update on table public.hub_datos to authenticated;
