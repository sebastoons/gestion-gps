// Librerías de PDF/imagen incluidas en la app (antes se cargaban desde un
// servidor externo, cdnjs: si ese servidor fallaba o no había acceso, no se
// generaban PDFs). Se cargan recién cuando se usan, para no hacer más pesada
// la carga inicial.
export const cargarHtml2canvas = async () => (await import('html2canvas')).default;
export const cargarJsPDF = async () => (await import('jspdf')).jsPDF;
