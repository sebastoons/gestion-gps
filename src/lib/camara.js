import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

// Lógica de cámara compartida por EscanerGPS (registro de equipos) y
// BarcodeScanner (llenar un campo). Formatos: los que traen IMEI/series.
export const FORMATOS = [
  Html5QrcodeSupportedFormats.QR_CODE,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.CODE_93,
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.DATA_MATRIX,
  Html5QrcodeSupportedFormats.ITF,
];

// Inicia la cámara trasera en el elemento `id` (primero exacta, luego la
// preferida). Devuelve la instancia para poder detenerla; lanza si no hay cámara.
export async function iniciarLector(id, config, alLeer) {
  const crear = () => new Html5Qrcode(id, { formatsToSupport: FORMATOS, verbose: false });
  let qr = crear();
  try {
    await qr.start({ facingMode: { exact: 'environment' } }, config, alLeer, () => {});
  } catch {
    try { qr.clear(); } catch (_) {}
    qr = crear();
    await qr.start({ facingMode: 'environment' }, config, alLeer, () => {});
  }
  try { await qr.applyVideoConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (_) {}
  return qr;
}
