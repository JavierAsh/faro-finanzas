-- ============================================================
-- Faro — Finanzas personales
-- Esquema para Supabase (PostgreSQL)
-- Ejecuta este archivo completo en: Supabase → SQL Editor → New query
-- ============================================================

create table if not exists public.faro_states (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

comment on table public.faro_states is
  'Estado financiero de Faro por usuario (documento JSON versionado).';

-- Seguridad a nivel de fila: cada usuario solo puede leer y escribir su propio estado.
alter table public.faro_states enable row level security;

drop policy if exists "faro_select_own" on public.faro_states;
drop policy if exists "faro_insert_own" on public.faro_states;
drop policy if exists "faro_update_own" on public.faro_states;
drop policy if exists "faro_delete_own" on public.faro_states;

create policy "faro_select_own"
  on public.faro_states for select
  to authenticated
  using (auth.uid() = user_id);

create policy "faro_insert_own"
  on public.faro_states for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "faro_update_own"
  on public.faro_states for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "faro_delete_own"
  on public.faro_states for delete
  to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on table public.faro_states to authenticated;
-- service_role se usa solo en el servidor (nunca en el cliente); le damos acceso para tareas administrativas.
grant all on table public.faro_states to service_role;
revoke all on table public.faro_states from anon;

-- Nota: también puedes desactivar "Confirm email" en Authentication → Providers → Email
-- para que el registro sea inmediato (útil en un proyecto personal).
