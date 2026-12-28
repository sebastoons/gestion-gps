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

  const input = { width:'100%', padding:'10px 12px', border:'1px solid #d1d5db', borderRadius:8, fontFamily:'Quantico', fontSize:'var(--fs-lg)', boxSizing:'border-box' };

  return (
    <div className="login-1">
      <form onSubmit={entrar} className="dark-modal login-2">
        <img className="login-3" src="/logo.svg" alt="Logo" />
        <span className="login-4">Iniciar sesión</span>
        <input value={usuario} onChange={e => setUsuario(e.target.value)} placeholder="Usuario"
          autoComplete="username" autoCapitalize="none" style={input} />
        <input value={clave} onChange={e => setClave(e.target.value)} placeholder="Contraseña" type="password"
          autoComplete="current-password" style={input} />
        <button type="submit" className="btn btn-primary login-5" disabled={busy}>
          <LogIn size={15}/> {busy ? 'Ingresando...' : 'Ingresar'}
        </button>
        {error && (
          <p className="login-6">{error}</p>
        )}
      </form>
    </div>
  );
};

export default Login;
