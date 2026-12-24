'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { DecodeHintType } from '@zxing/library';
import type { ScanView } from '../lib/types.ts';
import ProductView from './ProductView.tsx';

const INTERVAL_MS = 2500;
const MAX_READS = 8; // tope de llamadas a Gemini por envase

const complete = (v: ScanView) => !!(v.unit.dates.expiry && (v.unit.lot || v.unit.dates.production || v.unit.dates.packaging));

function grabFrame(video: HTMLVideoElement): string | null {
  if (!video.videoWidth) return null;
  const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight));
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth * scale;
  canvas.height = video.videoHeight * scale;
  canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8);
}

// Un solo gesto: apuntar. El código se decodifica en el teléfono y los fotogramas
// se envían solos hasta obtener las fechas.
export default function Scanner() {
  const video = useRef<HTMLVideoElement>(null);
  const [session, setSession] = useState(0);
  const [view, setView] = useState<ScanView | null>(null);
  const [status, setStatus] = useState('Apunta al envase y gíralo para mostrar el código y las fechas');
  const reset = useCallback(() => { setView(null); setSession((s) => s + 1); }, []);

  useEffect(() => {
    const el = video.current!;
    const scanId = crypto.randomUUID();
    let stopped = false, reads = 0, code = '';
    let timer: ReturnType<typeof setTimeout>;
    let stopCamera = () => {};
    let queue: Promise<unknown> = Promise.resolve(); // evita escrituras cruzadas de la sesión

    const post = (path: string, body: object) => {
      const next = queue.then(async () => {
        if (stopped) return null;
        const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scanId, ...body }) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        if (!stopped) setView(data);
        return data as ScanView;
      });
      queue = next.catch(() => {});
      return next;
    };

    const readLoop = async () => {
      let done = false;
      const image = grabFrame(el);
      if (image) {
        reads++;
        setStatus(`Leyendo rotulado (${reads}/${MAX_READS})…`);
        try {
          const data = await post('/api/analyze', { image, code });
          done = !!data && complete(data);
          if (!done) setStatus('Faltan datos: muestra la zona de las fechas y el lote');
        } catch (e) { setStatus((e as Error).message); }
      }
      if (stopped) return;
      if (done) setStatus('Listo');
      else if (reads >= MAX_READS) setStatus('No se leyeron todos los datos en este envase');
      else { timer = setTimeout(readLoop, INTERVAL_MS); return; }
      stopCamera();
    };

    const hints = new Map([[DecodeHintType.ASSUME_GS1, true]]);
    new BrowserMultiFormatReader(hints)
      .decodeFromConstraints({ video: { facingMode: 'environment', width: { ideal: 1920 } } }, el, (result) => {
        const text = result?.getText();
        if (!text || text === code) return;
        code = text; // un QR/GS1 puede traer lote y fechas sin necesidad de OCR
        post('/api/lookup', { code }).catch((e) => setStatus(e.message));
      })
      .then((controls) => {
        stopCamera = () => controls.stop();
        if (stopped) return stopCamera();
        timer = setTimeout(readLoop, INTERVAL_MS);
      })
      .catch(() => setStatus('No se pudo abrir la cámara (requiere HTTPS y permiso)'));

    return () => { stopped = true; clearTimeout(timer); stopCamera(); };
  }, [session]);

  return (
    <main>
      <video ref={video} muted playsInline style={{ width: '100%', maxHeight: '45vh', background: '#000' }} />
      <p role="status">{status}</p>
      <button onClick={reset}>Escanear otro producto</button>
      {view && <ProductView view={view} />}
    </main>
  );
}
