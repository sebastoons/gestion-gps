import { crearDatosDemo } from './datos';

// Reemplazo de Supabase para el modo demo: guarda todo en el navegador
// (localStorage), sin ninguna conexión a la base de datos real.
const CLAVE = 'servitrak_demo_db';
let db = null;
const cargar = () => {
  if (db) return db;
  try { db = JSON.parse(localStorage.getItem(CLAVE)); } catch { db = null; }
  if (!db) { db = crearDatosDemo(); guardar(); }
  return db;
};
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(db)); } catch { /* lleno */ } };
export const reiniciarDemo = () => { localStorage.removeItem(CLAVE); db = null; window.location.reload(); };

const tabla = (t) => { const d = cargar(); if (!d[t]) d[t] = {}; return d[t]; };
const clave = (t, fila) => (t === 'uf_diaria' ? fila.fecha : fila.id);

function consulta(t) {
  const q = { filtros: [], orden: null, lim: null, uno: false, accion: 'select', filas: null };
  const api = {
    select() { return api; },
    order(col, o = {}) { q.orden = { col, asc: o.ascending !== false }; return api; },
    limit(n) { q.lim = n; return api; },
    eq(col, v) { q.filtros.push(f => f[col] === v || f.data?.[col] === v); return api; },
    in(col, lista) { q.filtros.push(f => lista.includes(f[col])); return api; },
    single() { q.uno = true; return api; },
    upsert(filas) { q.accion = 'upsert'; q.filas = filas; return api; },
    insert(filas) { q.accion = 'upsert'; q.filas = Array.isArray(filas) ? filas : [filas]; return api; },
    delete() { q.accion = 'delete'; return api; },
    then(ok, mal) { return Promise.resolve(ejecutar()).then(ok, mal); },
  };
  const ejecutar = () => {
    const tb = tabla(t);
    if (q.accion === 'upsert') { q.filas.forEach(f => { tb[clave(t, f)] = f; }); guardar(); return { data: null, error: null }; }
    let filas = Object.values(tb).filter(f => q.filtros.every(fn => fn(f)));
    if (q.accion === 'delete') { filas.forEach(f => delete tb[clave(t, f)]); guardar(); return { data: null, error: null }; }
    if (q.orden) filas.sort((a, b) => (a[q.orden.col] > b[q.orden.col] ? 1 : -1) * (q.orden.asc ? 1 : -1));
    if (q.lim) filas = filas.slice(0, q.lim);
    return { data: q.uno ? filas[0] || null : filas, error: null };
  };
  return api;
}

const SESION = { access_token: 'demo', user: { id: 'demo', email: 'demo@servitrak.app', app_metadata: { rol: 'admin' }, user_metadata: { nombre: 'Usuario Demo' } } };
const canal = { on() { return canal; }, subscribe() { return canal; } };

export const clienteDemo = {
  from: (t) => consulta(t),
  rpc: async (nombre, args = {}) => {
    const d = cargar();
    if (nombre === 'next_counter') {
      const n = Math.max(d._contadores[args.p_key] || 0, args.p_seed || 0) + 1;
      d._contadores[args.p_key] = n; guardar(); return { data: n, error: null };
    }
    if (nombre === 'crear_respaldo') return { data: null, error: null };
    return { data: null, error: null };
  },
  channel: () => canal,
  removeChannel: () => {},
  auth: {
    getSession: async () => ({ data: { session: SESION } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signInWithPassword: async () => ({ error: null }),
    signOut: async () => { reiniciarDemo(); return { error: null }; },
  },
  storage: {
    from: () => ({
      upload: async () => ({ error: null }),
      getPublicUrl: () => ({ data: { publicUrl: '' } }),
      createSignedUrl: async () => ({ data: { signedUrl: window.location.origin }, error: null }),
      remove: async () => ({ error: null }),
    }),
  },
};
