/* =====================================================
   Documentos: comprobantes PDF, ficha de matizado PDF,
   exportación de reportes a PDF y Excel
   ===================================================== */
const libOk = n => { if (!window[n]) { toast('Falta la librería ' + n + ' (se necesita internet la primera vez)'); return false; } return true; };
const NEG = ['MATIZADOS GENERALES VIRGEN NATIVIDAD', 'Santiago, Cusco · Pinturas y matizado automotriz'];
function pdfBase(titulo) {
  const d = new jspdf.jsPDF(); d.setFillColor(79, 118, 111); d.rect(0, 0, 210, 30, 'F');
  d.setFillColor(226, 146, 141); d.rect(0, 30, 70, 2, 'F'); d.setFillColor(244, 202, 171); d.rect(70, 30, 70, 2, 'F'); d.setFillColor(230, 197, 112); d.rect(140, 30, 70, 2, 'F');
  d.setTextColor(255); d.setFontSize(14); d.text(NEG[0], 14, 14); d.setFontSize(9); d.text(NEG[1], 14, 21);
  d.setTextColor(20); d.setFontSize(15); d.text(titulo, 14, 44); return d;
}
function pdfComprobante(v) {
  if (!libOk('jspdf')) return; const d = pdfBase(v.tipo.toUpperCase() + ' ' + v.serie);
  d.setFontSize(10); d.text(`Fecha: ${v.fecha}`, 14, 53); d.text(`Cliente: ${v.cliente}   Doc: ${v.doc || '—'}`, 14, 59); d.text(`Estado: ${v.estado}   Atendió: ${v.usuario}`, 14, 65);
  let y = 78; d.setFont(undefined, 'bold'); d.text('Producto', 14, y); d.text('Cant.', 120, y); d.text('P. unit.', 145, y); d.text('Importe', 175, y); d.setFont(undefined, 'normal');
  v.items.forEach(i => { y += 8; d.text(String(i.nombre).slice(0, 52), 14, y); d.text(String(i.cant), 120, y); d.text(money(i.precio), 145, y); d.text(money(i.cant * i.precio), 175, y); });
  y += 14; d.text('Base imponible: ' + money(v.base), 140, y); d.text('IGV (18 %): ' + money(v.igv), 140, y + 7); d.setFontSize(12); d.text('TOTAL: ' + money(v.total), 140, y + 16);
  d.setFontSize(8); d.text('Comprobante interno generado por el sistema. La emisión electrónica ante SUNAT depende del proveedor de facturación.', 14, 285);
  d.save(v.serie + '.pdf');
}
function pdfFicha(o) {
  if (!libOk('jspdf')) return; const d = pdfBase('FICHA DE MATIZADO ' + o.id); d.setFontSize(10);
  [`Fecha: ${o.fecha}   Estado: ${o.estado}`, `Cliente: ${o.cliente}  Doc: ${o.doc}`, `Vehículo: ${o.marca} ${o.modelo}`, `Código de color: ${o.codigoColor}  ${o.nombreColor || ''}`, `Acabado: ${o.acabado}   Tipo de pintura: ${o.tipoPintura}`, `Volumen solicitado: ${o.vol} gal   Precio servicio: ${money(o.precio)}`, `Consumo de insumos: ${o.consumido ? 'confirmado y descontado' : 'pendiente'}`].forEach((t, i) => d.text(t, 14, 54 + i * 7));
  let y = 112; d.setFont(undefined, 'bold'); d.text('Insumo', 14, y); d.text('Proporción', 120, y); d.text('Cantidad (gal)', 155, y); d.setFont(undefined, 'normal');
  o.consumo.forEach(c => { y += 8; d.text(String(c.nombre).slice(0, 50), 14, y); d.text(c.pct + ' %', 120, y); d.text(String(c.cant), 155, y); });
  d.line(14, 262, 80, 262); d.text('Matizador', 14, 268); d.line(120, 262, 186, 262); d.text('Cliente', 120, 268); d.save(o.id + '_ficha.pdf');
}
function exportarPDF(titulo, cols, rows) {
  if (!libOk('jspdf')) return; const d = new jspdf.jsPDF({ orientation: 'landscape' }), w = (277 / cols.length);
  d.setFontSize(14); d.text(NEG[0] + ' · ' + titulo, 10, 12); d.setFontSize(8); d.text('Generado: ' + ahora(), 10, 18);
  let y = 26; const fila = (r, b) => { d.setFont(undefined, b ? 'bold' : 'normal'); r.forEach((c, i) => d.text(String(c ?? '').slice(0, Math.floor(w / 1.9)), 10 + i * w, y)); y += 6; };
  fila(cols, 1); rows.forEach(r => { if (y > 195) { d.addPage(); y = 14; } fila(r); }); d.save(titulo.replace(/\W+/g, '_') + '.pdf');
}
function exportarExcel(titulo, cols, rows) {
  if (!libOk('XLSX')) return; const ws = XLSX.utils.aoa_to_sheet([cols, ...rows]), wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, titulo.slice(0, 28).replace(/[\\\/?*\[\]:]/g, '')); XLSX.writeFile(wb, titulo.replace(/\W+/g, '_') + '.xlsx');
}
