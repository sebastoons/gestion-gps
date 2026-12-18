import { ufDelMes, ultimoDiaMes } from './uf';

const ufs = [{ fecha: '2026-12-18', valor: 41020.5 }, { fecha: '2026-11-30', valor: 40900 }, { fecha: '2026-11-29', valor: 40890 }];

test('último día del mes', () => {
  expect(ultimoDiaMes('Diciembre 2026')).toBe('2026-12-31');
  expect(ultimoDiaMes('Febrero 2028')).toBe('2028-02-29');
});

test('mes cerrado usa la UF de su último día; mes en curso es provisional', () => {
  expect(ufDelMes(ufs, 'Noviembre 2026')).toEqual({ valor: 40900, fecha: '2026-11-30', definitivo: true });
  expect(ufDelMes(ufs, 'Diciembre 2026')).toEqual({ valor: 41020.5, fecha: '2026-12-18', definitivo: false });
  expect(ufDelMes([], 'Diciembre 2026')).toBeNull();
});
