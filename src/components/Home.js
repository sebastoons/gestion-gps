import React, { useEffect, useState } from 'react';
import { puedeInstalar, alCambiar, instalar } from '../lib/instalar';
import { Briefcase, Archive, DollarSign, MessageCircle, ClipboardList, Settings, DatabaseBackup, LayoutDashboard, Users, Camera, LogOut, Car, CalendarDays, Search, Download } from 'lucide-react';
import { FEATURES } from '../config/features';
import '../styles/Home.css';

const Home = ({ setCurrentView, darkMode, setDarkMode, empresas, onManageEmpresas, onRespaldo, admin, nombreUsuario, onLogout, alertasStock = 0, recordatorio = null }) => {
  const [instalable, setInstalable] = useState(puedeInstalar);
  useEffect(() => alCambiar(() => setInstalable(puedeInstalar())), []);
  return (
    <div className="home-container">
      <div className="home-content">
        <div className="home-topbar">
          {admin && (
            <button className="home-toggle home-1" onClick={onManageEmpresas}>
              <Settings size={13} />
              {empresas?.length === 1 ? empresas[0] : `${empresas?.length || 0} empresas`}
            </button>
          )}
          {admin && (
            <button className="home-toggle home-1" onClick={onRespaldo}>
              <DatabaseBackup size={13} />
              Respaldo
            </button>
          )}
          {instalable && (
            <button className="home-toggle home-1 home-instalar" onClick={instalar}>
              <Download size={13} />
              Instalar app
            </button>
          )}
          <button className="home-toggle home-1" onClick={onLogout} title="Cerrar sesión">
            <LogOut size={13} />
            {nombreUsuario} · {admin ? 'Admin' : 'Técnico'}
          </button>
        </div>

        <div className="logo-container">
          <img src="/logo_solo.svg" alt="ServiTrak" className="app-logo" />
          <div className="home-brand">SERVITRAK</div>
        </div>

        <h1 className="home-title">Sistema de Gestión GPS</h1>
        <p className="home-subtitle">Gestiona tus trabajos, equipos y OT</p>

        <button className="home-buscar" onClick={() => setCurrentView('buscar')}>
          <Search size={16} /> Buscar patente, cliente, IMEI, OT...
        </button>

        {recordatorio}

        <div className="home-grid">
          <button onClick={() => setCurrentView('trabajos')} className="home-card">
            <div className="card-icon-wrap blue">
              <Briefcase size={24} color="#60a5fa" />
            </div>
            <h2 className="card-title">Trabajos del Mes</h2>
            <p className="card-description">Gestiona trabajos realizados por empresa</p>
          </button>

          <button onClick={() => setCurrentView('materiales')} className="home-card home-2">
            {alertasStock > 0 && (
              <span className="home-3" title="Stock bajo">⚠ {alertasStock} stock bajo</span>
            )}
            <div className="card-icon-wrap teal">
              <Archive size={24} color="#2dd4bf" />
            </div>
            <h2 className="card-title">Inventario GPS</h2>
            <p className="card-description">Equipos y materiales por empresa</p>
          </button>

          <button onClick={() => setCurrentView('valores')} className="home-card">
            <div className="card-icon-wrap orange">
              <DollarSign size={24} color="#fb923c" />
            </div>
            <h2 className="card-title">Valor de Trabajos</h2>
            <p className="card-description">Tabla de precios y servicios</p>
          </button>

          <button onClick={() => setCurrentView('validacion')} className="home-card">
            <div className="card-icon-wrap whatsapp">
              <MessageCircle size={24} color="#4ade80" />
            </div>
            <h2 className="card-title">Validación</h2>
            <p className="card-description">Genera y envía por WhatsApp</p>
          </button>

          <button onClick={() => setCurrentView('ordenes')} className="home-card">
            <div className="card-icon-wrap yellow">
              <ClipboardList size={24} color="#fbbf24" />
            </div>
            <h2 className="card-title">Órdenes de Trabajo</h2>
            <p className="card-description">Crea y gestiona OT por vehículo</p>
          </button>

          <button onClick={() => setCurrentView('dashboard')} className="home-card">
            <div className="card-icon-wrap purple">
              <LayoutDashboard size={24} color="#a855f7" />
            </div>
            <h2 className="card-title">Dashboard</h2>
            <p className="card-description">Totales y ganancia real por mes</p>
          </button>

          <button onClick={() => setCurrentView('agenda')} className="home-card">
            <div className="card-icon-wrap yellow">
              <CalendarDays size={24} color="#fbbf24" />
            </div>
            <h2 className="card-title">Agenda</h2>
            <p className="card-description">Visitas e instalaciones programadas</p>
          </button>

          <button onClick={() => setCurrentView('historial')} className="home-card">
            <div className="card-icon-wrap blue">
              <Car size={24} color="#60a5fa" />
            </div>
            <h2 className="card-title">Historial Patente</h2>
            <p className="card-description">Todo lo hecho a un vehículo</p>
          </button>

          <button onClick={() => setCurrentView('clientes')} className="home-card">
            <div className="card-icon-wrap red">
              <Users size={24} color="#ef4444" />
            </div>
            <h2 className="card-title">Clientes</h2>
            <p className="card-description">Directorio de clientes por empresa</p>
          </button>

          {FEATURES.registroFotografico && <button onClick={() => setCurrentView('fotostrabajo')} className="home-card">
            <div className="card-icon-wrap pink">
              <Camera size={24} color="#ec4899" />
            </div>
            <h2 className="card-title">Registro Fotográfico</h2>
            <p className="card-description">Fotos del vehículo y del GPS por trabajo</p>
          </button>}

        </div>
      </div>
    </div>
  );
};

export default Home;
