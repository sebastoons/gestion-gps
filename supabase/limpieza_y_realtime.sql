-- Aplicado 2026-12-16: tabla sin uso y vacía.
drop table if exists public.ot_pendiente;
-- PENDIENTE de aplicar: tablas que la app escucha en vivo pero no estaban en
-- la publicación de tiempo real (Supabase rechazaba la suscripción completa).
alter publication supabase_realtime add table public.precios_empresa, public.ot_queue, public.fotos_trabajo, public.fotos_pendientes;
