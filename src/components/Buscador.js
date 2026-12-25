import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Briefcase, Users, Archive, ClipboardList, CalendarDays, Car, ChevronRight } from 'lucide-react';
import { loadTable } from '../lib/supabase';
import { formatFecha } from '../utils/dateUtils';
import { empresasDe } from '../utils/clientes';

// Texto comparable: sin tildes ni mayúsculas.
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const compacto = (s) => norm(s).replace(/[^a-z0-9]/g, '');

// Todo el texto corto de un registro (se ignoran firmas/fotos y textos largos).
const texto = (obj, prof = 0) => {
  if (obj == null || prof > 3) return '';
  if (typeof obj === 'string') return obj.length > 160 ? '' : obj;
  if (typeof obj === 'number') return String(obj);
  if (Array.isArray(obj)) return obj.map(o => texto(o, prof + 1)).join(' ');
  if (typeof obj === 'object') return Object.values(obj).map(o => texto(o, prof + 1)).join(' ');
  return '';
};

const coincide = (item, palabras, qCompacto) => {
  const t = norm(texto(item));
  if (palabras.every(p => t.includes(p))) return true;
  return qCompacto.length >= 4 && t.replace(/[^a-z0-9]/g, '').includes(qCompacto);
};

const MAX = 25;

// Buscador general: una patente, cliente, IMEI, ID o teléfono en todas las secciones.
export default function Buscador({ trabajos, clientes, equiposNuevos, equiposRetirados, equiposMalos, materiales,
  setCurrentView, setEmpresaSeleccionada, setMesSeleccionado, abrirHistorial }) {
  const [q, setQ] = useState(() => sessionStorage.getItem('buscador_q') || '');
  const [ots, setOts] = useState([]);
  const [agenda, setAgenda] = useState([]);
  const input = useRef(null);
  useEffect(() => { loadTable('ordenes_trabajo').then(setOts); loadTable('agenda').then(setAgenda); input.current?.focus(); }, []);
  useEffect(() => { sessionStorage.setItem('buscador_q', q); }, [q]);

  const ir = (vista, empresa, mes) => {
    if (empresa) setEmpresaSeleccionada(empresa);
    if (mes) setMesSeleccionado(mes);
    setCurrentView(vista);
    window.scrollTo(0, 0);
  };

  const resultados = useMemo(() => {
    const limpio = q.trim();
    if (limpio.length < 2) return null;
    const palabras = norm(limpio).split(/\s+/).filter(Boolean);
    const qc = compacto(limpio);
    const f = (lista) => (lista || []).filter(x => coincide(x, palabras, qc));
    const porFecha = (a, b) => String(b.fecha || '').localeCompare(String(a.fecha || ''));
    return [
      { id: 'trabajos', titulo: 'Trabajos', Icon: Briefcase, items: f(trabajos).sort(porFecha).map(t => ({
        key: t.id, linea1: `${t.id} · ${t.nombreCliente || 'Sin cliente'}`,
        linea2: [t.servicio, t.ppuIn || t.ppuOut, t.fecha && formatFecha(t.fecha), t.empresa, t.mes].filter(Boolean).join(' · '),
        accion: () => ir('trabajos', t.empresa, t.mes) })) },
      { id: 'clientes', titulo: 'Clientes', Icon: Users, items: f(clientes).map(c => ({
        key: c.id, linea1: c.nombreCliente, linea2: [c.id, empresasDe(c).join(', '), c.telefono1, c.rut].filter(Boolean).join(' · '),
        accion: () => ir('clientes', c.empresa) })) },
      { id: 'agenda', titulo: 'Agenda', Icon: CalendarDays, items: f(agenda).sort(porFecha).map(v => ({
        key: v.id, linea1: `${v.fecha ? formatFecha(v.fecha) : ''} · ${v.cliente || ''}`,
        linea2: [v.hora, v.empresa, v.direccion, v.estado === 'realizada' ? '✓ realizada' : 'pendiente'].filter(Boolean).join(' · '),
        accion: () => ir('agenda') })) },
      { id: 'ot', titulo: 'Órdenes de Trabajo', Icon: ClipboardList, items: f(ots).sort(porFecha).map(o => ({
        key: o.id, linea1: `OT N° ${o.numero} · ${o.nombreCliente || o.cliente || ''}`,
        linea2: [o.ppu, o.fecha && formatFecha(o.fecha), o.empresa, o.tipoServicio].filter(Boolean).join(' · '),
        accion: () => ir('ordenes', o.empresa) })) },
      { id: 'equipos', titulo: 'Inventario', Icon: Archive, items: [
        ...f(equiposNuevos).map(e => ({ ...e, _t: 'GPS nuevo' })),
        ...f(equiposRetirados).map(e => ({ ...e, _t: 'GPS retirado' })),
        ...f(equiposMalos).map(e => ({ ...e, _t: 'GPS malo' })),
        ...f(materiales).map(e => ({ ...e, _t: 'Material' })),
      ].map(e => ({
        key: e._t + e.id, linea1: `${e._t} · ${e.imei || e.nombre || e.descripcion || e.id}`,
        linea2: [e.id, e.empresa, e.nombreCliente || e.cliente, e.estado].filter(Boolean).join(' · '),
        accion: () => ir('materiales', e.empresa) })) },
    ].filter(g => g.items.length);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, trabajos, clientes, agenda, ots, equiposNuevos, equiposRetirados, equiposMalos, materiales]);

  const pareceVehiculo = /^[a-z0-9-\s.]{4,20}$/i.test(q.trim()) && /\d/.test(q) && compacto(q).length >= 4;
  const total = resultados ? resultados.reduce((n, g) => n + g.items.length, 0) : 0;

  return (
    <div className="page-container">
      <div className="page-content">
        <div className="page-card">
          <div className="page-header">
            <div className="page-header-left">
              <img src="/logo_solo.svg" alt="Logo" className="page-logo" />
              <h2 className="page-title">Buscar</h2>
            </div>
          </div>

          <div className="search-container buscador-campo">
            <Search className="search-icon" size={18} />
            <input ref={input} type="search" className="search-input" value={q} onChange={e => setQ(e.target.value)}
              placeholder="Patente, cliente, IMEI, ID, teléfono, OT..." />
          </div>

          {pareceVehiculo && (
            <button className="buscador-item buscador-historial" onClick={() => abrirHistorial(q.trim())}>
              <Car size={16} />
              <span><b>Ver historial de {q.trim().toUpperCase()}</b><small>Todo lo hecho a esta patente o IMEI</small></span>
              <ChevronRight size={16} />
            </button>
          )}

          {!resultados && <p className="buscador-ayuda">Escribe al menos 2 letras. Busca en trabajos, clientes, agenda, OT e inventario de todas las empresas.</p>}
          {resultados && total === 0 && <p className="buscador-ayuda">Sin resultados para “{q}”.</p>}

          {resultados && resultados.map(({ id, titulo, Icon, items }) => (
            <div key={id} className="buscador-grupo">
              <div className="buscador-titulo"><Icon size={14} /> {titulo} <span>{items.length}</span></div>
              {items.slice(0, MAX).map(it => (
                <button key={it.key} className="buscador-item" onClick={it.accion}>
                  <span><b>{it.linea1}</b><small>{it.linea2}</small></span>
                  <ChevronRight size={16} />
                </button>
              ))}
              {items.length > MAX && <div className="buscador-mas">y {items.length - MAX} más · escribe algo más específico</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
