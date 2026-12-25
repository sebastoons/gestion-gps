import { claveCliente, claveFuerte, gruposDuplicados, fusionarClientes, elegirPrincipal } from './clientes';

test('claves de cliente', () => {
  expect(claveCliente(' Rosa  OGAZ. ')).toBe('rosa ogaz');
  expect(claveCliente('Felipe Muñoz')).toBe(claveCliente('felipe munoz'));
  expect(claveFuerte('la Vinoteca SpA')).toBe(claveFuerte('VINOTECA SPA'));
  expect(claveFuerte('Importadora y Comercializadora Cysta Spa')).toBe(claveFuerte('Importadora Y comercializadora Cysta'));
});

test('grupos y fusión', () => {
  const cl = [
    { id: 'CL082', empresa: 'MAVI GPS', nombreCliente: 'Rosa ogaz', telefono1: '+569' },
    { id: 'CL094', empresa: 'UGPS', nombreCliente: 'rosa Ogaz', correo: 'r@x.cl' },
    { id: 'CL001', empresa: 'UGPS', nombreCliente: 'Global Pharma' },
    { id: 'CL093', empresa: 'UGPS', nombreCliente: 'Drogueria Global Pharma' },
    { id: 'CL050', empresa: 'MAVI GPS', nombreCliente: 'Antonella Lau' },
  ];
  const g = gruposDuplicados(cl);
  expect(g.find(x => x.tipo === 'igual').clientes.map(c => c.id)).toEqual(['CL082', 'CL094']);
  expect(g.find(x => x.tipo === 'parecido').clientes.map(c => c.id).sort()).toEqual(['CL001', 'CL093']);
  const igual = g[0].clientes;
  const p = elegirPrincipal(igual);
  const f = fusionarClientes(p, igual.filter(c => c !== p));
  expect(f.id).toBe('CL082');
  expect(f.correo).toBe('r@x.cl');
  expect(f.telefono1).toBe('+569');
  expect(f.empresas).toEqual(['MAVI GPS', 'UGPS']);
});
