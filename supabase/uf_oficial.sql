-- UF oficial compartida: tabla uf_diaria + actualización diaria desde mindicador.cl
-- (Banco Central). Cada mes se cobra con la UF del último día del mes.
create extension if not exists http with schema extensions;

create table if not exists public.uf_diaria (
  fecha date primary key,
  valor numeric not null,
  actualizado timestamptz not null default now()
);
alter table public.uf_diaria enable row level security;
drop policy if exists "uf lectura usuarios con rol" on public.uf_diaria;
create policy "uf lectura usuarios con rol" on public.uf_diaria for select to authenticated using (public.rol_app() is not null);

create or replace function public.actualizar_uf() returns integer
language plpgsql security definer set search_path = public, extensions as $$
declare
  r extensions.http_response;
  n integer := 0;
  m integer;
  fin date := (date_trunc('month', (now() at time zone 'America/Santiago')) + interval '1 month - 1 day')::date;
  url text;
begin
  foreach url in array array['https://mindicador.cl/api/uf', 'https://mindicador.cl/api/uf/' || to_char(fin, 'DD-MM-YYYY')] loop
    begin
      select * into r from extensions.http_get(url);
      if r.status = 200 then
        insert into public.uf_diaria (fecha, valor, actualizado)
        select ((s->>'fecha')::timestamptz at time zone 'America/Santiago')::date, (s->>'valor')::numeric, now()
        from jsonb_array_elements(r.content::jsonb->'serie') s
        where (s->>'valor') is not null
        on conflict (fecha) do update set valor = excluded.valor, actualizado = now();
        get diagnostics m = row_count; n := n + m;
      end if;
    exception when others then null;
    end;
  end loop;
  return n;
end $$;

revoke all on function public.actualizar_uf() from public, anon;
grant execute on function public.actualizar_uf() to authenticated;

select cron.unschedule('actualizar-uf') where exists (select 1 from cron.job where jobname = 'actualizar-uf');
select cron.schedule('actualizar-uf', '5 11 * * *', 'select public.actualizar_uf()');
