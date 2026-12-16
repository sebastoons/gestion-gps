// Clave de un mes cerrado (facturado / pagado): una por empresa + mes,
// ej. "UGPS__Noviembre 2026". Un mes cerrado queda congelado: sus trabajos no
// se recalculan aunque cambien los precios, y no se editan sin reabrirlo.
export const claveCierre = (empresa, mes) => `${empresa}__${mes}`;
export const cierreDe = (cierres, empresa, mes) => (cierres || {})[claveCierre(empresa, mes)] || null;
