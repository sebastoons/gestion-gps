-- Gastos (panel de ganancia real) y firma a distancia de OT.
create table if not exists public.gastos (id text primary key, data jsonb not null);
alter table public.gastos enable row level security;
create policy "usuarios con rol" on public.gastos for all to authenticated
  using (public.rol_app() in ('admin','tecnico')) with check (public.rol_app() in ('admin','tecnico'));
alter publication supabase_realtime add table public.gastos;

-- El cliente (sin login) sólo puede ver y firmar las OT con su token,
-- mientras estén pendientes y el enlace no haya vencido.
create or replace function public.ot_para_firma(p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg((data - 'firma' - 'tokenFirma') order by data->>'numero'), '[]'::jsonb)
  from public.ordenes_trabajo
  where length(coalesce(p_token, '')) >= 20 and data->>'tokenFirma' = p_token
    and coalesce((data->>'firmaExpira')::timestamptz, now() + interval '1 day') > now();
$$;

create or replace function public.firmar_ot(p_token text, p_firma text, p_nombre text, p_correo text, p_telefono text) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if length(coalesce(p_token, '')) < 20 or coalesce(p_firma, '') not like 'data:image/png;base64,%'
     or length(p_firma) > 600000 or coalesce(trim(p_nombre), '') = '' then
    raise exception 'Datos inválidos';
  end if;
  update public.ordenes_trabajo set data = data || jsonb_build_object(
      'firma', p_firma, 'cliente', left(trim(p_nombre), 120),
      'correoCliente', left(coalesce(trim(p_correo), ''), 200), 'telefonoCliente', left(coalesce(trim(p_telefono), ''), 30),
      'aceptacion', true, 'firmaPendiente', false, 'firmadaRemota', true, 'firmadaEn', now())
  where data->>'tokenFirma' = p_token and (data->>'firmaPendiente')::boolean is true
    and coalesce((data->>'firmaExpira')::timestamptz, now() + interval '1 day') > now();
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.ot_para_firma(text), public.firmar_ot(text, text, text, text, text) from public;
grant execute on function public.ot_para_firma(text), public.firmar_ot(text, text, text, text, text) to anon, authenticated;

-- crear_respaldo(): misma función de cierres_y_respaldos.sql, con 'agenda' y 'gastos' en la lista de tablas.
