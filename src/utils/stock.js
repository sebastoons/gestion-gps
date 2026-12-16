// Alertas de stock: avisa cuando de un tipo quedan 2 unidades o menos.
// - GPS nuevos: cuenta sólo los "disponibles" (los asignados ya no son stock);
//   avisa también si quedan 0.
// - Materiales: avisa con 1 o 2 unidades. Con 0 no avisa, porque varios tipos
//   (ej. Sensor T°) no se usan con todas las empresas y quedarían siempre en alerta.
export const STOCK_MINIMO = 2;

export const alertasStock = (empresa, equiposNuevos, materiales) => {
  const alertas = [];
  const gps = (equiposNuevos || []).filter(e => e.empresa === empresa && (e.estado || 'disponible') === 'disponible').length;
  if (gps <= STOCK_MINIMO) alertas.push({ tipo: 'GPS Nuevo', cantidad: gps });
  const porTipo = {};
  (materiales || []).filter(m => m.empresa === empresa).forEach(m => { porTipo[m.tipo] = (porTipo[m.tipo] || 0) + 1; });
  Object.entries(porTipo).forEach(([tipo, cantidad]) => {
    if (cantidad > 0 && cantidad <= STOCK_MINIMO) alertas.push({ tipo, cantidad });
  });
  return alertas;
};

export const totalAlertas = (empresas, equiposNuevos, materiales) =>
  (empresas || []).reduce((n, e) => n + alertasStock(e, equiposNuevos, materiales).length, 0);
