// UF oficial compartida (tabla uf_diaria en Supabase, se actualiza a diario).
// Regla de cobro: cada mes se paga con la UF del ÚLTIMO día de ese mes.
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

export const ultimoDiaMes = (mesLabel) => {
  const [m, a] = (mesLabel || '').split(' ');
  const i = MESES.indexOf(m);
  if (i < 0 || !+a) return null;
  const d = new Date(Date.UTC(+a, i + 1, 0));
  return d.toISOString().slice(0, 10);
};

// ufs: [{fecha:'YYYY-MM-DD', valor}] ordenadas por fecha descendente.
// Devuelve {valor, fecha, definitivo} o null si aún no hay datos.
// La UF oficial rige desde este mes: los meses anteriores conservan el valor
// con que ya se calcularon (no se tocan meses ya cobrados).
export const UF_OFICIAL_DESDE = '2026-12-01';

export const ufDelMes = (ufs, mesLabel) => {
  const fin = ultimoDiaMes(mesLabel);
  if (!fin || fin < UF_OFICIAL_DESDE || !ufs?.length) return null;
  const exacta = ufs.find(u => u.fecha === fin);
  if (exacta) return { valor: +exacta.valor, fecha: fin, definitivo: true };
  // Aún no se publica la del último día: se usa la más reciente anterior (provisional)
  const previa = ufs.find(u => u.fecha < fin);
  return previa ? { valor: +previa.valor, fecha: previa.fecha, definitivo: false } : null;
};

export const fmtUF = (v) => `$${(+v).toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const fmtFecha = (iso) => iso ? iso.split('-').reverse().join('/') : '';
