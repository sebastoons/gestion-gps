import type { Company, ScanView } from '../lib/types.ts';

const fmt = (d: string | null) => (d ? d.split('-').reverse().join('-') : null);
const daysFromToday = (d: string) => Math.round((Date.parse(d) - Date.parse(new Date().toLocaleDateString('sv'))) / 86_400_000);

function Rows({ title, rows }: { title: string; rows: [string, string | null | undefined][] }) {
  const shown = rows.filter(([, v]) => v);
  if (!shown.length) return null;
  return (
    <section>
      <h2>{title}</h2>
      <dl>{shown.map(([k, v]) => <div key={k}><dt><b>{k}</b></dt><dd>{v}</dd></div>)}</dl>
    </section>
  );
}

const companyRows = (c: Company | null): [string, string | null | undefined][] => [
  ['Razón social', c?.name], ['Dirección', c?.address], ['Comuna', c?.comuna], ['Región', c?.region], ['Res. sanitaria', c?.resolucion_sanitaria],
];

export default function ProductView({ view }: { view: ScanView }) {
  const { product, unit, history } = view;
  const { dates } = unit;
  const left = dates.expiry ? daysFromToday(dates.expiry) : null;
  const made = dates.harvest ?? dates.production ?? dates.packaging;
  return (
    <>
      {left !== null && <p><strong>{left < 0 ? `VENCIDO hace ${-left} días` : left === 0 ? 'Vence HOY' : `Vence en ${left} días`}</strong></p>}
      {made && <p>{Math.max(0, -daysFromToday(made))} días desde {dates.harvest ? 'la cosecha' : dates.production ? 'la elaboración' : 'el envasado'}</p>}
      <Rows title="Producto" rows={[['Nombre', product?.name], ['Marca', product?.brand], ['Código', product?.barcode], ['País de origen', product?.country_of_origin]]} />
      <Rows title="Este envase" rows={[
        ['Lote', unit.lot], ['Cosecha', fmt(dates.harvest)], ['Elaboración', fmt(dates.production)], ['Envasado', fmt(dates.packaging)], ['Vencimiento', fmt(dates.expiry)],
        ['Planta / predio', unit.origin_address], ['Comuna', unit.origin_comuna], ['Región', unit.origin_region], ['Res. sanitaria', unit.resolucion_sanitaria],
        ['Otros', unit.extra_info.join(' · ')],
      ]} />
      {unit.source_url && <p><a href={unit.source_url} target="_blank" rel="noreferrer noopener">Enlace del QR: {unit.source_url}</a></p>}
      <Rows title="Fabricante / envasador" rows={companyRows(view.manufacturer)} />
      <Rows title="Importador" rows={companyRows(view.importer)} />
      <Rows title="Distribuidor" rows={companyRows(view.distributor)} />
      {history.length > 0 && (
        <section>
          <h2>Otros envases escaneados (no es el tuyo)</h2>
          <ul>{history.map((h) => <li key={h.created_at}>Lote {h.lot ?? '—'} · elab. {fmt(h.production_date) ?? '—'} · vence {fmt(h.expiry_date) ?? '—'} · {h.origin_comuna ?? 'origen sin dato'}</li>)}</ul>
        </section>
      )}
    </>
  );
}
