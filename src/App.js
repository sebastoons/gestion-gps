import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import Home from './components/Home';
import RecordatorioCierre from './components/RecordatorioCierre';
import BarraNavegacion from './components/BarraNavegacion';
import { totalAlertas } from './utils/stock';
import { X, Plus, Download, Upload, WifiOff, AlertTriangle, RefreshCw } from 'lucide-react';
import { crearRegistro, aplicarEvento } from './lib/sync';
import { reiniciarDemo } from './demo/clienteDemo';
import { DEMO, supabase, loadTable as loadTableBase, loadTableEstricto, syncTable, deleteFromTable, exportBackup, importBackup, listarRespaldos, crearRespaldoAhora, descargarRespaldo } from './lib/supabase';
import { preciosDe, calcularUF, formatUF } from './utils/pricing';
import { esAdmin, nombreDe, cerrarSesion } from './lib/auth';
import { FEATURES } from './config/features';
import { claveCierre } from './utils/cierres';
import { cargarUF } from './lib/uf';
import { ufDelMes } from './utils/uf';
import './styles/Common.css';
import './styles/theme.css';
import './styles/componentes.css';

// Si se publicó una versión nueva mientras la app estaba abierta, los archivos
// viejos ya no existen: se recarga la página una vez para tomar la nueva.
const conReintento = (cargar) => cargar().catch((e) => {
  if (!sessionStorage.getItem('recarga_chunk')) { sessionStorage.setItem('recarga_chunk', '1'); window.location.reload(); }
  throw e;
});
if (typeof window !== 'undefined') window.addEventListener('load', () => setTimeout(() => sessionStorage.removeItem('recarga_chunk'), 10000));
// Cada sección se descarga recién cuando se abre (la app abre más rápido).
// Las de uso diario se precargan en segundo plano apenas abre Inicio.
const cargarTrabajos = () => import('./components/Trabajos');
const Trabajos = lazy(() => conReintento(cargarTrabajos));
const cargarValoresTrabajos = () => import('./components/ValoresTrabajos');
const ValoresTrabajos = lazy(() => conReintento(cargarValoresTrabajos));
const cargarValidacionWhatsapp = () => import('./components/ValidacionWhatsapp');
const ValidacionWhatsapp = lazy(() => conReintento(cargarValidacionWhatsapp));
const cargarOrdenesTrabajo = () => import('./components/OrdenesTrabajo');
const OrdenesTrabajo = lazy(() => conReintento(cargarOrdenesTrabajo));
const cargarEscanerGPS = () => import('./components/EscanerGPS');
const EscanerGPS = lazy(() => conReintento(cargarEscanerGPS));
const cargarMateriales = () => import('./components/Materiales');
const Materiales = lazy(() => conReintento(cargarMateriales));
const cargarDashboard = () => import('./components/Dashboard');
const Dashboard = lazy(() => conReintento(cargarDashboard));
const cargarClientes = () => import('./components/Clientes');
const Clientes = lazy(() => conReintento(cargarClientes));
const cargarFotosTrabajo = () => import('./components/FotosTrabajo');
const FotosTrabajo = lazy(() => conReintento(cargarFotosTrabajo));
const cargarHistorialPatente = () => import('./components/HistorialPatente');
const HistorialPatente = lazy(() => conReintento(cargarHistorialPatente));
const cargarBuscador = () => import('./components/Buscador');
const Buscador = lazy(() => conReintento(cargarBuscador));
const cargarAgenda = () => import('./components/Agenda');
const Agenda = lazy(() => conReintento(cargarAgenda));
const cargarGanancias = () => import('./components/Ganancias');
const Ganancias = lazy(() => conReintento(cargarGanancias));
const precargar = () => [cargarTrabajos, cargarValidacionWhatsapp, cargarAgenda, cargarOrdenesTrabajo, cargarBuscador, cargarClientes, cargarDashboard]
  .forEach(f => f().catch(() => {}));
const CargandoVista = () => <div className="cargando-vista"><span /></div>;

