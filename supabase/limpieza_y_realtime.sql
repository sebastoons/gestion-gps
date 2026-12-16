-- Aplicado 2026-12-16: tabla sin uso y vacía.
drop table if exists public.ot_pendiente;
-- Aplicado 2026-12-16: tablas que la app escucha en vivo pero no estaban en
-- la publicación de tiempo real (Supabase rechazaba la suscripción completa).
alter publication supabase_realtime add table public.precios_empresa, public.ot_queue, public.fotos_trabajo, public.fotos_pendientes;

-- Aplicado 2026-12-16: el bucket ot-fotos también guarda los PDF de OT que se
-- envían por WhatsApp/correo (carpeta pdf/, enlaces firmados de 1 año).
update storage.buckets set allowed_mime_types = array_append(allowed_mime_types, 'application/pdf') where id = 'ot-fotos';
