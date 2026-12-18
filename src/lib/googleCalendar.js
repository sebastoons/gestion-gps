import { GOOGLE_CLIENT_ID } from '../config/google';
import { eventoGoogle } from '../utils/coordinacion';

// Crea/actualiza eventos directamente en el Google Calendar del usuario
// (calendario principal) con Google Identity Services. El permiso se pide
// una vez; el acceso dura ~1 hora y se renueva sin volver a preguntar.
const SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const CLAVE = 'gcal_token';

export const calendarConfigurado = () => !!GOOGLE_CLIENT_ID;

let cliente = null;
let pendiente = null;

// Carga el script de Google al abrir la agenda (debe estar listo antes del
// clic: si se carga recién en el clic, el celular bloquea la ventana de permiso).
export const prepararGoogle = () => new Promise((resolve) => {
  if (!GOOGLE_CLIENT_ID) return resolve(false);
  const iniciar = () => {
    cliente = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID, scope: SCOPE,
      callback: (r) => {
        if (r.error || !r.access_token) { pendiente?.reject(new Error(r.error || 'Sin permiso')); }
        else {
          localStorage.setItem(CLAVE, JSON.stringify({ t: r.access_token, exp: Date.now() + (r.expires_in - 60) * 1000 }));
          pendiente?.resolve(r.access_token);
        }
        pendiente = null;
      },
      error_callback: (e) => { pendiente?.reject(new Error(e?.type || 'Ventana cerrada')); pendiente = null; },
    });
    resolve(true);
  };
  if (window.google?.accounts?.oauth2) return iniciar();
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client';
  s.async = true;
  s.onload = iniciar;
  s.onerror = () => resolve(false);
  document.head.appendChild(s);
});

const tokenGuardado = () => {
  try { const g = JSON.parse(localStorage.getItem(CLAVE)); return g && g.exp > Date.now() ? g.t : null; } catch { return null; }
};

// Debe llamarse directo desde el clic del usuario.
const obtenerToken = () => {
  const t = tokenGuardado();
  if (t) return Promise.resolve(t);
  if (!cliente) return Promise.reject(new Error('Google no está listo, intenta de nuevo en unos segundos.'));
  return new Promise((resolve, reject) => {
    pendiente = { resolve, reject };
    // Si antes faltó la casilla del calendario, se vuelve a mostrar la pantalla de permisos completa
    const pedirTodo = localStorage.getItem(CLAVE + '_consent') === '1';
    localStorage.removeItem(CLAVE + '_consent');
    cliente.requestAccessToken({ prompt: pedirTodo ? 'consent' : '' });
  });
};

// Crea el evento (o lo actualiza si la visita ya tenía uno). Devuelve el id del evento.
export const guardarEnGoogle = async (visita) => {
  const token = await obtenerToken();
  const llamar = (url, method) => fetch(url, {
    method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(eventoGoogle(visita)),
  });
  // PUT reemplaza el evento completo: así los cambios de fecha/hora quedan limpios
  let r = visita.googleEventId ? await llamar(`${API}/${visita.googleEventId}`, 'PUT') : null;
  // Si el evento se borró en Google (404/410), se crea uno nuevo.
  if (!r || r.status === 404 || r.status === 410) r = await llamar(API, 'POST');
  if (r.status === 401) { localStorage.removeItem(CLAVE); throw new Error('El permiso de Google venció. Toca de nuevo el botón.'); }
  if (!r.ok) {
    let motivo = '', texto = '';
    try { const e = (await r.json()).error || {}; texto = e.message || ''; motivo = JSON.stringify(e); } catch (_) {}
    if (r.status === 403 && /SCOPE_INSUFFICIENT|insufficient/i.test(motivo)) {
      localStorage.removeItem(CLAVE); localStorage.setItem(CLAVE + '_consent', '1');
      throw new Error('No se dio permiso al calendario. Toca de nuevo el botón y, en la pantalla de Google, MARCA la casilla "Ver, editar... eventos" antes de Continuar.');
    }
    if (r.status === 403 && /SERVICE_DISABLED|accessNotConfigured|has not been used|disabled/i.test(motivo)) {
      throw new Error('Falta habilitar "Google Calendar API" en console.cloud.google.com (proyecto ServiTrak → APIs y servicios → Biblioteca). Habilítala, espera 5 minutos y prueba de nuevo.');
    }
    throw new Error(`Google respondió ${r.status}${texto ? ': ' + texto : ''}`);
  }
  return (await r.json()).id;
};
