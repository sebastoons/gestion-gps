// Datos de EJEMPLO para el modo demo. Todo es ficticio: empresas, clientes,
// patentes, IMEI y precios inventados. Las fechas se generan relativas a hoy.
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const mesDe = (d) => `${MESES[d.getMonth()]} ${d.getFullYear()}`;
const dias = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };

const EMPRESAS = ['ACME GPS', 'RUTA GPS'];
const PREFIJO = { 'ACME GPS': 'A', 'RUTA GPS': 'R' };
const CLIENTES = ['Transportes Andes', 'Logística Sur', 'Frutícola El Valle', 'Panadería La Espiga', 'Constructora Norte',
  'Distribuidora Costa', 'Ferretería Central', 'Agrícola Los Robles', 'Mudanzas Express', 'Clínica Veterinaria Sol'];
const PATENTES = ['KJTR21', 'LBXP45', 'HZWD83', 'PRFT19', 'JKLM62', 'GHTY37', 'RSTV58', 'BCDF74', 'LXZK90', 'TWQP26',
  'FJKD41', 'HRSZ15', 'PLMN83', 'KDRT67', 'SXBV22', 'JPWQ49', 'GZKT31', 'RLMD76', 'BTHX54', 'LKPW18', 'FSDR93', 'HMNB27'];
const SERVICIOS = ['Instalación', 'Instalación', 'Instalación', 'Desinstalación', 'Mantención', 'Visita Fallida'];

const precios = (empresa) => ({
  id: empresa, empresa, valorUF: 40000, valorKm: 250,
  servicios: { 'Instalación': 0.8, 'Desinstalación': 0.5, 'Mantención': 0.6, 'Reinstalación': 0.8, 'Visita Fallida': 0.4, 'Sin Servicio': 0 },
  accesorios: { 'Inmovilizador 12v': 0.4, 'Inmovilizador 24v': 0.4, 'SOS': 0.3, 'Buzzer': 0.3, 'Sensor Puerta': 0.5, 'Dashcam': 0, 'Básico': 0 },
});

