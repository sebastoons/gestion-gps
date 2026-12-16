import React, { useState } from 'react';
import { LogIn } from 'lucide-react';
import { iniciarSesion } from '../lib/auth';

const Login = () => {
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const entrar = async (e) => {
    e.preventDefault();
    if (!usuario.trim() || !clave) return;
    setBusy(true);
    setError(null);
    const err = await iniciarSesion(usuario, clave);
    if (err) { setError(err); setBusy(false); }
  };

  const input = { width:'100%', padding:'10px 12px', border:'1px solid #d1d5db', borderRadius:8, fontFamily:'Quantico', fontSize:'0.9em', boxSizing:'border-box' };

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <form onSubmit={entrar} className="dark-modal"
        style={{ background:'white', borderRadius:12, padding:28, width:'100%', maxWidth:360, boxShadow:'0 20px 40px rgba(0,0,0,0.3)', display:'flex', flexDirection:'column', gap:12 }}>
        <img src="/logo.svg" alt="Logo" style={{ height:70, margin:'0 auto 4px' }} />
        <span style={{ fontFamily:'Changa', fontWeight:'bold', fontSize:'1.1em', textTransform:'uppercase', textAlign:'center' }}>Iniciar sesión</span>
        <input value={usuario} onChange={e => setUsuario(e.target.value)} placeholder="Usuario"
          autoComplete="username" autoCapitalize="none" style={input} />
        <input value={clave} onChange={e => setClave(e.target.value)} placeholder="Contraseña" type="password"
          autoComplete="current-password" style={input} />
        <button type="submit" className="btn btn-primary" disabled={busy} style={{ justifyContent:'center' }}>
          <LogIn size={15}/> {busy ? 'Ingresando...' : 'Ingresar'}
        </button>
        {error && (
          <p style={{ fontFamily:'Quantico', fontSize:'0.7em', color:'#dc2626', textTransform:'uppercase', textAlign:'center', margin:0 }}>{error}</p>
        )}
      </form>
    </div>
  );
};

export default Login;
