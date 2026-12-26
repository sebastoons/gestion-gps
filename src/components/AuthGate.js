import React, { useEffect, useState, Suspense, lazy } from 'react';
import { supabase } from '../lib/supabase';
import { rolDe, cerrarSesion } from '../lib/auth';
import Login from './Login';
// La firma a distancia sólo la abre el cliente por enlace: se descarga aparte.
const FirmaRemota = lazy(() => import('./FirmaRemota'));

// Muestra el login hasta que haya una sesión válida con rol asignado. La app
// (y toda su carga/sincronización con Supabase) recién se monta después.
const AuthGate = ({ children }) => {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // Enlace de firma a distancia: página pública, no pide login.
  const tokenFirma = new URLSearchParams(window.location.search).get('firmar');
  if (tokenFirma) return <Suspense fallback={null}><FirmaRemota token={tokenFirma} /></Suspense>;
  if (session === undefined) return null;
  if (!session) return <Login />;
  if (!rolDe(session)) {
    return (
      <div className="auth-gate-1">
        <span>Este usuario no tiene un rol asignado. Contacta al administrador.</span>
        <button className="btn btn-secondary" onClick={cerrarSesion}>Cerrar sesión</button>
      </div>
    );
  }
  return children(session);
};

export default AuthGate;
