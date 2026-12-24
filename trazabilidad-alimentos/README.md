# Trazabilidad de alimentos (MVP)

App independiente; no comparte nada con el resto del repositorio.

## Uso
1. Crear un proyecto Supabase nuevo y ejecutar `supabase/schema.sql`.
2. `cp .env.example .env.local` y completar las claves.
3. `npm install && npm run dev` (la cámara exige HTTPS o localhost).

## Flujo
Apuntar la cámara: el código (EAN/UPC, GS1-128, QR, DataMatrix) se lee en el teléfono
y los fotogramas se analizan con Gemini automáticamente hasta obtener las fechas.

## Límites
- Un EAN-13 no contiene lote ni fechas: se leen del envase o de un GS1/QR.
- El OCR puede equivocarse; el catálogo solo rellena vacíos, sin moderación.
- Antes de publicar: agregar límite de solicitudes (cada lectura cuesta) y revisar el modelo en `GEMINI_MODEL`.