export function crearDatosDemo() {
  const trabajos = [];
  const cont = { 'ACME GPS': 0, 'RUTA GPS': 0 };
  for (let i = 0; i < 26; i++) {
    const empresa = EMPRESAS[i % 3 === 0 ? 1 : 0];
    const d = dias(-Math.floor(i * 3.2) - 1);
    const servicio = SERVICIOS[i % SERVICIOS.length];
    const accesorios = servicio === 'Instalación' && i % 2 ? ['Inmovilizador 12v'] : [];
    const p = precios(empresa);
    const uf = (p.servicios[servicio] || 0) + accesorios.reduce((a, x) => a + (p.accesorios[x] || 0), 0);
    const km = i % 4 === 0 ? String(10 + i) : '';
    cont[empresa] += 1;
    trabajos.push({
      id: `${PREFIJO[empresa]}${String(cont[empresa]).padStart(3, '0')}`, empresa, mes: mesDe(d), fecha: iso(d),
      nombreCliente: CLIENTES[i % CLIENTES.length], servicio, accesorios,
      ppuIn: servicio === 'Desinstalación' ? '' : PATENTES[i % PATENTES.length],
      ppuOut: servicio === 'Desinstalación' ? PATENTES[i % PATENTES.length] : '',
      imeiIn: servicio === 'Desinstalación' ? '' : String(300100 + i * 37), imeiOut: '',
      valorUF: (Math.round(uf * 10) / 10).toString(), valorPesos: String(Math.round(uf * p.valorUF)), km,
    });
  }

  const clientes = CLIENTES.map((n, i) => ({
    id: `CL${String(i + 1).padStart(3, '0')}`, nombreCliente: n, empresa: EMPRESAS[i % 2], rut: '', correo: '',
    telefono1: `5690000${String(1000 + i * 7).slice(-4)}`, telefono2: '', nombreContacto1: ['Pedro Soto', 'Ana Rojas', 'Luis Díaz', 'Carla Muñoz', 'Jorge Pérez'][i % 5],
    nombreContacto2: '', direccion: `Av. Ejemplo ${100 + i * 15}, Santiago`, comuna: 'Santiago', ciudad: 'Santiago', region: 'Metropolitana', tipoVehiculo: '',
  }));

  const equipos_nuevos = Array.from({ length: 9 }, (_, i) => ({
    id: `${PREFIJO[EMPRESAS[i % 2]]}N${String(i + 1).padStart(3, '0')}`, empresa: EMPRESAS[i % 2], imei: String(500200 + i * 53),
    estado: i < 6 ? 'disponible' : 'asignado', nombreCliente: i < 6 ? '' : CLIENTES[i], fechaRecepcion: iso(dias(-20 - i)),
  }));
  const equipos_retirados = Array.from({ length: 3 }, (_, i) => ({
    id: `AR${String(i + 1).padStart(3, '0')}`, empresa: 'ACME GPS', imei: String(700300 + i * 11), fecha: iso(dias(-10 - i * 5)), cliente: CLIENTES[i + 2], nombreDispositivo: 'GPS Ejemplo',
  }));
  const materiales = ['Inmovilizador 12v', 'Inmovilizador 12v', 'Inmovilizador 24v', 'Buzzer', 'SOS', 'Sensor Puerta'].map((tipo, i) => ({
    id: `AMAT${String(i + 1).padStart(3, '0')}`, tipo, fecha: iso(dias(-15 - i)), serial: '', empresa: 'ACME GPS',
  }));

  const ordenes_trabajo = [{
    id: 'DEMO-OT-1', numero: 'A1', empresa: 'ACME GPS', fecha: iso(dias(-2)), tipoServicio: 'Instalación',
    nombreCliente: CLIENTES[0], cliente: 'Pedro Soto', rutCliente: '', ppu: PATENTES[0], marca: 'Toyota', modelo: 'Hilux', anio: '2021', color: 'Blanco',
    kilometraje: '85000', imeiIn: '300100', imeiOut: '', accesoriosGPS: ['Inmovilización'], comuna: 'Santiago', ciudad: 'Santiago', region: 'Metropolitana',
    tecnico: 'Técnico Demo', empresaInstaladora: 'Técnico Demo', aceptacion: true, emailEnviado: false, observaciones: 'Instalación de ejemplo.',
    checklist: { 'A/C': { estado: 'OK', nota: '' }, 'Radio': { estado: 'OK', nota: '' }, 'Batería': { estado: 'OK', nota: '' }, 'Intermitentes': { estado: 'OK', nota: '' } },
    createdAt: dias(-2).toISOString(),
  }];

  const agenda = [
    { id: 'AGD1', empresa: 'ACME GPS', cliente: 'Logística Sur', compania: '', fecha: iso(dias(1)), hora: '10:00', franja: '', direccion: 'Av. Ejemplo 230, Santiago', comuna: 'Santiago', region: 'Metropolitana',
      contactoNombre: 'Ana Rojas', contactoTelefono: '56900001007', servicio: 'Instalación GPS', vehiculos: [{ patente: 'LBXP45', vehiculo: 'Ford Ranger', trabajo: '' }], estado: 'pendiente', creado: new Date().toISOString() },
    { id: 'AGD2', empresa: 'RUTA GPS', cliente: 'María González', compania: 'Financiera Ejemplo', fecha: iso(dias(3)), hora: '', franja: 'AM', direccion: 'Calle Falsa 123, Maipú', comuna: 'Maipú', region: 'Metropolitana',
      contactoNombre: 'María González', contactoTelefono: '56900002020', servicio: 'Instalación', vehiculos: [{ patente: 'HZWD83', vehiculo: 'Kia Rio', trabajo: '' }], estado: 'pendiente', creado: new Date().toISOString() },
  ];

  const gastos = [
    { id: 'G1', fecha: iso(dias(-3)), categoria: 'Combustible', monto: 25000, empresa: 'General', detalle: 'Bencina' },
    { id: 'G2', fecha: iso(dias(-6)), categoria: 'Peajes / TAG', monto: 8000, empresa: 'General', detalle: '' },
  ];

  // UF de ejemplo: valores aproximados (el demo no consulta la UF real)
  const uf_diaria = [];
  for (let i = -70; i <= 40; i++) { const d = dias(i); uf_diaria.push({ fecha: iso(d), valor: Math.round((40000 + (i + 70) * 5.3) * 100) / 100 }); }

  const filas = (lista) => Object.fromEntries(lista.map(x => [x.id, { id: x.id, data: x }]));
  return {
    empresas: filas(EMPRESAS.map(e => ({ id: e, nombre: e }))),
    precios_empresa: filas(EMPRESAS.map(precios)),
    trabajos: filas(trabajos), clientes: filas(clientes), equipos_nuevos: filas(equipos_nuevos), equipos_retirados: filas(equipos_retirados),
    equipos_malos: {}, materiales: filas(materiales), ordenes_trabajo: filas(ordenes_trabajo), agenda: filas(agenda), gastos: filas(gastos),
    cierres_mes: {}, ot_queue: {}, fotos_trabajo: {}, fotos_pendientes: {}, respaldos: {},
    uf_diaria: Object.fromEntries(uf_diaria.map(u => [u.fecha, u])),
    _contadores: {},
  };
}
