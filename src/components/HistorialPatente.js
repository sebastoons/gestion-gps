import React, { useEffect, useMemo, useState } from 'react';
import { Home, Search, Car } from 'lucide-react';
import { loadTable } from '../lib/supabase';
import { formatFecha } from '../utils/dateUtils';

// Patente "limpia" para comparar: sin espacios, guiones ni puntos (ej. "AB-CD 12" -> "ABCD12").
const limpiar = (s) => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// Historial por patente: junta en una línea de tiempo todo lo hecho a un
// vehículo (trabajos, OT y GPS) en todas las empresas. También busca por IMEI.
const HistorialPatente = ({ setCurrentView, trabajos, equiposRetirados, equiposMalos }) => {
  const [q, setQ] = useState('');
  const [ots, setOts] = useState([]);
  useEffect(() => { loadTable('ordenes_trabajo').then(setOts); }, []);

  // Todos los eventos con la(s) patente(s) e IMEI(s) involucrados.
  const eventos = useMemo(() => {
    const ev = [];
    (trabajos || []).forEach(t => ev.push({
      fecha: t.fecha, tipo: t.servicio || 'Trabajo', empresa: t.empresa, cliente: t.nombreCliente,
      patentes: [t.ppuIn, t.ppuOut], imeis: [t.imeiIn, t.imeiOut],
      detalle: [t.imeiIn && `GPS instalado ${t.imeiIn}`, t.imeiOut && `GPS retirado ${t.imeiOut}`,
        (t.accesorios || []).length && `Accesorios: ${t.accesorios.join(', ')}`, t.id && `ID ${t.id}`].filter(Boolean).join(' · '),
    }));
    (ots || []).forEach(o => ev.push({
      fecha: o.fecha, tipo: `OT N° ${o.numero}`, empresa: o.empresa, cliente: o.nombreCliente || o.cliente,
      patentes: [o.ppu], imeis: [],
      detalle: [o.tipoServicio, [o.marca, o.modelo, o.anio].filter(Boolean).join(' '), o.cliente && `Recibió: ${o.cliente}`].filter(Boolean).join(' · '),
    }));
    (equiposRetirados || []).forEach(e => ev.push({
      fecha: e.fecha, tipo: 'GPS retirado (inventario)', empresa: e.empresa, cliente: e.cliente,
      patentes: [], imeis: [e.imei], detalle: e.imei && `IMEI ${e.imei}`,
    }));
    (equiposMalos || []).forEach(e => ev.push({
      fecha: e.fecha, tipo: 'GPS malo (inventario)', empresa: e.empresa, cliente: e.nombreCliente,
      patentes: [], imeis: [e.imei], detalle: e.imei && `IMEI ${e.imei}`,
    }));
    return ev.map(e => ({ ...e, patentes: e.patentes.map(limpiar).filter(Boolean), imeis: e.imeis.map(limpiar).filter(Boolean) }));
  }, [trabajos, ots, equiposRetirados, equiposMalos]);

  const clave = limpiar(q);
  const resultados = useMemo(() => {
    if (clave.length < 3) return [];
    return eventos
      .filter(e => e.patentes.some(p => p.includes(clave)) || e.imeis.some(i => i.includes(clave)))
      .sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  }, [eventos, clave]);

  // Patentes distintas que coinciden (para saber si la búsqueda es exacta).
  const patentes = [...new Set(resultados.flatMap(r => r.patentes.filter(p => p.includes(clave))))];
  // GPS actual: el último instalado en esta patente (sólo si la búsqueda apunta a una sola patente).
  const gpsActual = patentes.length === 1
    ? (trabajos || []).filter(t => limpiar(t.ppuIn) === patentes[0] && t.imeiIn).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''))[0]?.imeiIn
    : null;

  return (
    <div className="page-container">
      <div className="page-content">
        <div className="page-card">
          <div className="page-header">
            <div className="page-header-left">
              <img src="/logo_solo.svg" alt="Logo" className="page-logo" />
              <h2 className="page-title">Historial por Patente</h2>
            </div>
            <button onClick={() => setCurrentView('home')} className="btn btn-secondary"><Home size={20} /> Inicio</button>
          </div>

          <div style={{ position: 'relative', marginBottom: 14 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#9ca3af' }} />
            <input className="form-input" style={{ paddingLeft: 36, textTransform: 'uppercase' }} autoFocus
              value={q} onChange={e => setQ(e.target.value)} placeholder="Patente o IMEI (mín. 3 caracteres)" />
          </div>

          {clave.length >= 3 && patentes.length > 1 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {patentes.map(p => (
                <button key={p} className="btn btn-secondary" style={{ fontSize: '0.7em', padding: '4px 10px' }} onClick={() => setQ(p)}>{p}</button>
              ))}
            </div>
          )}

          {clave.length >= 3 && (
            <div style={{ fontFamily: 'Quantico', fontSize: '0.7em', textTransform: 'uppercase', marginBottom: 10, color: 'var(--muted)' }}>
              {resultados.length} registro(s){patentes.length === 1 && ` · Patente ${patentes[0]}`}{gpsActual && ` · GPS actual: ${gpsActual}`}
            </div>
          )}

          {clave.length >= 3 && resultados.length === 0 && (
            <p style={{ fontFamily: 'Quantico', fontSize: '0.8em', textAlign: 'center', color: 'var(--muted)' }}>Sin registros para "{q.toUpperCase()}"</p>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {resultados.map((r, i) => (
              <div key={i} className="form-container" style={{ margin: 0, padding: '10px 14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', fontFamily: 'Changa', fontWeight: 'bold', fontSize: '0.85em', textTransform: 'uppercase' }}>
                  <span><Car size={14} style={{ verticalAlign: '-2px' }} /> {r.tipo}</span>
                  <span style={{ color: 'var(--muted)' }}>{r.fecha ? formatFecha(r.fecha) : 'Sin fecha'} · {r.empresa}</span>
                </div>
                <div style={{ fontFamily: 'Quantico', fontSize: '0.75em', marginTop: 4 }}>
                  {r.cliente && <div><b>Cliente:</b> {r.cliente}</div>}
                  {r.patentes.length > 0 && <div><b>Patente:</b> {r.patentes.join(' → ')}</div>}
                  {r.detalle && <div style={{ color: 'var(--muted)' }}>{r.detalle}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HistorialPatente;
