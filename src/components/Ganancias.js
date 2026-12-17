import React, { useEffect, useMemo, useState } from 'react';
import { Home, Plus, Trash2, X, Check } from 'lucide-react';
import { supabase, loadTable, syncTable, deleteFromTable } from '../lib/supabase';
import { aplicarEvento } from '../lib/sync';
import { preciosDe } from '../utils/pricing';
import { formatFecha } from '../utils/dateUtils';

const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const CATEGORIAS = ['Combustible', 'Peajes / TAG', 'Estacionamiento', 'Materiales', 'Herramientas', 'Alimentación', 'Celular / Internet', 'Otros'];
const mesDe = (iso) => { const [a, m] = (iso || '').split('-'); return a && m ? `${MESES[+m - 1]} ${a}` : ''; };
const ordenMes = (label) => { const [m, a] = (label || '').split(' '); return (+a || 0) * 12 + MESES.indexOf(m); };
const pesos = (n) => `$${Math.round(n || 0).toLocaleString('es-CL')}`;
const hoy = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

// Ingreso neto de un trabajo: valor del servicio + km × valor km de su empresa.
// Es el mismo "subtotal" del Dashboard (lo que recibes, sin IVA ni retención).
const ingresoDe = (t, preciosEmpresas) =>
  (parseFloat(t.valorPesos) || 0) + (parseFloat(t.km) || 0) * preciosDe(t.empresa, preciosEmpresas).valorKm;

