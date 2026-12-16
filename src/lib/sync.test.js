import { stable, aplicarEvento } from './sync';

jest.mock('./supabase', () => ({ syncTable: jest.fn(async () => null) }));
const { crearRegistro } = require('./sync');
const { syncTable } = require('./supabase');

test('stable ignora el orden de las claves', () => {
  expect(stable({ a: 1, b: { y: 2, x: 1 } })).toBe(stable({ b: { x: 1, y: 2 }, a: 1 }));
});

test('sólo sube lo que cambió respecto de la nube', async () => {
  const r = crearRegistro();
  r.sembrar('trabajos', [{ id: 'U1', v: 1 }, { id: 'U2', v: 2 }]);
  await r.sincronizar('trabajos', [{ id: 'U1', v: 1 }, { id: 'U2', v: 3 }, { id: 'U3', v: 1 }]);
  expect(syncTable).toHaveBeenCalledWith('trabajos', [{ id: 'U2', v: 3 }, { id: 'U3', v: 1 }]);
  syncTable.mockClear();
  await r.sincronizar('trabajos', [{ id: 'U2', v: 3 }]);
  expect(syncTable).not.toHaveBeenCalled();
});

test('aplica eventos en vivo sin recargar la tabla', () => {
  const lista = [{ id: 'A', v: 1 }];
  expect(aplicarEvento(lista, { eventType: 'INSERT', new: { id: 'B', data: { id: 'B', v: 2 } } })).toHaveLength(2);
  expect(aplicarEvento(lista, { eventType: 'UPDATE', new: { id: 'A', data: { id: 'A', v: 5 } } })[0].v).toBe(5);
  expect(aplicarEvento(lista, { eventType: 'DELETE', old: { id: 'A' } })).toHaveLength(0);
  expect(aplicarEvento(lista, { eventType: 'UPDATE', new: { id: 'A', data: { v: 1, id: 'A' } } })).toBe(lista);
});
