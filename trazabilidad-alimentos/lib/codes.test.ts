import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCode, toGtin14 } from './codes.ts';

test('EAN-13 válido e inválido', () => {
  assert.equal(toGtin14('7802900000128'), null);
  assert.equal(toGtin14('4006381333931'), '04006381333931');
});

test('GS1-128 con FNC1', () => {
  const r = parseCode(']C10104006381333931' + '10L-77\u001d' + '11261201' + '17270100');
  assert.equal(r.gtin, '04006381333931');
  assert.equal(r.lot, 'L-77');
  assert.equal(r.dates.production, '2026-12-01');
  assert.equal(r.dates.expiry, '2027-01-31');
});

test('GS1 Digital Link', () => {
  const r = parseCode('https://id.gs1.org/01/04006381333931/10/A1?17=261231');
  assert.deepEqual([r.gtin, r.lot, r.dates.expiry], ['04006381333931', 'A1', '2026-12-31']);
});

test('QR con URL simple', () => {
  const r = parseCode('https://ejemplo.cl/x');
  assert.equal(r.gtin, null);
  assert.equal(r.url, 'https://ejemplo.cl/x');
});
