// Ayudas visuales al editar: aviso pequeño de confirmación y desplazamiento
// hasta el formulario / la fila editada.

export const avisoGuardado = (texto) => {
  document.querySelector('.aviso-guardado')?.remove();
  const el = document.createElement('div');
  el.className = 'aviso-guardado';
  el.setAttribute('role', 'status');
  el.textContent = `✓ ${texto}`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
};

// Espera a que React dibuje y luego centra el elemento pedido.
const trasDibujar = (f) => requestAnimationFrame(() => requestAnimationFrame(f));

// Sube hasta el formulario de edición. Si se indica un campo vacío (ej. KM),
// lo centra y deja el cursor listo para escribir.
export const irAlFormulario = (campoPendiente) => trasDibujar(() => {
  const form = document.querySelector('.form-container');
  if (!form) return;
  const campo = campoPendiente && form.querySelector(campoPendiente);
  if (campo && !campo.value) {
    campo.scrollIntoView({ behavior: 'smooth', block: 'center' });
    campo.focus({ preventScroll: true });
  } else {
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
});

// Vuelve a la fila recién actualizada y la resalta un momento.
export const irAFila = (id) => trasDibujar(() => {
  const fila = document.querySelector(`tr[data-id="${id}"]`);
  if (!fila) return;
  fila.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
  fila.classList.add('fila-actualizada');
  setTimeout(() => fila.classList.remove('fila-actualizada'), 2600);
});
