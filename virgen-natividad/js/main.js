/* =====================================================
   Arranque de la aplicación
   ===================================================== */
const SERVICIOS = [
  ['Matizado computarizado', 'MAT-001', 'Matizados', 'Igualamos el color de tu vehículo con fórmula exacta.', 'Matizados'],
  ['Barnices y acabados', 'BAR-102', 'Barnices', 'Brillante, mate o metálico, según tu proyecto.', 'Barnices'],
  ['Asesoría técnica', 'ASE-900', 'Solventes', 'Te decimos qué producto usar y en qué proporción.', 'asesoria']
];

// Detalle ampliado de un producto (clic en su imagen)
function verDetalle(codigo) {
  const p = prods.find(x => x.codigo == codigo); if (!p) return;
  $('#dT').textContent = p.nombre;
  $('#dB').innerHTML = `<div style="border-radius:12px;overflow:hidden;background:var(--peach-l);aspect-ratio:4/3">${fotoProd(p).replace('<img ','<img style="width:100%;height:100%;object-fit:cover" ')}</div><p class="mono" style="margin-top:10px">${esc(p.codigo)} · ${esc(p.categoria)}</p><p>Precio ${money(p.precio)} (incluye IGV) · ${p.stock} unidades disponibles.</p>`;
  $('#dlg').showModal();
}
document.addEventListener('click', e => { const im = e.target.closest('[data-det]'); if (im) verDetalle(im.dataset.det); });

// Franja de números reales de la base de datos
async function pintarStats() {
  const [cs, fs] = await Promise.all([api('obtenerClientes'), api('obtenerFormulas')]);
  const d = [[prods.length, 'productos en catálogo'], [fs.length, 'fórmulas guardadas'], [cs.length, 'clientes registrados'], ['8–19 h', 'lunes a sábado']];
  $('#stats').innerHTML = d.map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
}

// Exportar ventas a CSV (solo propietario)
async function exportarCSV() {
  const vs = await api('obtenerVentas');
  const fila = v => [v.id, v.fecha, v.cliente, v.producto, v.cantidad, v.total, v.comprobante].map(x => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',');
  const blob = new Blob(['\ufeffID,Fecha,Cliente,Producto,Cantidad,Total,Comprobante\n' + vs.map(fila).join('\n')], { type: 'text/csv' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'ventas_virgen_natividad.csv' });
  a.click();
}
document.addEventListener('click', e => { if (e.target.id == 'csv') exportarCSV(); });

// Biblioteca de colores (clic = precargar el pedido de matizado)
const COLORES = [['Rojo Cereza','TOY-3R3','#d6203f'],['Azul Perla','NIS-B21','#2f6bff'],['Verde Esmeralda','HYU-G07','#14b87a'],['Violeta Candy','KIA-V44','#7a5cff'],['Naranja Solar','VW-L2K','#ff8a1f'],['Gris Titanio','CHE-S60','#8a93a6'],['Blanco Nieve','FOR-W01','#f1f3f8'],['Negro Ónix','BMW-N90','#14161d'],['Amarillo Taxi','TAX-Y12','#ffcc1f'],['Azul Marino','SUZ-B77','#17306b'],['Plata Metálico','MAZ-P55','#c4cad6'],['Vino Tinto','MIT-R88','#6e1230']];
$('#chips').innerHTML = COLORES.map((c, i) => `<button class="chip" data-c="${i}" style="--c:${c[2]}"><i></i><b>${c[0]}</b><small>${c[1]}</small></button>`).join('');
$('#chips').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; const c = COLORES[b.dataset.c];
  document.documentElement.style.setProperty('--car', c[2]); $('#fMat [name=codigo]').value = c[1]; $('#fMat [name=formula]').value = c[0];
  $('#matizado').scrollIntoView({ behavior: 'smooth' }); toast('Color cargado: ' + c[0]); };

// Pantalla de entrada
$('#spA').innerHTML = foto('tienda', 'Estantes de pintura', lata({ codigo: 'CLIENTE', categoria: 'Barnices' }));
$('#spB').innerHTML = foto('cabina', 'Cabina de pintura automotriz', panelImg());
$('#heroImg').innerHTML = foto('hero', 'Cabina de pintura automotriz', lata({ codigo: 'MAT-001', categoria: 'Matizados' }));
document.addEventListener('keydown', e => { if (e.key == 'Escape') { $('#cartPanel').classList.remove('on'); $('#chat').classList.remove('on'); } });
$('#spDb').textContent = GAS ? '● Conectado a Google Sheets' : '● Base local persistente · respaldo exportable';
$$('[data-go]').forEach(b => b.onclick = () => { $('#splash').classList.add('off'); $(`nav button[data-view=${b.dataset.go}]`).click(); window.scrollTo(0, 0); });
$('.brand').onclick = () => $('#splash').classList.remove('off');

(async () => {
  await iniciarBaseRemota();
  await loadP();
  $('#cat').innerHTML = '<option value="">Todas las categorías</option>' + [...new Set(prods.map(p => p.categoria))].map(c => `<option>${esc(c)}</option>`).join('');
  $('#svc').innerHTML = SERVICIOS.map(s => `<article class="card svc-i"><div class="im">${fotoProd({ codigo: s[1], categoria: s[4], nombre: s[0] })}</div><h3>${s[0]}</h3><p class="mut">${s[3]}</p></article>`).join('');
  renderCat(); drawCart(); await pintarStats();
})();
