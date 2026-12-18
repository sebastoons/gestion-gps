import React, { useCallback, useEffect, useState } from 'react';
import { ClipboardPaste, Wand2, X } from 'lucide-react';
import { leerCoordinacion } from '../utils/coordinacion';

const CLAVE = 'coord_usada';
const huella = (t) => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return String(h); };

// ¿El texto parece una coordinación (UGPS/Mavi/Autofin)?
export const pareceCoordinacion = (t) => {
  if (!t || t.trim().length < 20) return false;
  const r = leerCoordinacion(t);
  return r.vehiculos.length > 0 || (!!r.cliente && !!(r.direccion || r.fecha));
};

// Detecta al entrar (y al volver a la app) si hay una coordinación copiada y
// ofrece autocompletar. Si el navegador no deja leer el portapapeles sin un
// toque, muestra el botón "Pegar coordinación" que lo lee con ese toque.
export default function AvisoCopiado({ onUsar, etiqueta = 'Autocompletar' }) {
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');

  const revisar = useCallback(async (conToque = false) => {
    setError('');
    try {
      const t = (await navigator.clipboard.readText()) || '';
      if (pareceCoordinacion(t) && (conToque || localStorage.getItem(CLAVE) !== huella(t))) {
        if (conToque) { localStorage.setItem(CLAVE, huella(t)); onUsar(t); setTexto(''); }
        else setTexto(t);
      } else if (conToque) setError('Lo copiado no parece una coordinación.');
    } catch {
      if (conToque) setError('El celular no dio permiso para leer lo copiado.');
    }
  }, [onUsar]);

  useEffect(() => {
    revisar(false);
    const alVolver = () => { if (document.visibilityState === 'visible') revisar(false); };
    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener('focus', alVolver);
    return () => { document.removeEventListener('visibilitychange', alVolver); window.removeEventListener('focus', alVolver); };
  }, [revisar]);

  const usar = () => { localStorage.setItem(CLAVE, huella(texto)); onUsar(texto); setTexto(''); };
  const ignorar = () => { localStorage.setItem(CLAVE, huella(texto)); setTexto(''); };

  if (texto) {
    const r = leerCoordinacion(texto);
    const resumen = [r.cliente, r.vehiculos.map(v => v.patente).join(', '), r.fecha].filter(Boolean).join(' · ');
    return (
      <div className="aviso-copiado">
        <div className="txt"><b>📋 Coordinación copiada detectada</b><small>{resumen}</small></div>
        <button className="btn btn-primary" onClick={usar}><Wand2 size={14} /> {etiqueta}</button>
        <button className="btn btn-secondary" onClick={ignorar}><X size={14} /></button>
      </div>
    );
  }
  return (
    <div style={{ marginBottom: 12 }}>
      <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => revisar(true)}>
        <ClipboardPaste size={14} /> Pegar coordinación copiada
      </button>
      {error && <p style={{ color: 'var(--danger)', fontSize: '0.75em', margin: '6px 0 0' }}>{error}</p>}
    </div>
  );
}
