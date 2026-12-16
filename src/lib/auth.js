import { supabase } from './supabase';

// Los usuarios se crean en Supabase (Authentication → Users) con correo
// "<usuario>@gestion-gps.app". Así se puede entrar escribiendo sólo el
// usuario (ej. "seba"); si se escribe un correo completo, se usa tal cual.
export const DOMINIO_USUARIOS = 'gestion-gps.app';
const aCorreo = (usuario) => {
  const u = usuario.trim().toLowerCase();
  return u.includes('@') ? u : `${u}@${DOMINIO_USUARIOS}`;
};

export const iniciarSesion = async (usuario, clave) => {
  const { error } = await supabase.auth.signInWithPassword({ email: aCorreo(usuario), password: clave });
  if (!error) return null;
  if (/invalid/i.test(error.message)) return 'Usuario o contraseña incorrectos';
  if (/fetch|network/i.test(error.message)) return 'Sin conexión con el servidor. Revisa tu internet.';
  return error.message;
};

export const cerrarSesion = () => supabase.auth.signOut();

// El rol vive en app_metadata (sólo se puede cambiar desde Supabase, no desde
// la app), y es el mismo que revisan las políticas RLS de la base de datos.
export const rolDe = (session) => session?.user?.app_metadata?.rol || null;
export const nombreDe = (session) =>
  session?.user?.user_metadata?.nombre || session?.user?.email?.split('@')[0] || '';
export const esAdmin = (session) => rolDe(session) === 'admin';
