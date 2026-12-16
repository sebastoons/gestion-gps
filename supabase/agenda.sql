-- Aplicado 2026-12-16: agenda de visitas (y se agrega al respaldo automático).
create table if not exists public.agenda (id text primary key, data jsonb not null);
alter table public.agenda enable row level security;
create policy "usuarios con rol" on public.agenda for all to authenticated
  using (public.rol_app() in ('admin','tecnico')) with check (public.rol_app() in ('admin','tecnico'));
alter publication supabase_realtime add table public.agenda;
-- crear_respaldo(): misma función de cierres_y_respaldos.sql, con 'agenda' en la lista de tablas.
