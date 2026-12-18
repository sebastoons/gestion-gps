import React, { useEffect, useMemo, useState } from 'react';
import { ClipboardPaste, ChevronLeft, ChevronRight, CalendarPlus, MapPin, Phone, Check, Edit2, Trash2, X } from 'lucide-react';
import { supabase, loadTable, syncTable, deleteFromTable, agregarOActualizarCliente } from '../lib/supabase';
import { aplicarEvento } from '../lib/sync';
import { leerCoordinacion, enlaceGoogleCalendar, empresaDeCoordinacion } from '../utils/coordinacion';
import AvisoCopiado from './AvisoCopiado';
import { calendarConfigurado, prepararGoogle, guardarEnGoogle } from '../lib/googleCalendar';

const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DIAS = ['L','M','M','J','V','S','D'];
const hoyISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const fechaLarga = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });
const VACIO = { cliente: '', compania: '', fecha: '', hora: '', franja: '', direccion: '', comuna: '', region: '', contactoNombre: '', contactoTelefono: '',
  tecnico: '', coordinador: '', servicio: '', vehiculosTexto: '', observaciones: '', idExterno: '' };
// Vehículos como texto editable: una línea por vehículo, "PATENTE - descripción".
const aTexto = (vs) => (vs || []).map(v => [v.patente, v.vehiculo].filter(Boolean).join(' - ')).join('\n');
const aLista = (t) => (t || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
  const [patente, ...resto] = l.split(/\s+-\s+/);
  return { patente: patente.toUpperCase().replace(/[^A-Z0-9]/g, ''), vehiculo: resto.join(' - '), trabajo: '' };
});