// ── Gestión de empresas ───────────────────────────────────────────────────────
const EmpresasModal = ({ empresas, setEmpresas, onRemove, onClose }) => {
  const [newName, setNewName] = useState('');
  const add = () => {
    const n = newName.trim();
    // Comparación case-insensitive: "mega gps" y "Mega GPS" deben tratarse
    // como la MISMA empresa, si no cada una termina con su propio id_counter,
    // ot_counter y filtro de vista, partiendo en dos los datos de una sola
    // empresa (bug de "empresa duplicada" difícil de notar hasta que los
    // trabajos de una de las dos "mitades" parecen desaparecer).
    if (!n || empresas.some(e => e.trim().toLowerCase() === n.toLowerCase())) return;
    setEmpresas(prev => [...prev, n]);
    setNewName('');
  };
  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:9000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div style={{ background:'white', borderRadius:12, padding:24, width:'100%', maxWidth:360, boxShadow:'0 20px 40px rgba(0,0,0,0.3)' }} className="dark-modal">
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
          <span style={{ fontFamily:'Changa', fontWeight:'bold', fontSize:'1em', textTransform:'uppercase' }}>Gestionar Empresas</span>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--muted)' }}><X size={18}/></button>
        </div>
        <div style={{ display:'flex', flexDirection:'column', gap:8, marginBottom:16 }}>
          {empresas.map(e => (
            <div key={e} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'8px 12px', background:'var(--surface-2)', borderRadius:8 }}>
              <span style={{ fontFamily:'Quantico', fontSize:'0.85em', fontWeight:'bold' }}>{e}</span>
              {empresas.length > 1 && (
                <button onClick={() => onRemove(e)}
                  style={{ background:'none', border:'none', cursor:'pointer', color:'#dc2626' }}><X size={14}/></button>
              )}
            </div>
          ))}
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <input value={newName} onChange={e => setNewName(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === 'Enter' && add()}
            placeholder="Nueva empresa..."
            style={{ flex:1, padding:'8px 10px', border:'1px solid #d1d5db', borderRadius:8, fontFamily:'Quantico', fontSize:'0.8em', textTransform:'uppercase' }} />
          <button onClick={add} className="btn btn-primary" style={{ fontSize:'0.8em', padding:'6px 12px' }}>
            <Plus size={13}/> Agregar
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Respaldo manual (exportar / importar) ────────────────────────────────────
const RespaldoModal = ({ onClose }) => {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const fileRef = useRef(null);
  const [autos, setAutos] = useState(null);
  useEffect(() => { listarRespaldos().then(setAutos); }, []);
  const fmtFecha = (iso) => new Date(iso).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' });

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!window.confirm('Importar reemplazará TODOS los datos guardados en este dispositivo por los del archivo. ¿Continuar?')) {
      e.target.value = '';
      return;
    }
    setBusy(true);
    try {
      await importBackup(file);
      setMsg({ ok: true, text: 'Datos importados. Recargando la app...' });
      setTimeout(() => window.location.reload(), 1200);
    } catch (err) {
      setMsg({ ok: false, text: `Error al importar: ${err.message}` });
      setBusy(false);
    }
    e.target.value = '';
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:9000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div style={{ background:'white', borderRadius:12, padding:24, width:'100%', maxWidth:380, boxShadow:'0 20px 40px rgba(0,0,0,0.3)' }} className="dark-modal">
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
          <span style={{ fontFamily:'Changa', fontWeight:'bold', fontSize:'1em', textTransform:'uppercase' }}>Respaldo de Datos</span>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--muted)' }}><X size={18}/></button>
        </div>
        <p style={{ fontFamily:'Quantico', fontSize:'0.65em', color:'var(--muted)', textTransform:'uppercase', marginBottom:16, lineHeight:1.5 }}>
          Tus datos se sincronizan automáticamente entre dispositivos vía Supabase. Exporta un archivo igual como respaldo extra o para migrar a otra cuenta.
        </p>
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          <button className="btn btn-primary" onClick={async () => {
            const fallos = await exportBackup();
            setMsg(fallos.length
              ? { ok:false, text:`Archivo descargado, pero no se pudo leer: ${fallos.join(', ')}. Vuelve a intentar antes de confiar en este respaldo.` }
              : { ok:true, text:'Archivo descargado.' });
          }}>
            <Download size={15}/> Exportar respaldo
          </button>
          <button className="btn btn-secondary" disabled={busy} onClick={() => fileRef.current?.click()}>
            <Upload size={15}/> Importar respaldo
          </button>
          <input ref={fileRef} type="file" accept="application/json" style={{ display:'none' }} onChange={handleImport} />
        </div>
        <div style={{ marginTop:18, borderTop:'1px solid #e5e7eb', paddingTop:14 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
            <span style={{ fontFamily:'Changa', fontWeight:'bold', fontSize:'0.85em', textTransform:'uppercase' }}>Respaldos automáticos</span>
            <button className="btn btn-secondary" disabled={busy} style={{ fontSize:'0.7em', padding:'4px 10px' }} onClick={async () => {
              setBusy(true);
              try { await crearRespaldoAhora(); setAutos(await listarRespaldos()); setMsg({ ok:true, text:'Respaldo creado en la nube.' }); }
              catch (err) { setMsg({ ok:false, text:`No se pudo crear: ${err.message}` }); }
              setBusy(false);
            }}>Crear ahora</button>
          </div>
          <p style={{ fontFamily:'Quantico', fontSize:'0.6em', color:'var(--muted)', textTransform:'uppercase', margin:'0 0 8px' }}>
            Cada domingo se guarda uno en la nube (se conservan los últimos 12). Descárgalo y usa "Importar respaldo" para restaurar. No incluye los archivos de fotos.
          </p>
          <div style={{ display:'flex', flexDirection:'column', gap:6, maxHeight:180, overflowY:'auto' }}>
            {autos === null && <span style={{ fontFamily:'Quantico', fontSize:'0.65em' }}>Cargando...</span>}
            {autos?.length === 0 && <span style={{ fontFamily:'Quantico', fontSize:'0.65em' }}>Aún no hay respaldos automáticos.</span>}
            {autos?.map(r => (
              <div key={r.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'6px 10px', background:'var(--surface-2)', borderRadius:8 }}>
                <span style={{ fontFamily:'Quantico', fontSize:'0.7em' }}>{fmtFecha(r.creado)}</span>
                <button className="btn btn-secondary" style={{ fontSize:'0.65em', padding:'3px 8px' }} onClick={async () => {
                  try { await descargarRespaldo(r.id); } catch (err) { setMsg({ ok:false, text:`No se pudo descargar: ${err.message}` }); }
                }}><Download size={12}/> Descargar</button>
              </div>
            ))}
          </div>
        </div>
        {msg && (
          <p style={{ marginTop:14, fontFamily:'Quantico', fontSize:'0.65em', textTransform:'uppercase', color: msg.ok ? '#166534' : '#dc2626' }}>
            {msg.text}
          </p>
        )}
      </div>
    </div>
  );
};