// Panel de ganancia real: ingresos (trabajos) menos gastos registrados.
const Ganancias = ({ setCurrentView, trabajos, empresas, preciosEmpresas, mesSeleccionado, setMesSeleccionado }) => {
  const [gastos, setGastos] = useState([]);
  const [form, setForm] = useState(null);

  useEffect(() => { loadTable('gastos').then(setGastos); }, []);
  useEffect(() => {
    const ch = supabase.channel('gastos_live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'gastos' }, (p) => setGastos(prev => aplicarEvento(prev, p)))
      .subscribe();
    return () => supabase.removeChannel(ch);
  }, []);

  // Resumen por mes (todos los meses con trabajos o gastos).
  const porMes = useMemo(() => {
    const m = {};
    const de = (mes) => (m[mes] ||= { mes, ingresos: 0, gastos: 0, porEmpresa: {}, porCategoria: {} });
    const emp = (r, e) => (r.porEmpresa[e] ||= { ingresos: 0, gastos: 0 });
    (trabajos || []).forEach(t => { if (!t.mes) return; const r = de(t.mes); const v = ingresoDe(t, preciosEmpresas); r.ingresos += v; emp(r, t.empresa).ingresos += v; });
    gastos.forEach(g => {
      const r = de(g.mes); const v = Number(g.monto) || 0;
      r.gastos += v; emp(r, g.empresa || 'General').gastos += v;
      r.porCategoria[g.categoria] = (r.porCategoria[g.categoria] || 0) + v;
    });
    return m;
  }, [trabajos, gastos, preciosEmpresas]);

  const r = porMes[mesSeleccionado] || { ingresos: 0, gastos: 0, porEmpresa: {}, porCategoria: {} };
  const ganancia = r.ingresos - r.gastos;
  const margen = r.ingresos ? Math.round((ganancia / r.ingresos) * 100) : 0;
  const meses = Object.keys(porMes).concat(mesSeleccionado).filter((x, i, a) => x && a.indexOf(x) === i).sort((a, b) => ordenMes(b) - ordenMes(a));
  const ultimos = meses.slice(0, 6);
  const maxCat = Math.max(1, ...Object.values(r.porCategoria));
  const gastosMes = gastos.filter(g => g.mes === mesSeleccionado).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));

  const guardar = async () => {
    const monto = Math.round(Number(String(form.monto).replace(/\D/g, '')));
    if (!monto || !form.fecha) { alert('Ingresa la fecha y el monto.'); return; }
    const item = { ...form, monto, mes: mesDe(form.fecha), id: `GA${Date.now()}`, empresa: form.empresa === 'General' ? '' : form.empresa };
    setGastos(p => [...p, item]);
    if (await syncTable('gastos', [item])) { setGastos(p => p.filter(g => g.id !== item.id)); alert('No se pudo guardar. Revisa tu conexión.'); return; }
    setForm(null);
    if (item.mes !== mesSeleccionado) setMesSeleccionado(item.mes);
  };
  const eliminar = async (g) => {
    if (!window.confirm(`¿Eliminar el gasto de ${pesos(g.monto)}?`)) return;
    if (await deleteFromTable('gastos', g.id)) { alert('No se pudo eliminar.'); return; }
    setGastos(p => p.filter(x => x.id !== g.id));
  };

  const kpi = (label, valor, color) => (
    <div className="form-container" style={{ margin: 0, padding: '10px 12px', textAlign: 'center' }}>
      <div style={{ fontFamily: 'Quantico', fontSize: '0.65em', textTransform: 'uppercase', color: 'var(--muted)' }}>{label}</div>
      <div style={{ fontFamily: 'Russo One', fontSize: '1.15em', color }}>{valor}</div>
    </div>
  );
  const fila = { display: 'flex', justifyContent: 'space-between', gap: 8, fontFamily: 'Quantico', fontSize: '0.75em', padding: '5px 0', borderBottom: '1px solid rgba(156,163,175,0.2)' };

  return (
    <div className="page-container">
      <div className="page-content">
        <div className="page-card">
          <div className="page-header">
            <div className="page-header-left">
              <img src="/logo_solo.svg" alt="Logo" className="page-logo" />
              <h2 className="page-title">Ganancia Real</h2>
            </div>
            <button onClick={() => setCurrentView('home')} className="btn btn-secondary"><Home size={20} /> Inicio</button>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'end', marginBottom: 12, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 160 }}>
              <label className="filter-label">Mes</label>
              <select className="form-select" value={mesSeleccionado} onChange={e => setMesSeleccionado(e.target.value)}>
                {meses.map(m => <option key={m}>{m}</option>)}
              </select>
            </div>
            {!form && <button className="btn btn-primary" onClick={() => setForm({ fecha: hoy(), categoria: CATEGORIAS[0], monto: '', empresa: 'General', detalle: '' })}><Plus size={16} /> Agregar gasto</button>}
          </div>

          {form && (
            <div className="form-container blue">
              <div className="form-title">Nuevo gasto</div>
              <div className="form-grid">
                <div><label className="filter-label">Fecha</label><input type="date" className="form-input" value={form.fecha} onChange={e => setForm(f => ({ ...f, fecha: e.target.value }))} /></div>
                <div><label className="filter-label">Monto ($)</label><input inputMode="numeric" className="form-input" value={form.monto} placeholder="Ej: 25000" onChange={e => setForm(f => ({ ...f, monto: e.target.value }))} /></div>
                <div><label className="filter-label">Categoría</label>
                  <select className="form-select" value={form.categoria} onChange={e => setForm(f => ({ ...f, categoria: e.target.value }))}>{CATEGORIAS.map(c => <option key={c}>{c}</option>)}</select></div>
                <div><label className="filter-label">Empresa</label>
                  <select className="form-select" value={form.empresa} onChange={e => setForm(f => ({ ...f, empresa: e.target.value }))}>
                    <option>General</option>{empresas.map(e => <option key={e}>{e}</option>)}</select></div>
              </div>
              <label className="filter-label">Detalle (opcional)</label>
              <input className="form-input" value={form.detalle} onChange={e => setForm(f => ({ ...f, detalle: e.target.value }))} placeholder="Ej: bencina visita Pudahuel" />
              <div className="form-actions">
                <button className="btn btn-secondary" onClick={() => setForm(null)}><X size={14} /> Cancelar</button>
                <button className="btn btn-success" onClick={guardar}><Check size={14} /> Guardar</button>
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8, marginBottom: 12 }}>
            {kpi('Ingresos netos', pesos(r.ingresos), '#3b82f6')}
            {kpi('Gastos', pesos(r.gastos), '#dc2626')}
            {kpi('Ganancia real', pesos(ganancia), ganancia >= 0 ? '#16a34a' : '#dc2626')}
            {kpi('Margen', `${margen}%`, ganancia >= 0 ? '#16a34a' : '#dc2626')}
          </div>
          <p style={{ fontFamily: 'Quantico', fontSize: '0.6em', color: 'var(--muted)', textTransform: 'uppercase', margin: '0 0 12px' }}>
            Ingresos netos = valor de los trabajos + km (sin IVA ni retención), igual que el subtotal del Dashboard.
          </p>

          <div className="form-container" style={{ padding: '10px 14px' }}>
            <div className="form-title">Por empresa</div>
            {Object.entries(r.porEmpresa).length === 0 && <div style={fila}>Sin datos</div>}
            {Object.entries(r.porEmpresa).map(([e, v]) => (
              <div key={e} style={fila}>
                <b>{e}</b>
                <span>{pesos(v.ingresos)} − {pesos(v.gastos)} = <b style={{ color: v.ingresos - v.gastos >= 0 ? '#16a34a' : '#dc2626' }}>{pesos(v.ingresos - v.gastos)}</b></span>
              </div>
            ))}
          </div>

          {Object.keys(r.porCategoria).length > 0 && (
            <div className="form-container" style={{ padding: '10px 14px' }}>
              <div className="form-title">Gastos por categoría</div>
              {Object.entries(r.porCategoria).sort((a, b) => b[1] - a[1]).map(([c, v]) => (
                <div key={c} style={{ fontFamily: 'Quantico', fontSize: '0.72em', margin: '6px 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{c}</span><b>{pesos(v)}</b></div>
                  <div style={{ height: 6, borderRadius: 3, background: 'rgba(156,163,175,0.25)' }}>
                    <div style={{ width: `${(v / maxCat) * 100}%`, height: '100%', borderRadius: 3, background: '#dc2626' }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="form-container" style={{ padding: '10px 14px' }}>
            <div className="form-title">Últimos meses</div>
            {ultimos.map(m => { const x = porMes[m] || { ingresos: 0, gastos: 0 }; const g = x.ingresos - x.gastos; return (
              <div key={m} style={{ ...fila, fontWeight: m === mesSeleccionado ? 'bold' : 'normal' }}>
                <span>{m}</span><span>{pesos(x.ingresos)} − {pesos(x.gastos)} = <b style={{ color: g >= 0 ? '#16a34a' : '#dc2626' }}>{pesos(g)}</b></span>
              </div>); })}
          </div>

          <div className="form-container" style={{ padding: '10px 14px' }}>
            <div className="form-title">Gastos de {mesSeleccionado}</div>
            {gastosMes.length === 0 && <div style={fila}>Sin gastos registrados</div>}
            {gastosMes.map(g => (
              <div key={g.id} style={{ ...fila, alignItems: 'center' }}>
                <span>{formatFecha(g.fecha)} · {g.categoria}{g.empresa ? ` · ${g.empresa}` : ''}{g.detalle ? ` · ${g.detalle}` : ''}</span>
                <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><b>{pesos(g.monto)}</b>
                  <button className="action-btn delete" title="Eliminar" onClick={() => eliminar(g)}><Trash2 size={15} /></button></span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Ganancias;
