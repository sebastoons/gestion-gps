import React from 'react';
import { Home as HomeIcon, Briefcase, CalendarDays, ClipboardList, Search, Sun, Moon } from 'lucide-react';

// Barra inferior fija: acceso a las secciones de uso diario con el pulgar.
const ITEMS = [
  { view: 'home',     label: 'Inicio',   Icon: HomeIcon },
  { view: 'trabajos', label: 'Trabajos', Icon: Briefcase },
  { view: 'agenda',   label: 'Agenda',   Icon: CalendarDays },
  { view: 'ordenes',  label: 'OT',       Icon: ClipboardList },
  { view: 'buscar',   label: 'Buscar',   Icon: Search },
];

export default function BarraNavegacion({ currentView, setCurrentView, darkMode, setDarkMode }) {
  return (
    <nav className="barra-nav" aria-label="Navegación principal">
      {ITEMS.map(({ view, label, Icon }) => (
        <button key={view} type="button"
          className={'barra-nav-item' + (currentView === view ? ' activo' : '')}
          aria-current={currentView === view ? 'page' : undefined}
          onClick={() => { setCurrentView(view); window.scrollTo(0, 0); }}>
          <Icon size={19} />
          <span>{label}</span>
        </button>
      ))}
      <button type="button" className="barra-nav-item" onClick={() => setDarkMode(d => !d)} title="Cambiar tema">
        {darkMode ? <Sun size={19} /> : <Moon size={19} />}
        <span>{darkMode ? 'Claro' : 'Oscuro'}</span>
      </button>
    </nav>
  );
}
