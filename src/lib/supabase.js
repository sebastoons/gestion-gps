import { createClient } from '@supabase/supabase-js';

import { clienteDemo } from '../demo/clienteDemo';

// Modo demo (REACT_APP_DEMO=true al compilar): datos de ejemplo en el
// navegador, sin conexión a la base real.
export const DEMO = process.env.REACT_APP_DEMO === 'true';

export const supabase = DEMO ? clienteDemo : createClient(
  'https://nqrlapfucxanwkegdyac.supabase.co',
  'sb_publishable_NekdeBITxpK5_jmQPEmsQA_ujT4f8_H'
);

// Avisa a la app (ver BannerConexion en App.js) cuando algo no se pudo
// guardar, para que no quede sólo en la consola.
const avisarError = (accion, tabla, error) => {
  try { window.dispatchEvent(new CustomEvent('sync-error', { detail: { accion, tabla, mensaje: error?.message } })); } catch { /* sin window */ }
};
const avisarOk = () => {
  try { window.dispatchEvent(new CustomEvent('sync-ok')); } catch { /* sin window */ }
};

export const loadTable = async (name) => {
  const { data, error } = await supabase.from(name).select('data');
  if (error) { console.error(`load ${name}:`, error); return []; }
  return data.map(r => r.data);
};

// Igual que loadTable pero lanza si falla (en vez de devolver una lista
// vacía): para recargas donde una lista vacía por error borraría la vista.
export const loadTableEstricto = async (name) => {
  const { data, error } = await supabase.from(name).select('data');
  if (error) throw error;
  return data.map(r => r.data);
};

// Upsert: agrega o actualiza items por id. No borra nada (las bajas usan deleteFromTable).
export const syncTable = async (name, items) => {
  if (!Array.isArray(items) || !items.length) return null;
  const { error } = await supabase.from(name)
    .upsert(items.map(i => ({ id: i.id, data: i })), { onConflict: 'id' });
  if (error) { console.error(`sync ${name}:`, error); avisarError('guardar', name, error); return error; }
  avisarOk();
  return null;
};

// Baja explícita: elimina uno o varios IDs. Devuelve el error de Supabase (o
// null si salió bien) para que quien llama pueda reaccionar — antes se
// perdía silenciosamente y el estado local quedaba desincronizado del remoto.
export const deleteFromTable = async (name, ids) => {
  const list = Array.isArray(ids) ? ids : [ids];
  if (!list.length) return null;
  const { error } = await supabase.from(name).delete().in('id', list);
  if (error) { console.error(`delete ${name}:`, error); avisarError('borrar', name, error); return error; }
  return null;
};

