import { supabase } from './supabase';

const hoyChile = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });

// Lee la UF compartida; si no está la de hoy, pide al servidor que la actualice
// (el servidor también lo hace solo cada mañana).
export async function cargarUF() {
  const leer = async () => {
    const { data, error } = await supabase.from('uf_diaria').select('fecha, valor').order('fecha', { ascending: false }).limit(400);
    return error ? [] : data || [];
  };
  let ufs = await leer();
  if (!ufs.length || ufs[0].fecha < hoyChile()) {
    const { error } = await supabase.rpc('actualizar_uf');
    if (!error) ufs = await leer();
  }
  return ufs;
}