// ── Aviso de conexión / errores de guardado ─────────────────────────────────
// Antes, si no había internet o Supabase rechazaba un cambio, el error sólo
// quedaba en la consola y el usuario creía que todo se había guardado.
const BannerConexion = ({ onReintentar }) => {
  const [online, setOnline] = useState(() => navigator.onLine);
  const [fallo, setFallo] = useState(null);
  const [reintentando, setReintentando] = useState(false);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    const err = (e) => setFallo(e.detail || {});
    const ok = () => setFallo(null);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    window.addEventListener('sync-error', err);
    window.addEventListener('sync-ok', ok);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
      window.removeEventListener('sync-error', err);
      window.removeEventListener('sync-ok', ok);
    };
  }, []);
  // Al volver la conexión, reenvía automáticamente lo que haya quedado pendiente.
  const prevOnline = useRef(online);
  useEffect(() => {
    if (online && !prevOnline.current && fallo) onReintentar();
    prevOnline.current = online;
  }, [online, fallo, onReintentar]);

  if (online && !fallo) return null;
  const sinRed = !online;
  return (
    <div style={{
      position:'fixed', bottom:0, left:0, right:0, zIndex:2500, display:'flex', alignItems:'center', justifyContent:'center',
      gap:10, flexWrap:'wrap', padding:'10px 16px', background: sinRed ? '#f59e0b' : '#dc2626', color:'#fff',
      fontFamily:'Quantico', fontSize:'0.72em', fontWeight:'bold', textTransform:'uppercase', boxShadow:'0 -2px 10px rgba(0,0,0,0.25)',
    }}>
      {sinRed ? <WifiOff size={15}/> : <AlertTriangle size={15}/>}
      <span>{sinRed
        ? 'Sin conexión: lo que hagas ahora puede no guardarse hasta que vuelva internet.'
        : `No se pudo ${fallo.accion || 'guardar'} en ${(fallo.tabla || 'la nube').replace(/_/g, ' ')}. Tus datos siguen en pantalla.`}</span>
      {!sinRed && (
        <button className="btn btn-secondary" disabled={reintentando}
          style={{ fontSize:'1em', padding:'4px 12px', background:'#fff', color:'#dc2626', borderColor:'#fff' }}
          onClick={async () => { setReintentando(true); await onReintentar(); setReintentando(false); }}>
          <RefreshCw size={13}/> Reintentar
        </button>
      )}
    </div>
  );
};

const normalizeEmpresa = (e) => {
  if (!e || e === 'Location World' || e === 'LW' || e === 'LW ENTEL') return 'Entel';
  return e;
};
const norm = item => ({ ...item, empresa: normalizeEmpresa(item.empresa) });

