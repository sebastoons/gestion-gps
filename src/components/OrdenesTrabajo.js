import React, { useState, useEffect, useRef } from 'react';
import { Plus, Download, Search, ChevronLeft, X, Trash2, Check, Home as HomeIcon, ChevronDown, ChevronUp, FileImage, Eye, Send, Mail, Link2, Copy } from 'lucide-react';
import { aplicarEvento } from '../lib/sync';
import { supabase, loadTable, syncTable, deleteFromTable, nextOtNumero, agregarOActualizarCliente, subirPdfOT } from '../lib/supabase';
import { formatFecha } from '../utils/dateUtils';
import '../styles/OrdenesTrabajo.css';
import { cargarHtml2canvas, cargarJsPDF } from '../utils/pdfLibs';

const REGIONES = [
  'Arica y Parinacota','Tarapacá','Antofagasta','Atacama','Coquimbo','Valparaíso',
  'Metropolitana de Santiago',"O'Higgins",'Maule','Ñuble','Biobío','Araucanía',
  'Los Ríos','Los Lagos','Aysén','Magallanes'
];
const CIUDADES = {
  'Arica y Parinacota':['Arica','Putre'],
  'Tarapacá':['Iquique','Alto Hospicio','Pozo Almonte'],
  'Antofagasta':['Antofagasta','Calama','Tocopilla','Mejillones'],
  'Atacama':['Copiapó','Vallenar','Caldera'],
  'Coquimbo':['La Serena','Coquimbo','Ovalle','Vicuña'],
  'Valparaíso':['Valparaíso','Viña del Mar','Quilpué','Villa Alemana','San Antonio','Quillota'],
  'Metropolitana de Santiago':['Santiago','Puente Alto','Maipú','La Florida','Las Condes','Providencia','Ñuñoa','San Bernardo','Pudahuel','Vitacura'],
  "O'Higgins":['Rancagua','San Fernando','Rengo','Machalí'],
  'Maule':['Talca','Curicó','Linares','Constitución'],
  'Ñuble':['Chillán','Bulnes','San Carlos'],
  'Biobío':['Concepción','Talcahuano','Los Ángeles','Chiguayante'],
  'Araucanía':['Temuco','Villarrica','Pucón','Angol'],
  'Los Ríos':['Valdivia','La Unión','Río Bueno'],
  'Los Lagos':['Puerto Montt','Osorno','Castro','Ancud'],
  'Aysén':['Coyhaique','Puerto Aysén'],
  'Magallanes':['Punta Arenas','Puerto Natales'],
};
const COMUNAS = {
  // Región Metropolitana — todas las 52 comunas bajo "Santiago"
  'Santiago':[
    'Alhué','Buin','Calera de Tango','Cerrillos','Cerro Navia','Colina','Conchalí',
    'Curacaví','El Bosque','El Monte','Estación Central','Huechuraba','Independencia',
    'Isla de Maipo','La Cisterna','La Florida','La Granja','La Pintana','La Reina',
    'Lampa','Las Condes','Lo Barnechea','Lo Espejo','Lo Prado','Macul','Maipú',
    'María Pinto','Melipilla','Ñuñoa','Padre Hurtado','Paine','Pedro Aguirre Cerda',
    'Peñaflor','Peñalolén','Pirque','Providencia','Pudahuel','Puente Alto','Quilicura',
    'Quinta Normal','Recoleta','Renca','San Bernardo','San José de Maipo','San Miguel',
    'San Pedro','Santiago Centro','Talagante','Tiltil','Vitacura'
  ],
  'Puente Alto':['Puente Alto'],'Maipú':['Maipú'],'La Florida':['La Florida'],
  'Las Condes':['Las Condes'],'Providencia':['Providencia'],'Ñuñoa':['Ñuñoa'],
  'San Bernardo':['San Bernardo'],'Pudahuel':['Pudahuel'],'Vitacura':['Vitacura'],
  'Valparaíso':['Valparaíso','Casablanca','Quintero','Puchuncaví'],
  'Viña del Mar':['Viña del Mar','Concón'],'Quilpué':['Quilpué'],'Villa Alemana':['Villa Alemana'],
  'San Antonio':['San Antonio','Cartagena','El Tabo','El Quisco','Algarrobo','Santo Domingo'],
  'Quillota':['Quillota','La Cruz','La Calera','Hijuelas','Nogales'],
  'Concepción':['Concepción','Chiguayante','Penco','Hualqui','Santa Juana','Florida'],
  'Talcahuano':['Talcahuano','Hualpén'],'Los Ángeles':['Los Ángeles','Mulchén','Nacimiento'],
  'Temuco':['Temuco','Padre Las Casas','Vilcún','Lautaro'],
  'Villarrica':['Villarrica'],'Pucón':['Pucón'],'Angol':['Angol'],
  'Antofagasta':['Antofagasta'],'Calama':['Calama','Ollagüe'],'Tocopilla':['Tocopilla'],
  'La Serena':['La Serena','Vicuña'],'Coquimbo':['Coquimbo'],'Ovalle':['Ovalle','Monte Patria'],
  'Iquique':['Iquique','Alto Hospicio'],'Alto Hospicio':['Alto Hospicio'],'Pozo Almonte':['Pozo Almonte'],
  'Arica':['Arica','Camarones','General Lagos','Putre'],
  'Rancagua':['Rancagua','Machalí','Graneros','Codegua'],
  'San Fernando':['San Fernando','Chimbarongo'],'Rengo':['Rengo','Olivar'],
  'Talca':['Talca','Maule','San Clemente','Pelarco'],
  'Curicó':['Curicó','Teno','Romeral'],'Linares':['Linares','Longaví'],
  'Chillán':['Chillán','Chillán Viejo','Bulnes','San Carlos'],
  'Valdivia':['Valdivia','Mariquina','Lanco'],'La Unión':['La Unión'],
  'Puerto Montt':['Puerto Montt','Puerto Varas','Calbuco','Maullín'],
  'Osorno':['Osorno','Puerto Octay','San Pablo'],
  'Castro':['Castro','Ancud','Quellón','Quemchi'],
  'Copiapó':['Copiapó','Caldera','Tierra Amarilla'],
  'Vallenar':['Vallenar','Alto del Carmen'],
  'Coyhaique':['Coyhaique'],'Puerto Aysén':['Puerto Aysén'],
  'Punta Arenas':['Punta Arenas','Natales','Puerto Natales'],
};

const MARCAS = [
  'Alfa Romeo','Audi','BAIC','BMW','BYD','Changan','Chery','Chevrolet','Citroën',
  'DAF','DFSK','Dodge','Dongfeng','Fiat','Ford','Foton','Geely','Great Wall',
  'Haval','Hino','Honda','Hyundai','Isuzu','Iveco','JAC','JMC','Jeep','Kenworth',
  'Kia','Lada','Land Rover','Lexus','MAN','MG','Mahindra','Maxus','Mazda',
  'Mercedes-Benz','Mitsubishi','Nissan','Omoda','Opel','Peugeot','Porsche','Ram',
  'Renault','Scania','Seat','Skoda','Ssangyong','Subaru','Suzuki','Tata',
  'Toyota','Volkswagen','Volvo','Wuling','Otros'
];
const COLORES = ['Blanco','Negro','Gris','Plata','Rojo','Azul','Verde','Amarillo','Naranja','Café/Marrón','Beige','Celeste','Morado','Otro'];
const AÑOS = Array.from({length:37},(_,i)=>String(2026-i));
const TECNICOS = ['Sebastian Parra'];
const EMPRESAS_INST = ['Sebastian Parra'];
const ACCESORIOS_GPS = ['Inmovilización','SOS','Dallas','Buzzer','Edata','Sensor T°','Sensor Puerta'];
const SERVICIOS = ['Instalación','Desinstalación','Mantención','Reinstalación','Visita Fallida'];
const CHECKLIST_ITEMS = ['Batería','Check Engine','Error tablero inst.','A/C','Radio','Intermitentes'];

