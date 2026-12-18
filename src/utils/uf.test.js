import { ufDelMes, ultimoDiaMes } from './uf';

const ufs = [{ fecha: '2027-01-15', valor: 41700 }, { fecha: '2026-12-31', valor: 41678.5 }, { fecha: '2026-12-18', valor: 41574 }, { fecha: '2026-11-30', valor: 40900 }];

test('último día del mes', () => {
  expect(ultimoDiaMes('Diciembre 2026')).toBe('2026-12-31');
  expect(ultimoDiaMes('Febrero 2028')).toBe('2028-02-29');
});

test('cada mes usa la UF de su último día; provisional si aún no se publica', () => {
  expect(ufDelMes(ufs, 'Diciembre 2026')).toEqual({ valor: 41678.5, fecha: '2026-12-31', definitivo: true });
  expect(ufDelMes(ufs, 'Enero 2027')).toEqual({ valor: 41700, fecha: '2027-01-15', definitivo: false });
  // Meses anteriores a la UF oficial no se tocan
  expect(ufDelMes(ufs, 'Noviembre 2026')).toBeNull();
  expect(ufDelMes([], 'Diciembre 2026')).toBeNull();
});
