// Lee el texto de una coordinación (copiado de un PDF o de un mensaje) y saca
// los datos importantes. Entiende dos formatos:
//  - UGPS: "Etiqueta" en una línea y el valor en la siguiente. "Cliente" es la
//    empresa o persona atendida; "Contacto" es quien recibe al técnico.
//  - Mavi GPS: "Etiqueta: valor". Trae "Compañía"/"Empresa" (la financiera,
//    ej. Unidad Créditos, Autofin), "Cliente" (la persona que compró el
//    vehículo) y "Contacto" (quien atiende, con su teléfono).
// Todo lo leído se muestra en un formulario editable antes de guardar.

const sinTildes = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const clave = (s) => sinTildes(s).toLowerCase().trim();
const limpiarPatente = (s) => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// Encabezados de tablas que nunca son un valor.
const ENCABEZADOS = ['patente', 'vehiculo', 'trabajo', 'campo', 'detalle'];
const ETIQUETAS = ['cliente', 'empresa', 'compania', 'contacto', 'cel', 'celular', 'telefono', 'fono', 'direccion', 'fecha y hora',
  'fecha', 'hora', 'horario', 'cuando', 'tecnico', 'coordinacion', 'coordinado por', 'servicio solicitado', 'servicio', 'patente', 'veh',
  'vehiculo', 'id', 'observaciones'];

// Patentes chilenas: AB·CD·12 (nueva) o AB·12·34 (antigua), con o sin separadores.
const RE_PATENTE = /\b([A-Z]{2}[-\s·.]?[A-Z]{2}[-\s·.]?\d{2}|[A-Z]{2}[-\s·.]?\d{2}[-\s·.]?\d{2})\b/g;
// Fila de tabla que empieza con la patente, y dónde empieza la columna "Trabajo".
const RE_FILA = /^([A-Z]{2}[-·.]?[A-Z]{2}[-·.]?\d{2}|[A-Z]{2}[-·.]?\d{2}[-·.]?\d{2})\s+(\S.*)$/;
const RE_TRABAJO = /(^|\s)(des|re)?(instalaci|revisi|mantenci|cambio|retiro|traslado|visita)/i;
const esPatente = (s) => /^([A-Z]{4}\d{2}|[A-Z]{2}\d{4})$/.test(limpiarPatente(s));

// Comunas de la Región Metropolitana (para completar la región del cliente).
const COMUNAS_RM = ['santiago', 'cerrillos', 'cerro navia', 'conchali', 'el bosque', 'estacion central', 'huechuraba',
  'independencia', 'la cisterna', 'la florida', 'la granja', 'la pintana', 'la reina', 'las condes', 'lo barnechea',
  'lo espejo', 'lo prado', 'macul', 'maipu', 'nunoa', 'pedro aguirre cerda', 'penalolen', 'providencia', 'pudahuel',
  'quilicura', 'quinta normal', 'recoleta', 'renca', 'san joaquin', 'san miguel', 'san ramon', 'vitacura',
  'puente alto', 'pirque', 'san jose de maipo', 'colina', 'lampa', 'tiltil', 'san bernardo', 'buin', 'calera de tango',
  'paine', 'melipilla', 'alhue', 'curacavi', 'maria pinto', 'san pedro', 'talagante', 'el monte', 'isla de maipo',
  'padre hurtado', 'penaflor'];

const separarNombreFono = (s) => {
  const m = (s || '').match(/(\+?\s*56)?[\s-]*9[\s\d-]{7,}\d/);
  const telefono = m ? m[0].replace(/\D/g, '') : '';
  const nombre = (m ? s.replace(m[0], '') : s || '').replace(/[·|,–-]+\s*$/, '').replace(/^\s*[·|,–-]+/, '').trim();
  return { nombre, telefono };
};

