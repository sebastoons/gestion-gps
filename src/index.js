import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './styles/carbon';
import { Toaster, toast } from 'sonner';
import App from './App';
import AuthGate from './components/AuthGate';

// Avisos de la app con Sonner (en vez de la ventana de alerta del navegador).
// El color se elige por el texto del mensaje.
window.alert = (msg) => {
  const t = String(msg ?? '');
  if (/no se pudo|error|falta|faltan|inválid|requerid|no hay|no tiene|sin permiso|venció/i.test(t)) toast.error(t);
  else if (/✅|listo|guardad|enviad|copiad|agregad|registrad|actualizad|eliminad/i.test(t)) toast.success(t);
  else toast(t);
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <AuthGate>{(session) => <App session={session} />}</AuthGate>
    <Toaster position="top-center" closeButton duration={4500} toastOptions={{ className: 'cds-toast' }} />
  </React.StrictMode>
);

// No registrar un service worker nuevo: uno anterior (cache-first, sin
// revalidar) dejaba dispositivos atrapados en versiones viejas del código,
// sin ver los cambios de sincronización con Supabase — ver
// public/service-worker.js, que se mantiene solo como "interruptor de
// apagado" para limpiar el de cualquier dispositivo que ya lo tenga
// instalado.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => registration.unregister());
    });
  });
}