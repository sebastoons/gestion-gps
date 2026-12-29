import { leerCoordinacion, enlaceGoogleCalendar } from './coordinacion';

const HOY = new Date(2026, 11, 16);
const UGPS = `ORDEN DE VISITA
ORDEN DE VISITAInstalación de GPS FloramaticInstalación de GPS en camión nuevo, en Parque Industrial Enea, Pudahuel.
TRABAJO1 instalación
VISITA PROGRAMADAMiércoles 16/12 · 10:00 hrs.
1. Detalle de la visita
CAMPO
DETALLE
Cliente
Industrias Floramatic SpA
Servicio solicitado
INSTALACIÓN DE GPS EN CAMIÓN WG-PG-10
Contacto
José Luis Balboa · +56 9 7476 6008
Dirección
Salar de Llamara 824, Parque Industrial Enea, Pudahuel
Fecha y hora
Miércoles 16/12 a las 10:00 hrs.
Técnico
Sebastián Parra
Coordinación
Constanza Venegas · UGPS
2. Vehículo
PATENTE
VEHÍCULO
TRABAJO
WG-PG-10
Camión Hyundai EX8, año 2027
Instalación de GPS
3. Observaciones
El cliente confirmó la visita para el miércoles 16/12 a las 10:00 hrs.El camión figura a nombre de Transportes Aragón Ltda. (RUT 77.089.960-5).Llevar 1 GPS.
UGPS · Comprometidos con tu éxito · www.ugps.cl`;

const MAVI = `Empresa: Unidad Créditos
ID: 773118
Cliente: Jeannette Maltes 
Cel.: 56947553853
Veh.: MG ZS
Patente: SJYW33
Dirección: Julio Philippi 7916, Pudahuel
Fecha: 17-12-2026
Hora: am`;

test('lee la orden de visita UGPS', () => {
  const r = leerCoordinacion(UGPS, HOY);
  expect(r).toMatchObject({
    cliente: 'Industrias Floramatic SpA', contactoNombre: 'José Luis Balboa', contactoTelefono: '56974766008',
    direccion: 'Salar de Llamara 824, Parque Industrial Enea, Pudahuel', comuna: 'Pudahuel', region: 'Metropolitana',
    fecha: '2026-12-16', hora: '10:00', tecnico: 'Sebastián Parra', coordinador: 'Constanza Venegas',
    servicio: 'INSTALACIÓN DE GPS EN CAMIÓN WG-PG-10',
  });
  expect(r.vehiculos).toEqual([{ patente: 'WGPG10', vehiculo: 'Camión Hyundai EX8, año 2027', trabajo: 'Instalación de GPS' }]);
  expect(r.observaciones).toMatch(/^El cliente confirmó/);
});

test('lee el mensaje Mavi GPS', () => {
  const r = leerCoordinacion(MAVI, HOY);
  expect(r).toMatchObject({
    compania: 'Unidad Créditos', cliente: 'Jeannette Maltes', contactoNombre: 'Jeannette Maltes', contactoTelefono: '56947553853',
    direccion: 'Julio Philippi 7916, Pudahuel', comuna: 'Pudahuel', fecha: '2026-12-17', hora: '', franja: 'AM', idExterno: '773118',
  });
  expect(r.vehiculos).toEqual([{ patente: 'SJYW33', vehiculo: 'MG ZS', trabajo: '' }]);
});

test('Mavi con Compañía y Contacto aparte', () => {
  const r = leerCoordinacion(`Compañía: Autofin
ID: 773200
Cliente: Pedro Soto
Veh.: Kia Rio
Patente: KLTR45
Dirección: Av. Pajaritos 1234, Maipú
Fecha: 18-12-2026
Hora: pm
Contacto: María Soto +56 9 8765 4321`, HOY);
  expect(r).toMatchObject({ compania: 'Autofin', cliente: 'Pedro Soto', contactoNombre: 'María Soto',
    contactoTelefono: '56987654321', comuna: 'Maipú', region: 'Metropolitana', fecha: '2026-12-18', franja: 'PM' });
});

test('Mavi: el nombre junto al celular es el contacto', () => {
  const r = leerCoordinacion(`Empresa: Autofin
ID: 6751932
Cliente: Daneska Cortina
Cel.: +56 9 8468 5505 Patricio
Veh.: CHERY TIGGO 2 PRO
Patente: SWRZ83
Dirección: Gran Avenida José Miguel Carrera 5903, San Miguel
Fecha: 17-11-2026
Hora:`, HOY);
  expect(r).toMatchObject({ compania: 'Autofin', cliente: 'Daneska Cortina', contactoNombre: 'Patricio',
    contactoTelefono: '56984685505', idExterno: '6751932', comuna: 'San Miguel', region: 'Metropolitana',
    fecha: '2026-11-17', hora: '', franja: '' });
  expect(r.vehiculos).toEqual([{ patente: 'SWRZ83', vehiculo: 'CHERY TIGGO 2 PRO', trabajo: '' }]);
});

test('UGPS no tiene compañía', () => {
  expect(leerCoordinacion(UGPS, HOY).compania).toBe('');
});

test('arma el enlace de Google Calendar', () => {
  const url = enlaceGoogleCalendar({ ...leerCoordinacion(UGPS, HOY), empresa: 'UGPS' });
  expect(url).toContain('dates=20261216T100000%2F20261216T110000');
  expect(new URL(url).searchParams.get('text')).toBe('UGPS · Industrias Floramatic SpA');
});

