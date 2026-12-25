// Instalar la app en el celular (PWA). Chrome/Android avisa con
// "beforeinstallprompt" (se guarda para mostrar nuestro botón); en iPhone no
// existe ese aviso y se instala desde Compartir → "Agregar a inicio".
let aviso = null;
const oyentes = new Set();
const avisar = () => oyentes.forEach(f => f());

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); aviso = e; avisar(); });
window.addEventListener('appinstalled', () => { aviso = null; avisar(); });

export const yaInstalada = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
export const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const puedeInstalar = () => !yaInstalada() && (!!aviso || esIOS());
export const alCambiar = (f) => { oyentes.add(f); return () => oyentes.delete(f); };

export const instalar = async () => {
  if (aviso) {
    aviso.prompt();
    const { outcome } = await aviso.userChoice;
    if (outcome === 'accepted') aviso = null;
    avisar();
    return;
  }
  if (esIOS()) alert('Para instalar en iPhone:\n\n1. Toca el botón Compartir (cuadro con flecha) en Safari.\n2. Elige "Agregar a inicio".\n3. Toca "Agregar".');
};
