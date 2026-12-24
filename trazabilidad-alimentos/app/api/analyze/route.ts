import { parseCode } from '../../../lib/codes.ts';
import { readLabel } from '../../../lib/gemini.ts';
import { recordScan } from '../../../lib/repo.ts';
import { fail, isScanId } from '../../../lib/http.ts';

export const maxDuration = 60;

export async function POST(req: Request) {
  const { scanId, image, code } = await req.json().catch(() => ({}));
  const m = typeof image === 'string' ? /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(image) : null;
  if (!isScanId(scanId) || !m || image.length > 4_000_000) return fail(400, 'Solicitud inválida');
  try {
    const label = await readLabel(m[2], m[1]);
    return Response.json(await recordScan(scanId, typeof code === 'string' && code ? parseCode(code) : null, label));
  } catch (e) {
    console.error(e);
    return fail(502, 'No se pudo analizar la etiqueta');
  }
}
