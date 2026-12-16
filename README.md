# Sistema de Gestión GPS (ServiTrak)

App web para técnicos instaladores de GPS: trabajos del mes, validación por
WhatsApp, órdenes de trabajo (OT) con firma, inventario, clientes, valores y
dashboard por empresa. Se sincroniza en vivo entre dispositivos vía Supabase y
se publica en Netlify desde la rama `main`.

## Tecnología
- React (Create React App) + Tailwind
- Supabase: base de datos, login (Auth), tiempo real y respaldos (pg_cron)
- ExcelJS (Excel), html2canvas + jsPDF (PDF/imagen), html5-qrcode (escáner)

## Comandos
```bash
npm install      # dependencias
npm start        # desarrollo en http://localhost:3000
npm test         # pruebas
npm run build    # versión de producción (carpeta build/)
```

## Acceso y roles
- Login con usuario y contraseña (Supabase Auth). El usuario se escribe sin
  dominio: se convierte a `<usuario>@gestion-gps.app` (sin tildes, espacios = `.`).
- El rol va en `app_metadata.rol` del usuario (`admin` o `tecnico`):
  - **admin**: todo, incluido Gestionar empresas y Respaldo.
  - **tecnico**: todo menos Gestionar empresas y Respaldo.
- Las políticas RLS de la base de datos exigen sesión con rol; sin login no se
  puede leer ni escribir nada.

## Estructura
```
src/
  App.js                 estado global, carga y sincronización con Supabase
  components/            una pantalla por sección (Trabajos, OT, Validación...)
  lib/supabase.js        cliente Supabase, IDs atómicos, respaldo
  lib/sync.js            sube sólo lo que cambió y aplica eventos en vivo
  lib/auth.js            login y roles
  config/features.js     interruptores de secciones (ej. Registro Fotográfico)
  utils/                 precios, fechas, cierres de mes, exportaciones
supabase/                SQL aplicado en Supabase (seguridad, cierres, respaldos)
```

## Datos
- Cada tabla guarda filas `{ id, data }` (data = JSON del registro).
- **Cierre de mes**: un mes facturado/pagado queda congelado (tabla `cierres_mes`).
- **Respaldos**: automático cada domingo en la tabla `respaldos` (últimos 12) y
  manual desde la app (admin → Respaldo).
- **Registro Fotográfico**: oculto (`FEATURES.registroFotografico = false`); su
  código y datos se conservan.