test('evento para la API de Google Calendar', () => {
  const { eventoGoogle } = require('./coordinacion');
  const conHora = eventoGoogle({ ...leerCoordinacion(UGPS, HOY), empresa: 'UGPS' });
  expect(conHora.start).toEqual({ dateTime: '2026-12-16T10:00:00', timeZone: 'America/Santiago' });
  expect(conHora.end.dateTime).toBe('2026-12-16T11:00:00');
  expect(conHora.summary).toBe('UGPS · Industrias Floramatic SpA');
  const sinHora = eventoGoogle({ ...leerCoordinacion(MAVI, HOY), empresa: 'MAVI GPS' });
  expect(sinHora.start.dateTime).toBe('2026-12-17T10:00:00');
  expect(sinHora.end.dateTime).toBe('2026-12-17T11:00:00');
});

test('HORARIO PM: evento de 1 hora con el detalle en el orden del mensaje', () => {
  const { eventoGoogle } = require('./coordinacion');
  const r = leerCoordinacion(`Compañía: UNIDAD CRÉDITOS
ID: UC-100200
Cliente: ANA PRUEBA
Contacto: ANA PRUEBA
cel.: +56 9 1111 2222
Vehículo: MG ZS
Patente: ABCD12
Dirección:  Calle Falsa 123. Pudahuel
¿Cuándo?: MARTES 22-12-2026
HORARIO: PM`, HOY);
  expect(r).toMatchObject({ franja: 'PM', fecha: '2026-12-22' });
  const e = eventoGoogle({ ...r, empresa: 'MAVI GPS' });
  expect(e.start.dateTime).toBe('2026-12-22T15:00:00');
  expect(e.end.dateTime).toBe('2026-12-22T16:00:00');
  expect(e.description.split('\n')).toEqual(['Compañía: UNIDAD CRÉDITOS', 'ID: UC-100200', 'Cliente: ANA PRUEBA',
    'Contacto: ANA PRUEBA', 'cel.: +56 9 1111 2222',
    'Dirección: Calle Falsa 123. Pudahuel', '¿Cuándo?: MARTES 22-12-2026', 'HORARIO: PM', 'Vehículo: MG ZS', 'Patente: ABCD12']);
});

test('UGPS con varios vehículos: se listan al final, venga la tabla como venga', () => {
  const { textoEvento } = require('./coordinacion');
  const orden = (tabla) => `ORDEN DE VISITA
VISITA PROGRAMADAMiércoles 16/12 · 10:00 hrs.
Cliente
Empresa Prueba SpA
Servicio solicitado
INSTALACIÓN DE GPS EN CAMIONES
Contacto
Juan Prueba · +56 9 1111 2222
Dirección
Calle Falsa 123, Pudahuel
Fecha y hora
Miércoles 16/12 a las 10:00 hrs.
Técnico
Técnico Uno
Coordinación
Coordinadora Uno · UGPS
2. Vehículos
${tabla}
3. Observaciones
Llevar 2 GPS.`;
  [
    'PATENTE\nVEHÍCULO\nTRABAJO\nAB-CD-12\nCamión Hyundai EX8, año 2027\nInstalación de GPS\nEF-GH-34\nCamión JAC\nInstalación de GPS',
    'PATENTE VEHÍCULO TRABAJO\nAB-CD-12 Camión Hyundai EX8, año 2027 Instalación de GPS\nEF-GH-34 Camión JAC Instalación de GPS',
    'PATENTE\tVEHÍCULO\tTRABAJO\nAB-CD-12\tCamión Hyundai EX8, año 2027\tInstalación de GPS\nEF-GH-34\tCamión JAC\tInstalación de GPS',
  ].forEach(tabla => {
    const r = leerCoordinacion(orden(tabla), HOY);
    expect(r.compania).toBe('');
    expect(textoEvento({ ...r, empresa: 'UGPS' }).detalle.split('\n')).toEqual([
      'Cliente: EMPRESA PRUEBA SPA', 'Contacto: JUAN PRUEBA', 'cel.: +56 9 1111 2222',
      'Dirección: Calle Falsa 123, Pudahuel', '¿Cuándo?: MIÉRCOLES 16-12-2026', 'HORARIO: 10:00',
      'Servicio: INSTALACIÓN DE GPS EN CAMIONES', 'Técnico: Técnico Uno', 'Coordinó: Coordinadora Uno', 'Obs: Llevar 2 GPS.',
      'Vehículos (2):', '1. ABCD12 - Camión Hyundai EX8, año 2027', '2. EFGH34 - Camión JAC']);
  });
});

test('mensaje copiado de WhatsApp: ignora hora, remitente y negritas', () => {
  const r = leerCoordinacion(`[15/12, 09:47] Ana Oficina: *Compañía:* Autofin
*ID:* 100200
*Cliente:* Pedro Prueba
*Cel.:* +56 9 1111 2222
*Veh.:* Kia Rio
*Patente:* ABCD12
*Dirección:* Calle Falsa 123, Maipú
*Fecha:* 18-12-2026
*Horario:* PM`, HOY);
  expect(r).toMatchObject({ compania: 'Autofin', idExterno: '100200', cliente: 'Pedro Prueba', contactoTelefono: '56911112222',
    direccion: 'Calle Falsa 123, Maipú', comuna: 'Maipú', fecha: '2026-12-18', hora: '', franja: 'PM' });
  expect(r.vehiculos).toEqual([{ patente: 'ABCD12', vehiculo: 'Kia Rio', trabajo: '' }]);
});
