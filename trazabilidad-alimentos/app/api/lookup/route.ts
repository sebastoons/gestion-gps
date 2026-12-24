import { parseCode } from '../../../lib/codes.ts';
import { recordScan } from '../../../lib/repo.ts';
import { fail, isScanId } from '../../../lib/http.ts';

export async function POST(req: Request) {
  const { scanId, code } = await req.json().catch(() => ({}));
  if (!isScanId(scanId) || typeof code !== 'string' || !code || code.length > 2000) return fail(400, 'Solicitud inválida');
  try {
    return Response.json(await recordScan(scanId, parseCode(code), null));
  } catch (e) {
    console.error(e);
    return fail(500, 'No se pudo consultar el producto');
  }
}
