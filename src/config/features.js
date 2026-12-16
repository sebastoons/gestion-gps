// Interruptores de funciones. Apagar una sección acá la oculta de la app sin
// borrar su código ni sus datos en Supabase, para poder reactivarla más
// adelante cambiando sólo este valor.
export const FEATURES = {
  // Registro Fotográfico: descontinuado por ahora (casi sin uso y alto costo
  // de almacenamiento). Si se reactiva, el bucket "fotos-trabajo" quedó
  // privado: hay que cambiar getPublicUrl por URLs firmadas (createSignedUrl).
  registroFotografico: false,
};
