import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ChevronRight, X } from 'lucide-react';
import { loadTable } from '../lib/supabase';
import { cierreDe } from '../utils/cierres';

const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
// "Diciembre 2026" -> 2026*12+11 (para comparar meses)
const numMes = (label) => {
  const [m, a] = String(label || '').split(' ');
  const i = MESES.indexOf(m);
  return i < 0 || !+a ? null : +a * 12 + i;
};
const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const MESES_ATRAS = 3; // meses anteriores que se revisan

// Datos que le faltan a un trabajo para cobrarlo
const faltantes = (t) => [
  !String(t.nombreCliente || '').trim() && 'cliente',
  !String(t.ppuIn || t.ppuOut || '').trim() && 'patente',
  !(parseFloat(t.valorPesos) > 0) && 'valor',
].filter(Boolean);

// Aviso de cierre de mes en Inicio: meses sin facturar, trabajos incompletos,
// visitas pasadas sin marcar y OT pendientes.
export default function RecordatorioCierre({ trabajos, cierres, otQueue, setCurrentView, setEmpresaSeleccionada, setMesSeleccionado }) {
  const [agenda, setAgenda] = useState([]);
  const [oculto, setOculto] = useState(() => localStorage.getItem('recordatorio_oculto') === hoyISO());
  useEffect(() => { loadTable('agenda').then(setAgenda); }, []);

  const avisos = useMemo(() => {
    const d = new Date();
    const actual = d.getFullYear() * 12 + d.getMonth();
    const ultimoDia = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const quedan = ultimoDia - d.getDate();
    const lista = [];
    const ir = (vista, empresa, mes) => () => {
      if (empresa) setEmpresaSeleccionada(empresa);
      if (mes) setMesSeleccionado(mes);
      setCurrentView(vista); window.scrollTo(0, 0);
    };

    // Trabajos por empresa + mes (sólo meses abiertos recientes)
    const grupos = {};
    (trabajos || []).forEach(t => {
      const n = numMes(t.mes);
      if (n === null || n > actual || n < actual - MESES_ATRAS) return;
      if (cierreDe(cierres, t.empresa, t.mes)) return;
      const k = `${t.empresa}__${t.mes}`;
      (grupos[k] = grupos[k] || { empresa: t.empresa, mes: t.mes, n, lista: [] }).lista.push(t);
    });
    // Una línea por mes, con un botón por empresa
    const porMes = {};
    Object.values(grupos).forEach(g => { (porMes[g.n] = porMes[g.n] || { mes: g.mes, n: g.n, grupos: [] }).grupos.push(g); });
    Object.values(porMes).sort((a, b) => a.n - b.n).forEach(m => {
      const gs = m.grupos.sort((a, b) => a.empresa.localeCompare(b.empresa));
      if (m.n < actual) {
        lista.push({ tipo: 'alto', texto: `${m.mes}: sin marcar facturado`,
          chips: gs.map(g => ({ texto: `${g.empresa} ${g.lista.length}`, accion: ir('trabajos', g.empresa, g.mes) })) });
      } else if (quedan <= 6) {
        lista.push({ tipo: 'medio', texto: `${m.mes}: ${quedan === 0 ? 'hoy cierra el mes' : `faltan ${quedan} día${quedan === 1 ? '' : 's'} para el cierre`}`,
          chips: gs.map(g => ({ texto: `${g.empresa} ${g.lista.length}`, accion: ir('trabajos', g.empresa, g.mes) })) });
      } else return;
      const inc = gs.map(g => ({ g, n: g.lista.filter(t => faltantes(t).length) })).filter(x => x.n.length);
      if (inc.length) {
        const que = [...new Set(inc.flatMap(x => x.n.flatMap(faltantes)))].join(', ');
        lista.push({ tipo: 'medio', texto: `${m.mes}: trabajos incompletos (falta ${que})`,
          chips: inc.map(x => ({ texto: `${x.g.empresa} ${x.n.length}`, accion: ir('trabajos', x.g.empresa, x.g.mes) })) });
      }
    });

    const hoy = hoyISO();
    const atrasadas = (agenda || []).filter(v => v.fecha && v.fecha < hoy && v.estado !== 'realizada');
    if (atrasadas.length) lista.push({ tipo: 'medio', texto: `${atrasadas.length} visita${atrasadas.length === 1 ? '' : 's'} de la agenda ya pasada${atrasadas.length === 1 ? '' : 's'} sin marcar realizada`, accion: ir('agenda') });
    if ((otQueue || []).length) lista.push({ tipo: 'medio', texto: `${otQueue.length} OT pendiente${otQueue.length === 1 ? '' : 's'} por generar (de validaciones)`, accion: ir('ordenes') });
    return lista;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trabajos, cierres, otQueue, agenda]);

  if (oculto || !avisos.length) return null;
  return (
    <div className="recordatorio">
      <div className="recordatorio-head">
        <span><AlertTriangle size={14} /> Pendientes de cierre ({avisos.length})</span>
        <button title="Ocultar por hoy" onClick={() => { localStorage.setItem('recordatorio_oculto', hoyISO()); setOculto(true); }}><X size={14} /></button>
      </div>
      {avisos.map((a, i) => a.chips ? (
        <div key={i} className={'recordatorio-item ' + a.tipo}>
          <span>{a.texto}</span>
          <div className="recordatorio-chips">
            {a.chips.map((c, j) => <button key={j} onClick={c.accion}>{c.texto}</button>)}
          </div>
        </div>
      ) : (
        <button key={i} className={'recordatorio-item ' + a.tipo} onClick={a.accion}>
          <span>{a.texto}</span><ChevronRight size={14} />
        </button>
      ))}
    </div>
  );
}
