// Clientes únicos: un mismo cliente se guarda una sola vez, aunque se escriba
// con tildes, mayúsculas, puntos o "SpA/Ltda" distintos, y aunque trabaje con
// más de una empresa (queda una ficha con la lista de empresas).

const sinTildes = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Igualdad exacta "práctica": "Rosa Ogaz" = "rosa  ogaz" = "ROSA OGAZ."
export const claveCliente = (s) => sinTildes(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Sin sufijos legales ni artículos: "la Vinoteca SpA" = "VINOTECA SPA"
const RELLENO = new Set(['spa', 'ltda', 'limitada', 'sa', 'eirl', 'la', 'el', 'los', 'las', 'de', 'y', 'e', 'cia']);
export const claveFuerte = (s) => claveCliente(s).split(' ').filter(p => p && !RELLENO.has(p)).join(' ');

export const empresasDe = (c) => [...new Set([c?.empresa, ...(c?.empresas || [])].filter(Boolean))];
export const clienteDeEmpresa = (c, empresa) => empresasDe(c).includes(empresa);

export const CAMPOS_CLIENTE = ['rut', 'correo', 'nombreContacto1', 'telefono1', 'nombreContacto2', 'telefono2',
  'region', 'ciudad', 'comuna', 'direccion', 'tipoVehiculo'];

const datosLlenos = (c) => CAMPOS_CLIENTE.filter(k => c[k]).length;

// Cuál conservar de un grupo: el que tiene más datos; si empatan, el más antiguo (id menor).
export const elegirPrincipal = (grupo) => [...grupo].sort((a, b) =>
  datosLlenos(b) - datosLlenos(a) || String(a.id).localeCompare(String(b.id), 'es', { numeric: true }))[0];

// Une un grupo en una sola ficha: conserva el principal y sólo completa sus
// campos vacíos con los de los demás (nunca pisa un dato ya cargado).
export const fusionarClientes = (principal, otros) => {
  const r = { ...principal };
  otros.forEach(o => CAMPOS_CLIENTE.forEach(k => { if (!r[k] && o[k]) r[k] = o[k]; }));
  const emps = [...new Set([principal, ...otros].flatMap(empresasDe))];
  r.empresa = principal.empresa || emps[0];
  r.empresas = emps;
  return r;
};

// Grupos de posibles duplicados.
//  - 'igual': mismo nombre (ignorando tildes, signos, SpA/Ltda, artículos)
//  - 'parecido': un nombre contiene al otro ("Global Pharma" / "Droguería Global Pharma")
export const gruposDuplicados = (clientes) => {
  const porClave = new Map();
  (clientes || []).forEach(c => {
    const k = claveFuerte(c.nombreCliente);
    if (!k) return;
    if (!porClave.has(k)) porClave.set(k, []);
    porClave.get(k).push(c);
  });
  const grupos = [];
  const usados = new Set();
  porClave.forEach((lista, k) => {
    if (lista.length > 1) { grupos.push({ tipo: 'igual', clave: k, clientes: lista }); usados.add(k); }
  });
  const claves = [...porClave.keys()].filter(k => k.length >= 5);
  const enParecido = new Set();
  claves.forEach(a => {
    if (enParecido.has(a)) return;
    const similares = claves.filter(b => b !== a && !enParecido.has(b) &&
      (` ${b} `.includes(` ${a} `) || ` ${a} `.includes(` ${b} `)));
    if (!similares.length) return;
    const ks = [a, ...similares];
    ks.forEach(k => enParecido.add(k));
    grupos.push({ tipo: 'parecido', clave: a, clientes: ks.flatMap(k => porClave.get(k)) });
  });
  return grupos;
};