const App = ({ session }) => {
  const admin = esAdmin(session);
  // Accesos directos del ícono instalado (?vista=agenda, etc.)
  const [currentView, setCurrentView] = useState(() => {
    const v = new URLSearchParams(window.location.search).get('vista');
    if (v) window.history.replaceState(null, '', window.location.pathname);
    return ['validacion', 'agenda', 'buscar', 'trabajos'].includes(v) ? v : 'home';
  });
  const [trabajos, setTrabajos] = useState([]);
  const [equiposNuevos, setEquiposNuevos] = useState([]);
  const [equiposRetirados, setEquiposRetirados] = useState([]);
  const [equiposMalos, setEquiposMalos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [fotosTrabajo, setFotosTrabajo] = useState([]);
  const [materiales, setMateriales] = useState([]);
  // Meses cerrados (facturado / pagado) por empresa — {clave: {empresa, mes, estado, ...}}.
  // Un mes cerrado queda congelado: sus trabajos no se recalculan si cambian los precios.
  const [cierres, setCierres] = useState({});
  const [loaded, setLoaded] = useState(false);
  // Evita reenviar a la nube empresas/precios recién descargados (eco).
  const skipSync = useRef({ empresas: true, preciosEmpresas: true });
  const [escanerReturn, setEscanerReturn] = useState('home');
  const [materError, setMaterError] = useState(null);
  // Precios (valor UF, valor km, tablas de servicios/accesorios) por
  // empresa — objeto {nombreEmpresa: {valorUF, valorKm, servicios, accesorios}}.
  const [preciosEmpresas, setPreciosEmpresas] = useState({});
  // Qué empresas cambiaron desde el último sync — para reenviar sólo esas,
  // no el mapa completo (ver setPreciosEmpresasTracked / el efecto de sync
  // más abajo): reenviar TODO en cada cambio hacía que este dispositivo
  // pudiera pisar, con su propia copia vieja en memoria, el precio de OTRA
  // empresa que otro dispositivo acababa de guardar mientras tanto.
  const preciosDirtyRef = useRef(new Set());
  const setPreciosEmpresasTracked = (updater) => {
    setPreciosEmpresas(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      Object.keys(next).forEach(k => { if (next[k] !== prev[k]) preciosDirtyRef.current.add(k); });
      return next;
    });
  };

  const [empresas, setEmpresas] = useState(() => {
    try { const s = localStorage.getItem('empresas'); return s ? JSON.parse(s) : ['UGPS']; } catch { return ['UGPS']; }
  });
  const [showEmpresasModal, setShowEmpresasModal] = useState(false);
  const [showRespaldoModal, setShowRespaldoModal] = useState(false);
  // Antes esto siempre volvía a la primera empresa de la lista en cada
  // recarga (recargar la página, cerrar/abrir la app, o la actualización
  // automática) — si el usuario tenía otra empresa seleccionada, la vista se
  // cambiaba en silencio y todo lo cargado bajo esa otra empresa (trabajos,
  // fotos, OT...) parecía haber desaparecido, aunque seguía intacto en
  // Supabase. Ahora se recuerda la última empresa que el usuario eligió.
  const [empresaSeleccionada, setEmpresaSeleccionada] = useState(() => {
    try {
      const s = localStorage.getItem('empresas');
      const list = s ? JSON.parse(s) : ['UGPS'];
      const guardada = localStorage.getItem('empresaSeleccionada');
      if (guardada && list.includes(guardada)) return guardada;
      return list[0] || 'UGPS';
    } catch { return 'UGPS'; }
  });
  // Mes: se recuerda el último elegido mientras dure el mes calendario; al
  // empezar un mes nuevo vuelve al mes en curso (para no cargar trabajos
  // nuevos en un mes anterior por descuido).
  const mesActualLabel = (() => {
    const n = new Date();
    const m = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    return `${m[n.getMonth()]} ${n.getFullYear()}`;
  })();
  const [mesSeleccionado, setMesSeleccionado] = useState(() => {
    try {
      const g = JSON.parse(localStorage.getItem('mesSeleccionado') || 'null');
      if (g && g.enMes === mesActualLabel && g.mes) return g.mes;
    } catch {}
    return mesActualLabel;
  });
  useEffect(() => {
    localStorage.setItem('mesSeleccionado', JSON.stringify({ mes: mesSeleccionado, enMes: mesActualLabel }));
  }, [mesSeleccionado, mesActualLabel]);
  const [historialQ, setHistorialQ] = useState('');
  // Precarga en segundo plano las secciones de uso diario, sin frenar la apertura.
  useEffect(() => {
    const t = setTimeout(() => (window.requestIdleCallback || ((f) => f()))(precargar), 1200);
    return () => clearTimeout(t);
  }, []);
  // otQueue (tickets de OT pendientes) y fotosPendientes (tickets de
  // Registro Fotográfico) se acumulan igual: cada validación agrega un item
  // más a la cola, nunca se pisan — así se pueden validar varios vehículos
  // seguidos y resolver cada ticket por separado más tarde.
  const [otQueue, setOtQueue] = useState([]);
  // UF oficial compartida (cada mes se cobra con la UF de su último día)
  const [ufs, setUfs] = useState([]);
  useEffect(() => { cargarUF().then(setUfs); }, []);
  const [fotosPendientes, setFotosPendientes] = useState([]);
  const [actualizacionDisponible, setActualizacionDisponible] = useState(false);
  const versionActual = useRef(null);
  const [darkMode, setDarkMode] = useState(() => {
    // 'tema_v2': con el diseño claro técnico la app parte en modo claro
    const s = localStorage.getItem('tema_v2');
    return s !== null ? s === 'dark' : false;
  });

  useEffect(() => {
    document.body.classList.toggle('dark', darkMode);
    localStorage.setItem('tema_v2', darkMode ? 'dark' : 'light');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', darkMode ? '#0b1220' : '#0f172a');
  }, [darkMode]);

  // Botón "atrás" del celular: vuelve a Inicio en vez de cerrar la app
  useEffect(() => {
    const actual = window.history.state && window.history.state.view;
    if (actual === currentView) return;
    if (currentView === 'home' || (actual && actual !== 'home')) window.history.replaceState({ view: currentView }, '');
    else window.history.pushState({ view: currentView }, '');
  }, [currentView]);

  useEffect(() => {
    const alVolver = (e) => setCurrentView((e.state && e.state.view) || 'home');
    window.addEventListener('popstate', alVolver);
    return () => window.removeEventListener('popstate', alVolver);
  }, []);

  useEffect(() => {
    localStorage.setItem('empresas', JSON.stringify(empresas));
    if (empresas.length > 0 && !empresas.includes(empresaSeleccionada)) {
      setEmpresaSeleccionada(empresas[0]);
    }
  }, [empresas, empresaSeleccionada]);

  useEffect(() => {
    if (empresaSeleccionada) localStorage.setItem('empresaSeleccionada', empresaSeleccionada);
  }, [empresaSeleccionada]);

  const onRemoveEmpresa = async (nombre) => {
    setEmpresas(prev => prev.filter(x => x !== nombre));
    const err = await deleteFromTable('empresas', nombre);
    // Si la baja remota falla, revierte para no dejar el dispositivo
    // "creyendo" que la empresa se borró cuando en Supabase sigue existiendo.
    if (err) setEmpresas(prev => prev.includes(nombre) ? prev : [...prev, nombre]);
  };

  // Cargar desde Supabase al iniciar — única fuente de verdad. También se usa
  // para ponerse al día si la conexión en vivo se cortó un rato.
  const registro = useRef(crearRegistro()).current;
  const recargarDatos = async (estricto = false) => {
      // En una recarga por reconexión, si algo falla se deja todo como estaba
      // (en vez de mostrar listas vacías).
      const loadTable = estricto ? loadTableEstricto : loadTableBase;
      let t, en, er, em, cl, mat, emp, prec, fotos, fotosPend, otQ, cier;
      try {
      [t, en, er, em, cl, mat, emp, prec, fotos, fotosPend, otQ, cier] = await Promise.all([
        loadTable('trabajos'),
        loadTable('equipos_nuevos'),
        loadTable('equipos_retirados'),
        loadTable('equipos_malos'),
        loadTable('clientes'),
        loadTable('materiales'),
        loadTable('empresas'),
        loadTable('precios_empresa'),
        loadTable('fotos_trabajo'),
        loadTable('fotos_pendientes'),
        loadTable('ot_queue'),
        loadTable('cierres_mes'),
      ]);
      } catch (e) { console.error('recarga:', e); return; }
      setCierres(Object.fromEntries(cier.map(c => [c.id, c])));
      // Si Supabase ya tiene empresas guardadas, esas mandan (skip del eco de
      // sincronización). Si la tabla está vacía (proyecto recién conectado),
      // se deja el valor local/por-defecto y SÍ se sincroniza, para sembrar
      // la nube con lo que ya tenía este dispositivo.
      skipSync.current = { empresas: emp.length > 0, preciosEmpresas: true };
      setTrabajos(t.map(norm));
      setEquiposNuevos(en.map(norm));
      setEquiposRetirados(er.map(norm));
      setEquiposMalos(em.map(norm));
      // clientes/materiales también llevan "empresa": sin normalizar, un
      // registro guardado con un nombre viejo de empresa (ej. "LW" antes de
      // renombrarse a "Entel") deja de coincidir con el filtro por empresa
      // vigente y desaparece silenciosamente de la vista de esa empresa.
      setClientes((cl || []).map(norm));
      setMateriales((mat || []).map(norm));
      if (emp.length) setEmpresas(emp.map(e => e.nombre));
      setPreciosEmpresas(Object.fromEntries((prec || []).map(p => [p.empresa, p])));
      setFotosTrabajo((fotos || []).map(norm));
      setFotosPendientes((fotosPend || []).map(norm));
      // otQueue usa "_empresa" (no "empresa"), así que no pasa por norm() —
      // se deja tal cual se guardó.
      setOtQueue(otQ || []);
      // Lo recién descargado es exactamente lo que hay en la nube: no hay que reenviarlo.
      [['trabajos', t], ['equipos_nuevos', en], ['equipos_retirados', er], ['equipos_malos', em], ['clientes', cl],
       ['materiales', mat], ['fotos_trabajo', fotos], ['fotos_pendientes', fotosPend], ['ot_queue', otQ], ['cierres_mes', cier]]
        .forEach(([tabla, items]) => registro.sembrar(tabla, items));
      setLoaded(true);
  };
  useEffect(() => {
    recargarDatos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Sincronización con Supabase ──────────────────────────────────────────
  // Sólo se suben las filas nuevas o modificadas (ver lib/sync.js) — antes
  // cada cambio reenviaba la tabla completa. Las bajas van aparte, con
  // deleteFromTable, en el punto donde se borra cada cosa.
  const listas = [
    ['trabajos', trabajos], ['equipos_nuevos', equiposNuevos], ['equipos_retirados', equiposRetirados],
    ['equipos_malos', equiposMalos], ['clientes', clientes], ['fotos_trabajo', fotosTrabajo],
    ['fotos_pendientes', fotosPendientes], ['ot_queue', otQueue],
  ];
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => { listas.forEach(([tabla, items]) => registro.sincronizar(tabla, items)); }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trabajos, equiposNuevos, equiposRetirados, equiposMalos, clientes, fotosTrabajo, fotosPendientes, otQueue, loaded]);

  // Empresas: agregar sincroniza (upsert); quitar es explícito, ver onRemoveEmpresa.
  useEffect(() => {
    if (!loaded) return;
    if (skipSync.current.empresas) { skipSync.current.empresas = false; return; }
    const t = setTimeout(() => syncTable('empresas', empresas.map(nombre => ({ id: nombre, nombre }))), 300);
    return () => clearTimeout(t);
  }, [empresas, loaded]);

  // Precios por empresa (valor UF, valor km, servicios, accesorios) — sólo
  // reenvía las empresas realmente tocadas (preciosDirtyRef), no el mapa
  // completo: ver la nota en setPreciosEmpresasTracked.
  useEffect(() => {
    if (!loaded) return;
    if (skipSync.current.preciosEmpresas) { skipSync.current.preciosEmpresas = false; preciosDirtyRef.current.clear(); return; }
    if (!preciosDirtyRef.current.size) return;
    const empresasCambiadas = [...preciosDirtyRef.current];
    preciosDirtyRef.current.clear();
    const items = empresasCambiadas
      .filter(empresa => preciosEmpresas[empresa])
      .map(empresa => ({ id: empresa, empresa, ...preciosEmpresas[empresa] }));
    if (!items.length) return;
    const t = setTimeout(() => syncTable('precios_empresa', items), 300);
    return () => clearTimeout(t);
  }, [preciosEmpresas, loaded]);

  // Coherencia con "Valor de Trabajos": si se edita el precio de un
  // servicio/accesorio o el valor UF de una empresa, los trabajos YA
  // INGRESADOS de esa empresa reflejan el precio nuevo — salvo los de meses
  // cerrados (facturado/pagado), que quedan con el valor con que se cobraron.
  // Sólo lo que realmente cambió se sube (ver efecto de sincronización).
  useEffect(() => {
    if (!loaded || !trabajos.length) return;
    let hubo = false;
    const actualizados = trabajos.map(t => {
      // Mes facturado/pagado: se respeta el valor con que se cobró.
      if (cierres[claveCierre(t.empresa, t.mes)]) return t;
      const precios = preciosDe(t.empresa, preciosEmpresas);
      const nuevoUF = calcularUF(t.servicio, t.accesorios || [], precios);
      const nuevoUFStr = formatUF(nuevoUF);
      const valorUF = ufDelMes(ufs, t.mes)?.valor || precios.valorUF;
      const nuevoPesos = Math.round(nuevoUF * valorUF).toString();
      if (nuevoUFStr !== t.valorUF || nuevoPesos !== t.valorPesos) {
        hubo = true;
        return { ...t, valorUF: nuevoUFStr, valorPesos: nuevoPesos };
      }
      return t;
    });
    if (hubo) setTrabajos(actualizados);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preciosEmpresas, loaded, ufs]);

  useEffect(() => {
    if (!loaded) return;
    let active = true;
    const t = setTimeout(async () => {
      const err = await registro.sincronizar('materiales', materiales);
      if (!active) return;
      if (err) setMaterError(prev => prev || 'sync');
      else setMaterError(null);
    }, 300);
    return () => { active = false; clearTimeout(t); };
  }, [materiales, loaded, registro]);

  // Realtime: recibe cambios de otros dispositivos en vivo. Cada evento trae
  // la fila cambiada, así que se aplica directo sobre la lista local (antes
  // cada evento volvía a descargar la tabla completa). Lo recibido se marca
  // como "ya en la nube" para no reenviarlo de vuelta.
  useEffect(() => {
    if (!loaded) return;
    const vivo = (tabla, setter, mapFn) => (payload) => {
      if (payload.eventType === 'DELETE') registro.quitar(tabla, payload.old?.id);
      else if (payload.new?.data) registro.marcar(tabla, payload.new.data);
      setter(prev => aplicarEvento(prev, payload, mapFn));
    };
    const pg = (table) => ({ event: '*', schema: 'public', table });
    let conectadoAntes = false;
    const ch = supabase.channel('live_sync')
      .on('postgres_changes', pg('trabajos'), vivo('trabajos', setTrabajos, norm))
      .on('postgres_changes', pg('equipos_nuevos'), vivo('equipos_nuevos', setEquiposNuevos, norm))
      .on('postgres_changes', pg('equipos_retirados'), vivo('equipos_retirados', setEquiposRetirados, norm))
      .on('postgres_changes', pg('equipos_malos'), vivo('equipos_malos', setEquiposMalos, norm))
      .on('postgres_changes', pg('clientes'), vivo('clientes', setClientes, norm))
      .on('postgres_changes', pg('fotos_trabajo'), vivo('fotos_trabajo', setFotosTrabajo, norm))
      .on('postgres_changes', pg('fotos_pendientes'), vivo('fotos_pendientes', setFotosPendientes, norm))
      .on('postgres_changes', pg('ot_queue'), vivo('ot_queue', setOtQueue))
      .on('postgres_changes', pg('materiales'), vivo('materiales', setMateriales, norm))
      .on('postgres_changes', pg('cierres_mes'), (payload) => setCierres(prev => {
        if (payload.eventType === 'DELETE') { const n = { ...prev }; delete n[payload.old?.id]; return n; }
        return payload.new?.data ? { ...prev, [payload.new.id]: payload.new.data } : prev;
      }))
      // Empresas y precios son tablas chicas de configuración: se recargan enteras.
      .on('postgres_changes', pg('empresas'),
        async () => { const d = await loadTableBase('empresas'); skipSync.current.empresas = true; setEmpresas(d.map(e => e.nombre)); })
      .on('postgres_changes', pg('precios_empresa'),
        async () => { const d = await loadTableBase('precios_empresa'); skipSync.current.preciosEmpresas = true; setPreciosEmpresas(Object.fromEntries(d.map(p => [p.empresa, p]))); })
      .subscribe((status) => {
        // Si la conexión en vivo se cortó y volvió, pudo perderse algún
        // evento en el intermedio: se recarga todo una vez para quedar al día.
        if (status === 'SUBSCRIBED') { if (conectadoAntes) recargarDatos(true); conectadoAntes = true; }
      });
    return () => supabase.removeChannel(ch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  // Cierra (facturado/pagado) o reabre un mes de una empresa. Guarda una foto
  // de los totales al momento del cierre como referencia.
  const guardarCierre = async (empresa, mes, estado) => {
    const id = claveCierre(empresa, mes);
    if (!estado) {
      const prev = cierres[id];
      setCierres(c => { const n = { ...c }; delete n[id]; return n; });
      if (await deleteFromTable('cierres_mes', id)) setCierres(c => ({ ...c, [id]: prev }));
      return;
    }
    const delMes = trabajos.filter(t => t.empresa === empresa && t.mes === mes);
    const ahora = new Date().toISOString();
    const item = {
      ...(cierres[id] || {}), id, empresa, mes, estado,
      [estado === 'pagado' ? 'fechaPagado' : 'fechaFacturado']: ahora,
      cantidad: delMes.length,
      totalUF: delMes.reduce((a, t) => a + (parseFloat(t.valorUF) || 0), 0),
      totalPesos: delMes.reduce((a, t) => a + (Number(t.valorPesos) || 0), 0),
    };
    setCierres(c => ({ ...c, [id]: item }));
    await syncTable('cierres_mes', [item]);
  };

  // Reenvía todo el estado actual a Supabase (upsert, no borra nada): lo usa
  // el aviso de conexión al tocar "Reintentar" o cuando vuelve internet.
  const estadoRef = useRef({});
  estadoRef.current = { trabajos, equiposNuevos, equiposRetirados, equiposMalos, clientes, materiales, fotosTrabajo, fotosPendientes, otQueue, cierres };
  const reintentarSync = useRef(async () => {
    const e = estadoRef.current;
    const pares = [['trabajos', e.trabajos], ['equipos_nuevos', e.equiposNuevos], ['equipos_retirados', e.equiposRetirados],
      ['equipos_malos', e.equiposMalos], ['clientes', e.clientes], ['materiales', e.materiales], ['fotos_trabajo', e.fotosTrabajo],
      ['fotos_pendientes', e.fotosPendientes], ['ot_queue', e.otQueue], ['cierres_mes', Object.values(e.cierres)]];
    for (const [tabla, items] of pares) { if (await registro.sincronizar(tabla, items)) return; }
  }).current;

  // Avisa cuando Netlify publicó una versión nueva de la app. Usa
  // asset-manifest.json — lo genera react-scripts en cada build sin
  // depender de ningún script propio (a diferencia de un archivo de
  // versión escrito a mano, que sólo se actualiza si el comando de build
  // configurado en Netlify realmente dispara ese script) — y su nombre de
  // archivo principal (main.[hash].js) cambia únicamente cuando el código
  // servido realmente cambió. Si al comparar difiere del que se cargó al
  // abrir la app, muestra el aviso para recargar. No usa un service worker
  // (el anterior dejaba dispositivos atrapados en versiones viejas — ver
  // src/index.js).
  useEffect(() => {
    const revisar = async () => {
      try {
        const res = await fetch(`/asset-manifest.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const { files } = await res.json();
        const version = files?.['main.js'];
        if (!version) return;
        if (versionActual.current === null) { versionActual.current = version; return; }
        if (version !== versionActual.current) setActualizacionDisponible(true);
      } catch { /* sin conexión; se vuelve a intentar en el próximo ciclo */ }
    };
    revisar();
    const intervalo = setInterval(revisar, 2 * 60 * 1000);
    const alVolver = () => { if (document.visibilityState === 'visible') revisar(); };
    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener('focus', revisar);
    return () => {
      clearInterval(intervalo);
      document.removeEventListener('visibilitychange', alVolver);
      window.removeEventListener('focus', revisar);
    };
  }, []);

  return (
    <div className="font-sans" style={actualizacionDisponible ? { paddingTop: 44 } : undefined}>
      {actualizacionDisponible && (
        <div style={{
          position:'fixed', top:0, left:0, right:0, zIndex:2000,
          display:'flex', alignItems:'center', justifyContent:'center', gap:12, flexWrap:'wrap',
          padding:'10px 16px', background:'#3b82f6', color:'#fff',
          fontFamily:'Quantico', fontSize:'0.75em', fontWeight:'bold', textTransform:'uppercase',
          boxShadow:'0 2px 10px rgba(0,0,0,0.25)',
        }}>
          <span>🔄 Hay una actualización disponible. Recarga la página para continuar.</span>
          <button onClick={() => window.location.reload()} className="btn btn-secondary"
            style={{ fontSize:'1em', padding:'4px 12px', background:'#fff', color:'#3b82f6', borderColor:'#fff' }}>
            Recargar ahora
          </button>
        </div>
      )}

      {DEMO && (
        <div className="demo-banner">
          <span>MODO DEMO · datos de ejemplo</span>
          <button onClick={reiniciarDemo}>Reiniciar</button>
        </div>
      )}

      <BannerConexion onReintentar={reintentarSync} />

      {currentView !== 'escaner' && (
        <BarraNavegacion currentView={currentView} setCurrentView={setCurrentView}
          darkMode={darkMode} setDarkMode={setDarkMode} />
      )}

      {admin && showEmpresasModal && (
        <EmpresasModal empresas={empresas} setEmpresas={setEmpresas} onRemove={onRemoveEmpresa} onClose={() => setShowEmpresasModal(false)} />
      )}

      {admin && showRespaldoModal && (
        <RespaldoModal onClose={() => setShowRespaldoModal(false)} />
      )}

      {currentView === 'home' && <Home setCurrentView={setCurrentView} darkMode={darkMode} setDarkMode={setDarkMode}
        empresas={empresas} onManageEmpresas={() => setShowEmpresasModal(true)}
        onRespaldo={() => setShowRespaldoModal(true)}
        admin={admin} nombreUsuario={nombreDe(session)} onLogout={cerrarSesion}
        alertasStock={totalAlertas(empresas, equiposNuevos, materiales)}
        recordatorio={<RecordatorioCierre trabajos={trabajos} cierres={cierres} otQueue={otQueue}
          setCurrentView={setCurrentView} setEmpresaSeleccionada={setEmpresaSeleccionada} setMesSeleccionado={setMesSeleccionado} />} />}

      <Suspense fallback={<CargandoVista />}>
      {currentView === 'trabajos' && (
        <Trabajos setCurrentView={setCurrentView} trabajos={trabajos} setTrabajos={setTrabajos}
          empresas={empresas} empresaSeleccionada={empresaSeleccionada} setEmpresaSeleccionada={setEmpresaSeleccionada}
          mesSeleccionado={mesSeleccionado} setMesSeleccionado={setMesSeleccionado}
          equiposNuevos={equiposNuevos} setEquiposNuevos={setEquiposNuevos}
          equiposRetirados={equiposRetirados} setEquiposRetirados={setEquiposRetirados}
          clientes={clientes} setClientes={setClientes}
          preciosEmpresas={preciosEmpresas} setPreciosEmpresas={setPreciosEmpresasTracked}
          cierres={cierres} guardarCierre={guardarCierre} admin={admin} ufs={ufs} />
      )}

      {currentView === 'valores' && (
        <ValoresTrabajos setCurrentView={setCurrentView} empresas={empresas}
          empresaSeleccionada={empresaSeleccionada} setEmpresaSeleccionada={setEmpresaSeleccionada}
          preciosEmpresas={preciosEmpresas} setPreciosEmpresas={setPreciosEmpresasTracked} ufs={ufs} />
      )}

      {currentView === 'clientes' && (
        <Clientes setCurrentView={setCurrentView} clientes={clientes} setClientes={setClientes} empresas={empresas}
          empresaSeleccionada={empresaSeleccionada} setEmpresaSeleccionada={setEmpresaSeleccionada} />
      )}

      {FEATURES.registroFotografico && currentView === 'fotostrabajo' && (
        <FotosTrabajo setCurrentView={setCurrentView} registros={fotosTrabajo} setRegistros={setFotosTrabajo} empresas={empresas}
          empresaSeleccionada={empresaSeleccionada} setEmpresaSeleccionada={setEmpresaSeleccionada}
          pendientes={fotosPendientes} setPendientes={setFotosPendientes} />
      )}

      {currentView === 'ganancias' && (
        <Ganancias setCurrentView={setCurrentView} trabajos={trabajos} empresas={empresas} preciosEmpresas={preciosEmpresas}
          mesSeleccionado={mesSeleccionado} setMesSeleccionado={setMesSeleccionado} />
      )}

      {currentView === 'agenda' && (
        <Agenda setCurrentView={setCurrentView} empresas={empresas} empresaSeleccionada={empresaSeleccionada}
          clientes={clientes} setClientes={setClientes} />
      )}

      {currentView === 'historial' && (
        <HistorialPatente key={historialQ} setCurrentView={setCurrentView} trabajos={trabajos}
          equiposRetirados={equiposRetirados} equiposMalos={equiposMalos} patenteInicial={historialQ} />
      )}

      {currentView === 'buscar' && (
        <Buscador trabajos={trabajos} clientes={clientes} equiposNuevos={equiposNuevos}
          equiposRetirados={equiposRetirados} equiposMalos={equiposMalos} materiales={materiales}
          setCurrentView={setCurrentView} setEmpresaSeleccionada={setEmpresaSeleccionada} setMesSeleccionado={setMesSeleccionado}
          abrirHistorial={(p) => { setHistorialQ(p); setCurrentView('historial'); }} />
      )}

      {currentView === 'dashboard' && (
        <Dashboard setCurrentView={setCurrentView} trabajos={trabajos} empresas={empresas}
          mesSeleccionado={mesSeleccionado} setMesSeleccionado={setMesSeleccionado}
          preciosEmpresas={preciosEmpresas} />
      )}

      {currentView === 'ordenes' && (
        <OrdenesTrabajo setCurrentView={setCurrentView} empresas={empresas}
          empresaSeleccionada={empresaSeleccionada} setEmpresaSeleccionada={setEmpresaSeleccionada}
          clientes={clientes} setClientes={setClientes} otQueue={otQueue} setOtQueue={setOtQueue} />
      )}

      {currentView === 'escaner' && (
        <EscanerGPS setCurrentView={setCurrentView} returnView={escanerReturn}
          equiposNuevos={equiposNuevos} setEquiposNuevos={setEquiposNuevos}
          equiposRetirados={equiposRetirados} setEquiposRetirados={setEquiposRetirados}
          equiposMalos={equiposMalos} setEquiposMalos={setEquiposMalos}
          empresas={empresas} empresaSeleccionada={empresaSeleccionada} />
      )}

      {currentView === 'validacion' && (
        <ValidacionWhatsapp setCurrentView={setCurrentView} empresas={empresas}
          equiposNuevos={equiposNuevos} setEquiposNuevos={setEquiposNuevos}
          equiposRetirados={equiposRetirados} setEquiposRetirados={setEquiposRetirados}
          equiposMalos={equiposMalos} setEquiposMalos={setEquiposMalos}
          trabajos={trabajos} setTrabajos={setTrabajos}
          clientes={clientes} setClientes={setClientes}
          materiales={materiales} setMateriales={setMateriales}
          mesSeleccionado={mesSeleccionado} setMesSeleccionado={setMesSeleccionado} setOtQueue={setOtQueue}
          empresaSeleccionada={empresaSeleccionada} setEmpresaSeleccionada={setEmpresaSeleccionada}
          setFotosPendientes={FEATURES.registroFotografico ? setFotosPendientes : undefined}
          cierres={cierres} ufs={ufs}
          preciosEmpresas={preciosEmpresas} />
      )}

      {(currentView === 'materiales' || currentView === 'equipos') && (
        <Materiales setCurrentView={setCurrentView}
          equiposNuevos={equiposNuevos} setEquiposNuevos={setEquiposNuevos}
          equiposRetirados={equiposRetirados} setEquiposRetirados={setEquiposRetirados}
          equiposMalos={equiposMalos} setEquiposMalos={setEquiposMalos}
          materiales={materiales} setMateriales={setMateriales}
          empresas={empresas} empresaSeleccionada={empresaSeleccionada} setEmpresaSeleccionada={setEmpresaSeleccionada}
          onOpenScanner={() => { setEscanerReturn('materiales'); setCurrentView('escaner'); }}
          dbError={materError} />
      )}
      </Suspense>
    </div>
  );
};

export default App;
