import React, { useEffect, useMemo, useState } from 'react';
import { Search, Car } from 'lucide-react';
import { loadTable } from '../lib/supabase';
import { formatFecha } from '../utils/dateUtils';

// Patente "limpia" para comparar: sin espacios, guiones ni puntos (ej. "AB-CD 12" -> "ABCD12").
const limpiar = (s) => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// Historial por patente: junta en una línea de tiempo todo lo hecho a un
// vehículo (trabajos, OT y GPS) en todas las empresas. También busca por IMEI.
const HistorialPatente = ({ setCurrentView, trabajos, equiposRetirados, equiposMalos, patenteInicial = '' }) => {
  const [q, setQ] = useState(patenteInicial);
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
          </div>

          <div className="historial-patente-1">
            <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#9ca3af' }} />
            <input className="form-input historial-patente-3" autoFocus
              value={q} onChange={e => setQ(e.target.value)} placeholder="Patente o IMEI (mín. 3 caracteres)" />
          </div>

          {clave.length >= 3 && patentes.length > 1 && (
            <div className="historial-patente-4">
              {patentes.map(p => (
                <button key={p} className="btn btn-secondary historial-patente-5" onClick={() => setQ(p)}>{p}</button>
              ))}
            </div>
          )}

          {clave.length >= 3 && (
            <div className="historial-patente-6">
              {resultados.length} registro(s){patentes.length === 1 && ` · Patente ${patentes[0]}`}{gpsActual && ` · GPS actual: ${gpsActual}`}
            </div>
          )}

          {clave.length >= 3 && resultados.length === 0 && (
            <p className="historial-patente-7">Sin registros para "{q.toUpperCase()}"</p>
          )}

          <div className="historial-patente-8">
            {resultados.map((r, i) => (
              <div key={i} className="form-container historial-patente-9">
                <div className="historial-patente-10">
                  <span><Car size={14} style={{ verticalAlign: '-2px' }} /> {r.tipo}</span>
                  <span className="historial-patente-12">{r.fecha ? formatFecha(r.fecha) : 'Sin fecha'} · {r.empresa}</span>
                </div>
                <div className="historial-patente-13">
                  {r.cliente && <div><b>Cliente:</b> {r.cliente}</div>}
                  {r.patentes.length > 0 && <div><b>Patente:</b> {r.patentes.join(' → ')}</div>}
                  {r.detalle && <div className="historial-patente-12">{r.detalle}</div>}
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
