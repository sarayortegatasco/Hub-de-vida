-- Arreglo de sincronización (pégalo en Supabase → SQL Editor → New query → Run). Se puede ejecutar varias veces.
-- 1) Permiso para que tu cuenta lea y guarde sus datos
grant select, insert, update on table public.hub_datos to authenticated;
-- 2) Confirma las cuentas que ya creaste (así no hace falta el correo de confirmación)
update auth.users set email_confirmed_at = now() where email_confirmed_at is null;
-- 3) Las cuentas nuevas quedan confirmadas solas
create or replace function public.hub_autoconfirmar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.email_confirmed_at := coalesce(new.email_confirmed_at, now());
  return new;
end $$;
drop trigger if exists hub_autoconfirmar on auth.users;
create trigger hub_autoconfirmar before insert on auth.users for each row execute function public.hub_autoconfirmar();
