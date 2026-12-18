import React, { useState, useEffect, useRef } from 'react';
import { Download, Plus, Edit2, Trash2, AlertCircle, FileImage, ChevronDown, Lock, Unlock, CheckCircle } from 'lucide-react';
import { exportTrabajosToExcel } from '../utils/excelExport';
import { exportToVisualImage } from '../utils/visualExportUtils';
import { formatFecha } from '../utils/dateUtils';
import { deleteFromTable, syncTable, nextTrabajoId, agregarOActualizarCliente } from '../lib/supabase';
import { ACCESORIOS, preciosDe, calcularUF, formatUF } from '../utils/pricing';
import { ufDelMes, fmtUF, fmtFecha } from '../utils/uf';
import { cierreDe } from '../utils/cierres';

const Trabajos = ({ ufs = [],
  setCurrentView,
  trabajos,
  setTrabajos,
  empresas,
  empresaSeleccionada,
  setEmpresaSeleccionada,
  mesSeleccionado,
  setMesSeleccionado,
  equiposNuevos,
  setEquiposNuevos,
  equiposRetirados,
  setEquiposRetirados,
  clientes,
  setClientes,
  preciosEmpresas,
  setPreciosEmpresas,
  cierres = {},
  guardarCierre
}) => {
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [accesoriosOpen, setAccesoriosOpen] = useState(false);
  const accesoriosRef = useRef(null);
  const [tipoDocumento, setTipoDocumento] = useState(() => localStorage.getItem('tipoDocumento') || 'factura');

  // Precios de ESTA empresa (valor UF, valor km, servicios, accesorios) —
  // cada empresa tiene los suyos, editables desde "Valor de Trabajos".
  const precios = preciosDe(empresaSeleccionada, preciosEmpresas);
  const ufOficial = ufDelMes(ufs, mesSeleccionado);
  const valorUFMes = ufOficial?.valor || precios.valorUF;
  const setValorUFMes = (valor) => setPreciosEmpresas(prev => ({
    ...prev,
    [empresaSeleccionada]: { ...preciosDe(empresaSeleccionada, prev), valorUF: valor },
  }));
  const [formData, setFormData] = useState({
    id: '',
    nombreCliente: '',
    fecha: '',
    servicio: 'Instalación',
    accesorios: [],
    ppuIn: '',
    ppuOut: '',
    imeiIn: '',
    imeiOut: '',
    km: '',
    valorUF: '',
    valorPesos: '',
    empresa: empresaSeleccionada,
    mes: mesSeleccionado
  });

  // El recálculo retroactivo de trabajos ya guardados (cuando cambia algún
  // precio de la empresa) vive centralizado en App.js — así aplica a TODOS
  // los meses de esa empresa, no sólo al mes que esta pantalla tiene abierto
  // en este momento, y sigue funcionando aunque el precio se edite desde
  // "Valor de Trabajos" en vez de acá.

  useEffect(() => {
    const totalUF = calcularUF(formData.servicio, formData.accesorios, precios);
    const totalPesos = Math.round(totalUF * valorUFMes);
    const valorUFFormateado = formatUF(totalUF);

    setFormData(prev => ({
      ...prev,
      valorUF: valorUFFormateado,
      valorPesos: totalPesos.toString()
    }));
    // "precios" se recalcula cada render (nuevo objeto), así que se depende
    // de empresaSeleccionada/preciosEmpresas — lo que realmente cambia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.servicio, formData.accesorios, empresaSeleccionada, preciosEmpresas, valorUFMes]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (accesoriosRef.current && !accesoriosRef.current.contains(e.target)) {
        setAccesoriosOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // FILTRAR Y ORDENAR TRABAJOS POR EMPRESA Y MES — orden por ID numérico (no
  // alfabético: "U999" ordenado como texto queda antes que "U1000", porque
  // '1' < '9' en la segunda posición del string).
  // Estado de cierre del mes abierto: null (abierto), 'facturado' o 'pagado'.
  const cierre = cierreDe(cierres, empresaSeleccionada, mesSeleccionado);
  const mesCerrado = !!cierre;
  const fmtDia = (iso) => iso ? new Date(iso).toLocaleDateString('es-CL') : '';
  const cambiarCierre = (estado) => {
    if (!guardarCierre) return;
    if (!estado && !window.confirm(`¿Reabrir ${empresaSeleccionada} — ${mesSeleccionado}?\n\nSus trabajos volverán a recalcularse si cambias los precios.`)) return;
    if (estado === 'facturado' && !window.confirm(`¿Marcar ${empresaSeleccionada} — ${mesSeleccionado} como FACTURADO?\n\nEl mes queda congelado: sus valores no cambiarán aunque edites los precios.`)) return;
    guardarCierre(empresaSeleccionada, mesSeleccionado, estado);
  };

  const trabajosFiltrados = trabajos
    .filter(t => t.empresa === empresaSeleccionada && t.mes === mesSeleccionado)
    .sort((a, b) => {
      const numA = parseInt((a.id || '').replace(/\D/g, ''), 10);
      const numB = parseInt((b.id || '').replace(/\D/g, ''), 10);
      if (!isNaN(numA) && !isNaN(numB) && numA !== numB) return numA - numB;
      return (a.id || '').localeCompare(b.id || '');
    });

  const calcularTotales = () => {
    const totalUF = trabajosFiltrados.reduce((sum, t) => sum + (parseFloat(t.valorUF) || 0), 0);
    const totalPesos = trabajosFiltrados.reduce((sum, t) => sum + (parseFloat(t.valorPesos) || 0), 0);
    const totalKm = trabajosFiltrados.reduce((sum, t) => sum + (parseFloat(t.km) || 0), 0);
    const valorKm = precios.valorKm;
    const totalValorKm = totalKm * valorKm;
    const subtotal = totalPesos + totalValorKm;
    const iva = subtotal * 0.19;
    const total = subtotal + iva;
    const totalBoleta = Math.round(subtotal / (1 - 0.1525));
    const retencion = totalBoleta - subtotal;

    const totalUFFormateado = totalUF % 1 === 0 ? totalUF : parseFloat(totalUF.toFixed(2));

    return { totalUF: totalUFFormateado, totalPesos, totalKm, totalValorKm, subtotal, iva, total, retencion, totalBoleta };
  };

  // FUNCIÓN MEJORADA: Busca en AMBOS inventarios (nuevos Y retirados)
  const descontarEquipos = (imeiIn, imeiOut) => {
    let mensajesDescuento = [];

    // Quita por id (no por snapshot completo) usando el setter funcional: si
    // imeiIn e imeiOut terminan tocando el mismo inventario (p.ej. ambos se
    // encuentran en "nuevos"), dos llamadas a setEquiposX con un array plano
    // calculado sobre el mismo snapshot viejo harían que la segunda pisara a
    // la primera y una de las dos bajas se "perdiera" silenciosamente.
    const removerDe = (lista, setLista, tabla, imei) => {
      const encontrado = lista.find(e => e.imei === imei && e.empresa === empresaSeleccionada);
      if (!encontrado) return false;
      deleteFromTable(tabla, encontrado.id);
      setLista(prev => prev.filter(e => e.id !== encontrado.id));
      return true;
    };

    // Procesar IMEI IN (equipo instalado): buscar PRIMERO en equipos nuevos
    if (imeiIn && imeiIn.trim() !== '') {
      const imeiInLimpio = imeiIn.trim();
      if (removerDe(equiposNuevos, setEquiposNuevos, 'equipos_nuevos', imeiInLimpio)) {
        mensajesDescuento.push(`✓ Equipo NUEVO (${imeiInLimpio}) descontado del inventario`);
      } else if (removerDe(equiposRetirados, setEquiposRetirados, 'equipos_retirados', imeiInLimpio)) {
        mensajesDescuento.push(`✓ Equipo RETIRADO (${imeiInLimpio}) descontado del inventario`);
      }
    }

    // Procesar IMEI OUT (equipo retirado): buscar PRIMERO en equipos retirados
    if (imeiOut && imeiOut.trim() !== '') {
      const imeiOutLimpio = imeiOut.trim();
      if (removerDe(equiposRetirados, setEquiposRetirados, 'equipos_retirados', imeiOutLimpio)) {
        mensajesDescuento.push(`✓ Equipo RETIRADO (${imeiOutLimpio}) descontado del inventario`);
      } else if (removerDe(equiposNuevos, setEquiposNuevos, 'equipos_nuevos', imeiOutLimpio)) {
        mensajesDescuento.push(`✓ Equipo NUEVO (${imeiOutLimpio}) descontado del inventario`);
      }
    }

    // Mostrar mensajes de confirmación
    if (mensajesDescuento.length > 0) {
      alert(`EQUIPOS DESCONTADOS:\n\n${mensajesDescuento.join('\n')}\n\nLos equipos ya no aparecerán en la sección de Equipos.`);
    }
  };

  const agregarClienteSiNoExiste = (nombre) =>
    agregarOActualizarCliente({ nombreCliente: nombre, empresa: empresaSeleccionada }, clientes, setClientes);

  const handleSubmit = async () => {
    if (!formData.nombreCliente || !formData.fecha) {
      alert('Por favor completa los campos obligatorios');
      return;
    }

    if (editingItem) {
      const updated = { ...formData, id: editingItem.id };
      setTrabajos(trabajos.map(t => t.id === editingItem.id ? updated : t));
      await syncTable('trabajos', [updated]);
      setEditingItem(null);
    } else {
      // Reinstalación con ambas PPU → split en Desinstalación + Instalación
      if (formData.servicio === 'Reinstalación' && formData.ppuIn && formData.ppuOut) {
        const ufDes = precios.servicios['Desinstalación'] || 0;
        // Misma regla que calcularUF(): con ON BATT no se cobra el valor de
        // Instalación + el de ON BATT por separado, sino que el valor de
        // instalación pasa a ser el de ON BATT (y los DEMÁS accesorios
        // elegidos sí se siguen sumando — antes se perdían del cálculo
        // aunque seguían apareciendo en la columna "Accesorios").
        const ufInst = calcularUF('Instalación', formData.accesorios, precios);
        const idDes = await nextTrabajoId(empresaSeleccionada, trabajos, empresas);
        const idInst = await nextTrabajoId(empresaSeleccionada, trabajos, empresas);
        const job1 = {
          ...formData, id: idDes, empresa: empresaSeleccionada, mes: mesSeleccionado,
          servicio: 'Desinstalación', ppuIn: '', ppuOut: formData.ppuOut,
          imeiIn: '', imeiOut: formData.imeiOut, accesorios: [],
          valorUF: formatUF(ufDes), valorPesos: Math.round(ufDes * valorUFMes).toString()
        };
        const job2 = {
          ...formData, id: idInst, empresa: empresaSeleccionada, mes: mesSeleccionado,
          servicio: 'Instalación', ppuIn: formData.ppuIn, ppuOut: '',
          imeiIn: formData.imeiIn, imeiOut: '',
          // El km del odómetro es de UN solo vehículo/visita: si se deja en
          // ambas mitades (job1 Y job2 heredan formData.km sin tocarlo), el
          // total de km del mes queda contado el doble por cada
          // Reinstalación. Se conserva sólo en job1, igual que en
          // ValidacionWhatsapp.js.
          km: '',
          valorUF: formatUF(ufInst), valorPesos: Math.round(ufInst * valorUFMes).toString()
        };
        setTrabajos(prev => [...prev, job1, job2]);
        await syncTable('trabajos', [job1, job2]);
        descontarEquipos(formData.imeiIn, formData.imeiOut);
        await agregarClienteSiNoExiste(formData.nombreCliente);
      } else {
        const newId = await nextTrabajoId(empresaSeleccionada, trabajos, empresas);
        const newJob = { ...formData, id: newId, empresa: empresaSeleccionada, mes: mesSeleccionado };
        setTrabajos([...trabajos, newJob]);
        await syncTable('trabajos', [newJob]);
        descontarEquipos(formData.imeiIn, formData.imeiOut);
        await agregarClienteSiNoExiste(formData.nombreCliente);
      }
    }

    setShowForm(false);
    setFormData({
      id: '', nombreCliente: '', fecha: '', servicio: 'Instalación',
      accesorios: [], ppuIn: '', ppuOut: '', imeiIn: '', imeiOut: '', km: '',
      valorUF: '', valorPesos: '', empresa: empresaSeleccionada, mes: mesSeleccionado
    });
  };

  const handleEdit = (trabajo) => {
    setEditingItem(trabajo);
    setFormData(trabajo);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    if (window.confirm('¿Estás seguro de eliminar este trabajo?')) {
      deleteFromTable('trabajos', id);
      setTrabajos(trabajos.filter(t => t.id !== id));
    }
  };

  const totales = calcularTotales();

  const handleExportVisualImage = async () => {
    await exportToVisualImage('trabajos-export-container', `trabajos_${empresaSeleccionada}_${mesSeleccionado}`);
  };

  // FUNCIÓN MEJORADA: Verifica en AMBOS inventarios
  const verificarIMEIEnInventario = (imei) => {
    if (!imei || imei.trim() === '') return null;
    
    const imeiLimpio = imei.trim();
    
    // Buscar en equipos nuevos
    const equipoNuevo = equiposNuevos.find(
      e => e.imei === imeiLimpio && e.empresa === empresaSeleccionada
    );
    
    if (equipoNuevo) return 'NUEVO';
    
    // Buscar en equipos retirados
    const equipoRetirado = equiposRetirados.find(
      e => e.imei === imeiLimpio && e.empresa === empresaSeleccionada
    );
    
    if (equipoRetirado) return 'RETIRADO';
    
    return null;
  };

  return (
    <div className="page-container">
      <div className="page-content">
        <div className="page-card">
          <div className="page-header">
            <div className="page-header-left">
              <img src="/logo_solo.svg" alt="Logo" className="page-logo" />
              <h2 className="page-title">Trabajos del Mes</h2>
            </div>
          </div>

          <div className="filter-container three-cols">
            <div>
              <label className="filter-label">Empresa</label>
              <select
                value={empresaSeleccionada}
                onChange={(e) => setEmpresaSeleccionada(e.target.value)}
                className="form-select"
              >
                {empresas.map(emp => <option key={emp} value={emp}>{emp}</option>)}
              </select>
            </div>
            <div>
              <label className="filter-label">Mes</label>
              <select
                value={mesSeleccionado}
                onChange={(e) => setMesSeleccionado(e.target.value)}
                className="form-select"
              >
                {(() => {
                  const m = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
                  const now = new Date();
                  const opts = [];
                  for (let i = -4; i <= 8; i++) {
                    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
                    const label = `${m[d.getMonth()]} ${d.getFullYear()}`;
                    opts.push(<option key={label}>{label}</option>);
                  }
                  return opts;
                })()}
              </select>
            </div>
            <div>
              <label className="filter-label">
                Valor UF($) 
                <span style={{ 
                  marginLeft: '8px', 
                  fontSize: '0.85em', 
                  color: '#16a34a',
                  fontWeight: 'bold'
                }}>
                  {ufOficial ? '● UF oficial · igual para todos' : '⟳ Auto-actualiza tabla'}
                </span>
              </label>
              {ufOficial ? (
                <div className="form-input uf-oficial" title="UF oficial del Banco Central, igual para toda la app">
                  <b>{fmtUF(ufOficial.valor)}</b>
                  <span>{ufOficial.definitivo ? `UF al ${fmtFecha(ufOficial.fecha)} · cierre de mes` : `Provisional (${fmtFecha(ufOficial.fecha)}) · se ajusta al último día del mes`}</span>
                </div>
              ) : (
                <input type="number" value={valorUFMes} onChange={(e) => setValorUFMes(Number(e.target.value) || 0)}
                  className="form-input" placeholder="Ej: 40000" min="0" step="1" />
              )}
            </div>
          </div>

          <div style={{
            display:'flex', alignItems:'center', justifyContent:'space-between', gap:10, flexWrap:'wrap',
            padding:'10px 14px', marginBottom:12, borderRadius:8, fontFamily:'Quantico', fontSize:'0.75em', fontWeight:'bold', textTransform:'uppercase',
            background: cierre?.estado === 'pagado' ? 'var(--ok-bg)' : cierre ? 'var(--warn-bg)' : 'var(--surface-2)',
            color: cierre?.estado === 'pagado' ? 'var(--ok-fg)' : cierre ? 'var(--warn-fg)' : 'var(--muted)',
          }}>
            <span style={{ display:'flex', alignItems:'center', gap:6 }}>
              {cierre ? <Lock size={15}/> : <Unlock size={15}/>}
              {!cierre && 'Mes abierto'}
              {cierre?.estado === 'facturado' && `Facturado el ${fmtDia(cierre.fechaFacturado)} · congelado`}
              {cierre?.estado === 'pagado' && `Pagado el ${fmtDia(cierre.fechaPagado)} · congelado`}
            </span>
            <span style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
              {!cierre && trabajosFiltrados.length > 0 && (
                <button className="btn btn-primary" style={{ fontSize:'0.95em', padding:'4px 10px' }} onClick={() => cambiarCierre('facturado')}>
                  <Lock size={13}/> Marcar facturado
                </button>
              )}
              {cierre?.estado === 'facturado' && (
                <button className="btn btn-success" style={{ fontSize:'0.95em', padding:'4px 10px' }} onClick={() => cambiarCierre('pagado')}>
                  <CheckCircle size={13}/> Marcar pagado
                </button>
              )}
              {cierre && (
                <button className="btn btn-secondary" style={{ fontSize:'0.95em', padding:'4px 10px' }} onClick={() => cambiarCierre(null)}>
                  <Unlock size={13}/> Reabrir
                </button>
              )}
            </span>
          </div>

          <div className="toolbar">
            {!mesCerrado && <button
              onClick={() => {
                setShowForm(true);
                setEditingItem(null);
                setFormData({
                  id: '', nombreCliente: '', fecha: '', servicio: 'Instalación',
                  accesorios: [], ppuIn: '', ppuOut: '', imeiIn: '', imeiOut: '', km: '',
                  valorUF: '', valorPesos: '', empresa: empresaSeleccionada, mes: mesSeleccionado
                });
              }}
              className="btn btn-primary"
            >
              <Plus size={20} /> Agregar
            </button>}
            <button
              onClick={() => exportTrabajosToExcel(
                trabajosFiltrados,
                `trabajos_${empresaSeleccionada}_${mesSeleccionado}`,
                { empresa: empresaSeleccionada, mes: mesSeleccionado, totales, tipoDocumento }
              )}
              className="btn btn-success"
            >
              <Download size={20} /> Excel
            </button>
            <button onClick={handleExportVisualImage} className="btn btn-secondary">
              <FileImage size={20} /> Imagen
            </button>
            {!mesCerrado && <button
              onClick={() => {
                if (!window.confirm(`¿Eliminar TODOS los trabajos de ${empresaSeleccionada} — ${mesSeleccionado}?\n\nEsta acción no se puede deshacer.`)) return;
                deleteFromTable('trabajos', trabajosFiltrados.map(t => t.id));
                setTrabajos(prev => prev.filter(t => !(t.empresa === empresaSeleccionada && t.mes === mesSeleccionado)));
              }}
              className="btn btn-danger"
            >
              <Trash2 size={20} /> Limpiar mes
            </button>}
          </div>

          {showForm && (
            <div className="form-container blue">
              <h3 className="form-title">
                {editingItem ? 'Editar Trabajo' : 'Nuevo Trabajo'}
              </h3>

              {/* Copiar datos de trabajo anterior */}
              {!editingItem && trabajosFiltrados.length > 0 && (
                <div style={{ marginBottom: '12px' }}>
                  <label style={{
                    display: 'block', fontFamily: 'Quantico', fontSize: '0.6em',
                    fontWeight: 'bold', textTransform: 'uppercase', color: '#1e40af', marginBottom: '4px'
                  }}>
                    Copiar datos de trabajo anterior (fecha, cliente, accesorios)
                  </label>
                  <select
                    className="form-select"
                    defaultValue=""
                    onChange={e => {
                      if (!e.target.value) return;
                      const trabajosPorCliente = trabajosFiltrados.filter(t => t.nombreCliente === e.target.value);
                      const ultimo = trabajosPorCliente[trabajosPorCliente.length - 1];
                      if (ultimo) {
                        setFormData(prev => ({
                          ...prev,
                          nombreCliente: ultimo.nombreCliente,
                          fecha: ultimo.fecha,
                          accesorios: ultimo.accesorios || []
                        }));
                      }
                      e.target.value = '';
                    }}
                  >
                    <option value="">-- Seleccionar cliente anterior --</option>
                    {[...new Set(trabajosFiltrados.map(t => t.nombreCliente))].map(nombre => (
                      <option key={nombre} value={nombre}>{nombre}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Alerta informativa */}
              {!editingItem && (
                <div style={{
                  backgroundColor: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '8px',
                  padding: '12px',
                  marginBottom: '15px',
                  display: 'flex',
                  gap: '10px',
                  alignItems: 'flex-start'
                }}>
                  <AlertCircle size={20} style={{ color: '#3b82f6', flexShrink: 0, marginTop: '2px' }} />
                  <div style={{
                    fontFamily: 'Quantico',
                    fontSize: '0.65em',
                    color: '#1e40af',
                    textTransform: 'uppercase',
                    lineHeight: '1.4'
                  }}>
                    <strong>Sistema de descuento automático:</strong><br />
                    Los IMEI ingresados se buscarán en TODOS los inventarios (Nuevos y Retirados) y serán descontados automáticamente.
                  </div>
                </div>
              )}

              <div className="form-grid three-cols">
                <input
                  type="text"
                  placeholder="Nombre Cliente *"
                  value={formData.nombreCliente}
                  onChange={(e) => setFormData({...formData, nombreCliente: e.target.value})}
                  className="form-input"
                />
                <input
                  type="date"
                  value={formData.fecha}
                  onChange={(e) => setFormData({...formData, fecha: e.target.value})}
                  className="form-input"
                />
                <select
                  value={formData.servicio}
                  onChange={(e) => setFormData({...formData, servicio: e.target.value})}
                  className="form-select"
                >
                  <option>Instalación</option>
                  <option>Desinstalación</option>
                  <option>Mantención</option>
                  <option>Reinstalación</option>
                  <option>Visita Fallida</option>
                  <option>Sin Servicio</option>
                </select>
                
                <div ref={accesoriosRef} style={{ position: 'relative' }}>
                  <button
                    type="button"
                    className="form-input acc-trigger"
                    onClick={() => setAccesoriosOpen(o => !o)}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, textAlign: 'left' }}>
                      {formData.accesorios.length === 0 ? 'Accesorios' : formData.accesorios.join(', ')}
                    </span>
                    <ChevronDown size={14} style={{ flexShrink: 0, transform: accesoriosOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                  </button>
                  {accesoriosOpen && (
                    <div className="acc-menu">
                      {ACCESORIOS.map(acc => (
                        <label key={acc} className="acc-item">
                          <input
                            type="checkbox"
                            checked={formData.accesorios.includes(acc)}
                            onChange={() => setFormData(prev => ({
                              ...prev,
                              accesorios: prev.accesorios.includes(acc)
                                ? prev.accesorios.filter(a => a !== acc)
                                : [...prev.accesorios, acc]
                            }))}
                          />
                          <span style={{ flex: 1 }}>{acc}</span>
                          <span className="acc-uf">+{precios.accesorios[acc]}UF</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                {/* PPU IN — oculto en Desinstalación / Sin Servicio */}
                {formData.servicio !== 'Desinstalación' && formData.servicio !== 'Sin Servicio' && (
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    placeholder="PPU IN"
                    value={formData.ppuIn}
                    onChange={(e) => setFormData({...formData, ppuIn: e.target.value.toUpperCase().slice(0,6)})}
                    className="form-input"
                    maxLength={6}
                    style={{ textTransform: 'uppercase' }}
                  />
                </div>
                )}

                {/* PPU OUT — oculto en Instalación / Sin Servicio */}
                {formData.servicio !== 'Instalación' && formData.servicio !== 'Sin Servicio' && (
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    placeholder="PPU OUT"
                    value={formData.ppuOut}
                    onChange={(e) => setFormData({...formData, ppuOut: e.target.value.toUpperCase().slice(0,6)})}
                    className="form-input"
                    maxLength={6}
                    style={{ textTransform: 'uppercase' }}
                  />
                </div>
                )}

                {/* IMEI IN — oculto en Desinstalación / Sin Servicio */}
                {formData.servicio !== 'Desinstalación' && formData.servicio !== 'Sin Servicio' && (
                <div style={{ position: 'relative' }}>
                  <input
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="IMEI IN"
                    value={formData.imeiIn}
                    onChange={(e) => setFormData({...formData, imeiIn: e.target.value})}
                    className="form-input"
                    style={{
                      paddingRight: verificarIMEIEnInventario(formData.imeiIn) ? '80px' : '10px'
                    }}
                  />
                  {!editingItem && verificarIMEIEnInventario(formData.imeiIn) && (
                    <span style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      backgroundColor: verificarIMEIEnInventario(formData.imeiIn) === 'NUEVO' ? '#16a34a' : '#3b82f6',
                      color: 'white',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '0.55em',
                      fontFamily: 'Quantico',
                      fontWeight: 'bold'
                    }}>
                      {verificarIMEIEnInventario(formData.imeiIn)}
                    </span>
                  )}
                </div>
                )}

                {/* IMEI OUT — oculto en Instalación / Sin Servicio */}
                {formData.servicio !== 'Instalación' && formData.servicio !== 'Sin Servicio' && (
                <div style={{ position: 'relative' }}>
                  <input
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="IMEI OUT"
                    value={formData.imeiOut}
                    onChange={(e) => setFormData({...formData, imeiOut: e.target.value})}
                    className="form-input"
                    style={{
                      paddingRight: verificarIMEIEnInventario(formData.imeiOut) ? '80px' : '10px'
                    }}
                  />
                  {!editingItem && verificarIMEIEnInventario(formData.imeiOut) && (
                    <span style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      backgroundColor: verificarIMEIEnInventario(formData.imeiOut) === 'NUEVO' ? '#16a34a' : '#3b82f6',
                      color: 'white',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '0.55em',
                      fontFamily: 'Quantico',
                      fontWeight: 'bold'
                    }}>
                      {verificarIMEIEnInventario(formData.imeiOut)}
                    </span>
                  )}
                </div>
                )}

                <input
                  type="number"
                  placeholder="KM"
                  value={formData.km}
                  onChange={(e) => setFormData({...formData, km: e.target.value})}
                  className="form-input"
                />
              </div>
              <div className="form-actions">
                <button onClick={handleSubmit} className="btn btn-primary">
                  {editingItem ? 'Actualizar' : 'Guardar'}
                </button>
                <button
                  onClick={() => {
                    setShowForm(false);
                    setEditingItem(null);
                  }}
                  className="btn btn-secondary"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {/* Contenedor para exportación visual */}
          <div id="trabajos-export-container" className="trabajos-export-wrap" style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
            <div style={{ marginBottom: '20px', textAlign: 'center' }}>
              <h2 style={{ fontFamily: 'Russo One', fontSize: '1.5em', color: '#1f2937', marginBottom: '10px' }}>
                TRABAJOS DEL MES
              </h2>
              <div style={{ fontFamily: 'Changa', fontSize: '1.1em', color: 'var(--muted)' }}>
                {empresaSeleccionada} - {mesSeleccionado}
              </div>
            </div>

            <div style={{ marginBottom: '1rem', fontSize: '0.55em', color: 'var(--muted)', fontFamily: 'Quantico', textTransform: 'uppercase' }}>
              Mostrando {trabajosFiltrados.length} trabajos
            </div>

            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Cliente</th>
                    <th>Fecha</th>
                    <th>Servicio</th>
                    <th>Accesorios</th>
                    <th>PPU IN</th>
                    <th>PPU OUT</th>
                    <th>IMEI IN</th>
                    <th>IMEI OUT</th>
                    <th className="right">KM</th>
                    <th className="right">UF</th>
                    <th className="right">Valor $</th>
                    <th className="center">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {trabajosFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan="13" className="empty-state">
                        No hay trabajos registrados para este mes
                      </td>
                    </tr>
                  ) : (
                    trabajosFiltrados.map(trabajo => (
                      <tr key={trabajo.id}>
                        <td>{trabajo.id}</td>
                        <td className="text-bold">{trabajo.nombreCliente}</td>
                        <td>{formatFecha(trabajo.fecha)}</td>
                        <td>{trabajo.servicio}</td>
                        <td style={{ fontSize: '0.55em' }}>
                          {trabajo.accesorios && trabajo.accesorios.length > 0 
                            ? trabajo.accesorios.join(', ') 
                            : '-'}
                        </td>
                        <td>{trabajo.ppuIn || '-'}</td>
                        <td>{trabajo.ppuOut || '-'}</td>
                        <td className="text-mono">{trabajo.imeiIn || '-'}</td>
                        <td className="text-mono">{trabajo.imeiOut || '-'}</td>
                        <td className="right">{trabajo.km}</td>
                        <td className="right">{trabajo.valorUF}</td>
                        <td className="right">${Number(trabajo.valorPesos || 0).toLocaleString()}</td>
                        <td className="center">
                          {mesCerrado ? <Lock size={14} title="Mes cerrado" style={{ opacity:0.5 }}/> : <div className="table-actions">
                            <button
                              onClick={() => handleEdit(trabajo)}
                              className="action-btn edit"
                              title="Editar"
                            >
                              <Edit2 size={18} />
                            </button>
                            <button
                              onClick={() => handleDelete(trabajo.id)}
                              className="action-btn delete"
                              title="Eliminar"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {trabajosFiltrados.length > 0 && (
              <div className="summary-container">
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', marginBottom: '1rem', flexWrap: 'wrap' }}>
                  <h3 className="summary-title" style={{ margin: 0 }}>Resumen del Mes</h3>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                      className={`btn ${tipoDocumento === 'factura' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => { setTipoDocumento('factura'); localStorage.setItem('tipoDocumento', 'factura'); }}
                    >Factura</button>
                    <button
                      className={`btn ${tipoDocumento === 'boleta' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => { setTipoDocumento('boleta'); localStorage.setItem('tipoDocumento', 'boleta'); }}
                    >Boleta</button>
                  </div>
                </div>
                <div className="summary-grid">
                  <div className="summary-card">
                    <span className="summary-label">Total UF</span>
                    <div className="summary-value blue">{totales.totalUF}</div>
                  </div>
                  <div className="summary-card">
                    <span className="summary-label">Total Pesos</span>
                    <div className="summary-value green">${totales.totalPesos.toLocaleString()}</div>
                  </div>
                  <div className="summary-card">
                    <span className="summary-label">Total KM</span>
                    <div className="summary-value purple">{totales.totalKm}</div>
                  </div>
                  <div className="summary-card">
                    <span className="summary-label">Valor KM</span>
                    <div className="summary-value orange">${totales.totalValorKm.toLocaleString()}</div>
                  </div>
                </div>
                <div className="summary-total">
                  <div className="summary-total-card">
                    <span className="summary-total-label">{tipoDocumento === 'boleta' ? 'Líquido' : 'Subtotal'}</span>
                    <div className="summary-total-value">${totales.subtotal.toLocaleString()}</div>
                  </div>
                  <div className="summary-total-card">
                    <span className="summary-total-label">{tipoDocumento === 'boleta' ? 'Retención (15.25%)' : 'IVA (19%)'}</span>
                    <div className="summary-total-value">
                      ${tipoDocumento === 'boleta' ? totales.retencion.toLocaleString() : Math.round(totales.iva).toLocaleString()}
                    </div>
                  </div>
                  <div className="summary-total-card highlight">
                    <span className="summary-total-label">{tipoDocumento === 'boleta' ? 'Total Boleta' : 'Total'}</span>
                    <div className="summary-total-value">
                      ${tipoDocumento === 'boleta' ? totales.totalBoleta.toLocaleString() : Math.round(totales.total).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Trabajos;