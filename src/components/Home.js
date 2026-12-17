import React from 'react';
import { Briefcase, Archive, DollarSign, MessageCircle, ClipboardList, Sun, Moon, Settings, DatabaseBackup, LayoutDashboard, Users, Camera, LogOut, Car, CalendarDays, TrendingUp } from 'lucide-react';
import { FEATURES } from '../config/features';
import '../styles/Home.css';

const Home = ({ setCurrentView, darkMode, setDarkMode, empresas, onManageEmpresas, onRespaldo, admin, nombreUsuario, onLogout, alertasStock = 0 }) => {
  return (
    <div className="home-container">
      <div className="home-content">
        <div className="home-topbar">
          <button className="home-toggle" onClick={() => setDarkMode(d => !d)}>
            {darkMode ? <Sun size={13} /> : <Moon size={13} />}
            {darkMode ? 'Modo claro' : 'Modo oscuro'}
          </button>
          {admin && (
            <button className="home-toggle" onClick={onManageEmpresas} style={{ gap:5 }}>
              <Settings size={13} />
              {empresas?.length === 1 ? empresas[0] : `${empresas?.length || 0} empresas`}
            </button>
          )}
          {admin && (
            <button className="home-toggle" onClick={onRespaldo} style={{ gap:5 }}>
              <DatabaseBackup size={13} />
              Respaldo
            </button>
          )}
          <button className="home-toggle" onClick={onLogout} style={{ gap:5 }} title="Cerrar sesión">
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

        <div className="home-grid">
          <button onClick={() => setCurrentView('trabajos')} className="home-card">
            <div className="card-icon-wrap blue">
              <Briefcase size={24} color="#60a5fa" />
            </div>
            <h2 className="card-title">Trabajos del Mes</h2>
            <p className="card-description">Gestiona trabajos realizados por empresa</p>
          </button>

          <button onClick={() => setCurrentView('materiales')} className="home-card" style={{ position:'relative' }}>
            {alertasStock > 0 && (
              <span title="Stock bajo" style={{ position:'absolute', top:8, right:8, background:'#dc2626', color:'#fff', borderRadius:999,
                fontFamily:'Quantico', fontSize:'0.65em', fontWeight:'bold', padding:'2px 8px' }}>⚠ {alertasStock} stock bajo</span>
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
            <p className="card-description">Totales por empresa, mes y general</p>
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

          <button onClick={() => setCurrentView('ganancias')} className="home-card">
            <div className="card-icon-wrap purple">
              <TrendingUp size={24} color="#a855f7" />
            </div>
            <h2 className="card-title">Ganancia Real</h2>
            <p className="card-description">Ingresos menos gastos por mes</p>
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
