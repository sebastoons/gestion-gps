-- Aplicado en Supabase el 2026-12-16 (migración "cierres_mes_y_respaldo_automatico").
-- cierres_mes: meses facturados/pagados por empresa (congela sus valores).
-- respaldos: snapshot JSON semanal de todas las tablas (domingo 03:00 Chile),
-- se conservan los últimos 12; sólo el admin puede leerlos o crear uno.
create table if not exists public.cierres_mes (id text primary key, data jsonb not null);
alter table public.cierres_mes enable row level security;
create policy "usuarios con rol" on public.cierres_mes for all to authenticated
  using (public.rol_app() in ('admin','tecnico')) with check (public.rol_app() in ('admin','tecnico'));
alter publication supabase_realtime add table public.cierres_mes;

create table if not exists public.respaldos (id text primary key, creado timestamptz not null default now(), data jsonb not null);
alter table public.respaldos enable row level security;
create policy "admin lee respaldos" on public.respaldos for select to authenticated using (public.rol_app() = 'admin');

create or replace function public.crear_respaldo() returns text
language plpgsql security definer set search_path = public as $$
declare t text; tablas jsonb := '{}'::jsonb; filas jsonb; nuevo_id text := to_char(now() at time zone 'America/Santiago', 'YYYY-MM-DD_HH24MI');
begin
  if auth.uid() is not null and public.rol_app() <> 'admin' then
    raise exception 'Sólo el administrador puede crear respaldos';
  end if;
  foreach t in array array['trabajos','equipos_nuevos','equipos_retirados','equipos_malos','clientes','materiales',
    'ordenes_trabajo','ot_counters','precios_empresa','fotos_trabajo','fotos_pendientes','ot_queue','cierres_mes'] loop
    execute format('select coalesce(jsonb_agg(data), ''[]''::jsonb) from public.%I', t) into filas;
    tablas := tablas || jsonb_build_object(t, filas);
  end loop;
  insert into public.respaldos (id, data) values (nuevo_id, jsonb_build_object(
    'app','ServiTrak','version',1,'exportedAt', now(), 'automatico', true,
    'empresas', (select coalesce(jsonb_agg(data->>'nombre'), '[]'::jsonb) from public.empresas),
    'tablas', tablas))
  on conflict (id) do update set data = excluded.data, creado = now();
  delete from public.respaldos where id not in (select id from public.respaldos order by creado desc limit 12);
  return nuevo_id;
end $$;
revoke execute on function public.crear_respaldo() from anon, public;
grant execute on function public.crear_respaldo() to authenticated;

create extension if not exists pg_cron;
select cron.schedule('respaldo_semanal', '0 6 * * 0', 'select public.crear_respaldo()');
