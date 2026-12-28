import React, { useEffect, useRef, useState } from 'react';
import { Home as HomeIcon, RefreshCw, Check, AlertCircle } from 'lucide-react';
import { iniciarLector } from '../lib/camara';
import { nextEquipoId } from '../lib/supabase';


const TIPO_COLOR = {
  Nuevo:    { border: '#16a34a', bg: '#dcfce7', text: '#166534' },
  Retirado: { border: '#3b82f6', bg: '#dbeafe', text: '#1e40af' },
  Malo:     { border: '#dc2626', bg: '#fee2e2', text: '#991b1b' },
};

const lbl = {
  display: 'block', fontFamily: 'Quantico', fontSize: 'var(--fs-xs)',
  fontWeight: 'bold', textTransform: 'uppercase', color: '#374151', marginBottom: 4,
};

const EscanerGPS = ({
  setCurrentView,
  returnView = 'home',
  equiposNuevos, setEquiposNuevos,
  equiposRetirados, setEquiposRetirados,
  equiposMalos, setEquiposMalos,
  empresas,
  empresaSeleccionada,
}) => {
  const [phase, setPhase] = useState('scanning');
  const [scanKey, setScanKey] = useState(0);
  const [camError, setCamError] = useState('');
  const qrRef = useRef(null);
  const [form, setForm] = useState({
    imei: '', tipo: 'Nuevo', empresa: empresaSeleccionada || (empresas && empresas[0]) || 'Entel',
    fecha: new Date().toISOString().split('T')[0],
    nombreDispositivo: '',
  });

  useEffect(() => {
    if (phase !== 'scanning') return;

    const id = 'qr-vid-' + scanKey;
    setCamError('');
    let cancelled = false;
    let qr = null;

    const alLeer = (text) => {
      if (cancelled || !qr) return;
      qr.stop().catch(() => {}).finally(() => {
        qrRef.current = null;
        setForm(f => ({ ...f, imei: text.trim() }));
        setPhase('confirm');
      });
    };

    (async () => {
      try {
        qr = await iniciarLector(id, { fps: 12, qrbox: { width: 240, height: 80 } }, alLeer);
        if (cancelled) { qr.stop().catch(() => {}); return; }
        qrRef.current = qr;
      } catch {
        if (!cancelled) setCamError('Sin acceso a cámara. Usa ingreso manual.');
      }
    })();

    return () => {
      cancelled = true;
      if (qrRef.current) { qrRef.current.stop().catch(() => {}); qrRef.current = null; }
    };
  }, [phase, scanKey]);

  const reiniciar = () => {
    setScanKey(k => k + 1);
    setForm(f => ({ ...f, imei: '', nombreDispositivo: '' }));
    setPhase('scanning');
  };

  const guardar = async () => {
    const imei = form.imei?.trim();
    if (!imei) { alert('IMEI requerido'); return; }
    const { tipo, empresa, fecha, nombreDispositivo } = form;
    const base = { imei, empresa, fecha, nombreDispositivo: nombreDispositivo.trim() };
    if (tipo === 'Nuevo') {
      const id = await nextEquipoId('equipos_nuevos', empresa, equiposNuevos, 'N', empresas);
      setEquiposNuevos(prev => [...prev, { id, ...base, asignado: false }]);
    } else if (tipo === 'Retirado') {
      const id = await nextEquipoId('equipos_retirados', empresa, equiposRetirados, 'R', empresas);
      setEquiposRetirados(prev => [...prev, { id, ...base, cliente: '' }]);
    } else {
      const id = await nextEquipoId('equipos_malos', empresa, equiposMalos, 'M', empresas);
      setEquiposMalos(prev => [...prev, { id, ...base, asignado: false, nombreCliente: '' }]);
    }
    setPhase('saved');
    setTimeout(reiniciar, 1800);
  };

  return (
    <div className="page-container">
      <div className="page-content">
        <div className="page-card">
          <div className="page-header">
            <div className="page-header-left">
              <img src="/logo_solo.svg" alt="Logo" className="page-logo" />
              <h2 className="page-title">Escáner GPS</h2>
            </div>
            <button onClick={() => setCurrentView(returnView)} className="btn btn-secondary">
              <HomeIcon size={18} /> {returnView === 'home' ? 'Inicio' : 'Volver'}
            </button>
          </div>

          {phase === 'scanning' && (
            <div>
              <p className="escaner-gps-1">
                Apunta la cámara al código de barras del IMEI
              </p>

              <div className="scanner-box">
                <div className="escaner-gps-2" id={'qr-vid-' + scanKey} />
              </div>

              {camError && (
                <div className="escaner-gps-3">
                  <AlertCircle size={14} color="#dc2626" />
                  <span className="escaner-gps-4">{camError}</span>
                </div>
              )}

              <div className="escaner-gps-5">
                <label style={lbl}>O ingresa el IMEI manualmente</label>
                <div className="escaner-gps-6">
                  <input className="form-input" value={form.imei} type="tel" inputMode="numeric"
                    onChange={e => setForm(f => ({ ...f, imei: e.target.value }))}
                    placeholder="IMEI del equipo..." />
                  <button className="btn btn-primary"
                    onClick={() => { if (form.imei.trim()) setPhase('confirm'); }}>
                    OK
                  </button>
                </div>
              </div>
            </div>
          )}

          {phase === 'confirm' && (
            <div className="escaner-gps-7">
              <div className="escaner-gps-8">
                <p className="escaner-gps-9">IMEI detectado</p>
                <p className="escaner-gps-10">{form.imei}</p>
                <input className="form-input escaner-gps-11" value={form.imei}
                  onChange={e => setForm(f => ({ ...f, imei: e.target.value }))} />
              </div>

              <div className="escaner-gps-12">
                <div>
                  <label style={lbl}>Nombre del dispositivo GPS</label>
                  <input className="form-input" value={form.nombreDispositivo}
                    onChange={e => setForm(f => ({ ...f, nombreDispositivo: e.target.value }))}
                    placeholder="Ej: Teltonika FMB920..." />
                </div>

                <div>
                  <label style={lbl}>Tipo de equipo</label>
                  <div className="escaner-gps-13">
                    {['Nuevo', 'Retirado', 'Malo'].map(t => {
                      const c = TIPO_COLOR[t];
                      const active = form.tipo === t;
                      return (
                        <button key={t} className={`tipo-btn${active ? ' active' : ''}`} onClick={() => setForm(f => ({ ...f, tipo: t }))} style={{
                          padding: '10px 4px', borderRadius: 10,
                          border: `2px solid ${active ? c.border : '#e5e7eb'}`,
                          background: active ? c.bg : undefined,
                          color: active ? c.text : '#6b7280',
                          cursor: 'pointer', fontFamily: 'Quantico', fontSize: 'var(--fs-sm)',
                          fontWeight: 'bold', textTransform: 'uppercase', transition: 'all 0.15s',
                        }}>{t}</button>
                      );
                    })}
                  </div>
                </div>

                <div className="escaner-gps-14">
                  <div>
                    <label style={lbl}>Empresa</label>
                    <select className="form-select" value={form.empresa} onChange={e => setForm(f => ({ ...f, empresa: e.target.value }))}>
                      {(empresas || ['Entel', 'UGPS']).map(e => <option key={e}>{e}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={lbl}>Fecha</label>
                    <input type="date" className="form-input" value={form.fecha} onChange={e => setForm(f => ({ ...f, fecha: e.target.value }))} />
                  </div>
                </div>
              </div>

              <div className="escaner-gps-15">
                <button className="btn btn-secondary" onClick={reiniciar}>
                  <RefreshCw size={14} /> Volver a escanear
                </button>
                <button className="btn btn-success" onClick={guardar}>
                  <Check size={14} /> Guardar equipo
                </button>
              </div>
            </div>
          )}

          {phase === 'saved' && (
            <div className="escaner-gps-16">
              <div className="escaner-gps-17">
                <Check size={36} color="#16a34a" strokeWidth={3} />
              </div>
              <p className="escaner-gps-18">
                {form.tipo} guardado
              </p>
              <p className="escaner-gps-19">
                {form.imei} — {form.empresa}
              </p>
              <p className="escaner-gps-20">
                Preparando siguiente escaneo...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EscanerGPS;
