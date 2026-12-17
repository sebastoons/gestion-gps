import React from 'react';
import { LayoutDashboard, TrendingUp } from 'lucide-react';

// Dashboard y Ganancia Real son una sola sección con dos pestañas.
export default function PestanasPanel({ actual, setCurrentView }) {
  return (
    <div className="pestanas-panel">
      <button type="button" className={actual === 'dashboard' ? 'activa' : ''} onClick={() => setCurrentView('dashboard')}>
        <LayoutDashboard size={14} /> Totales
      </button>
      <button type="button" className={actual === 'ganancias' ? 'activa' : ''} onClick={() => setCurrentView('ganancias')}>
        <TrendingUp size={14} /> Ganancia Real
      </button>
    </div>
  );
}
