import { syncTable } from './supabase';

// JSON con las claves ordenadas: Postgres (jsonb) devuelve las claves en otro
// orden que el original, así que se ordenan para comparar contenido real.
export const stable = (v) => JSON.stringify(v, (_k, val) =>
  val && typeof val === 'object' && !Array.isArray(val)
    ? Object.keys(val).sort().reduce((o, k) => { o[k] = val[k]; return o; }, {})
    : val);

// Registro de la última versión conocida en la nube de cada fila, por tabla.
// Permite enviar a Supabase SÓLO lo que cambió (antes se reenviaba la tabla
// completa en cada cambio) y no reenviar lo que acaba de llegar de otro
// dispositivo (el "eco" de la sincronización en vivo).
export const crearRegistro = () => {
  const tablas = {};
  const mapa = (t) => (tablas[t] ||= new Map());
  return {
    sembrar: (t, items) => { tablas[t] = new Map((items || []).map(i => [i.id, stable(i)])); },
    marcar: (t, item) => mapa(t).set(item.id, stable(item)),
    quitar: (t, id) => mapa(t).delete(id),
    // Sube sólo los items nuevos o modificados. Devuelve el error de Supabase o null.
    sincronizar: async (t, items) => {
      const m = mapa(t);
      const cambiados = (items || []).filter(i => i && i.id != null && m.get(i.id) !== stable(i));
      if (!cambiados.length) return null;
      const err = await syncTable(t, cambiados);
      if (!err) cambiados.forEach(i => m.set(i.id, stable(i)));
      return err;
    },
  };
};

// Aplica un evento de la sincronización en vivo (INSERT/UPDATE/DELETE) sobre
// la lista local, en vez de volver a descargar la tabla completa.
export const aplicarEvento = (prev, payload, mapFn = (x) => x) => {
  if (payload.eventType === 'DELETE') {
    const id = payload.old?.id;
    return prev.some(i => i.id === id) ? prev.filter(i => i.id !== id) : prev;
  }
  const raw = payload.new?.data;
  if (!raw) return prev;
  const item = mapFn(raw);
  const idx = prev.findIndex(i => i.id === item.id);
  if (idx === -1) return [...prev, item];
  if (stable(prev[idx]) === stable(item)) return prev;
  const next = [...prev];
  next[idx] = item;
  return next;
};
