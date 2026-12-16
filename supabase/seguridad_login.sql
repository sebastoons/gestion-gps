-- Seguridad: sólo usuarios con sesión iniciada y rol asignado ('admin' o
-- 'tecnico' en app_metadata) pueden leer/escribir. Aplicar DESPUÉS de que la
-- versión con login esté publicada y los usuarios tengan su rol.

create or replace function public.rol_app() returns text
language sql stable as $$ select coalesce(auth.jwt() -> 'app_metadata' ->> 'rol', '') $$;

do $$
declare r record; t text;
begin
  -- Quita las políticas abiertas actuales de todas las tablas públicas.
  for r in select tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;

  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    if t = 'empresas' then
      -- Empresas: ambos roles leen, sólo admin modifica. (Precios: ambos
      -- roles los editan, cada técnico ajusta los suyos.)
      execute format($p$create policy "leer con rol" on public.%I for select to authenticated using (public.rol_app() in ('admin','tecnico'))$p$, t);
      execute format($p$create policy "admin escribe" on public.%I for all to authenticated using (public.rol_app() = 'admin') with check (public.rol_app() = 'admin')$p$, t);
    else
      execute format($p$create policy "usuarios con rol" on public.%I for all to authenticated using (public.rol_app() in ('admin','tecnico')) with check (public.rol_app() in ('admin','tecnico'))$p$, t);
    end if;
  end loop;
end $$;

revoke execute on function public.next_counter(text, integer) from anon, public;
grant execute on function public.next_counter(text, integer) to authenticated;

-- Storage: fuera el acceso público (leer/subir/borrar) de los buckets de fotos.
drop policy if exists "public read fotos-trabajo" on storage.objects;
drop policy if exists "public insert fotos-trabajo" on storage.objects;
drop policy if exists "public delete fotos-trabajo" on storage.objects;
drop policy if exists "public read ot-fotos" on storage.objects;
drop policy if exists "public insert ot-fotos" on storage.objects;
drop policy if exists "public delete ot-fotos" on storage.objects;
update storage.buckets set public = false where id in ('fotos-trabajo', 'ot-fotos');
create policy "fotos con rol" on storage.objects for all to authenticated
  using (bucket_id in ('fotos-trabajo','ot-fotos') and public.rol_app() in ('admin','tecnico'))
  with check (bucket_id in ('fotos-trabajo','ot-fotos') and public.rol_app() in ('admin','tecnico'));