// Agenda de instalaciones: se pega el texto de la coordinación, la app lee los
// datos, se revisan y se guardan. Cada visita completa la ficha del cliente.
const Agenda = ({ setCurrentView, empresas, empresaSeleccionada, clientes, setClientes }) => {
  const [visitas, setVisitas] = useState([]);
  const [modo, setModo] = useState(null); // null | 'pegar' | 'form'
  const [empresa, setEmpresa] = useState(empresaSeleccionada);
  const [texto, setTexto] = useState('');
  const [form, setForm] = useState(VACIO);
  const [editId, setEditId] = useState(null);
  const [mes, setMes] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [dia, setDia] = useState(null);
  const [verRealizadas, setVerRealizadas] = useState(false);

  useEffect(() => { loadTable('agenda').then(setVisitas); prepararGoogle(); }, []);
  const [subiendoGcal, setSubiendoGcal] = useState(null);

  // Crea (o actualiza) el evento directo en Google Calendar y guarda su id en
  // la visita, para no duplicarlo si se vuelve a tocar el botón.
  const aGoogle = async (v) => {
    setSubiendoGcal(v.id);
    try {
      const googleEventId = await guardarEnGoogle(v);
      const item = { ...v, googleEventId, enGoogle: true };
      setVisitas(p => p.map(x => x.id === v.id ? item : x));
      await syncTable('agenda', [item]);
    } catch (e) {
      alert(`No se pudo agregar a Google Calendar: ${e.message}`);
    } finally { setSubiendoGcal(null); }
  };
  useEffect(() => {
    const ch = supabase.channel('agenda_live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'agenda' }, (p) => setVisitas(prev => aplicarEvento(prev, p)))
      .subscribe();
    return () => supabase.removeChannel(ch);
  }, []);

  const leer = (t = texto) => {
    const r = leerCoordinacion(t);
    setForm({ ...VACIO, ...r, vehiculosTexto: aTexto(r.vehiculos) });
    setEditId(null);
    setModo('form');
  };

  const guardar = async () => {
    if (!form.cliente.trim() || !form.fecha) { alert('Faltan el cliente o la fecha.'); return; }
    const { vehiculosTexto, ...datos } = form;
    const prev = visitas.find(v => v.id === editId);
    const item = { ...(prev || {}), ...datos, empresa, vehiculos: aLista(vehiculosTexto),
      id: editId || `AG${Date.now()}`, estado: prev?.estado || 'pendiente', creado: prev?.creado || new Date().toISOString() };
    setVisitas(p => [...p.filter(v => v.id !== item.id), item]);
    if (await syncTable('agenda', [item])) { alert('No se pudo guardar. Revisa tu conexión.'); return; }
    // Completa la ficha del cliente (sólo campos vacíos, nunca pisa datos).
    await agregarOActualizarCliente({ nombreCliente: item.cliente, empresa, nombreContacto1: item.contactoNombre,
      telefono1: item.contactoTelefono, direccion: item.direccion, comuna: item.comuna, ciudad: item.comuna, region: item.region,
      tipoVehiculo: item.vehiculos.map(v => v.vehiculo).filter(Boolean).join(', ') }, clientes, setClientes);
    setModo(null); setTexto(''); setForm(VACIO); setEditId(null);
    setDia(item.fecha); setMes(new Date(+item.fecha.slice(0, 4), +item.fecha.slice(5, 7) - 1, 1));
  };

  const editar = (v) => { setEmpresa(v.empresa); setForm({ ...VACIO, ...v, vehiculosTexto: aTexto(v.vehiculos) }); setEditId(v.id); setModo('form'); };
  const alternarRealizada = async (v) => {
    const item = { ...v, estado: v.estado === 'realizada' ? 'pendiente' : 'realizada' };
    setVisitas(p => p.map(x => x.id === v.id ? item : x));
    await syncTable('agenda', [item]);
  };
  const eliminar = async (v) => {
    if (!window.confirm(`¿Eliminar la visita de ${v.cliente}?`)) return;
    if (await deleteFromTable('agenda', v.id)) { alert('No se pudo eliminar.'); return; }
    setVisitas(p => p.filter(x => x.id !== v.id));
  };

  // Calendario del mes
  const porDia = useMemo(() => visitas.reduce((m, v) => { (m[v.fecha] ||= []).push(v); return m; }, {}), [visitas]);
  const celdas = useMemo(() => {
    const inicio = (mes.getDay() + 6) % 7; // lunes primero
    const total = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
    return [...Array(inicio).fill(null), ...Array.from({ length: total }, (_, i) =>
      `${mes.getFullYear()}-${String(mes.getMonth() + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`)];
  }, [mes]);

  const hoy = hoyISO();
  const lista = visitas
    .filter(v => dia ? v.fecha === dia : (v.fecha >= hoy && (verRealizadas || v.estado !== 'realizada')))
    .sort((a, b) => (a.fecha + (a.hora || '99')).localeCompare(b.fecha + (b.hora || '99')));
  const grupos = lista.reduce((g, v) => { (g[v.fecha] ||= []).push(v); return g; }, {});

  const campo = (k, label, props = {}) => (
    <div><label className="filter-label">{label}</label>
      <input className="form-input" value={form[k] || ''} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} {...props} /></div>
  );
  const chip = { fontSize: '0.7em', padding: '4px 10px' };

  return (
    <div className="page-container">
      <div className="page-content">
        <div className="page-card">
          <div className="page-header">
            <div className="page-header-left">
              <img src="/logo_solo.svg" alt="Logo" className="page-logo" />
              <h2 className="page-title">Agenda</h2>
            </div>
          </div>

          {!modo && <AvisoCopiado etiqueta="Crear visita" onUsar={(t) => { setEmpresa(empresaDeCoordinacion(t, leerCoordinacion(t), empresas) || empresaSeleccionada); setTexto(t); leer(t); }} />}

          {!modo && (
            <div className="toolbar">
              <button className="btn btn-primary" onClick={() => { setEmpresa(empresaSeleccionada); setModo('pegar'); }}>
                <ClipboardPaste size={18} /> Pegar coordinación
              </button>
            </div>
          )}

          {modo === 'pegar' && (
            <div className="form-container blue">
              <div className="form-title">Nueva visita</div>
              <label className="filter-label">Empresa</label>
              <select className="form-select" value={empresa} onChange={e => setEmpresa(e.target.value)} style={{ marginBottom: 10 }}>
                {empresas.map(e => <option key={e}>{e}</option>)}
              </select>
              <label className="filter-label">Texto de la coordinación</label>
              <textarea className="form-input" rows={9} value={texto} onChange={e => setTexto(e.target.value)}
                placeholder="Pega aquí el texto del PDF o del mensaje de coordinación" />
              <div className="form-actions">
                <button className="btn btn-secondary" onClick={() => setModo(null)}><X size={14} /> Cancelar</button>
                <button className="btn btn-primary" disabled={!texto.trim()} onClick={() => leer()}>Leer datos</button>
              </div>
            </div>
          )}

          {modo === 'form' && (
            <div className="form-container blue">
              <div className="form-title">{editId ? 'Editar visita' : 'Revisa los datos'} · {empresa}</div>
              <div className="form-grid">
                {(form.compania || /mavi/i.test(empresa)) && campo('compania', 'Compañía / financiera')}
                {campo('cliente', 'Cliente *')}
                {campo('compania', 'Compañía / financiera (Mavi)')}
                {campo('fecha', 'Fecha *', { type: 'date' })}
                {campo('hora', 'Hora', { type: 'time' })}
                {campo('franja', 'Horario (AM/PM)')}
                {campo('direccion', 'Dirección')}
                {campo('comuna', 'Comuna')}
                {campo('contactoNombre', 'Contacto')}
                {campo('contactoTelefono', 'Teléfono', { inputMode: 'tel' })}
                {campo('tecnico', 'Quién instala')}
                {campo('coordinador', 'Quién coordinó')}
                {campo('servicio', 'Servicio')}
                {campo('idExterno', 'ID / N° orden')}
              </div>
              <label className="filter-label">Vehículos (uno por línea: PATENTE - vehículo)</label>
              <textarea className="form-input" rows={3} value={form.vehiculosTexto}
                onChange={e => setForm(f => ({ ...f, vehiculosTexto: e.target.value }))} />
              <label className="filter-label">Observaciones</label>
              <textarea className="form-input" rows={2} value={form.observaciones}
                onChange={e => setForm(f => ({ ...f, observaciones: e.target.value }))} />
              <div className="form-actions">
                <button className="btn btn-secondary" onClick={() => setModo(editId ? null : 'pegar')}><X size={14} /> {editId ? 'Cancelar' : 'Volver'}</button>
                <button className="btn btn-success" onClick={guardar}><Check size={14} /> Guardar visita</button>
              </div>
            </div>
          )}

          {/* Calendario */}
          <div className="form-container" style={{ padding: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <button className="btn btn-secondary cal-nav" style={chip} onClick={() => setMes(m => new Date(m.getFullYear(), m.getMonth() - 1, 1))}><ChevronLeft size={14} /></button>
              <span style={{ fontFamily: 'Changa', fontWeight: 'bold', textTransform: 'uppercase' }}>{MESES[mes.getMonth()]} {mes.getFullYear()}</span>
              <button className="btn btn-secondary cal-nav" style={chip} onClick={() => setMes(m => new Date(m.getFullYear(), m.getMonth() + 1, 1))}><ChevronRight size={14} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, fontFamily: 'Quantico', fontSize: '0.75em', textAlign: 'center' }}>
              {DIAS.map((d, i) => <div key={i} style={{ color: '#9ca3af', fontWeight: 'bold' }}>{d}</div>)}
              {celdas.map((c, i) => {
                if (!c) return <div key={i} />;
                const n = (porDia[c] || []).filter(v => v.estado !== 'realizada').length;
                const sel = dia === c;
                return (
                  <button key={i} onClick={() => setDia(sel ? null : c)} style={{
                    padding: '6px 0', borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit', fontSize: 'inherit',
                    border: c === hoy ? '2px solid #3b82f6' : '1px solid transparent',
                    background: sel ? '#3b82f6' : n ? 'rgba(59,130,246,0.15)' : 'transparent', color: sel ? '#fff' : 'inherit',
                  }}>
                    {+c.slice(8)}{n > 0 && <div style={{ fontSize: '0.75em', fontWeight: 'bold' }}>● {n}</div>}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '6px 0 10px', fontFamily: 'Quantico', fontSize: '0.7em', textTransform: 'uppercase' }}>
            <span>{dia ? fechaLarga(dia) : 'Próximas visitas'}</span>
            {dia ? <button className="btn btn-secondary" style={chip} onClick={() => setDia(null)}>Ver próximas</button>
              : <label style={{ cursor: 'pointer' }}><input type="checkbox" checked={verRealizadas} onChange={e => setVerRealizadas(e.target.checked)} /> Incluir realizadas</label>}
          </div>

          {lista.length === 0 && <p style={{ textAlign: 'center', fontFamily: 'Quantico', fontSize: '0.8em', color: 'var(--muted)' }}>Sin visitas</p>}

          {Object.entries(grupos).map(([f, vs]) => (
            <div key={f} style={{ marginBottom: 12 }}>
              {!dia && <div style={{ fontFamily: 'Changa', fontWeight: 'bold', fontSize: '0.8em', textTransform: 'uppercase', color: f === hoy ? '#3b82f6' : '#6b7280', margin: '4px 0' }}>
                {f === hoy ? 'Hoy · ' : ''}{fechaLarga(f)}</div>}
              {vs.map(v => (
                <div key={v.id} className="form-container" style={{ margin: '0 0 8px', padding: '10px 14px', opacity: v.estado === 'realizada' ? 0.55 : 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', fontFamily: 'Changa', fontWeight: 'bold', fontSize: '0.9em', textTransform: 'uppercase' }}>
                    <span>{v.hora || v.franja || 'Sin hora'} · {v.cliente}{v.compania && <span style={{ color: 'var(--muted)' }}> · {v.compania}</span>}</span>
                    <span style={{ color: 'var(--muted)' }}>{v.empresa}{v.estado === 'realizada' && ' · ✓ realizada'}</span>
                  </div>
                  <div style={{ fontFamily: 'Quantico', fontSize: '0.75em', marginTop: 4, lineHeight: 1.6 }}>
                    {v.direccion && <div><MapPin size={12} style={{ verticalAlign: '-1px' }} /> <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.direccion)}`} target="_blank" rel="noreferrer">{v.direccion}</a></div>}
                    {(v.contactoNombre || v.contactoTelefono) && <div><Phone size={12} style={{ verticalAlign: '-1px' }} /> {v.contactoNombre}
                      {v.contactoTelefono && <> · <a href={`tel:+${v.contactoTelefono}`}>+{v.contactoTelefono}</a> · <a href={`https://wa.me/${v.contactoTelefono}`} target="_blank" rel="noreferrer">WhatsApp</a></>}</div>}
                    {(v.vehiculos || []).length > 0 && <div><b>Vehículos:</b> {v.vehiculos.map(x => [x.patente, x.vehiculo].filter(Boolean).join(' ')).join(', ')}</div>}
                    {v.servicio && <div><b>Servicio:</b> {v.servicio}</div>}
                    {(v.tecnico || v.coordinador) && <div><b>Instala:</b> {v.tecnico || '-'} · <b>Coordinó:</b> {v.coordinador || '-'}</div>}
                    {v.observaciones && <div style={{ color: 'var(--muted)' }}>{v.observaciones}</div>}
                  </div>
                  <div className="acciones-visita">
                    {calendarConfigurado()
                      ? <button className="btn btn-primary" style={chip} disabled={subiendoGcal === v.id} onClick={() => aGoogle(v)}>
                          <CalendarPlus size={13} /> {subiendoGcal === v.id ? 'Agregando...' : v.enGoogle ? 'En Google ✓ (actualizar)' : 'Agregar a Google Calendar'}
                        </button>
                      : <a className="btn btn-primary" style={chip} href={enlaceGoogleCalendar(v)} target="_blank" rel="noreferrer"><CalendarPlus size={13} /> Google Calendar</a>}
                    <button className="btn btn-success" style={chip} onClick={() => alternarRealizada(v)}><Check size={13} /> {v.estado === 'realizada' ? 'Pendiente' : 'Realizada'}</button>
                    <button className="btn btn-secondary" style={chip} onClick={() => editar(v)}><Edit2 size={13} /> Editar</button>
                    <button className="btn btn-danger" style={chip} onClick={() => eliminar(v)}><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Agenda;
