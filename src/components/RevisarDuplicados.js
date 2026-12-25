import React, { useMemo, useState } from 'react';
import { Users, Check, X } from 'lucide-react';
import { deleteFromTable } from '../lib/supabase';
import { gruposDuplicados, elegirPrincipal, fusionarClientes, empresasDe } from '../utils/clientes';

// Revisión de clientes duplicados: muestra los grupos con el mismo nombre (o
// muy parecido) y permite unirlos en una sola ficha. Al unir se conserva la
// ficha elegida, se completan sus datos vacíos con los de las otras y se
// suman sus empresas; las otras fichas se eliminan.
export default function RevisarDuplicados({ clientes, setClientes, onCerrar }) {
  const grupos = useMemo(() => gruposDuplicados(clientes), [clientes]);
  const [elegido, setElegido] = useState({});
  const [descartados, setDescartados] = useState([]);
  const [ocupado, setOcupado] = useState(false);

  const visibles = grupos.filter(g => !descartados.includes(g.clave));

  const unir = async (g) => {
    const principal = g.clientes.find(c => c.id === elegido[g.clave]) || elegirPrincipal(g.clientes);
    const otros = g.clientes.filter(c => c.id !== principal.id);
    if (!window.confirm(`¿Unir ${g.clientes.length} fichas en "${principal.nombreCliente}" (${principal.id})?\n\nSe eliminan: ${otros.map(o => o.id).join(', ')}.\nSus datos se copian a la ficha que queda.`)) return;
    setOcupado(true);
    const fusion = fusionarClientes(principal, otros);
    const ids = otros.map(o => o.id);
    setClientes(prev => prev.filter(c => !ids.includes(c.id)).map(c => c.id === principal.id ? fusion : c));
    const err = await deleteFromTable('clientes', ids);
    if (err) setClientes(prev => [...prev.filter(c => !ids.includes(c.id)), ...otros]);
    setOcupado(false);
  };

  return (
    <div className="form-container duplicados">
      <div className="duplicados-head">
        <h3 className="form-title"><Users size={16} /> Clientes duplicados ({visibles.length})</h3>
        <button className="btn btn-secondary" onClick={onCerrar}><X size={14} /> Cerrar</button>
      </div>
      {visibles.length === 0 && <p className="duplicados-vacio">✓ No hay clientes duplicados.</p>}
      {visibles.map(g => {
        const principal = elegido[g.clave] || elegirPrincipal(g.clientes).id;
        return (
          <div key={g.clave} className="duplicados-grupo">
            <div className="duplicados-tipo">{g.tipo === 'igual' ? 'Mismo nombre' : 'Nombre parecido · revisa si es el mismo'}</div>
            {g.clientes.map(c => (
              <label key={c.id} className={'duplicados-item' + (c.id === principal ? ' activo' : '')}>
                <input type="radio" name={g.clave} checked={c.id === principal}
                  onChange={() => setElegido(e => ({ ...e, [g.clave]: c.id }))} />
                <span className="duplicados-nombre">{c.nombreCliente}</span>
                <span className="duplicados-meta">{c.id} · {empresasDe(c).join(', ')}{c.telefono1 ? ` · ${c.telefono1}` : ''}{c.rut ? ` · ${c.rut}` : ''}</span>
              </label>
            ))}
            <div className="duplicados-acciones">
              <button className="btn btn-primary" disabled={ocupado} onClick={() => unir(g)}><Check size={14} /> Unir (queda el marcado)</button>
              <button className="btn btn-secondary" onClick={() => setDescartados(d => [...d, g.clave])}>No son el mismo</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
