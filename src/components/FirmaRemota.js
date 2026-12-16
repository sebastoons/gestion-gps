import React, { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { OTDoc } from './OrdenesTrabajo';

// Página pública (sin login) para que el cliente revise y firme su OT desde
// el enlace que le envió el técnico. Sólo puede ver/firmar las OT de su token.
const FirmaRemota = ({ token }) => {
  const [ots, setOts] = useState(null);
  const [error, setError] = useState(null);
  const [datos, setDatos] = useState({ nombre: '', correo: '', telefono: '' });
  const [firma, setFirma] = useState(null);
  const [acepta, setAcepta] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);
  const canvasRef = useRef(null);
  const dibujando = useRef(false);

  useEffect(() => {
    supabase.rpc('ot_para_firma', { p_token: token }).then(({ data, error: e }) => {
      if (e) { setError('No se pudo cargar la orden. Revisa tu conexión e intenta de nuevo.'); return; }
      setOts(data || []);
    });
  }, [token]);

  const pos = (e, c) => { const r = c.getBoundingClientRect(), s = e.touches ? e.touches[0] : e;
    return { x: (s.clientX - r.left) * (c.width / r.width), y: (s.clientY - r.top) * (c.height / r.height) }; };
  const inicio = (e) => { e.preventDefault(); dibujando.current = true; const c = canvasRef.current, p = pos(e, c), ctx = c.getContext('2d');
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); };
  const mover = (e) => { e.preventDefault(); if (!dibujando.current) return; const c = canvasRef.current, p = pos(e, c), ctx = c.getContext('2d'); ctx.lineTo(p.x, p.y); ctx.stroke(); };
  const fin = () => { dibujando.current = false; if (canvasRef.current) setFirma(canvasRef.current.toDataURL('image/png')); };
  const limpiar = () => { const c = canvasRef.current; if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height); setFirma(null); };

  const firmar = async () => {
    setEnviando(true);
    const { data, error: e } = await supabase.rpc('firmar_ot', { p_token: token, p_firma: firma, p_nombre: datos.nombre,
      p_correo: datos.correo, p_telefono: datos.telefono });
    setEnviando(false);
    if (e || !data) { alert('No se pudo registrar la firma. El enlace puede haber vencido o ya fue firmado.'); return; }
    setListo(true);
  };

  const caja = { maxWidth: 480, margin: '0 auto', padding: 16, fontFamily: 'Quantico' };
  const msg = (t) => <div style={{ ...caja, minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', textTransform: 'uppercase' }}>{t}</div>;

  if (error) return msg(error);
  if (ots === null) return msg('Cargando orden de trabajo...');
  if (!ots.length) return msg('Este enlace no es válido o ya venció. Pide uno nuevo al técnico.');
  if (listo) return msg('✓ ¡Gracias! La orden quedó firmada.');
  if (ots.every(o => !o.firmaPendiente)) return msg('Esta orden ya fue firmada. ¡Gracias!');

  const input = { width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontFamily: 'Quantico', fontSize: '0.9em', boxSizing: 'border-box', marginBottom: 8 };
  return (
    <div style={caja}>
      <h2 style={{ fontFamily: 'Changa', textAlign: 'center', textTransform: 'uppercase' }}>Revisa y firma tu Orden de Trabajo</h2>
      {ots.map(ot => (
        <div key={ot.id} style={{ marginBottom: 16, background: '#f8fafc' }}>
          <OTDoc ot={ot} numero={ot.numero} empresa={ot.empresa} nombreCliente={ot.nombreCliente}
            receptor={datos.nombre} correo={datos.correo} firma={firma} aceptacion={acepta} />
        </div>
      ))}
      <div style={{ background: 'white', color: '#111827', borderRadius: 12, padding: 16, boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }}>
        <input style={input} placeholder="Tu nombre *" value={datos.nombre} onChange={e => setDatos(d => ({ ...d, nombre: e.target.value }))} />
        <input style={input} placeholder="Correo (opcional)" type="email" value={datos.correo} onChange={e => setDatos(d => ({ ...d, correo: e.target.value }))} />
        <input style={input} placeholder="WhatsApp (opcional)" inputMode="tel" value={datos.telefono} onChange={e => setDatos(d => ({ ...d, telefono: e.target.value }))} />
        <div style={{ fontSize: '0.75em', textTransform: 'uppercase', margin: '6px 0' }}>Firma aquí:</div>
        <canvas ref={canvasRef} width={400} height={200} style={{ width: '100%', border: '1px dashed #9ca3af', borderRadius: 8, touchAction: 'none', background: '#fff' }}
          onMouseDown={inicio} onMouseMove={mover} onMouseUp={fin} onMouseLeave={fin} onTouchStart={inicio} onTouchMove={mover} onTouchEnd={fin} />
        <button onClick={limpiar} style={{ ...input, width: 'auto', cursor: 'pointer', background: '#f3f4f6' }}><X size={12} /> Limpiar firma</button>
        <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: '0.72em', lineHeight: 1.5, margin: '8px 0' }}>
          <input type="checkbox" checked={acepta} onChange={e => setAcepta(e.target.checked)} />
          Declaro haber recibido el vehículo en las condiciones técnicas descritas en la presente orden, conforme a las actividades realizadas, sin observaciones ni reclamos respecto a la intervención efectuada.
        </label>
        <button disabled={!datos.nombre.trim() || !firma || !acepta || enviando} onClick={firmar}
          style={{ ...input, cursor: 'pointer', background: '#16a34a', color: '#fff', border: 'none', fontWeight: 'bold', textTransform: 'uppercase', opacity: (!datos.nombre.trim() || !firma || !acepta) ? 0.5 : 1 }}>
          <Check size={14} /> {enviando ? 'Enviando...' : 'Firmar orden'}
        </button>
      </div>
    </div>
  );
};

export default FirmaRemota;