// ── Generador de IDs sin colisiones (multi-dispositivo, multi-empresa) ──────
// Usa la función Postgres next_counter (UPSERT atómico) para que dos
// dispositivos escribiendo casi al mismo tiempo nunca reciban el mismo id.
// p_seed sólo se usa la primera vez que se ve esa clave: se calcula del
// máximo id ya presente entre los items actuales, para no chocar con datos
// preexistentes.
//
// El prefijo de cada empresa es la letra inicial (ej. "U004" para UGPS),
// pero si otra empresa de la lista actual empieza igual (ej. "Mega GPS" y
// "Mavi GPS", ambas con "M") esa sola letra deja de ser única: como el id
// es la clave primaria global de la tabla, dos empresas generando el mismo
// id se pisan entre sí en el upsert — un trabajo de una empresa desaparece
// silenciosamente al ser sobreescrito por el de otra. Por eso el prefijo se
// alarga letra por letra hasta que ninguna OTRA empresa de la lista actual
// empiece igual. Si no hay colisión (caso normal), el prefijo sigue siendo
// una sola letra — no cambia nada para quien no tiene empresas con la misma
// inicial.
// Nombre "limpio" (sólo A-Z0-9) usado para comparar empresas. Si no queda
// nada (nombre vacío, sólo espacios, o sólo símbolos como "***") se deriva un
// token estable a partir del texto original en vez de un 'X' fijo — dos
// empresas así distintas ya no colisionarían en la letra fija.
const limpiar = (s) => (s || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
const nombreClave = (s) => limpiar(s) || ('X' + Math.abs(
  [...(s || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 0)
).toString(36).toUpperCase());

export const empresaPrefix = (empresa, todasLasEmpresas) => {
  const nombre = nombreClave(empresa);
  const lista = todasLasEmpresas || [];
  const otras = lista.filter(e => e !== empresa).map(nombreClave).filter(Boolean);
  for (let len = 1; len <= nombre.length; len++) {
    const cand = nombre.slice(0, len);
    if (!otras.some(o => o.startsWith(cand))) return cand;
  }
  // Caso extremo: el nombre completo no alcanza para distinguir esta empresa
  // de otra de la lista. Pasa en dos situaciones:
  //  a) otra empresa tiene el MISMO nombre limpio (ej. "Mega GPS" y
  //     "Mega-GPS" -> "MEGAGPS" las dos) — se usa el orden de aparición en
  //     la lista para darle a cada una un sufijo distinto.
  //  b) el nombre de esta empresa es texto-prefijo del de otra (ej. "GPS" y
  //     "GPS1"): como el contador final no tiene ancho fijo, "GPS"+1004 y
  //     "GPS1"+004 producirían el mismo id ("GPS1004") sin protección extra.
  // En ambos casos se agrega un separador fuera del alfabeto [A-Z0-9] usado
  // para los nombres (nunca puede salir de `nombreClave`), así el id
  // resultante no puede coincidir con el de ninguna otra empresa sin importar
  // cuántos dígitos tenga el contador.
  const mismos = lista.filter(e => nombreClave(e) === nombre);
  let idx = mismos.indexOf(empresa);
  if (idx === -1) {
    // "empresa" no aparece igual (string exacto) dentro de la lista — puede
    // pasar si quien llama tiene espacios/mayúsculas distintas a la lista
    // vigente. Antes esto caía siempre a idx 0, lo que podía hacer chocar a
    // dos empresas de este mismo grupo. Un offset estable derivado del texto
    // exacto (fuera del rango 0..mismos.length-1 ya usado arriba) evita la
    // colisión sin necesitar que "empresa" esté en la lista.
    idx = mismos.length + Math.abs(
      [...(empresa || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 0)
    ) % 97;
  }
  return `${nombre}-${idx + 1}`;
};

const nextId = async (counterKey, existingItems, prefix) => {
  const seed = (existingItems || []).reduce((max, it) => {
    if (typeof it?.id === 'string' && it.id.startsWith(prefix)) {
      const num = parseInt(it.id.slice(prefix.length), 10);
      if (!isNaN(num) && num > max) return num;
    }
    return max;
  }, 0);
  const { data, error } = await supabase.rpc('next_counter', { p_key: counterKey, p_seed: seed });
  if (error) { console.error(`nextId ${counterKey}:`, error); throw error; }
  return `${prefix}${String(data).padStart(3, '0')}`;
};

// IDs para trabajos: prefijo = letra(s) de empresa, únicas frente al resto de empresas (ej. "U004").
// La clave del contador usa el nombre normalizado (nombreClave), no el string
// crudo: si "empresa" llegara con distinto espaciado/mayúsculas entre dos
// llamadas (mismo prefijo visual, según empresaPrefix), usar el string crudo
// como clave crearía dos contadores independientes que podrían emitir el
// mismo id final — justo la colisión que el prefijo intenta evitar.
export const nextTrabajoId = (empresa, trabajosActuales, todasLasEmpresas) =>
  nextId(`trabajos_${nombreClave(empresa)}`, trabajosActuales.filter(t => t.empresa === empresa), empresaPrefix(empresa, todasLasEmpresas));

// IDs para equipos/materiales: prefijo = letra(s) de empresa + código de tipo (ej. "UN004").
export const nextEquipoId = (tabla, empresa, itemsActuales, tipoCodigo, todasLasEmpresas) =>
  nextId(`${tabla}_${nombreClave(empresa)}`, itemsActuales.filter(it => it.empresa === empresa), `${empresaPrefix(empresa, todasLasEmpresas)}${tipoCodigo}`);

// IDs para clientes: prefijo fijo "CL" (compartido entre todas las empresas).
export const nextClienteId = (clientesActuales) =>
  nextId('clientes', clientesActuales, 'CL');

// Nombre de cliente "limpio" para comparar sin que tildes/mayúsculas/espacios
// de más hagan que el mismo cliente cuente como dos (ej. "José Pérez" vs
// "jose perez" vs "Jose  Perez").
const nombreClienteClave = (s) => (s || '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .trim().toLowerCase().replace(/\s+/g, ' ');

// Crea el cliente si no existe (por empresa + nombre normalizado), o si ya
// existe completa los campos que todavía tenga vacíos con lo que se le pase
// acá — nunca pisa un dato que el usuario ya haya cargado. Antes Trabajos.js
// y ValidacionWhatsapp.js tenían cada uno su propia copia de esta función
// (sólo la mitad "crear si no existe", nunca "completar si ya existe"), así
// que el RUT/nombre oficial que se pide al crear una Orden de Trabajo, por
// ejemplo, nunca llegaba al directorio de Clientes — quedaba sólo en esa OT.
export const agregarOActualizarCliente = async (datos, clientesActuales, setClientes) => {
  const nombreCliente = datos?.nombreCliente?.trim();
  const empresa = datos?.empresa;
  if (!nombreCliente || !empresa || !setClientes) return;
  const clave = nombreClienteClave(nombreCliente);
  const existente = clientesActuales.find(c => c.empresa === empresa && nombreClienteClave(c.nombreCliente) === clave);
  if (existente) {
    const CAMPOS_RELLENABLES = ['rut', 'correo', 'nombreContacto1', 'telefono1', 'nombreContacto2', 'telefono2', 'region', 'ciudad', 'comuna', 'direccion', 'tipoVehiculo'];
    const relleno = {};
    let hayRelleno = false;
    CAMPOS_RELLENABLES.forEach(campo => {
      if (datos[campo] && !existente[campo]) { relleno[campo] = datos[campo]; hayRelleno = true; }
    });
    if (hayRelleno) setClientes(prev => prev.map(c => c.id === existente.id ? { ...c, ...relleno } : c));
    return;
  }
  const newId = await nextClienteId(clientesActuales);
  setClientes(prev => [...prev, {
    id: newId,
    nombreCliente, empresa,
    rut: datos.rut || '', correo: datos.correo || '',
    nombreContacto1: datos.nombreContacto1 || '', telefono1: datos.telefono1 || '',
    nombreContacto2: datos.nombreContacto2 || '', telefono2: datos.telefono2 || '',
    region: datos.region || '', ciudad: datos.ciudad || '', comuna: datos.comuna || '',
    direccion: datos.direccion || '', tipoVehiculo: datos.tipoVehiculo || ''
  }]);
};

// Números de Órdenes de Trabajo: antes usaban un contador local (estado de
// React, cargado una vez desde la tabla ot_counters y actualizado con un
// upsert simple) — dos dispositivos creando OTs casi al mismo tiempo podían
// leer el mismo contador de partida y terminar emitiendo el mismo número.
// Usa el mismo contador atómico que trabajos/equipos/clientes, sembrado a
// partir del número más alto ya emitido para esa empresa.
export const nextOtNumero = (empresa, otsActuales, todasLasEmpresas) =>
  nextId(`ot_${nombreClave(empresa)}`, (otsActuales || [])
    .filter(o => o.empresa === empresa)
    .map(o => ({ id: o.numero })), empresaPrefix(empresa, todasLasEmpresas));

// ── Respaldo (exportar / importar todo) ─────────────────────────────────────
export const BACKUP_TABLES = [
  'trabajos', 'equipos_nuevos', 'equipos_retirados', 'equipos_malos',
  'clientes', 'materiales', 'ordenes_trabajo', 'ot_counters',
  'precios_empresa', 'fotos_trabajo', 'fotos_pendientes', 'ot_queue', 'cierres_mes', 'agenda', 'gastos',
];

// Descarga un objeto como archivo JSON.
const descargarJSON = (payload, nombre) => {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// Respaldos automáticos: Supabase guarda uno cada domingo (y conserva los
// últimos 12) en la tabla "respaldos". Sólo el admin puede leerlos o crear
// uno al momento. El archivo descargado tiene el mismo formato que el
// respaldo manual, así que se restaura con "Importar respaldo".
export const listarRespaldos = async () => {
  const { data, error } = await supabase.from('respaldos').select('id, creado').order('creado', { ascending: false });
  if (error) { console.error('listar respaldos:', error); return []; }
  return data;
};
export const crearRespaldoAhora = async () => {
  const { data, error } = await supabase.rpc('crear_respaldo');
  if (error) throw error;
  return data;
};
export const descargarRespaldo = async (id) => {
  const { data, error } = await supabase.from('respaldos').select('data').eq('id', id).single();
  if (error) throw error;
  descargarJSON(data.data, `servitrak_respaldo_auto_${id}.json`);
};

// Devuelve la lista de tablas que no se pudieron leer (vacía si todo salió
// bien), para que quien llama pueda avisar si el respaldo quedó incompleto —
// antes un error de red silencioso podía exportar una tabla como "vacía" sin
// ningún aviso.
export const exportBackup = async () => {
  const tablas = {};
  const fallos = [];
  for (const t of BACKUP_TABLES) {
    const { data, error } = await supabase.from(t).select('data');
    if (error) { console.error(`export ${t}:`, error); fallos.push(t); tablas[t] = []; }
    else tablas[t] = data.map(r => r.data);
  }
  const { data: empData, error: empError } = await supabase.from('empresas').select('data');
  if (empError) { console.error('export empresas:', empError); fallos.push('empresas'); }
  const empresasList = empError
    ? JSON.parse(localStorage.getItem('empresas') || '[]')
    : empData.map(r => r.data.nombre);

  const payload = {
    app: 'ServiTrak', version: 1, exportedAt: new Date().toISOString(),
    empresas: empresasList,
    tablas,
  };
  descargarJSON(payload, `servitrak_respaldo_${payload.exportedAt.slice(0, 10)}.json`);
  return fallos;
};

// Lee un archivo de respaldo y sobrescribe (upsert) las tablas en Supabase —
// incluyendo empresas, que antes sólo se restauraba en localStorage y por lo
// tanto quedaba pisada por la carga inicial de la app en cuanto Supabase ya
// tuviera alguna empresa guardada. Si alguna tabla falla al sincronizar, la
// promesa se rechaza en vez de resolver como si todo hubiera salido bien.
export const importBackup = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const payload = JSON.parse(reader.result);
      if (!payload || typeof payload !== 'object' || !payload.tablas) {
        reject(new Error('Archivo de respaldo inválido'));
        return;
      }
      const fallos = [];
      for (const t of BACKUP_TABLES) {
        const items = Array.isArray(payload.tablas[t]) ? payload.tablas[t] : [];
        if (items.length && await syncTable(t, items)) fallos.push(t);
      }
      if (Array.isArray(payload.empresas) && payload.empresas.length) {
        const err = await syncTable('empresas', payload.empresas.map(nombre => ({ id: nombre, nombre })));
        if (err) fallos.push('empresas');
        else localStorage.setItem('empresas', JSON.stringify(payload.empresas));
      }
      if (fallos.length) {
        reject(new Error(`No se pudieron restaurar: ${fallos.join(', ')}. Vuelve a intentar.`));
        return;
      }
      resolve();
    } catch (e) {
      reject(e);
    }
  };
  reader.onerror = () => reject(reader.error);
  reader.readAsText(file);
});

// ── Fotos de Trabajo (registro fotográfico) ──────────────────────────────────
// Se guardan en Supabase Storage (bucket "fotos-trabajo"), no como base64
// adentro de la fila: hasta 8 fotos de 5MB cada una (~53MB en base64) por
// registro haría carguísima cada sincronización/realtime, que hoy recarga la
// tabla completa en cada cambio — con las fotos como blobs aparte, la fila
// sólo guarda las URLs (texto liviano).
export const MAX_FOTO_BYTES = 5 * 1024 * 1024;

// IDs para fotos_trabajo: prefijo fijo "FT" (compartido entre todas las
// empresas, igual que clientes).
export const nextFotoTrabajoId = (registrosActuales) =>
  nextId('fotos_trabajo', registrosActuales, 'FT');

// Sube una foto y devuelve su URL pública. Lanza si excede el límite de
// tamaño (el bucket también lo exige del lado del servidor) o si falla la
// subida — quien llama decide cómo avisarle al usuario.
export const subirFotoTrabajo = async (file, carpeta) => {
  if (file.size > MAX_FOTO_BYTES) {
    throw new Error(`"${file.name}" pesa más de 5MB — elige una foto más liviana.`);
  }
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const ruta = `${carpeta}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from('fotos-trabajo').upload(ruta, file, { contentType: file.type || undefined });
  if (error) throw error;
  const { data } = supabase.storage.from('fotos-trabajo').getPublicUrl(ruta);
  return data.publicUrl;
};

// Borra una foto ya subida (best-effort: si falla, sólo se registra en
// consola — no bloquea al usuario por una foto que de todos modos ya se
// está sacando del registro localmente).
export const eliminarFotoTrabajo = async (url) => {
  try {
    const marca = '/fotos-trabajo/';
    const i = url.indexOf(marca);
    if (i === -1) return;
    const ruta = decodeURIComponent(url.slice(i + marca.length));
    const { error } = await supabase.storage.from('fotos-trabajo').remove([ruta]);
    if (error) console.error('eliminar foto trabajo:', error);
  } catch (e) {
    console.error('eliminar foto trabajo:', e);
  }
};

// ── PDF de OT para enviar ───────────────────────────────────────────────────
// Sube el PDF al bucket privado (carpeta pdf/) y devuelve un enlace firmado
// válido por 1 año, para mandarlo por WhatsApp o correo.
export const subirPdfOT = async (blob, nombre) => {
  const ruta = `pdf/${nombre.replace(/[^\w.-]/g, '_')}_${Date.now()}.pdf`;
  const { error } = await supabase.storage.from('ot-fotos').upload(ruta, blob, { contentType: 'application/pdf' });
  if (error) throw error;
  const { data, error: e2 } = await supabase.storage.from('ot-fotos').createSignedUrl(ruta, 60 * 60 * 24 * 365);
  if (e2) throw e2;
  return data.signedUrl;
};
