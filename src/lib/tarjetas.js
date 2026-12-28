// Tablas como tarjetas en el celular: a cada celda de las tablas .data-table
// se le pone el título de su columna (data-label) para mostrarla como fila
// "TÍTULO  valor" dentro de una tarjeta (ver .tarjetas en theme.css). Las
// celdas vacías ("-") se ocultan en la tarjeta. En PC la tabla no cambia.
const etiquetar = (tabla) => {
  const titulos = [...tabla.querySelectorAll('thead th')].map(th => th.textContent.trim());
  if (!titulos.length) return;
  tabla.classList.add('tarjetas');
  tabla.querySelectorAll('tbody tr').forEach(tr => {
    let col = 0;
    [...tr.children].forEach(td => {
      const t = titulos[col] || '';
      if (td.getAttribute('data-label') !== t) td.setAttribute('data-label', t);
      const vacio = !td.querySelector('button, input, select, a, img, svg') && /^(-|—)?$/.test(td.textContent.trim());
      td.classList.toggle('celda-vacia', vacio);
      td.classList.toggle('celda-acciones', /^acciones?$/i.test(t));
      col += td.colSpan || 1;
    });
  });
};

export const activarTarjetas = () => {
  let pendiente = false;
  const revisar = () => {
    pendiente = false;
    document.querySelectorAll('table.data-table:not([data-sin-tarjetas])').forEach(etiquetar);
  };
  const obs = new MutationObserver(() => {
    if (!pendiente) { pendiente = true; requestAnimationFrame(revisar); }
  });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  revisar();
  return () => obs.disconnect();
};
