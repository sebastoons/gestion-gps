import type { Dates, ParsedCode } from './types.ts';

const GS = '\u001d';
// AIs de largo fijo (incluidos los 2 dígitos del AI); el resto termina en FNC1.
const FIXED: Record<string, number> = { '00': 20, '01': 16, '02': 16, '11': 8, '12': 8, '13': 8, '15': 8, '16': 8, '17': 8, '20': 4, '31': 10, '32': 10, '33': 10, '34': 10, '35': 10, '36': 10, '41': 16 };
const emptyDates = (): Dates => ({ harvest: null, production: null, packaging: null, expiry: null });

export function toGtin14(s: string): string | null {
  if (!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(s)) return null;
  const g = s.padStart(14, '0');
  const sum = [...g.slice(0, 13)].reduce((a, d, i) => a + Number(d) * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(g[13]) ? g : null;
}

// YYMMDD -> ISO. Día 00 = último día del mes (especificación GS1).
function gs1Date(v: string): string | null {
  const m = /^(\d{2})(\d{2})(\d{2})$/.exec(v);
  if (!m) return null;
  const year = 2000 + Number(m[1]), month = Number(m[2]);
  const day = Number(m[3]) || new Date(Date.UTC(year, month, 0)).getUTCDate();
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCMonth() === month - 1 ? d.toISOString().slice(0, 10) : null;
}

function apply(out: ParsedCode, ai: string, v: string) {
  if (ai === '01') out.gtin = toGtin14(v);
  else if (ai === '10') out.lot = v;
  else if (ai === '11') out.dates.production = gs1Date(v);
  else if (ai === '13') out.dates.packaging = gs1Date(v);
  else if (ai === '15' || ai === '17') out.dates.expiry ??= gs1Date(v); // consumo preferente o vencimiento
}

function parseElements(s: string, out: ParsedCode) {
  let i = 0;
  while (i < s.length) {
    if (s[i] === GS) { i++; continue; }
    const ai = s.slice(i, i + 2);
    let end: number;
    if (FIXED[ai]) end = i + FIXED[ai];
    else {
      const next = s.indexOf(GS, i);
      end = next === -1 ? s.length : next;
    }
    apply(out, ai, s.slice(i + 2, end));
    i = end;
  }
}

export function parseCode(raw: string): ParsedCode {
  const out: ParsedCode = { raw, gtin: null, lot: null, dates: emptyDates(), url: null };
  const text = raw.trim();

  if (/^https?:\/\//i.test(text)) {
    let url: URL;
    try { url = new URL(text); } catch { return out; }
    out.url = url.href;
    // GS1 Digital Link: /01/{gtin}/10/{lote}?17=YYMMDD
    const path = url.pathname.split('/').filter(Boolean);
    for (let i = 0; i < path.length - 1; i++) {
      if (/^(01|10)$/.test(path[i])) {
        const v = path[i + 1];
        apply(out, path[i], path[i] === '01' && /^\d+$/.test(v) ? v.padStart(14, '0') : decodeURIComponent(v));
        i++;
      }
    }
    for (const ai of ['11', '13', '15', '17']) {
      const v = url.searchParams.get(ai);
      if (v) apply(out, ai, v);
    }
    return out;
  }

  const gtin = toGtin14(text);
  if (gtin) { out.gtin = gtin; return out; }

  if (/^\](C1|d2|Q3)/.test(text)) parseElements(text.slice(3), out);
  else if (text.includes(GS) || /^01\d{14}/.test(text)) parseElements(text, out);
  else if (text.startsWith('(')) {
    for (const [, ai, v] of text.matchAll(/\((\d{2,4})\)([^(]+)/g)) apply(out, ai, v.trim());
  }
  return out;
}
