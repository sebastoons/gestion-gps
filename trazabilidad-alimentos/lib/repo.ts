import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Company, ParsedCode, ScanView } from './types.ts';
import { isoDate, type Label } from './gemini.ts';
import { fetchOpenFoodFacts } from './off.ts';

let client: SupabaseClient | null = null;
const db = () => (client ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } }));

function ok<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data;
}

// El catálogo es colaborativo: una lectura nueva solo rellena vacíos, no pisa datos.
function fill<T extends Record<string, unknown>>(current: T | null, incoming: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(incoming).filter(([k, v]) => v != null && current?.[k] == null));
}

const nameKey = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/\b(s\.?a\.?|spa|ltda\.?|limitada|e\.?i\.?r\.?l\.?)(?![\p{L}\d])/gu, '').replace(/[^\p{L}\d]/gu, '');

async function upsertCompany(c: Company | null): Promise<string | null> {
  const key = c ? nameKey(c.name) : '';
  if (!c || !key) return null;
  ok(await db().from('companies').upsert({ name: c.name, name_key: key }, { onConflict: 'name_key', ignoreDuplicates: true }));
  const row = ok(await db().from('companies').select('*').eq('name_key', key).single());
  const patch = fill(row, { address: c.address, comuna: c.comuna, region: c.region, resolucion_sanitaria: c.resolucion_sanitaria });
  if (Object.keys(patch).length) ok(await db().from('companies').update(patch).eq('id', row.id));
  return row.id;
}

async function findProduct(barcode: string) {
  return ok(await db().from('products').select('*').eq('barcode', barcode).maybeSingle());
}

async function saveProduct(barcode: string, data: Record<string, unknown>, source: string) {
  const current = await findProduct(barcode);
  if (!current) {
    ok(await db().from('products').upsert({ barcode, source, ...fill(null, data) }, { onConflict: 'barcode', ignoreDuplicates: true }));
  } else {
    const patch = fill(current, data);
    if (Object.keys(patch).length) ok(await db().from('products').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', current.id));
  }
  return findProduct(barcode);
}

/** Cruza código, rotulado y catálogo; acumula las lecturas de una misma sesión (scanId). */
export async function recordScan(scanId: string, code: ParsedCode | null, label: Label | null): Promise<ScanView> {
  const prev = ok(await db().from('scan_logs').select('*').eq('id', scanId).maybeSingle());
  const barcode: string | null = code?.gtin ?? prev?.barcode ?? null;

  const [manufacturer_id, importer_id, distributor_id] = label
    ? await Promise.all([label.manufacturer, label.importer, label.distributor].map(upsertCompany))
    : [null, null, null];

  let product = barcode ? await findProduct(barcode) : null;
  if (barcode && !product) {
    const off = await fetchOpenFoodFacts(barcode);
    if (off) product = await saveProduct(barcode, off, 'openfoodfacts');
  }
  // Si la foto llegó antes que el código, se usa lo ya leído en la sesión.
  const known: Label | null = label ?? prev?.ocr ?? null;
  if (barcode) {
    const late = !label && known
      ? await Promise.all([known.manufacturer, known.importer, known.distributor].map(upsertCompany))
      : [manufacturer_id, importer_id, distributor_id];
    product = await saveProduct(barcode, {
      name: known?.name, brand: known?.brand, country_of_origin: known?.country_of_origin,
      manufacturer_id: late[0], importer_id: late[1], distributor_id: late[2],
    }, label ? 'ocr' : 'code');
  }

  // Acumulado de la sesión: cada fotograma puede mostrar una parte distinta del envase.
  const merged: Label | null = known && {
    ...known,
    ...fill(known as Record<string, unknown>, (prev?.ocr ?? {}) as Record<string, unknown>),
    extra_info: [...new Set([...(prev?.ocr?.extra_info ?? []), ...(known.extra_info ?? [])])],
  } as Label;

  const row = {
    id: scanId,
    product_id: product?.id ?? null,
    barcode,
    raw_code: code?.raw ?? prev?.raw_code ?? null,
    // lo codificado por el productor tiene prioridad sobre el OCR
    lot: code?.lot ?? prev?.lot ?? merged?.lot ?? null,
    harvest_date: prev?.harvest_date ?? isoDate(merged?.harvest_date ?? null),
    production_date: code?.dates.production ?? prev?.production_date ?? isoDate(merged?.production_date ?? null),
    packaging_date: code?.dates.packaging ?? prev?.packaging_date ?? isoDate(merged?.packaging_date ?? null),
    expiry_date: code?.dates.expiry ?? prev?.expiry_date ?? isoDate(merged?.expiry_date ?? null),
    origin_address: merged?.origin_address ?? null,
    origin_comuna: merged?.origin_comuna ?? null,
    origin_region: merged?.origin_region ?? null,
    resolucion_sanitaria: merged?.resolucion_sanitaria ?? null,
    source_url: code?.url ?? prev?.source_url ?? null,
    extra_info: merged?.extra_info ?? [],
    ocr: merged,
  };
  ok(await db().from('scan_logs').upsert(row));

  const ids = [product?.manufacturer_id, product?.importer_id, product?.distributor_id];
  const companies = ids.some(Boolean) ? ok(await db().from('companies').select('*').in('id', ids.filter(Boolean))) ?? [] : [];
  // Sin código, se muestran las empresas leídas directamente del envase.
  const company = (i: number, fallback: Company | null | undefined): Company | null =>
    companies.find((c) => c.id === ids[i]) ?? fallback ?? null;

  const history = product
    ? ok(await db().from('scan_logs').select('lot,production_date,expiry_date,origin_comuna,created_at')
        .eq('product_id', product.id).neq('id', scanId)
        .or('lot.not.is.null,expiry_date.not.is.null')
        .order('created_at', { ascending: false }).limit(10)) ?? []
    : [];

  return {
    product: product ?? (merged && { barcode: '', name: merged.name, brand: merged.brand, image_url: null, country_of_origin: merged.country_of_origin }),
    manufacturer: company(0, merged?.manufacturer),
    importer: company(1, merged?.importer),
    distributor: company(2, merged?.distributor),
    unit: {
      lot: row.lot,
      dates: { harvest: row.harvest_date, production: row.production_date, packaging: row.packaging_date, expiry: row.expiry_date },
      origin_address: row.origin_address, origin_comuna: row.origin_comuna, origin_region: row.origin_region,
      resolucion_sanitaria: row.resolucion_sanitaria, source_url: row.source_url, extra_info: row.extra_info,
    },
    history,
  };
}
