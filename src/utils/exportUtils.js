// Usa ExcelJS (la misma librería que excelExport.js) — antes este archivo
// usaba una segunda librería de Excel (xlsx) sólo para esta función.

// Mapeo de nombres de columnas para mejorar la presentación
const columnNames = {
  // Trabajos
  id: 'ID',
  nombreCliente: 'Nombre Cliente',
  fecha: 'Fecha',
  servicio: 'Servicio',
  accesorios: 'Accesorios',
  ppuIn: 'PPU IN',
  ppuOut: 'PPU OUT',
  imeiIn: 'IMEI IN',
  imeiOut: 'IMEI OUT',
  km: 'Kilómetros',
  valorUF: 'Valor UF',
  valorPesos: 'Valor Pesos',
  empresa: 'Empresa',
  mes: 'Mes',
  
  // Equipos
  fechaRecepcion: 'Fecha Recepción',
  imei: 'IMEI',
  asignado: 'Asignado',
  estado: 'Estado',
  cliente: 'Cliente',
  
  // Clientes
  nombreContacto1: 'Contacto 1',
  telefono1: 'Teléfono 1',
  nombreContacto2: 'Contacto 2',
  telefono2: 'Teléfono 2',
  region: 'Región',
  ciudad: 'Ciudad',
  comuna: 'Comuna',
  direccion: 'Dirección',
  tipoVehiculo: 'Tipo Vehículo'
};

// Función para formatear valores
const formatValue = (value, key) => {
  if (value === null || value === undefined || value === '') return '-';
  
  // Formatear arrays (accesorios)
  if (Array.isArray(value)) {
    return value.join(', ');
  }
  
  // Formatear booleanos
  if (typeof value === 'boolean') {
    return value ? 'Sí' : 'No';
  }
  
  // Formatear números de pesos — antes sólo entraba si value ya era string;
  // un valorPesos numérico (como lo produce excelExport.js) se exportaba sin
  // el "$" ni el separador de miles, inconsistente según de dónde viniera el
  // dato.
  if (key === 'valorPesos' && (typeof value === 'string' || typeof value === 'number')) {
    const num = typeof value === 'number' ? value : parseInt(value, 10);
    return isNaN(num) ? value : `$${num.toLocaleString('es-CL')}`;
  }
  
  // Formatear estados
  if (key === 'estado') {
    const estados = {
      'disponible': 'Disponible',
      'asignado': 'Asignado',
      'perdido': 'Perdido'
    };
    return estados[value] || value;
  }
  
  return value;
};

// Exportar a Excel con formato mejorado
export const exportToCSV = async (data, filename) => {
  if (data.length === 0) {
    alert('No hay datos para exportar');
    return;
  }

  // Preparar los datos con nombres de columnas en español
  const headers = Object.keys(data[0]);
  const headerNames = headers.map(h => columnNames[h] || h);
  const filas = data.map(row => headers.map(key => {
    const v = formatValue(row[key], key);
    return typeof v === 'object' ? JSON.stringify(v) : v;
  }));

  try {
    const { default: ExcelJS } = await import('exceljs/dist/exceljs.min.js');
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Datos');
    ws.addRow(headerNames);
    filas.forEach(f => ws.addRow(f));

    // Encabezados en negrita, blanco sobre gris oscuro
    ws.getRow(1).eachCell(cell => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2937' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });

    // Ancho de columnas según el contenido (máximo 50 caracteres)
    headerNames.forEach((h, c) => {
      const max = Math.max(h.length, ...filas.map(f => (f[c] == null ? 0 : String(f[c]).length)));
      ws.getColumn(c + 1).width = Math.min(max + 2, 50);
    });

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    alert('✓ Archivo Excel exportado correctamente');
  } catch (e) {
    console.error('exportar excel:', e);
    alert('❌ No se pudo generar el Excel.');
  }
};