const makeOT = () => ({
  fecha: new Date().toISOString().split('T')[0],
  nombreCliente: '',
  tipoServicio:'Instalación', region:'', ciudad:'', comuna:'',
  tecnico:'Sebastian Parra', empresaInstaladora:'Sebastian Parra',
  ppu:'', marca:'', modelo:'', anio:'', color:'', kilometraje:'',
  imeiIn:'', imeiOut:'', accesoriosGPS:[],
  checklist: Object.fromEntries(CHECKLIST_ITEMS.map(k=>[k,{estado:'NA',nota:''}])),
  observaciones:'',
});

const showImeiIn  = s => ['Instalación','Mantención','Reinstalación'].includes(s);
const showImeiOut = s => ['Desinstalación','Mantención'].includes(s);

// ── AccesoriosDropdown ────────────────────────────────────────────────────────
const AccesoriosDropdown = ({ selected, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(()=>{
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown',h);
    return ()=>document.removeEventListener('mousedown',h);
  },[]);
  const toggle = acc => onChange(selected.includes(acc)?selected.filter(a=>a!==acc):[...selected,acc]);
  return (
    <div ref={ref} style={{position:'relative'}}>
      <div className="acc-trigger" onClick={()=>setOpen(!open)}>
        <span>{selected.length===0?'Seleccionar accesorios...':selected.join(', ')}</span>
        <ChevronDown size={13} style={{flexShrink:0}}/>
      </div>
      {open && (
        <div className="acc-menu">
          {ACCESORIOS_GPS.map(acc=>(
            <label key={acc} className="acc-item">
              <input type="checkbox" checked={selected.includes(acc)} onChange={()=>toggle(acc)}/>{acc}
            </label>
          ))}
        </div>
      )}
    </div>
  );
};

// ── ChecklistRow (formulario) ─────────────────────────────────────────────────
const ChecklistRow = ({ item, estado, onChange }) => {
  const cycle = () => onChange(estado==='NA'?'OK':estado==='OK'?'DETALLE':'NA');
  const bg={NA:'#d1d5db',OK:'#16a34a',DETALLE:'#dc2626'}[estado];
  return (
    <div className="cl-item">
      <button type="button" className="cl-box" style={{background:bg}} onClick={cycle}>
        {estado==='OK'&&'✓'}{estado==='DETALLE'&&'!'}
      </button>
      <span className="cl-label">{item}</span>
    </div>
  );
};

// ── EmpresaLogos ──────────────────────────────────────────────────────────────
const normEmpresa = (s) => (s||'').toLowerCase().replace(/\s+/g,'');
const EmpresaLogos = ({ empresa }) => {
  const n = normEmpresa(empresa);
  if (n === 'ugps') return <div className="ot-logos-wrap"><img src="/logos/ugps.png" alt="UGPS" className="ot-logo-img"/></div>;
  if (n === 'megagps') return <div className="ot-logos-wrap"><img src="/logos/megagps.png" alt="Mega GPS" className="ot-logo-img"/></div>;
  if (n === 'mavigps') return <div className="ot-logos-wrap"><img src="/logos/mavigps.png" alt="Mavi GPS" className="ot-logo-img"/></div>;
  return null;
};

// ── OTField ───────────────────────────────────────────────────────────────────
const OTField = ({ l, v, full }) => (
  <div className={`otd-field${full?' full':''}`}>
    <span className="otd-k">{l}</span>
    <span className="otd-v">{v||'—'}</span>
  </div>
);

// ── OTDoc ─────────────────────────────────────────────────────────────────────
// "nombreCliente" es la empresa/cliente para la que se hizo el trabajo (ej.
// "Sociedad Terra Verde") — dato del propio trabajo, va en el encabezado y en
// la sección CLIENTE. "receptor" es quién físicamente recibe y firma la OT
// (puede ser cualquiera presente en terreno, no necesariamente alguien de esa
// empresa) — va sólo en RECEPCIÓN, junto a su correo y firma.
export const OTDoc = ({ ot, numero, empresa, nombreCliente, receptor, correo, firma, aceptacion }) => {
  const esVF = ot.tipoServicio==='Visita Fallida';
  const cl = ot.checklist||{};
  const clBg = {NA:'#d1d5db',OK:'#16a34a',DETALLE:'#dc2626'};
  const inIn=showImeiIn(ot.tipoServicio), inOut=showImeiOut(ot.tipoServicio);
  return (
    <div className="otd">
      <div className="otd-hdr">
        <EmpresaLogos empresa={empresa}/>
        <div className="otd-hdr-mid">
          <span className="otd-title">ORDEN DE TRABAJO</span>
          <span className="otd-sub">{nombreCliente}</span>
        </div>
        <div className="otd-num-wrap">
          <span className="otd-num-lbl">N°</span>
          <span className="otd-num">{numero}</span>
        </div>
      </div>

      {ot.ppu&&(
        <div className="otd-ppu-bar">
          <span className="otd-ppu-lbl">PPU</span>
          <span className="otd-ppu">{ot.ppu}</span>
        </div>
      )}

      <div className="otd-body">
        <div className="otd-sec">
          <div className="otd-sec-ttl">SERVICIO</div>
          <div className="otd-rows">
            <OTField l="TIPO" v={ot.tipoServicio}/>
            <OTField l="FECHA" v={formatFecha(ot.fecha)}/>
            <OTField l="TÉCNICO" v={ot.tecnico}/>
            <OTField l="INSTALADORA" v={ot.empresaInstaladora}/>
          </div>
        </div>

        <div className="otd-sec">
          <div className="otd-sec-ttl">CLIENTE</div>
          <div className="otd-rows">
            <OTField l="NOMBRE" v={nombreCliente} full/>
            <OTField l="REGIÓN" v={ot.region}/>
            <OTField l="CIUDAD" v={ot.ciudad}/>
            <OTField l="COMUNA" v={ot.comuna}/>
          </div>
        </div>

        {!esVF&&<>
          <div className="otd-sec">
            <div className="otd-sec-ttl">DATOS DEL VEHÍCULO</div>
            <div className="otd-rows">
              <OTField l="PPU" v={ot.ppu}/>
              <OTField l="MARCA" v={ot.marca}/>
              <OTField l="MODELO" v={ot.modelo}/>
              <OTField l="AÑO" v={ot.anio}/>
              <OTField l="COLOR" v={ot.color}/>
              <OTField l="ODÓMETRO" v={ot.kilometraje?`${ot.kilometraje} km`:''}/>
            </div>
          </div>

          <div className="otd-sec">
            <div className="otd-sec-ttl">GPS</div>
            <div className="otd-rows">
              {inIn&&<OTField l="IMEI IN" v={ot.imeiIn}/>}
              {inOut&&<OTField l="IMEI OUT" v={ot.imeiOut}/>}
              <OTField l="ACCESORIOS" v={ot.accesoriosGPS?.join(', ')||'—'} full/>
            </div>
          </div>

          <div className="otd-sec">
            <div className="otd-sec-ttl">CHECK LIST</div>
            <div className="otd-cl-grid">
              {CHECKLIST_ITEMS.map(item=>{
                const d=cl[item]||{estado:'NA'};
                return(
                  <div key={item} className="otd-cl-item">
                    <span className="otd-cl-box" style={{background:clBg[d.estado]||'#d1d5db'}}>
                      {d.estado==='OK'&&'✓'}{d.estado==='DETALLE'&&'!'}
                    </span>
                    <span className="otd-cl-lbl">{item}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </>}

        <div className="otd-sec">
          <div className="otd-sec-ttl">OBSERVACIONES</div>
          <div className="otd-obs">{ot.observaciones||'—'}</div>
        </div>

        <div className="otd-sec">
          <div className="otd-sec-ttl">RECEPCIÓN</div>
          <div className="otd-rows">
            <OTField l="NOMBRE" v={receptor} full/>
            <OTField l="CORREO" v={correo}/>
          </div>
          <div className="otd-acept">
            <span className="otd-cl-box" style={{background:aceptacion?'#16a34a':'#d1d5db',flexShrink:0,marginTop:1}}>
              {aceptacion&&'✓'}
            </span>
            <span className="otd-acept-txt">Declaro haber recibido el vehículo en las condiciones técnicas descritas, conforme a las actividades realizadas, sin observaciones ni reclamos.</span>
          </div>
          <div className="otd-firma-box">
            {firma?<img src={firma} alt="Firma" className="otd-firma-img"/>:<span className="otd-firma-empty">_______________</span>}
            <div className="otd-firma-lbl">Firma del cliente</div>
          </div>
        </div>
      </div>

      <div className="otd-footer">
        <span>{receptor} · {formatFecha(ot.fecha)} · La firma acredita autorización y conformidad.</span>
        <img src="/logo.svg" alt="ServITrak" className="otd-footer-logo"/>
      </div>
    </div>
  );
};

// ── PDF ───────────────────────────────────────────────────────────────────────
const generarPdf = async (elementId) => {
  const el = document.getElementById(elementId);
  if (!el) return null;
  const canvas = await (await cargarHtml2canvas())(el,{scale:2,backgroundColor:'#fff',useCORS:true,logging:false});
  const m=6, pageW=210;
  const contentW=pageW-m*2, contentH=(canvas.height*contentW)/canvas.width;
  const pdf = new (await cargarJsPDF())({orientation:'portrait',unit:'mm',format:[pageW, contentH+m*2]});
  pdf.addImage(canvas.toDataURL('image/png',1.0),'PNG',m,m,contentW,contentH);
  return pdf;
};
const downloadPDF = async (elementId, filename) => {
  try { const pdf = await generarPdf(elementId); if (pdf) pdf.save(`${filename}.pdf`); }
  catch(e){ console.error(e); alert('Error al generar PDF.'); }
};

// ── Firma a distancia ───────────────────────────────────────────────────────
// La OT se guarda sin firma y con un token; el cliente abre el enlace (sin
// login), revisa la OT y firma desde su celular. El enlace vence en 7 días.
const DIAS_ENLACE = 7;
const enlaceFirma = (token) => `${window.location.origin}/?firmar=${token}`;
const nuevoToken = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}${Math.random()}`).replace(/[^a-z0-9]/gi, '') + Math.random().toString(36).slice(2, 8);
const venceEn = () => new Date(Date.now() + DIAS_ENLACE * 86400000).toISOString();
const mensajeFirma = (numeros, empresa, token) =>
  `Hola, te enviamos la Orden de Trabajo N° ${numeros} de ${empresa} para tu revisión y firma. Puedes firmarla desde tu celular aquí: ${enlaceFirma(token)}`;
const abrirWhatsApp = (telefono, texto) => {
  const num = normalizarFono(telefono || '');
  window.open(`https://wa.me/${num}?text=${encodeURIComponent(texto)}`, '_blank');
};

// ── Envío de la OT por WhatsApp o correo ─────────────────────────────────────
// El PDF se sube a la nube y se envía un enlace (WhatsApp y el correo no
// permiten adjuntar archivos desde un enlace directo).
const normalizarFono = (t) => {
  const d = (t || '').replace(/\D/g, '');
  if (d.length === 9 && d.startsWith('9')) return '56' + d;
  if (d.length === 8) return '569' + d;
  return d;
};
const enviarOT = async (elementId, { numero, empresa, nombreCliente, telefono, correo }, canal, preparar) => {
  let destino = canal === 'whatsapp' ? telefono : correo;
  if (!destino) {
    destino = window.prompt(canal === 'whatsapp' ? 'Número de WhatsApp del cliente (ej. 912345678):' : 'Correo del cliente:');
    if (!destino) return;
  }
  // La ventana se abre antes de esperar el PDF: si se abre después, el
  // celular la bloquea como ventana emergente.
  const ventana = canal === 'whatsapp' ? window.open('', '_blank') : null;
  try {
    if (preparar) await preparar();
    const pdf = await generarPdf(elementId);
    const url = await subirPdfOT(pdf.output('blob'), `OT-${numero}`);
    const texto = `Hola, te enviamos la Orden de Trabajo N° ${numero} de ${empresa}${nombreCliente ? ` (${nombreCliente})` : ''}.\nPuedes verla y descargarla aquí: ${url}`;
    if (canal === 'whatsapp') {
      const wa = `https://wa.me/${normalizarFono(destino)}?text=${encodeURIComponent(texto)}`;
      if (ventana) ventana.location.href = wa; else window.location.href = wa;
    } else {
      window.location.href = `mailto:${destino.trim()}?subject=${encodeURIComponent(`Orden de Trabajo N° ${numero} — ${empresa}`)}&body=${encodeURIComponent(texto)}`;
    }
  } catch (e) {
    if (ventana) ventana.close();
    console.error('enviar OT:', e);
    alert('❌ No se pudo preparar el envío. Revisa tu conexión e intenta de nuevo.');
  }
};
// "preparar" (opcional): deja listo el documento a capturar antes de generar
// el PDF (ej. renderizar una OT del historial). "alTerminar" lo deshace.
const BotonesEnvio = ({ elementId, datos, enviando, setEnviando, preparar, alTerminar, size = 14 }) => {
  const enviar = async (canal) => {
    setEnviando(true);
    await enviarOT(elementId, datos, canal, preparar);
    setEnviando(false);
    if (alTerminar) alTerminar();
  };
  return (
    <>
      <button className="btn btn-success" disabled={enviando} style={{ background:'#25d366', borderColor:'#25d366' }} onClick={() => enviar('whatsapp')}>
        <Send size={size}/> {enviando ? 'Preparando...' : 'WhatsApp'}
      </button>
      <button className="btn btn-secondary" disabled={enviando} onClick={() => enviar('correo')}>
        <Mail size={size}/> Correo
      </button>
    </>
  );
};

const downloadImage = async (elementId, filename) => {
  const el = document.getElementById(elementId);
  if (!el) return;
  try {
    const canvas = await (await cargarHtml2canvas())(el,{scale:2,backgroundColor:'#fff',useCORS:true,logging:false});
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/jpeg', 0.92);
    a.download = `${filename}.jpg`;
    a.click();
  } catch(e){ console.error(e); alert('Error al generar imagen.'); }
};

// ── Componente principal ──────────────────────────────────────────────────────
const OrdenesTrabajo = ({ setCurrentView, empresas, empresaSeleccionada, otQueue, setOtQueue, clientes, setClientes }) => {
  const [step,setStep] = useState('list');
  const [otsList,setOtsList] = useState([]);
  const [sessionOTs,setSessionOTs] = useState([]);
  const [currentOT,setCurrentOT] = useState(makeOT());
  const [sessionEmpresa,setSessionEmpresa] = useState(empresaSeleccionada||'Entel');
  const [clienteData,setClienteData] = useState({nombre:'',correo:'',telefono:''});
  const [enviando,setEnviando] = useState(false);
  const [aceptacion,setAceptacion] = useState(false);
  const [mostrarDeclaracion,setMostrarDeclaracion] = useState(false);
  const [firma,setFirma] = useState(null);
  const [search,setSearch] = useState('');
  const [filterMes,setFilterMes] = useState('');
  const [historyOT,setHistoryOT] = useState(null);
  const [previewOT,setPreviewOT] = useState(null);
  const [downloading,setDownloading] = useState(false);
  const canvasRef = useRef(null);
  const isDrawing = useRef(false);

  useEffect(()=>{
    loadTable('ordenes_trabajo').then(setOtsList);
  },[]);

  // Realtime: refleja en vivo las OT creadas/editadas/borradas desde otro dispositivo
  useEffect(()=>{
    const ch = supabase.channel('ot_live_sync')
      // Aplica sólo la OT que cambió (antes se volvía a descargar la tabla
      // completa, con todas las firmas, en cada cambio).
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ordenes_trabajo' },
        (payload) => setOtsList(prev => aplicarEvento(prev, payload)))
      .subscribe();
    return () => supabase.removeChannel(ch);
  },[]);

  // Guarda SÓLO las OT nuevas (antes se reenviaba la lista completa de OT,
  // con todas sus firmas, en cada guardado — cada vez más lento y con riesgo
  // de pisar cambios de otro dispositivo). Si falla, deshace el cambio local.
  // Cuando un cliente firma a distancia, se completan sus datos en Clientes
  // (correo/teléfono/contacto) una sola vez.
  useEffect(()=>{
    const firmadas = otsList.filter(o => o.firmadaRemota && !o.clienteActualizado);
    if (!firmadas.length) return;
    (async () => {
      const ref = { lista: clientes || [] };
      const setLocal = (fn) => { setClientes(fn); ref.lista = fn(ref.lista); };
      for (const o of firmadas) {
        if (o.nombreCliente) await agregarOActualizarCliente({ nombreCliente: o.nombreCliente, empresa: o.empresa,
          correo: o.correoCliente, telefono1: o.telefonoCliente, nombreContacto1: o.cliente }, ref.lista, setLocal);
      }
      const marcadas = firmadas.map(o => ({ ...o, clienteActualizado: true }));
      setOtsList(prev => prev.map(o => marcadas.find(m => m.id === o.id) || o));
      await syncTable('ordenes_trabajo', marcadas);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[otsList]);

  // Reenvía (o vuelve a copiar) el enlace de firma; si venció, lo renueva.
  const reenviarEnlace = async (ot) => {
    const grupo = otsList.filter(o => o.tokenFirma === ot.tokenFirma && o.firmaPendiente);
    let actual = grupo;
    if (new Date(ot.firmaExpira) < new Date()) {
      actual = grupo.map(o => ({ ...o, firmaExpira: venceEn() }));
      setOtsList(prev => prev.map(o => actual.find(a => a.id === o.id) || o));
      if (await syncTable('ordenes_trabajo', actual)) { alert('No se pudo renovar el enlace.'); return; }
    }
    const tel = window.prompt('WhatsApp del cliente (deja vacío para sólo copiar el enlace):', ot.telefonoCliente || '');
    if (tel === null) return;
    const texto = mensajeFirma(actual.map(o => o.numero).join(', '), ot.empresa, ot.tokenFirma);
    if (tel.trim()) abrirWhatsApp(tel, texto);
    else { await navigator.clipboard?.writeText(enlaceFirma(ot.tokenFirma)); alert('Enlace copiado.'); }
  };

  const saveOTs = async (nuevas) => {
    setOtsList(prev => [...prev.filter(o => !nuevas.some(n => n.id === o.id)), ...nuevas]);
    const err = await syncTable('ordenes_trabajo', nuevas);
    if (err) {
      setOtsList(prev => prev.filter(o => !nuevas.some(n => n.id === o.id)));
      throw err;
    }
  };

  // Canvas firma
  useEffect(()=>{
    if (step!=='cliente') return;
    const c=canvasRef.current; if (!c) return;
    const ctx=c.getContext('2d'); ctx.strokeStyle='#1f2937'; ctx.lineWidth=2; ctx.lineCap='round'; ctx.lineJoin='round';
  },[step]);

  const getPos=(e,c)=>{const r=c.getBoundingClientRect(),s=e.touches?e.touches[0]:e;return{x:(s.clientX-r.left)*(c.width/r.width),y:(s.clientY-r.top)*(c.height/r.height)};};
  const startDraw=e=>{e.preventDefault();isDrawing.current=true;const c=canvasRef.current,p=getPos(e,c),ctx=c.getContext('2d');ctx.beginPath();ctx.moveTo(p.x,p.y);};
  const draw=e=>{e.preventDefault();if(!isDrawing.current)return;const c=canvasRef.current,p=getPos(e,c),ctx=c.getContext('2d');ctx.lineTo(p.x,p.y);ctx.stroke();};
  const endDraw=()=>{isDrawing.current=false;if(canvasRef.current)setFirma(canvasRef.current.toDataURL());};
  const clearFirma=()=>{const c=canvasRef.current;if(c)c.getContext('2d').clearRect(0,0,c.width,c.height);setFirma(null);};

  const startSession=()=>{setSessionOTs([]);setCurrentOT(makeOT());setClienteData({nombre:'',correo:'',telefono:''});setAceptacion(false);setMostrarDeclaracion(false);setFirma(null);setStep('form');};

  const saveCurrentOT=()=>{
    if (!isVF&&!currentOT.ppu){alert('Ingresa la PPU del vehículo.');return;}
    setSessionOTs(prev=>[...prev,{...currentOT,_tmp:Date.now()}]);
    setStep('confirm');
  };

  const addAnotherOT=()=>{
    setCurrentOT({...makeOT(),fecha:currentOT.fecha,nombreCliente:currentOT.nombreCliente,tipoServicio:currentOT.tipoServicio,
      region:currentOT.region,ciudad:currentOT.ciudad,comuna:currentOT.comuna,
      tecnico:currentOT.tecnico,empresaInstaladora:currentOT.empresaInstaladora});
    setStep('form');
  };

  const [finalizando, setFinalizando] = useState(false);

  const finalizeSession=async(remota=false)=>{
    const emp=sessionEmpresa;
    const sid=Date.now().toString();
    setFinalizando(true);
    try {
      // Números atómicos (next_counter en Postgres) uno por uno, en vez del
      // contador local + upsert simple de antes — evita que dos dispositivos
      // creando OTs casi al mismo tiempo emitan el mismo número.
      const numeros=[];
      for (let i=0;i<sessionOTs.length;i++) numeros.push(await nextOtNumero(emp, otsList, empresas));
      const token = remota ? nuevoToken() : null;
      const newOTs=sessionOTs.map((ot,i)=>({...ot,id:`${sid}-${i}`,numero:numeros[i],
        sessionId:sid,empresa:emp,cliente:remota?'':clienteData.nombre,correoCliente:clienteData.correo,telefonoCliente:clienteData.telefono,
        firma:remota?null:firma,aceptacion:remota?false:aceptacion,createdAt:new Date().toISOString(),emailEnviado:false,
        ...(remota?{firmaPendiente:true,tokenFirma:token,firmaExpira:venceEn()}:{})}));
      await saveOTs(newOTs);
      // El nombre oficial y el correo recién tipeados acá son justo el dato
      // de más calidad que existe sobre este cliente en toda la app — antes
      // quedaba sólo en esta OT y nunca llegaba al directorio de Clientes.
      // Antes se registraba como cliente el nombre de QUIEN FIRMA (receptor),
      // creando "clientes" que en realidad eran personas de contacto. Ahora el
      // cliente es la empresa/cliente de la OT, y quien firma queda como su
      // contacto, con su correo y teléfono (sólo completa campos vacíos).
      const nombresCliente=[...new Set(newOTs.map(o=>(o.nombreCliente||'').trim()).filter(Boolean))];
      const ref = { lista: clientes || [] };
      const setLocal = (fn) => { setClientes(fn); ref.lista = fn(ref.lista); };
      for (const nombreCliente of nombresCliente) {
        await agregarOActualizarCliente({ nombreCliente, empresa: emp, correo: clienteData.correo,
          nombreContacto1: remota ? '' : clienteData.nombre, telefono1: clienteData.telefono }, ref.lista, setLocal);
      }
      setSessionOTs(newOTs);
      if (remota) { setStep('enlace'); return; }
      setStep('preview');
      setTimeout(()=>downloadPDF('ot-preview-wrap',`OT-${emp}-${new Date().toISOString().split('T')[0]}`),800);
    } catch (err) {
      console.error('Error al finalizar la sesión de OT:', err);
      alert('❌ No se pudo guardar la OT (revisa tu conexión) — nada se guardó, puedes reintentar.');
    } finally {
      setFinalizando(false);
    }
  };

  const downloadHistoryItem = async (ot, mode) => {
    setHistoryOT(ot); setDownloading(true);
    await new Promise(r=>setTimeout(r,600));
    if (mode==='img') await downloadImage('ot-history-render',`OT-${ot.numero}`);
    else await downloadPDF('ot-history-render',`OT-${ot.numero}`);
    setDownloading(false); setHistoryOT(null);
  };
  const deleteOT = async id => {
    if (!window.confirm('¿Eliminar esta OT?')) return;
    const err = await deleteFromTable('ordenes_trabajo', id);
    if (err) { alert('No se pudo eliminar. Verifica tu conexión e intenta de nuevo.'); return; }
    setOtsList(prev => prev.filter(o => o.id !== id));
  };
  const setOTField=(f,v)=>setCurrentOT(p=>({...p,[f]:v}));
  const setChecklist=(item,estado)=>setCurrentOT(p=>({...p,checklist:{...p.checklist,[item]:{estado,nota:''}}}));

  const sixAgo=new Date(); sixAgo.setMonth(sixAgo.getMonth()-6);
  const filteredOTs=otsList.filter(ot=>{
    if(new Date(ot.createdAt||ot.fecha)<sixAgo)return false;
    if(filterMes&&!ot.fecha?.startsWith(filterMes))return false;
    if(search){const q=search.toLowerCase();return(ot.ppu||'').toLowerCase().includes(q)||(ot.cliente||'').toLowerCase().includes(q)||String(ot.numero).toLowerCase().includes(q);}
    return true;
  });
  const getMeses=()=>{const now=new Date();return Array.from({length:6},(_,i)=>{const d=new Date(now.getFullYear(),now.getMonth()-i,1);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;});};
  const comunasDisp=currentOT.ciudad?(COMUNAS[currentOT.ciudad]||[currentOT.ciudad]):[];
  const isVF=currentOT.tipoServicio==='Visita Fallida';

  const cargarDesdeQueue = (item) => {
    // nombreCliente acá es la empresa/cliente tipeada en el campo "Cliente"
    // de Validación WhatsApp (ej. "Sociedad Terra Verde") — se mantiene tal
    // cual porque es justo el dato que va en el encabezado de la OT y en la
    // sección CLIENTE. Es distinto del nombre de quien firma la recepción
    // (clienteData.nombre), que se pide aparte en el paso "Datos del Cliente
    // y Firma" y nunca se precarga con esto.
    const { _empresa, ...otData } = item;
    setSessionEmpresa(_empresa || empresaSeleccionada);
    setSessionOTs([]);
    setCurrentOT(otData);
    setClienteData({ nombre: '', correo: '', telefono: '' });
    setAceptacion(false);
    setMostrarDeclaracion(false);
    setFirma(null);
    setOtQueue(prev => prev.filter(q => q !== item));
    // El efecto de sync de App.js sólo hace upsert de lo que queda en el
    // array — sin este borrado explícito, el pendiente resuelto seguiría
    // en la tabla remota y reaparecería en otro dispositivo o al recargar.
    if (item.id) deleteFromTable('ot_queue', item.id);
    setStep('form');
  };

  const quitarDeQueue = (item) => {
    setOtQueue(prev => prev.filter(q => q !== item));
    if (item.id) deleteFromTable('ot_queue', item.id);
  };

  // ── LIST ──────────────────────────────────────────────────────────────────
  if(step==='list') return (
    <div className="page-container">
      <div className="page-content">
        <div className="page-card">
          <div className="page-header">
            <div className="page-header-left">
              <button className="btn btn-secondary" onClick={()=>setCurrentView('home')}><ChevronLeft size={14}/> Inicio</button>
              <img src="/logo.svg" alt="Logo" className="page-logo"/>
            </div>
            <h1 className="page-title">Órdenes de Trabajo</h1>
            <button className="btn btn-success" onClick={startSession}><Plus size={14}/> Nueva OT</button>
          </div>
          {otQueue && otQueue.length > 0 && (
            <div className="tickets-pendientes-wrap">
              {otQueue.map((item) => (
                <div key={item.id || item.ppu} className="ticket-pendiente">
                  <span className="ticket-cliente">{item.nombreCliente || item.cliente || 'Sin nombre'}</span>
                  <span className="ticket-estado">Pendiente</span>
                  <button className="ticket-btn" onClick={()=>cargarDesdeQueue(item)}>Ticket</button>
                  <button className="ticket-btn-x" title="Descartar" onClick={()=>quitarDeQueue(item)}><X size={10}/></button>
                </div>
              ))}
            </div>
          )}
          <div className="ot-filter-bar">
            <div style={{position:'relative',flex:1}}>
              <Search size={13} style={{position:'absolute',left:8,top:'50%',transform:'translateY(-50%)',color:'#9ca3af'}}/>
              <input className="search-input" style={{paddingLeft:28}} placeholder="Buscar PPU, cliente, N°..." value={search} onChange={e=>setSearch(e.target.value)}/>
            </div>
            <select className="form-select" style={{maxWidth:160}} value={filterMes} onChange={e=>setFilterMes(e.target.value)}>
              <option value="">Todos (6 meses)</option>
              {getMeses().map(m=><option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead className="blue">
                <tr><th>N° OT</th><th>EMPRESA</th><th>FECHA</th><th>CLIENTE</th><th>PPU</th><th>SERVICIO</th><th>TÉCNICO</th><th>ACCIONES</th></tr>
              </thead>
              <tbody>
                {filteredOTs.length===0&&<tr><td colSpan={8} className="empty-state">Sin órdenes en el período</td></tr>}
                {filteredOTs.map(ot=>(
                  <tr key={ot.id}>
                    <td style={{fontWeight:700}}>{ot.numero}</td><td>{ot.empresa}</td><td>{formatFecha(ot.fecha)}</td>
                    <td>{ot.firmaPendiente ? <span style={{color:'#d97706',fontWeight:700}}>⏳ Firma pendiente</span> : ot.cliente}</td><td>{ot.ppu}</td><td>{ot.tipoServicio}</td><td>{ot.tecnico}</td>
                    <td><div className="table-actions">
                      {ot.firmaPendiente&&<button className="btn btn-success" style={{fontSize:'0.6em',padding:'3px 7px'}} onClick={()=>reenviarEnlace(ot)}><Link2 size={11}/> Enlace</button>}
                      <button className="btn btn-secondary" style={{fontSize:'0.6em',padding:'3px 7px'}} onClick={()=>setPreviewOT(ot)}><Eye size={11}/> Ver</button>
                      <button className="btn btn-primary" style={{fontSize:'0.6em',padding:'3px 7px'}} onClick={()=>downloadHistoryItem(ot,'pdf')} disabled={downloading}><Download size={11}/> PDF</button>
                      <button className="btn btn-secondary" style={{fontSize:'0.6em',padding:'3px 7px'}} onClick={()=>downloadHistoryItem(ot,'img')} disabled={downloading}><FileImage size={11}/> JPG</button>
                      <button className="action-btn delete" onClick={()=>deleteOT(ot.id)}><Trash2 size={14}/></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{fontSize:'0.6em',color:'#9ca3af',marginTop:8,fontFamily:'quantico',textAlign:'center'}}>Últimos 6 meses</p>
        </div>
      </div>
      {historyOT&&(
        <div style={{position:'absolute',left:'-9999px',top:0,width:'420px',background:'#f8fafc'}}>
          <div id="ot-history-render">
            <OTDoc ot={historyOT} numero={historyOT.numero} empresa={historyOT.empresa}
              nombreCliente={historyOT.nombreCliente} receptor={historyOT.cliente} correo={historyOT.correoCliente} firma={historyOT.firma} aceptacion={historyOT.aceptacion}/>
          </div>
        </div>
      )}
      {previewOT&&(
        <div className="modal-overlay" onClick={()=>setPreviewOT(null)}>
          <div style={{background:'#f8fafc',borderRadius:12,padding:12,maxWidth:440,width:'100%',maxHeight:'90vh',overflowY:'auto'}} onClick={e=>e.stopPropagation()}>
            <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginBottom:8}}>
              <button className="btn btn-primary" style={{fontSize:'0.65em'}} onClick={()=>downloadHistoryItem(previewOT,'pdf')} disabled={downloading}><Download size={12}/> PDF</button>
              <button className="btn btn-secondary" style={{fontSize:'0.65em'}} onClick={()=>downloadHistoryItem(previewOT,'img')} disabled={downloading}><FileImage size={12}/> JPG</button>
              <span style={{fontSize:'0.65em',display:'flex',gap:8}}>
                <BotonesEnvio elementId="ot-history-render" size={12} enviando={enviando||downloading} setEnviando={setEnviando}
                  preparar={async()=>{ setHistoryOT(previewOT); await new Promise(r=>setTimeout(r,600)); }} alTerminar={()=>setHistoryOT(null)}
                  datos={{numero:previewOT.numero,empresa:previewOT.empresa,nombreCliente:previewOT.nombreCliente,telefono:previewOT.telefonoCliente,correo:previewOT.correoCliente}}/>
              </span>
              <button className="btn btn-secondary" style={{fontSize:'0.65em'}} onClick={()=>setPreviewOT(null)}><X size={12}/> Cerrar</button>
            </div>
            <OTDoc ot={previewOT} numero={previewOT.numero} empresa={previewOT.empresa}
              nombreCliente={previewOT.nombreCliente} receptor={previewOT.cliente} correo={previewOT.correoCliente} firma={previewOT.firma} aceptacion={previewOT.aceptacion}/>
          </div>
        </div>
      )}
    </div>
  );

  // ── FORM ──────────────────────────────────────────────────────────────────
  if(step==='form') return (
    <div className="page-container">
      <div className="page-content">
        <div className="page-card">
          <div className="page-header">
            <button className="btn btn-secondary" onClick={()=>setStep('list')}><ChevronLeft size={14}/> Cancelar</button>
            <h1 className="page-title">Nueva OT — {sessionEmpresa}{sessionOTs.length>0?` (${sessionOTs.length+1})`:''}</h1>
          </div>

          <div className="form-container blue">
            <div className="form-grid">
              <div><label className="filter-label">Empresa</label>
                <select className="form-select" value={sessionEmpresa} onChange={e=>setSessionEmpresa(e.target.value)} disabled={sessionOTs.length>0}>
                  {empresas.map(e=><option key={e}>{e}</option>)}
                </select>
                {sessionOTs.length>0 && (
                  <p style={{fontFamily:'Quantico',fontSize:'0.55em',color:'#9ca3af',textTransform:'uppercase',marginTop:4}}>
                    Ya hay OT guardadas en esta sesión — la empresa no se puede cambiar a mitad de camino
                  </p>
                )}
              </div>
              <div><label className="filter-label">Tipo de Servicio</label>
                <select className="form-select" value={currentOT.tipoServicio} onChange={e=>setOTField('tipoServicio',e.target.value)}>
                  {SERVICIOS.map(s=><option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="form-container blue">
            <div className="form-title">Datos del Servicio</div>
            <div className="form-grid three-cols">
              <div style={{gridColumn:'span 2'}}><label className="filter-label">Cliente</label>
                <input className="form-input" value={currentOT.nombreCliente}
                  onChange={e=>setOTField('nombreCliente',e.target.value)} placeholder="Empresa/cliente para el que se hace el trabajo"/>
              </div>
              <div><label className="filter-label">Fecha</label>
                <input type="date" className="form-input" value={currentOT.fecha} onChange={e=>setOTField('fecha',e.target.value)}/>
              </div>
              <div><label className="filter-label">Región</label>
                <select className="form-select" value={currentOT.region}
                  onChange={e=>setCurrentOT(p=>({...p,region:e.target.value,ciudad:'',comuna:''}))}>
                  <option value="">Seleccionar...</option>
                  {REGIONES.map(r=><option key={r}>{r}</option>)}
                </select>
              </div>
              <div><label className="filter-label">Ciudad</label>
                <select className="form-select" value={currentOT.ciudad}
                  onChange={e=>setCurrentOT(p=>({...p,ciudad:e.target.value,comuna:''}))} disabled={!currentOT.region}>
                  <option value="">Seleccionar...</option>
                  {(CIUDADES[currentOT.region]||[]).map(c=><option key={c}>{c}</option>)}
                </select>
              </div>
              <div><label className="filter-label">Comuna</label>
                <select className="form-select" value={currentOT.comuna}
                  onChange={e=>setOTField('comuna',e.target.value)} disabled={!currentOT.ciudad}>
                  <option value="">Seleccionar...</option>
                  {comunasDisp.map(c=><option key={c}>{c}</option>)}
                </select>
              </div>
              <div><label className="filter-label">Técnico</label>
                <select className="form-select" value={currentOT.tecnico} onChange={e=>setOTField('tecnico',e.target.value)}>
                  {TECNICOS.map(t=><option key={t}>{t}</option>)}
                </select>
              </div>
              <div><label className="filter-label">Empresa Instaladora</label>
                <select className="form-select" value={currentOT.empresaInstaladora} onChange={e=>setOTField('empresaInstaladora',e.target.value)}>
                  {EMPRESAS_INST.map(e=><option key={e}>{e}</option>)}
                </select>
              </div>
            </div>
          </div>

          {isVF && (
            <div className="form-container">
              <div className="form-title">Datos del Vehículo</div>
              <div className="form-grid">
                <div><label className="filter-label">PPU</label>
                  <input className="form-input" value={currentOT.ppu} onChange={e=>setOTField('ppu',e.target.value.toUpperCase())} placeholder="Ej: ABCD12"/>
                </div>
              </div>
            </div>
          )}

          {!isVF && <>
            <div className="form-container">
              <div className="form-title">Datos del Vehículo</div>
              <div className="form-grid three-cols">
                <div><label className="filter-label">PPU *</label>
                  <input className="form-input" value={currentOT.ppu} onChange={e=>setOTField('ppu',e.target.value.toUpperCase())} placeholder="Ej: ABCD12"/>
                </div>
                <div><label className="filter-label">Marca</label>
                  <select className="form-select" value={currentOT.marca} onChange={e=>setOTField('marca',e.target.value)}>
                    <option value="">Seleccionar...</option>{MARCAS.map(m=><option key={m}>{m}</option>)}
                  </select>
                </div>
                <div><label className="filter-label">Modelo</label>
                  <input className="form-input" value={currentOT.modelo} onChange={e=>setOTField('modelo',e.target.value)}/>
                </div>
                <div><label className="filter-label">Año</label>
                  <select className="form-select" value={currentOT.anio} onChange={e=>setOTField('anio',e.target.value)}>
                    <option value="">Seleccionar...</option>{AÑOS.map(a=><option key={a}>{a}</option>)}
                  </select>
                </div>
                <div><label className="filter-label">Color</label>
                  <select className="form-select" value={currentOT.color} onChange={e=>setOTField('color',e.target.value)}>
                    <option value="">Seleccionar...</option>{COLORES.map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
                <div><label className="filter-label">Odómetro</label>
                  <input type="number" className="form-input" value={currentOT.kilometraje}
                    onChange={e=>setOTField('kilometraje',e.target.value)} placeholder="km" min={0}/>
                </div>
              </div>
            </div>

            <div className="form-container purple">
              <div className="form-title">Datos GPS</div>
              <div className="form-grid">
                {showImeiIn(currentOT.tipoServicio)&&(
                  <div><label className="filter-label">IMEI IN</label>
                    <input type="number" className="form-input" value={currentOT.imeiIn} onChange={e=>setOTField('imeiIn',e.target.value)}/>
                  </div>
                )}
                {showImeiOut(currentOT.tipoServicio)&&(
                  <div><label className="filter-label">IMEI OUT</label>
                    <input className="form-input" value={currentOT.imeiOut} onChange={e=>setOTField('imeiOut',e.target.value)}/>
                  </div>
                )}
                <div style={{gridColumn:'span 2'}}>
                  <label className="filter-label">Accesorios Instalados</label>
                  <AccesoriosDropdown selected={currentOT.accesoriosGPS} onChange={v=>setOTField('accesoriosGPS',v)}/>
                </div>
              </div>
            </div>

            <div className="form-container">
              <div className="form-title">Check List del Vehículo</div>
              <p style={{fontFamily:'quantico',fontSize:'0.6em',color:'#6b7280',marginBottom:8}}>Gris=N/A → Verde=Bueno → Rojo=Detalle</p>
              <div className="cl-grid">
                {CHECKLIST_ITEMS.map(item=>(
                  <ChecklistRow key={item} item={item}
                    estado={currentOT.checklist[item]?.estado||'NA'}
                    nota={currentOT.checklist[item]?.nota||''}
                    onChange={(e)=>setChecklist(item,e)}/>
                ))}
              </div>
            </div>
          </>}

          <div className="form-container">
            <div className="form-title">Observaciones</div>
            <textarea className="form-input" rows={3} value={currentOT.observaciones}
              onChange={e=>setOTField('observaciones',e.target.value)} style={{resize:'vertical'}}/>
          </div>

          <div className="form-actions">
            <button className="btn btn-success" style={{fontSize:'0.85em',padding:'8px 20px'}} onClick={saveCurrentOT}>
              <Check size={15}/> Guardar OT
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // ── CONFIRM ───────────────────────────────────────────────────────────────
  if(step==='confirm') return (
    <div className="page-container" style={{display:'flex',alignItems:'center',justifyContent:'center'}}>
      <div className="ot-confirm-card">
        <Check size={40} color="#16a34a"/>
        <h2 className="ot-confirm-title">OT Guardada</h2>
        <p className="ot-confirm-sub">{sessionOTs.length} OT{sessionOTs.length!==1?'s':''} en esta sesión.<br/>¿Necesitas crear otra OT?<br/><small>(Ubicación y técnico se copiarán)</small></p>
        <div className="ot-confirm-actions">
          <button className="btn btn-primary" style={{fontSize:'0.85em',padding:'10px 20px'}} onClick={addAnotherOT}><Plus size={15}/> Agregar otra OT</button>
          <button className="btn btn-success" style={{fontSize:'0.85em',padding:'10px 20px'}} onClick={()=>setStep('cliente')}><Check size={15}/> Datos del cliente</button>
        </div>
      </div>
    </div>
  );

  // ── CLIENTE ───────────────────────────────────────────────────────────────
  if(step==='cliente') return (
    <div className="page-container">
      <div className="page-content">
        <div className="page-card">
          <div className="page-header">
            <button className="btn btn-secondary" onClick={()=>setStep('confirm')}><ChevronLeft size={14}/> Atrás</button>
            <h1 className="page-title">Datos del Cliente y Firma</h1>
          </div>

          <div className="form-container blue">
            <div className="form-title">Datos de Recepción</div>
            <div className="form-grid">
              <div><label className="filter-label">Nombre *</label>
                <input className="form-input ot-input-compact" value={clienteData.nombre}
                  onChange={e=>setClienteData(p=>({...p,nombre:e.target.value}))} placeholder="Nombre de quien recibe"/>
              </div>
              <div><label className="filter-label">Correo (opcional)</label>
                <input type="email" className="form-input ot-input-compact" value={clienteData.correo}
                  onChange={e=>setClienteData(p=>({...p,correo:e.target.value}))}
                  placeholder="correo@ejemplo.com"/>
              </div>
              <div><label className="filter-label">WhatsApp (opcional)</label>
                <input type="tel" inputMode="tel" className="form-input ot-input-compact" value={clienteData.telefono}
                  onChange={e=>setClienteData(p=>({...p,telefono:e.target.value}))}
                  placeholder="9 1234 5678"/>
              </div>
            </div>
          </div>

          <div className="form-container">
            <div className="form-title">Firma del Cliente</div>
            <div style={{display:'flex',justifyContent:'center'}}>
              <div className="ot-canvas-wrapper">
                <canvas ref={canvasRef} width={400} height={220} className="ot-canvas"
                  onMouseDown={startDraw} onMouseMove={draw} onMouseUp={endDraw} onMouseLeave={endDraw}
                  onTouchStart={startDraw} onTouchMove={draw} onTouchEnd={endDraw}/>
              </div>
            </div>
            <div style={{display:'flex',justifyContent:'center',marginTop:8}}>
              <button className="btn btn-secondary" onClick={clearFirma}><X size={12}/> Limpiar</button>
            </div>
          </div>

          <div className="form-container form-container-acept" style={{borderColor:'#f59e0b',background:'#fffbeb'}}>
            <div style={{display:'flex',alignItems:'center',gap:10}}>
              <button type="button" className={`acept-btn${aceptacion?' acept-btn--on':''}`} style={{background:aceptacion?'#16a34a':undefined,borderColor:aceptacion?'#16a34a':'#d97706'}} onClick={()=>setAceptacion(!aceptacion)}>
                {aceptacion&&<Check size={14} color="white"/>}
              </button>
              <button type="button" onClick={()=>setMostrarDeclaracion(v=>!v)}
                style={{background:'none',border:'none',cursor:'pointer',display:'flex',alignItems:'center',gap:4,padding:0,fontFamily:'quantico',fontSize:'0.7em',textTransform:'uppercase',color:'#92400e'}}>
                Declaración {mostrarDeclaracion?<ChevronUp size={13}/>:<ChevronDown size={13}/>}
              </button>
            </div>
            {mostrarDeclaracion&&(
              <p style={{fontFamily:'quantico',fontSize:'0.7em',color:'#374151',lineHeight:1.6,margin:'8px 0 0'}}>
                Declaro haber recibido el vehículo en las condiciones técnicas descritas en la presente orden, conforme a las actividades realizadas, sin observaciones ni reclamos respecto a la intervención efectuada.
              </p>
            )}
          </div>

          <div className="form-container" style={{textAlign:'center'}}>
            <p style={{fontFamily:'quantico',fontSize:'0.68em',textTransform:'uppercase',color:'#6b7280',margin:'0 0 8px'}}>
              ¿El cliente no está o no puede firmar ahora?
            </p>
            <button className="btn btn-secondary" disabled={finalizando}
              onClick={()=>{ if(window.confirm('Se guardará la OT sin firma y se generará un enlace para que el cliente la firme desde su celular (válido 7 días). ¿Continuar?')) finalizeSession(true); }}>
              <Link2 size={14}/> Firma a distancia (enviar enlace)
            </button>
          </div>

          <div className="form-actions">
            <button className="btn btn-success" style={{fontSize:'0.85em',padding:'10px 24px'}}
              onClick={()=>finalizeSession(false)} disabled={!clienteData.nombre||!aceptacion||finalizando}>
              <Check size={15}/> {finalizando ? 'Generando...' : 'Finalizar y Descargar OT'}
            </button>
          </div>
          {(!clienteData.nombre||!aceptacion)&&(
            <p style={{textAlign:'center',fontFamily:'quantico',fontSize:'0.6em',color:'#ef4444',marginTop:6}}>
              {!clienteData.nombre?'* Ingresa el nombre':''}{!aceptacion?'  * Acepta las condiciones':''}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  // ── PREVIEW ───────────────────────────────────────────────────────────────
  const otDocProps = (ot) => ({ot, numero:ot.numero, empresa:sessionEmpresa,
    nombreCliente: ot.nombreCliente || '', receptor: clienteData.nombre, correo: clienteData.correo, firma, aceptacion});

  if(step==='enlace'&&sessionOTs[0]) {
    const token=sessionOTs[0].tokenFirma;
    const texto=mensajeFirma(sessionOTs.map(o=>o.numero).join(', '),sessionEmpresa,token);
    return (
    <div className="page-container">
      <div className="page-content">
        <div className="page-card">
          <div className="page-header"><h1 className="page-title">Enlace de firma — OT {sessionOTs.map(o=>o.numero).join(', ')}</h1></div>
          <div className="form-container blue" style={{textAlign:'center'}}>
            <p style={{fontFamily:'quantico',fontSize:'0.75em',textTransform:'uppercase'}}>La OT quedó guardada con <b>firma pendiente</b>. Envía este enlace al cliente (válido {DIAS_ENLACE} días):</p>
            <div style={{fontFamily:'monospace',fontSize:'0.75em',wordBreak:'break-all',background:'#f3f4f6',color:'#111827',padding:10,borderRadius:8,margin:'10px 0'}}>{enlaceFirma(token)}</div>
            <div className="form-grid" style={{maxWidth:320,margin:'0 auto 10px'}}>
              <div><label className="filter-label">WhatsApp del cliente</label>
                <input type="tel" inputMode="tel" className="form-input ot-input-compact" value={clienteData.telefono}
                  onChange={e=>setClienteData(p=>({...p,telefono:e.target.value}))} placeholder="9 1234 5678"/></div>
            </div>
            <div style={{display:'flex',gap:8,justifyContent:'center',flexWrap:'wrap'}}>
              <button className="btn btn-success" style={{background:'#25d366',borderColor:'#25d366'}} disabled={!clienteData.telefono}
                onClick={()=>abrirWhatsApp(clienteData.telefono,texto)}><Send size={14}/> Enviar por WhatsApp</button>
              <button className="btn btn-secondary" onClick={async()=>{await navigator.clipboard?.writeText(texto);alert('Mensaje con enlace copiado.');}}><Copy size={14}/> Copiar</button>
              <button className="btn btn-primary" onClick={()=>setStep('list')}><Check size={14}/> Ir al historial</button>
            </div>
            <p style={{fontFamily:'quantico',fontSize:'0.62em',color:'#6b7280',textTransform:'uppercase',marginTop:10}}>Cuando el cliente firme, la OT se actualiza sola en el historial.</p>
          </div>
        </div>
      </div>
    </div>
  );}

  if(step==='preview') return (
    <div className="page-container">
      <div className="page-content">
        <div className="page-card">
          <div className="page-header"><h1 className="page-title">OT — {sessionEmpresa}</h1></div>
          <div style={{display:'flex',gap:8,justifyContent:'center',marginBottom:14,flexWrap:'wrap'}}>
            <button className="btn btn-primary" onClick={()=>downloadPDF('ot-preview-wrap',`OT-${sessionEmpresa}-${new Date().toISOString().split('T')[0]}`)}><Download size={14}/> PDF</button>
            <button className="btn btn-secondary" onClick={()=>downloadImage('ot-preview-wrap',`OT-${sessionEmpresa}-${new Date().toISOString().split('T')[0]}`)}><FileImage size={14}/> JPG</button>
            {sessionOTs[0]&&<BotonesEnvio elementId="ot-preview-wrap" enviando={enviando} setEnviando={setEnviando}
              datos={{numero:sessionOTs.map(o=>o.numero).join(', '),empresa:sessionEmpresa,nombreCliente:sessionOTs[0].nombreCliente,telefono:clienteData.telefono,correo:clienteData.correo}}/>}
            <button className="btn btn-success" onClick={()=>setStep('list')}><Check size={14}/> Historial</button>
            <button className="btn btn-secondary" onClick={()=>setCurrentView('home')}><HomeIcon size={14}/> Inicio</button>
          </div>

          {/* Preview — naturally responsive */}
          <div style={{width:'100%',background:'#f8fafc'}}>
            {sessionOTs.map((ot,i)=>(
              <div key={i} style={{marginBottom:i<sessionOTs.length-1?24:0}}>
                <OTDoc {...otDocProps(ot)}/>
                {i<sessionOTs.length-1&&<hr style={{margin:'16px 0',border:'2px dashed #d1d5db'}}/>}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Hidden div for PDF capture at 420px */}
      <div style={{position:'fixed',left:'-9999px',top:0,width:'420px',background:'#f8fafc'}}>
        <div id="ot-preview-wrap">
          {sessionOTs.map((ot,i)=>(
            <div key={i} style={{marginBottom:i<sessionOTs.length-1?24:0}}>
              <OTDoc {...otDocProps(ot)}/>
              {i<sessionOTs.length-1&&<hr style={{margin:'16px 0',border:'2px dashed #d1d5db'}}/>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return null;
};

export default OrdenesTrabajo;
