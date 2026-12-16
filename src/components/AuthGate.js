import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { rolDe, cerrarSesion } from '../lib/auth';
import Login from './Login';
import FirmaRemota from './FirmaRemota';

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
  if (tokenFirma) return <FirmaRemota token={tokenFirma} />;
  if (session === undefined) return null;
  if (!session) return <Login />;
  if (!rolDe(session)) {
    return (
      <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column', gap:12, alignItems:'center', justifyContent:'center', fontFamily:'Quantico', textTransform:'uppercase', textAlign:'center', padding:16 }}>
        <span>Este usuario no tiene un rol asignado. Contacta al administrador.</span>
        <button className="btn btn-secondary" onClick={cerrarSesion}>Cerrar sesión</button>
      </div>
    );
  }
  return children(session);
};

export default AuthGate;