// Limpia lo que agrega WhatsApp al copiar: "[29/12, 10:32] Nombre: ", los
// asteriscos de negrita y caracteres invisibles.
const limpiarMensaje = (t) => (t || '')
  .replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, '')
  .replace(/^\s*\[[^\]\n]*\d{1,2}:\d{2}[^\]\n]*\][ \t]*[^:\n]+:[ \t]*/gm, '')
  .replace(/\*/g, '');

export const leerCoordinacion = (original, hoy = new Date()) => {
  const texto = limpiarMensaje(original);
  const lineas = (texto || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const esEtiqueta = (l) => ETIQUETAS.some(e => new RegExp(`^${e}(?=$|[\\s.:])[.\\s:]*$`).test(clave(l)));

  // Valor de la primera etiqueta encontrada (misma línea o la siguiente).
  const valor = (...etiquetas) => {
    for (let i = 0; i < lineas.length; i++) {
      const k = clave(lineas[i]);
      for (const e of etiquetas) {
        const m = k.match(new RegExp(`^${e}(?=$|[\\s.:])[.\\s:]*(.*)$`));
        if (!m) continue;
        // "Empresa Tal SpA" es el nombre de un cliente, no la etiqueta "Empresa:".
        if (m[1] && /^(empresa|compania)$/.test(e) && !/^\w+\s*:/.test(k)) continue;
        if (m[1]) return lineas[i].slice(lineas[i].length - m[1].length).trim();
        const sig = lineas[i + 1];
        if (sig && !esEtiqueta(sig) && !ENCABEZADOS.includes(clave(sig))) return sig;
      }
    }
    return '';
  };

  // Cliente: en ambos formatos es "Cliente". En Mavi además viene la
  // compañía (financiera) aparte; UGPS no la trae.
  const compania = valor('compania', 'empresa');
  const cliente = valor('cliente');
  // Contacto: quien atiende al técnico. Si no viene, se usa al cliente.
  // En Mavi el nombre que viene junto al celular ("Cel.: +56 9 … Patricio")
  // es quien atiende: ese es el contacto.
  let contacto = separarNombreFono(valor('contacto'));
  const cel = separarNombreFono(valor('cel', 'celular', 'telefono', 'fono'));
  if (!contacto.telefono) contacto.telefono = cel.telefono;
  if (!contacto.nombre) contacto.nombre = cel.nombre || (compania ? separarNombreFono(cliente).nombre : '');

  // Fecha y hora
  const textoFecha = [valor('fecha y hora'), valor('fecha'), valor('hora', 'horario'),
    lineas.find(l => /visita programada/i.test(sinTildes(l))) || '', texto].join(' | ');
  let fecha = '';
  const f = textoFecha.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
  if (f) {
    const dia = +f[1], mes = +f[2];
    let anio = f[3] ? +f[3] : hoy.getFullYear();
    if (anio < 100) anio += 2000;
    // Sin año: si la fecha quedó muy atrás, es del año siguiente (ej. 05/01 pegado en diciembre).
    if (!f[3] && new Date(anio, mes - 1, dia) < new Date(hoy.getFullYear(), hoy.getMonth() - 6, 1)) anio += 1;
    fecha = `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
  }
  const h = textoFecha.match(/\b(\d{1,2})[:.](\d{2})\s*(hrs?|am|pm)?/i);
  const franja = textoFecha.match(/hora(?:rio)?\W*(am|pm)\b/i) || (!h && valor('hora', 'horario').match(/^(am|pm|mañana|tarde)/i));
  const hora = h ? `${String(+h[1]).padStart(2, '0')}:${h[2]}` : '';

  // Vehículos: patentes del texto; en tablas, la línea siguiente a la patente es el vehículo.
  const vehiculos = [];
  const vistas = new Set();
  lineas.forEach((l, i) => {
    // Fila completa en una línea: "WG-PG-10 Camión Hyundai Instalación de GPS"
    const fila = l.match(RE_FILA);
    if (fila && !vistas.has(limpiarPatente(fila[1]))) {
      const partes = fila[2].split(/\t+|\s{2,}/).map(x => x.trim()).filter(Boolean);
      const corte = partes.length > 1 ? -1 : fila[2].search(RE_TRABAJO);
      vistas.add(limpiarPatente(fila[1]));
      vehiculos.push({
        patente: limpiarPatente(fila[1]),
        vehiculo: (corte >= 0 ? fila[2].slice(0, corte) : partes[0]).trim(),
        trabajo: (corte >= 0 ? fila[2].slice(corte) : partes.slice(1).join(' ')).trim(),
      });
      return;
    }
    if (!esPatente(l) || vistas.has(limpiarPatente(l))) return;
    vistas.add(limpiarPatente(l));
    const sig = lineas[i + 1] && !esPatente(lineas[i + 1]) && !/^\d\./.test(lineas[i + 1]) && !esEtiqueta(lineas[i + 1]) ? lineas[i + 1] : '';
    const sig2 = sig && lineas[i + 2] && !esPatente(lineas[i + 2]) && !/^\d\./.test(lineas[i + 2]) ? lineas[i + 2] : '';
    vehiculos.push({ patente: limpiarPatente(l), vehiculo: sig, trabajo: sig2 });
  });
  const patenteCampo = valor('patente');
  if (patenteCampo && esPatente(patenteCampo) && !vistas.has(limpiarPatente(patenteCampo))) {
    vistas.add(limpiarPatente(patenteCampo));
    vehiculos.push({ patente: limpiarPatente(patenteCampo), vehiculo: valor('veh', 'vehiculo'), trabajo: '' });
  }
  (texto || '').toUpperCase().match(RE_PATENTE)?.forEach(p => {
    const lp = limpiarPatente(p);
    if (esPatente(lp) && !vistas.has(lp)) { vistas.add(lp); vehiculos.push({ patente: lp, vehiculo: '', trabajo: '' }); }
  });

  const direccion = valor('direccion');
  const comuna = direccion.includes(',') ? direccion.split(',').pop().trim() : '';
  const region = COMUNAS_RM.includes(clave(comuna)) ? 'Metropolitana' : '';
  const obsIdx = lineas.findIndex(l => /^(\d\.\s*)?observaciones/i.test(sinTildes(l)));

  return {
    cliente: separarNombreFono(cliente).nombre || cliente.trim(),
    compania,
    contactoNombre: contacto.nombre,
    contactoTelefono: contacto.telefono,
    direccion, comuna, region,
    fecha, hora,
    franja: franja ? franja[1].toUpperCase() : '',
    tecnico: valor('tecnico'),
    coordinador: separarNombreFono(valor('coordinacion', 'coordinado por').split('·')[0]).nombre,
    servicio: valor('servicio solicitado', 'servicio'),
    vehiculos,
    idExterno: valor('id'),
    observaciones: obsIdx >= 0 ? (lineas[obsIdx + 1] || '') : '',
  };
};

const DIAS = ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO'];
const mayus = (s) => (s || '').toUpperCase();
const fonoLegible = (t) => { const m = /^56(9)(\d{4})(\d{4})$/.exec(t || ''); return m ? `+56 ${m[1]} ${m[2]} ${m[3]}` : t ? `+${t}` : ''; };
const fechaLegible = (iso) => {
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime()) ? '' : `${DIAS[d.getDay()]} ${iso.split('-').reverse().join('-')}`;
};

// Un vehículo: "Vehículo" y "Patente". Varios: lista hacia abajo, uno por fila.
const lineasVehiculos = (vs) => {
  const lista = vs || [];
  if (lista.length < 2) return lista.flatMap(x => [x.vehiculo && `Vehículo: ${x.vehiculo}`, x.patente && `Patente: ${x.patente}`]);
  return [`Vehículos (${lista.length}):`, ...lista.map((x, i) => `${i + 1}. ${[x.patente, x.vehiculo].filter(Boolean).join(' - ')}`)];
};

// Título, lugar y detalle del evento de una visita (común al enlace y a la API).
// El detalle sigue el orden del mensaje de coordinación, con los vehículos al final.
export const textoEvento = (v) => {
  const linea = (etiqueta, valor) => valor && `${etiqueta}: ${valor}`;
  return {
    titulo: `${v.empresa} · ${v.cliente}${v.compania ? ` (${v.compania})` : ''}`,
    lugar: v.direccion || '',
    detalle: [
      linea('Compañía', mayus(v.compania)),
      linea('ID', v.idExterno),
      linea('Cliente', mayus(v.cliente)),
      linea('Contacto', mayus(v.contactoNombre)),
      linea('cel.', fonoLegible(v.contactoTelefono)),
      linea('Dirección', v.direccion),
      linea('¿Cuándo?', fechaLegible(v.fecha)),
      linea('HORARIO', v.hora || v.franja),
      linea('Servicio', v.servicio),
      linea('Técnico', v.tecnico),
      linea('Coordinó', v.coordinador),
      linea('Obs', v.observaciones),
      ...lineasVehiculos(v.vehiculos),
    ].filter(Boolean).join('\n'),
  };
};

// Hora de inicio del evento (HH:MM). Sin hora exacta: AM → 10:00, PM → 15:00.
// Sin hora ni AM/PM queda vacía (evento de día completo).
const horaInicio = (v) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(v.hora || '');
  if (m) return `${m[1].padStart(2, '0')}:${m[2]}`;
  const f = (v.franja || '').trim().toUpperCase();
  return /^(AM|MAÑANA)/.test(f) ? '10:00' : /^(PM|TARDE)/.test(f) ? '15:00' : '';
};

// Día siguiente (YYYY-MM-DD), para eventos de día completo.
const diaSiguiente = (iso) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
// Hora de término: 1 hora después del inicio (tope 23:59).
const horaFin = (hora) => { const [hh, mm] = hora.split(':').map(Number); return hh + 1 > 23 ? '23:59' : `${String(hh + 1).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; };

// Evento en el formato de la API de Google Calendar. Sin hora: día completo.
export const eventoGoogle = (v) => {
  const { titulo, lugar, detalle } = textoEvento(v);
  const tz = 'America/Santiago';
  // Con PUT el evento se reemplaza: al editar no se mezclan "date" y "dateTime".
  const hora = horaInicio(v);
  const cuando = hora
    ? { start: { dateTime: `${v.fecha}T${hora}:00`, timeZone: tz }, end: { dateTime: `${v.fecha}T${horaFin(hora)}:00`, timeZone: tz } }
    : { start: { date: v.fecha }, end: { date: diaSiguiente(v.fecha) } };
  return { summary: titulo, location: lugar, description: detalle, ...cuando,
    reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 60 }] } };
};

// Enlace para agregar la visita a mano en Google Calendar (respaldo si la
// conexión automática con Google no está configurada).
export const enlaceGoogleCalendar = (v) => {
  const ymd = (v.fecha || '').replace(/-/g, '');
  const hora = horaInicio(v);
  const fechas = hora
    ? `${ymd}T${hora.replace(':', '')}00/${ymd}T${horaFin(hora).replace(':', '')}00`
    : `${ymd}/${diaSiguiente(v.fecha).replace(/-/g, '')}`;
  const { titulo, lugar, detalle } = textoEvento(v);
  const p = new URLSearchParams({ action: 'TEMPLATE', text: titulo, dates: fechas, details: detalle, location: lugar, ctz: 'America/Santiago' });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
};

// Empresa probable de una coordinación: con compañía (financiera) es Mavi;
// si no, la empresa cuyo nombre aparece en el texto (ej. UGPS).
export const empresaDeCoordinacion = (texto, r, empresas = []) =>
  empresas.find(e => r?.compania && /mavi/i.test(e))
  || empresas.find(e => (texto || '').toUpperCase().includes(e.toUpperCase().split(' ')[0]))
  || null;
