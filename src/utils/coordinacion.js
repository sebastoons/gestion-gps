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
  'fecha', 'hora', 'tecnico', 'coordinacion', 'coordinado por', 'servicio solicitado', 'servicio', 'patente', 'veh',
  'vehiculo', 'id', 'observaciones'];

// Patentes chilenas: AB·CD·12 (nueva) o AB·12·34 (antigua), con o sin separadores.
const RE_PATENTE = /\b([A-Z]{2}[-\s·.]?[A-Z]{2}[-\s·.]?\d{2}|[A-Z]{2}[-\s·.]?\d{2}[-\s·.]?\d{2})\b/g;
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

export const leerCoordinacion = (texto, hoy = new Date()) => {
  const lineas = (texto || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const esEtiqueta = (l) => ETIQUETAS.some(e => new RegExp(`^${e}(?=$|[\\s.:])[.\\s:]*$`).test(clave(l)));

  // Valor de la primera etiqueta encontrada (misma línea o la siguiente).
  const valor = (...etiquetas) => {
    for (let i = 0; i < lineas.length; i++) {
      const k = clave(lineas[i]);
      for (const e of etiquetas) {
        const m = k.match(new RegExp(`^${e}(?=$|[\\s.:])[.\\s:]*(.*)$`));
        if (!m) continue;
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
  const textoFecha = [valor('fecha y hora'), valor('fecha'), valor('hora'),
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
  const franja = textoFecha.match(/hora\W*\s*(am|pm)\b/i) || (!h && valor('hora').match(/^(am|pm|mañana|tarde)/i));
  const hora = h ? `${String(+h[1]).padStart(2, '0')}:${h[2]}` : '';

  // Vehículos: patentes del texto; en tablas, la línea siguiente a la patente es el vehículo.
  const vehiculos = [];
  const vistas = new Set();
  lineas.forEach((l, i) => {
    if (!esPatente(l) || vistas.has(limpiarPatente(l))) return;
    vistas.add(limpiarPatente(l));
    const sig = lineas[i + 1] && !esPatente(lineas[i + 1]) ? lineas[i + 1] : '';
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

// Título, lugar y detalle del evento de una visita (común al enlace y a la API).
export const textoEvento = (v) => ({
  titulo: `${v.empresa} · ${v.cliente}${v.compania ? ` (${v.compania})` : ''}`,
  lugar: v.direccion || '',
  detalle: [
    v.servicio && `Servicio: ${v.servicio}`,
    (v.contactoNombre || v.contactoTelefono) && `Contacto: ${[v.contactoNombre, v.contactoTelefono && '+' + v.contactoTelefono].filter(Boolean).join(' · ')}`,
    (v.vehiculos || []).length && `Vehículos: ${v.vehiculos.map(x => [x.patente, x.vehiculo].filter(Boolean).join(' ')).join(', ')}`,
    v.tecnico && `Técnico: ${v.tecnico}`,
    v.coordinador && `Coordinó: ${v.coordinador}`,
    v.franja && `Horario: ${v.franja}`,
    v.idExterno && `ID: ${v.idExterno}`,
    v.observaciones && `Obs: ${v.observaciones}`,
  ].filter(Boolean).join('\n'),
});

// Día siguiente (YYYY-MM-DD), para eventos de día completo.
const diaSiguiente = (iso) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
// Hora de término: 2 horas después del inicio (tope 23:59).
const horaFin = (hora) => { const [hh, mm] = hora.split(':').map(Number); return hh + 2 > 23 ? '23:59' : `${String(hh + 2).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; };

// Evento en el formato de la API de Google Calendar. Sin hora: día completo.
export const eventoGoogle = (v) => {
  const { titulo, lugar, detalle } = textoEvento(v);
  const tz = 'America/Santiago';
  // Hora válida HH:MM (si no, el evento queda de día completo). Se envía con
  // PUT, que reemplaza el evento: al editar no se mezclan "date" y "dateTime".
  const m = /^(\d{1,2}):(\d{2})/.exec(v.hora || '');
  const hora = m ? `${m[1].padStart(2, '0')}:${m[2]}` : '';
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
  const fechas = v.hora
    ? `${ymd}T${v.hora.replace(':', '')}00/${ymd}T${horaFin(v.hora).replace(':', '')}00`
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
