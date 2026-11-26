/* =====================================================
   INTERFAZ DEL ADMINISTRADOR: módulos del sistema
   Cada módulo M.xxx tiene top() (filtros/pestañas) y body() (contenido).
   ===================================================== */
let MOD = 'dash', F = {}, POS = { cli: '', cart: [] }, OCS = { prov: '', cart: [] };
const NO0 = () => ({ id: '', idCliente: '', codigoColor: '', nombreColor: '', marca: '', modelo: '', acabado: 'Brillante', tipoPintura: 'Poliéster', vol: 1, precio: 0, comp: [{ codigo: '', pct: '' }] });
let NO = NO0();
const PIG = ['#4F766F', '#E2928D', '#E6C570', '#6D7172'];
const M = {}, ACT = {};
const pane = h => $('#pane').innerHTML = h;
const enR = f => (!F.d || f.slice(0, 10) >= F.d) && (!F.h || f.slice(0, 10) <= F.h);
const like = (o, q) => !q || JSON.stringify(o).toLowerCase().includes(q.toLowerCase());
const ESTC = { pendiente: 'warn', preparacion: 'info', terminado: 'ok', entregado: 'ok', emitida: 'ok', anulada: 'bad', anulado: 'bad', recibida: 'ok', confirmado: 'ok', rechazado: 'bad', ingreso: 'ok', egreso: 'bad' };
const badge = s => `<span class="bd ${ESTC[s] || ''}">${esc(s)}</span>`;
const opts = (a, sel) => a.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${v == sel ? 'selected' : ''}>${esc(l)}</option>`; }).join('');
const fil = (k, ph) => `<input data-f="${k}" placeholder="${ph}" value="${esc(F[k] || '')}">`;
const rango = () => `<label class="fl">Desde<input type="date" data-f="d" value="${F.d || ''}"></label><label class="fl">Hasta<input type="date" data-f="h" value="${F.h || ''}"></label>`;
const tabs = (l, def) => `<div class="tabs">${l.map(([k, t]) => `<button class="ghost ${(F.tab || def) == k ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('')}</div>`;
const btn = (a, id, t, c = 'ghost sm') => `<button class="${c}" data-a="${a}" data-id="${esc(id ?? '')}">${t}</button>`;
const tw = (cols, rows) => `<div class="tw"><table><tr>${cols.map(c => `<th>${c[0]}`).join('')}</tr>${rows.map(r => `<tr>${cols.map(c => `<td>${c[1](r)}`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}" class="mut">Sin resultados</td></tr>`}</table></div>`;
const kpi = (t, v, i, c) => `<div class="kpi card" style="--k:${c}"><i>${i}</i><small>${t}</small><b>${v}</b></div>`;
const chartBar = (l, v) => { const mx = Math.max(...v, 1), w = Math.max(l.length * 50 + 20, 300); return `<svg viewBox="0 0 ${w} 175" class="chart">${v.map((x, i) => { const h = x / mx * 110; return `<rect x="${i * 50 + 14}" y="${135 - h}" width="32" height="${Math.max(h, 1)}" rx="6" fill="${PIG[i % 4]}"/><text x="${i * 50 + 30}" y="${130 - h}" font-size="9" fill="#5C6465" text-anchor="middle">${x}</text><text x="${i * 50 + 30}" y="154" font-size="9" fill="#8f9ab8" text-anchor="middle">${esc(String(l[i]).slice(0, 8))}</text>`; }).join('')}</svg>`; };
const sum = a => r2(a.reduce((x, v) => x + v.total, 0));
const saldoCaja = () => DB.caja.filter(m => m.estado == 'ok').reduce((a, m) => a + (m.tipo == 'ingreso' ? m.monto : -m.monto), 0);

/* ---------- Modal genérico con validación ---------- */
function modal(titulo, campos, vals, guardar) {
  const d = $('#dlg2'), fld = c => `<label>${c.l}${c.t == 'select' ? `<select name="${c.n}">${opts(c.op, vals[c.n])}</select>` : c.t == 'textarea' ? `<textarea name="${c.n}" rows="3">${esc(vals[c.n] || '')}</textarea>` : `<input name="${c.n}" type="${c.t || 'text'}" step="any" value="${esc(vals[c.n] ?? '')}">`}</label>`;
  d.innerHTML = `<form id="mf"><h3>${titulo}</h3><div class="mg">${campos.map(fld).join('')}</div><div class="mb"><button type="button" class="ghost" id="mx">Cancelar</button><button class="btn">Guardar</button></div></form>`;
  d.showModal(); $('#mx').onclick = () => d.close();
  $('#mf').onsubmit = e => { e.preventDefault(); const o = {}; campos.forEach(c => { const v = $(`#mf [name=${c.n}]`).value.trim(); o[c.n] = c.t == 'number' ? (v === '' ? '' : +v) : v; }); const r = guardar(o); toast(r.msg); if (r.ok) { d.close(); render(); } };
}

/* ================= PANEL ================= */
M.dash = {
  top() {
    const vs = DB.ventas.filter(v => v.estado != 'anulada'), hoy = hoyL(), bajos = DB.prods.filter(p => p.stock <= p.stockMinimo);
    const dias = [...Array(7)].map((_, i) => diaL(6 - i)), por = dias.map(d => sum(vs.filter(v => v.fecha.startsWith(d))));
    const top = {}; vs.forEach(v => v.items.forEach(i => top[i.nombre] = (top[i.nombre] || 0) + i.cant)); const t5 = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const est = ORD.map(e => DB.ordenes.filter(o => o.estado == e).length);
    return `<div class="kpis">${kpi('Ventas de hoy', money(sum(vs.filter(v => v.fecha.startsWith(hoy)))), '🧾', PIG[0])}${kpi('Ventas del mes', money(sum(vs.filter(v => v.fecha.startsWith(hoy.slice(0, 7))))), '📈', PIG[1])}${kpi('Saldo de caja', money(saldoCaja()), '💰', PIG[2])}${kpi('Stock crítico', bajos.length + ' productos', '⚠️', '#B9615B')}${kpi('Matizados en curso', est[0] + est[1], '🎨', PIG[3])}${kpi('Pedidos web', DB.pedidos.filter(p => p.estado == 'pendiente').length, '🌐', PIG[0])}</div>
    <div class="two"><div class="card"><h3>Ventas · últimos 7 días</h3>${chartBar(dias.map(d => d.slice(5)), por)}</div><div class="card"><h3>Productos más vendidos</h3>${t5.length ? chartBar(t5.map(x => x[0]), t5.map(x => x[1])) : '<p class="mut">Aún no hay ventas</p>'}</div></div>
    <div class="two"><div class="card"><h3>Matizados por estado</h3>${chartBar(ORD, est)}</div><div class="card"><h3>Alertas de stock mínimo</h3>${tw([['Producto', p => esc(p.nombre)], ['Stock', p => `${p.stock}/${p.stockMinimo}`], ['Proveedor', p => esc((DB.proveedores.find(x => x.id == p.idProv) || {}).nombre || '— sin asignar')]], bajos) }</div></div>`;
  }, body: () => ''
};

/* ================= VENTAS ================= */
M.ventas = {
  top: () => tabs([['pos', 'Nueva venta'], ['hist', 'Historial de ventas'], ['ped', 'Pedidos web (' + DB.pedidos.filter(p => p.estado == 'pendiente').length + ')']], 'pos') + ((F.tab || 'pos') == 'hist' ? `<div class="bar">${fil('q', 'Buscar serie, cliente, producto…')}<select data-f="tipo"><option value="">Todos los comprobantes</option>${opts(['Boleta', 'Factura', 'Nota de venta'], F.tipo)}</select><select data-f="est"><option value="">Todos los estados</option>${opts(['emitida', 'anulada'], F.est)}</select>${rango()}</div>` : ''),
  body() {
    const t = F.tab || 'pos';
    if (t == 'pos') {
      const c = DB.clientes.find(x => x.id == POS.cli), tot = r2(POS.cart.reduce((a, l) => a + l.cant * l.precio, 0));
      return `<div class="two"><div class="card"><h3>Datos de la venta</h3><div class="mg"><label>Cliente<select id="pCli"><option value="">Cliente general (nota de venta)</option>${opts(DB.clientes.map(x => [x.id, x.nombre + ' · ' + x.doc]), POS.cli)}</select></label><label>Producto<select id="pProd">${opts(DB.prods.map(p => [p.codigo, `${p.nombre} · ${money(p.precio)} (stock ${p.stock})`]))}</select></label><label>Cantidad<input id="pQty" type="number" min="1" step="any" value="1"></label></div><p class="mut">Comprobante automático: <b>${tipoDoc(c)}</b> (RUC → factura, DNI → boleta)</p>${btn('pos-add', '', '+ Añadir al detalle', 'btn')}</div>
      <div class="card"><h3>Detalle</h3>${tw([['Producto', l => esc(l.nombre)], ['Cant.', l => l.cant], ['Importe', l => money(l.cant * l.precio)], ['', l => btn('pos-rm', l.codigo, '✕')]], POS.cart)}<div class="line"><span>Base imponible</span><span>${money(tot / 1.18)}</span></div><div class="line"><span>IGV 18 %</span><span>${money(tot - tot / 1.18)}</span></div><div class="tot">${money(tot)}</div>${btn('pos-go', '', 'Emitir comprobante y descontar stock', 'btn')}</div></div>`;
    }
    if (t == 'hist') return tw([['Serie', v => `<b class="mono">${v.serie}</b>`], ['Fecha', v => v.fecha.slice(0, 16)], ['Cliente', v => esc(v.cliente)], ['Tipo', v => v.tipo], ['Total', v => money(v.total)], ['Estado', v => badge(v.estado)], ['', v => btn('v-pdf', v.id, '📄 PDF') + (v.estado == 'emitida' ? btn('v-anu', v.id, 'Anular') : '')]], DB.ventas.filter(v => like(v, F.q) && (!F.tipo || v.tipo == F.tipo) && (!F.est || v.estado == F.est) && enR(v.fecha)));
    return tw([['Pedido', p => `<b class="mono">${p.id}</b>`], ['Fecha', p => p.fecha.slice(0, 16)], ['Cliente', p => esc(p.cliente) + '<br><small class="mut">' + p.doc + '</small>'], ['Productos', p => p.items.map(i => i.cant + '× ' + i.codigo).join(', ')], ['Total', p => money(p.total)], ['Estado', p => badge(p.estado)], ['', p => p.estado == 'pendiente' ? btn('ped-ok', p.id, '✔ Confirmar', 'btn sm') + btn('ped-no', p.id, 'Rechazar') : '']], DB.pedidos);
  }
};
ACT['pos-add'] = () => { const cod = $('#pProd').value, cant = +$('#pQty').value, p = DB.prods.find(x => x.codigo == cod); if (!(cant > 0)) return toast('La cantidad debe ser mayor a 0'); const l = POS.cart.find(x => x.codigo == cod); l ? l.cant += cant : POS.cart.push({ codigo: cod, nombre: p.nombre, precio: p.precio, cant }); render(); };
ACT['pos-rm'] = id => { POS.cart = POS.cart.filter(l => l.codigo != id); render(); };
ACT['pos-go'] = () => { const r = OP.ventaEmitir(POS.cli, POS.cart.map(l => ({ codigo: l.codigo, cant: l.cant }))); toast(r.msg); if (r.ok) { POS.cart = []; pdfComprobante(r.data); render(); } };
ACT['v-pdf'] = id => pdfComprobante(DB.ventas.find(v => v.id == id));
ACT['v-anu'] = id => { if (confirm('¿Anular la venta? Se devuelve el stock y se revierte la caja.')) { toast(OP.ventaAnular(id).msg); render(); } };
ACT['ped-ok'] = id => { toast(OP.pedidoConfirmar(id).msg); render(); };
ACT['ped-no'] = id => { toast(OP.pedidoRechazar(id).msg); render(); };

/* ================= MATIZADOS (módulo principal) ================= */
const ESIG = { pendiente: ['preparacion', 'Iniciar preparación'], preparacion: ['terminado', 'Marcar terminado'], terminado: ['entregado', 'Entregar'] };
const calc = () => { const vol = +NO.vol || 0, s = r2(NO.comp.reduce((a, c) => a + (+c.pct || 0), 0)); return `<table><tr><th>Insumo<th>%<th>Cantidad (gal)<th>Stock</tr>${NO.comp.filter(c => c.codigo).map(c => { const p = DB.prods.find(x => x.codigo == c.codigo), q = r4(vol * (+c.pct || 0) / 100); return `<tr><td>${esc(p.nombre)}<td>${c.pct || 0}<td><b>${q}</b><td class="${q > p.stock ? 'err' : ''}">${p.stock}</tr>`; }).join('')}</table><p class="${Math.abs(s - 100) < .01 ? 'okt' : 'err'}">Suma de proporciones: ${s} % ${Math.abs(s - 100) < .01 ? '✔' : '(debe ser 100 %)'}</p>`; };
M.matizado = {
  top: () => tabs([['ord', 'Órdenes de matizado'], ['nueva', NO.id ? 'Completar orden ' + NO.id : 'Nueva orden'], ['frm', 'Biblioteca de fórmulas']], 'ord') + ((F.tab || 'ord') == 'ord' ? `<div class="bar">${fil('q', 'Buscar cliente, color, vehículo…')}<select data-f="est"><option value="">Todos los estados</option>${opts(ORD, F.est)}</select>${rango()}</div>` : (F.tab == 'frm' ? `<div class="bar">${fil('q', 'Buscar por código de color, marca o insumo…')}</div>` : '')),
  body() {
    const t = F.tab || 'ord';
    if (t == 'ord') return tw([['Orden', o => `<b class="mono">${o.id}</b><br><small class="mut">${o.fecha.slice(0, 16)}</small>`], ['Cliente', o => esc(o.cliente)], ['Vehículo / color', o => `${esc(o.marca)} ${esc(o.modelo)}<br><small class="mut">${esc(o.codigoColor)} · ${esc(o.acabado)} · ${o.vol} gal</small>`], ['Estado', o => badge(o.estado) + (o.origen == 'web' ? ' <small>🌐</small>' : '')], ['Insumos', o => o.consumido ? '<span class="okt">descontados ✔</span>' : (o.consumo.length ? 'por confirmar' : '<span class="err">falta fórmula</span>')], ['Acciones', o => (!o.consumido && o.estado != 'entregado' ? btn('ord-edit', o.id, o.consumo.length ? '✎ Editar' : '✎ Completar fórmula') : '') + (!o.consumido && o.consumo.length && o.estado != 'entregado' ? btn('ord-cons', o.id, '⚗ Confirmar consumo') : '') + (ESIG[o.estado] ? btn('ord-next', o.id, ESIG[o.estado][1], 'btn sm') : '') + btn('ord-pdf', o.id, '📄 Ficha')]], DB.ordenes.filter(o => like(o, F.q) && (!F.est || o.estado == F.est) && enR(o.fecha)));
    if (t == 'frm') return tw([['Código', f => `<b class="mono">${esc(f.codigoColor)}</b>`], ['Color', f => esc(f.nombreColor)], ['Vehículo (marca)', f => esc(f.marca)], ['Fórmula', f => esc(f.formula)], ['Fecha', f => (f.fecha || '').slice(0, 10)], ['', f => f.componentes && f.componentes.length ? btn('frm-use', f.id, 'Usar en nueva orden') : '']], DB.formulas.filter(f => like(f, F.q)));
    return `<div class="two"><div class="card"><h3>Datos de la orden</h3><div class="mg">
      <label>Cliente<select data-no="idCliente"><option value="">— seleccionar —</option>${opts(DB.clientes.map(c => [c.id, c.nombre + ' · ' + c.doc]), NO.idCliente)}</select></label>
      <label>Código de color<input data-no="codigoColor" value="${esc(NO.codigoColor)}" placeholder="Ej. TOY-040"></label><label>Nombre del color<input data-no="nombreColor" value="${esc(NO.nombreColor)}"></label>
      <label>Marca del vehículo<input data-no="marca" value="${esc(NO.marca)}"></label><label>Modelo<input data-no="modelo" value="${esc(NO.modelo)}"></label>
      <label>Acabado<select data-no="acabado">${opts(['Brillante', 'Mate', 'Metálico', 'Perlado'], NO.acabado)}</select></label><label>Tipo de pintura<select data-no="tipoPintura">${opts(['Poliéster', 'Acrílica', 'Poliuretano', 'Esmalte', 'Por definir'], NO.tipoPintura)}</select></label>
      <label>Volumen (galones)<input type="number" step="any" data-no="vol" value="${NO.vol}"></label><label>Precio del servicio (S/)<input type="number" step="any" data-no="precio" value="${NO.precio}"></label></div>
      <p class="mut">Si el código de color ya tiene fórmula, se carga automáticamente al salir del campo.</p></div>
      <div class="card"><h3>Fórmula y componentes</h3>${NO.comp.map((c, i) => `<div class="crow"><select data-nc="${i}:codigo">${opts([['', '— insumo —'], ...DB.prods.map(p => [p.codigo, `${p.nombre} (stock ${p.stock})`])], c.codigo)}</select><input type="number" step="any" placeholder="%" data-nc="${i}:pct" value="${c.pct}">${btn('no-rmc', i, '✕')}</div>`).join('')}${btn('no-addc', '', '+ Componente')}<div id="calc">${calc()}</div>${btn('no-save', '', NO.id ? 'Guardar cambios' : 'Guardar orden y fórmula', 'btn')} ${btn('no-reset', '', 'Limpiar')}</div></div>`;
  }
};
ACT['no-addc'] = () => { NO.comp.push({ codigo: '', pct: '' }); render(); };
ACT['no-rmc'] = i => { NO.comp.splice(+i, 1); if (!NO.comp.length) NO.comp.push({ codigo: '', pct: '' }); render(); };
ACT['no-reset'] = () => { NO = NO0(); render(); };
ACT['no-save'] = () => { const r = OP.ordGuardar(NO, NO.id); toast(r.msg); if (r.ok) { NO = NO0(); F.tab = 'ord'; render(); } };
ACT['ord-edit'] = id => { const o = DB.ordenes.find(x => x.id == id); NO = { id: o.id, idCliente: o.idCliente, codigoColor: o.codigoColor, nombreColor: o.nombreColor, marca: o.marca, modelo: o.modelo, acabado: o.acabado, tipoPintura: o.tipoPintura, vol: o.vol, precio: o.precio, comp: o.comp.length ? o.comp.map(c => ({ ...c })) : [{ codigo: '', pct: '' }] }; F.tab = 'nueva'; render(); };
ACT['ord-cons'] = id => { toast(OP.ordConsumir(id).msg); render(); };
ACT['ord-next'] = id => { toast(OP.ordEstado(id, ESIG[DB.ordenes.find(x => x.id == id).estado][0]).msg); render(); };
ACT['ord-pdf'] = id => pdfFicha(DB.ordenes.find(o => o.id == id));
ACT['frm-use'] = id => { const f = DB.formulas.find(x => x.id == id); NO = { ...NO0(), codigoColor: f.codigoColor, nombreColor: f.nombreColor, marca: f.marca, comp: f.componentes.map(c => ({ ...c })) }; F.tab = 'nueva'; render(); };

/* ================= INVENTARIO ================= */
const prodCampos = () => [{ n: 'codigo', l: 'Código' }, { n: 'nombre', l: 'Nombre' }, { n: 'categoria', l: 'Categoría' }, { n: 'precio', l: 'Precio venta (S/)', t: 'number' }, { n: 'costo', l: 'Costo (S/)', t: 'number' }, { n: 'stock', l: 'Stock actual', t: 'number' }, { n: 'stockMinimo', l: 'Stock mínimo', t: 'number' }, { n: 'idProv', l: 'Proveedor habitual', t: 'select', op: [['', '— sin asignar —'], ...DB.proveedores.map(p => [p.id, p.nombre])] }];
M.inventario = {
  top: () => `<div class="bar">${fil('q', 'Buscar producto o código…')}<select data-f="cat"><option value="">Todas las categorías</option>${opts([...new Set(DB.prods.map(p => p.categoria))], F.cat)}</select><label class="fl"><input type="checkbox" data-f="crit" ${F.crit ? 'checked' : ''} style="width:auto"> Solo stock crítico</label>${btn('prod-new', '', '+ Nuevo producto', 'btn')}</div>`,
  body: () => tw([['Código', p => `<b class="mono">${esc(p.codigo)}</b>`], ['Producto', p => esc(p.nombre)], ['Categoría', p => esc(p.categoria)], ['Precio', p => money(p.precio)], ['Costo', p => money(p.costo)], ['Stock', p => `<b>${p.stock}</b> <small class="mut">/ mín ${p.stockMinimo}</small>`], ['Estado', p => p.stock <= p.stockMinimo ? '<span class="bd bad">stock crítico</span>' : '<span class="bd ok">normal</span>'], ['Proveedor', p => esc((DB.proveedores.find(x => x.id == p.idProv) || {}).nombre || '—')], ['', p => btn('prod-edit', p.id, '✎') + btn('prod-del', p.id, '🗑')]], DB.prods.filter(p => like(p, F.q) && (!F.cat || p.categoria == F.cat) && (!F.crit || p.stock <= p.stockMinimo)))
};
ACT['prod-new'] = () => modal('Nuevo producto', prodCampos(), { precio: 0, costo: 0, stock: 0, stockMinimo: 0 }, o => OP.prodGuardar(o));
ACT['prod-edit'] = id => { const p = DB.prods.find(x => x.id == id); modal('Editar producto', prodCampos(), p, o => OP.prodGuardar({ ...o, id: p.id })); };
ACT['prod-del'] = id => { if (confirm('¿Eliminar el producto?')) { toast(OP.prodEliminar(id).msg); render(); } };

/* ================= PROVEEDORES Y COMPRAS ================= */
const provCampos = [{ n: 'nombre', l: 'Nombre / razón social' }, { n: 'ruc', l: 'RUC' }, { n: 'tel', l: 'Teléfono' }, { n: 'email', l: 'Correo' }, { n: 'dir', l: 'Dirección' }];
M.compras = {
  top: () => tabs([['prov', 'Proveedores'], ['oc', 'Órdenes de compra'], ['nueva', 'Nueva orden de compra']], 'prov') + ((F.tab || 'prov') == 'prov' ? `<div class="bar">${fil('q', 'Buscar proveedor…')}${btn('prov-new', '', '+ Nuevo proveedor', 'btn')}</div>` : (F.tab == 'oc' ? `<div class="bar">${fil('q', 'Buscar orden o proveedor…')}<select data-f="est"><option value="">Todos los estados</option>${opts(['pendiente', 'recibida', 'anulada'], F.est)}</select>${rango()}</div>` : '')),
  body() {
    const t = F.tab || 'prov';
    if (t == 'prov') return tw([['Proveedor', p => esc(p.nombre)], ['RUC', p => esc(p.ruc)], ['Teléfono', p => esc(p.tel)], ['Correo', p => esc(p.email)], ['Productos', p => DB.prods.filter(x => x.idProv == p.id).map(x => esc(x.codigo)).join(', ') || '—'], ['', p => btn('prov-edit', p.id, '✎') + btn('prov-del', p.id, '🗑')]], DB.proveedores.filter(p => like(p, F.q)));
    if (t == 'oc') return tw([['Orden', o => `<b class="mono">${o.id}</b><br><small class="mut">${o.fecha.slice(0, 16)}</small>`], ['Proveedor', o => esc(o.proveedor)], ['Detalle', o => o.items.map(i => `${i.cant}× ${esc(i.codigo)} a ${money(i.costo)}`).join('<br>')], ['Total', o => money(o.total)], ['Estado', o => badge(o.estado)], ['', o => o.estado == 'pendiente' ? btn('oc-rec', o.id, '📥 Recibir', 'btn sm') + btn('oc-anu', o.id, 'Anular') : '']], DB.compras.filter(o => like(o, F.q) && (!F.est || o.estado == F.est) && enR(o.fecha)));
    const tot = r2(OCS.cart.reduce((a, l) => a + l.cant * l.costo, 0));
    return `<div class="two"><div class="card"><h3>Nueva orden de compra</h3><div class="mg"><label>Proveedor<select id="oProv"><option value="">— seleccionar —</option>${opts(DB.proveedores.map(p => [p.id, p.nombre]), OCS.prov)}</select></label><label>Producto<select id="oProd">${opts(DB.prods.map(p => [p.codigo, `${p.nombre} (stock ${p.stock})`]))}</select></label><label>Cantidad<input id="oQty" type="number" step="any" value="10"></label><label>Costo unitario (S/)<input id="oCost" type="number" step="any" value="0"></label></div>${btn('oc-add', '', '+ Añadir', 'btn')}</div><div class="card"><h3>Detalle</h3>${tw([['Producto', l => esc(l.nombre)], ['Cant.', l => l.cant], ['Costo', l => money(l.costo)], ['', l => btn('oc-rm', l.codigo, '✕')]], OCS.cart)}<div class="tot">${money(tot)}</div>${btn('oc-go', '', 'Crear orden de compra', 'btn')}</div></div>`;
  }
};
ACT['prov-new'] = () => modal('Nuevo proveedor', provCampos, {}, o => OP.provGuardar(o));
ACT['prov-edit'] = id => { const p = DB.proveedores.find(x => x.id == id); modal('Editar proveedor', provCampos, p, o => OP.provGuardar({ ...o, id: p.id })); };
ACT['prov-del'] = id => { if (confirm('¿Eliminar proveedor?')) { toast(OP.provEliminar(id).msg); render(); } };
ACT['oc-add'] = () => { const cod = $('#oProd').value, cant = +$('#oQty').value, costo = +$('#oCost').value; if (!(cant > 0) || !(costo >= 0)) return toast('Cantidad y costo deben ser válidos'); OCS.cart.push({ codigo: cod, nombre: DB.prods.find(p => p.codigo == cod).nombre, cant, costo }); OCS.prov = $('#oProv').value; render(); };
ACT['oc-rm'] = id => { OCS.cart = OCS.cart.filter(l => l.codigo != id); render(); };
ACT['oc-go'] = () => { const r = OP.ocCrear($('#oProv').value, OCS.cart.map(l => ({ codigo: l.codigo, cant: l.cant, costo: l.costo }))); toast(r.msg); if (r.ok) { OCS = { prov: '', cart: [] }; F.tab = 'oc'; render(); } };
ACT['oc-rec'] = id => { toast(OP.ocRecibir(id).msg); render(); };
ACT['oc-anu'] = id => { toast(OP.ocAnular(id).msg); render(); };

/* ================= CLIENTES ================= */
const cliCampos = [{ n: 'nombre', l: 'Nombres / razón social' }, { n: 'doc', l: 'DNI (8) o RUC (11)' }, { n: 'tel', l: 'Teléfono' }, { n: 'dir', l: 'Dirección' }];
const nCompras = c => DB.ventas.filter(v => v.idCliente == c.id && v.estado != 'anulada').length;
M.clientes = {
  top: () => `<div class="bar">${fil('q', 'Buscar por nombre o documento…')}<select data-f="ord"><option value="">Orden alfabético</option><option value="freq" ${F.ord == 'freq' ? 'selected' : ''}>Más frecuentes primero</option></select>${btn('cli-new', '', '+ Nuevo cliente', 'btn')}</div>`,
  body: () => tw([['Cliente', c => `<b>${esc(c.nombre)}</b>`], ['Documento', c => `${c.doc.length == 11 ? 'RUC' : 'DNI'} ${esc(c.doc)}`], ['Teléfono', c => esc(c.tel)], ['Compras', c => nCompras(c)], ['Matizados', c => DB.ordenes.filter(o => o.idCliente == c.id).length], ['', c => btn('cli-hist', c.id, '🕘 Historial') + btn('cli-edit', c.id, '✎') + btn('cli-del', c.id, '🗑')]], DB.clientes.filter(c => like(c, F.q)).sort((a, b) => F.ord == 'freq' ? nCompras(b) - nCompras(a) : a.nombre.localeCompare(b.nombre)))
};
ACT['cli-new'] = () => modal('Nuevo cliente', cliCampos, {}, o => OP.cliGuardar(o));
ACT['cli-edit'] = id => { const c = DB.clientes.find(x => x.id == id); modal('Editar cliente', cliCampos, c, o => OP.cliGuardar({ ...o, id: c.id })); };
ACT['cli-del'] = id => { if (confirm('¿Eliminar cliente?')) { toast(OP.cliEliminar(id).msg); render(); } };
ACT['cli-hist'] = id => { const c = DB.clientes.find(x => x.id == id), mov = [...DB.ventas.filter(v => v.idCliente == id).map(v => [v.fecha, 'Venta ' + v.serie, money(v.total), v.estado]), ...DB.ordenes.filter(o => o.idCliente == id).map(o => [o.fecha, `Matizado ${o.id} · ${o.codigoColor}`, money(o.precio), o.estado])].sort((a, b) => b[0].localeCompare(a[0])); const d = $('#dlg2'); d.innerHTML = `<h3>Historial · ${esc(c.nombre)}</h3>${tw([['Fecha', r => r[0].slice(0, 16)], ['Movimiento', r => esc(r[1])], ['Monto', r => r[2]], ['Estado', r => badge(r[3])]], mov)}<div class="mb"><button class="btn" onclick="$('#dlg2').close()">Cerrar</button></div>`; d.showModal(); };

/* ================= CAJA ================= */
M.caja = {
  top() { const m = DB.caja.filter(x => x.estado == 'ok' && enR(x.fecha)), i = r2(m.filter(x => x.tipo == 'ingreso').reduce((a, x) => a + x.monto, 0)), e = r2(m.filter(x => x.tipo == 'egreso').reduce((a, x) => a + x.monto, 0)); return `<div class="kpis">${kpi('Ingresos del período', money(i), '⬆️', PIG[0])}${kpi('Egresos del período', money(e), '⬇️', PIG[1])}${kpi('Saldo del período', money(i - e), '⚖️', PIG[2])}${kpi('Saldo total de caja', money(saldoCaja()), '💰', PIG[3])}</div><div class="bar"><select data-f="tipo"><option value="">Ingresos y egresos</option>${opts(['ingreso', 'egreso'], F.tipo)}</select>${rango()}${btn('caj-new', '', '+ Registrar movimiento', 'btn')}</div>`; },
  body: () => tw([['Fecha', m => m.fecha.slice(0, 16)], ['Tipo', m => badge(m.tipo)], ['Concepto', m => esc(m.concepto)], ['Monto', m => money(m.monto)], ['Usuario', m => esc(m.usuario)], ['Estado', m => badge(m.estado == 'ok' ? 'emitida' : 'anulada').replace(/emitida|anulada/, m.estado == 'ok' ? 'válido' : 'anulado')]], DB.caja.filter(m => (!F.tipo || m.tipo == F.tipo) && enR(m.fecha)))
};
ACT['caj-new'] = () => modal('Movimiento de caja', [{ n: 'tipo', l: 'Tipo', t: 'select', op: ['ingreso', 'egreso'] }, { n: 'concepto', l: 'Concepto (ej. alquiler, servicios)' }, { n: 'monto', l: 'Monto (S/)', t: 'number' }], { tipo: 'egreso' }, o => OP.cajaMov(o));

/* ================= REPORTES (con datos reales) ================= */
const semana = f => { const d = new Date(f.slice(0, 10) + 'T00:00:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return 'Sem. ' + d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
const agrupar = (arr, kf, vf) => { const g = {}; arr.forEach(x => { const k = kf(x); g[k] = g[k] || [0, 0]; g[k][0]++; g[k][1] += vf(x); }); return Object.entries(g).sort((a, b) => a[0].localeCompare(b[0])); };
const REP = {
  ventas: ['Ventas diarias / semanales / mensuales', () => { const k = F.grupo == 'mes' ? v => v.fecha.slice(0, 7) : F.grupo == 'semana' ? v => semana(v.fecha) : v => v.fecha.slice(0, 10); const g = agrupar(DB.ventas.filter(v => v.estado == 'emitida' && enR(v.fecha)), k, v => v.total); return { cols: ['Período', 'Comprobantes', 'Total (S/)'], rows: g.map(x => [x[0], x[1][0], r2(x[1][1])]), ch: g.map(x => [x[0].slice(-5), r2(x[1][1])]) }; }],
  top: ['Productos más vendidos', () => { const g = {}; DB.ventas.filter(v => v.estado == 'emitida' && enR(v.fecha)).forEach(v => v.items.forEach(i => { g[i.nombre] = g[i.nombre] || [0, 0]; g[i.nombre][0] += i.cant; g[i.nombre][1] += i.cant * i.precio; })); const r = Object.entries(g).sort((a, b) => b[1][0] - a[1][0]); return { cols: ['Producto', 'Unidades', 'Ingresos (S/)'], rows: r.map(x => [x[0], r4(x[1][0]), r2(x[1][1])]), ch: r.slice(0, 8).map(x => [x[0], r4(x[1][0])]) }; }],
  gan: ['Ganancias y costos', () => { const m = DB.caja.filter(x => x.estado == 'ok' && enR(x.fecha)), s = (t, p) => r2(m.filter(x => x.tipo == t && (!p || x.concepto.startsWith(p))).reduce((a, x) => a + x.monto, 0)), vt = s('ingreso', 'Venta'), mz = s('ingreso', 'Matizado'), ot = r2(s('ingreso') - vt - mz), cp = s('egreso', 'Compra'), gs = r2(s('egreso') - cp); const u = r2(vt + mz + ot - cp - gs); return { cols: ['Concepto', 'Monto (S/)'], rows: [['Ingresos por ventas', vt], ['Ingresos por matizados', mz], ['Otros ingresos', ot], ['Costos: compras recibidas', cp], ['Gastos varios', gs], ['UTILIDAD NETA', u]], ch: [['Ingresos', r2(vt + mz + ot)], ['Costos', cp], ['Gastos', gs], ['Utilidad', u]] }; }],
  comp: ['Compras realizadas', () => { const r = DB.compras.filter(o => enR(o.fecha)); return { cols: ['Orden', 'Fecha', 'Proveedor', 'Total (S/)', 'Estado'], rows: r.map(o => [o.id, o.fecha.slice(0, 10), o.proveedor, o.total, o.estado]), ch: r.slice(0, 8).map(o => [o.id.slice(-4), o.total]) }; }],
  inv: ['Existencias de inventario', () => ({ cols: ['Código', 'Producto', 'Stock', 'Mínimo', 'Valor a precio (S/)'], rows: DB.prods.map(p => [p.codigo, p.nombre, p.stock, p.stockMinimo, r2(p.stock * p.precio)]), ch: DB.prods.map(p => [p.codigo, p.stock]) })],
  bajo: ['Productos con stock bajo', () => { const r = DB.prods.filter(p => p.stock <= p.stockMinimo); return { cols: ['Código', 'Producto', 'Stock', 'Mínimo', 'Proveedor'], rows: r.map(p => [p.codigo, p.nombre, p.stock, p.stockMinimo, (DB.proveedores.find(x => x.id == p.idProv) || {}).nombre || '—']), ch: r.map(p => [p.codigo, p.stock]) }; }],
  mat: ['Historial de matizados', () => { const r = DB.ordenes.filter(o => enR(o.fecha)); return { cols: ['Orden', 'Fecha', 'Cliente', 'Vehículo', 'Color', 'Vol. (gal)', 'Estado'], rows: r.map(o => [o.id, o.fecha.slice(0, 10), o.cliente, o.marca + ' ' + o.modelo, o.codigoColor, o.vol, o.estado]), ch: ORD.map(e => [e.slice(0, 8), r.filter(o => o.estado == e).length]) }; }],
  freq: ['Clientes frecuentes', () => { const r = DB.clientes.map(c => [c.nombre, c.doc, nCompras(c), DB.ordenes.filter(o => o.idCliente == c.id).length, sum(DB.ventas.filter(v => v.idCliente == c.id && v.estado == 'emitida'))]).sort((a, b) => (b[2] + b[3]) - (a[2] + a[3])); return { cols: ['Cliente', 'Documento', 'Compras', 'Matizados', 'Total comprado (S/)'], rows: r, ch: r.slice(0, 8).map(x => [x[0], x[2] + x[3]]) }; }],
  caja: ['Ingresos y egresos de caja', () => { const r = DB.caja.filter(m => m.estado == 'ok' && enR(m.fecha)); return { cols: ['Fecha', 'Tipo', 'Concepto', 'Monto (S/)'], rows: r.map(m => [m.fecha.slice(0, 16), m.tipo, m.concepto, m.monto]), ch: [['Ingresos', r2(r.filter(m => m.tipo == 'ingreso').reduce((a, m) => a + m.monto, 0))], ['Egresos', r2(r.filter(m => m.tipo == 'egreso').reduce((a, m) => a + m.monto, 0))]] }; }]
};
M.reportes = {
  top: () => `<div class="bar"><select data-f="rep">${opts(Object.entries(REP).map(([k, v]) => [k, v[0]]), F.rep || 'ventas')}</select>${(F.rep || 'ventas') == 'ventas' ? `<select data-f="grupo">${opts([['dia', 'Diario'], ['semana', 'Semanal'], ['mes', 'Mensual']], F.grupo || 'dia')}</select>` : ''}${rango()}${btn('rep-pdf', '', '⬇ PDF')}${btn('rep-xls', '', '⬇ Excel')}</div>`,
  body() { const r = REP[F.rep || 'ventas'][1](); M.reportes.last = r; return `<div class="card">${r.ch.length ? chartBar(r.ch.map(x => x[0]), r.ch.map(x => x[1])) : ''}<p class="mono mut">${r.rows.length} registros · ${REP[F.rep || 'ventas'][0]}</p>${tw(r.cols.map((c, i) => [c, x => esc(x[i])]), r.rows)}</div>`; }
};
ACT['rep-pdf'] = () => { const r = M.reportes.last; exportarPDF(REP[F.rep || 'ventas'][0], r.cols, r.rows); };
ACT['rep-xls'] = () => { const r = M.reportes.last; exportarExcel(REP[F.rep || 'ventas'][0], r.cols, r.rows); };

/* ================= USUARIOS Y PERMISOS ================= */
M.usuarios = {
  top: () => tabs([['usr', 'Usuarios'], ['rol', 'Roles y permisos']], 'usr') + ((F.tab || 'usr') == 'usr' ? `<div class="bar">${btn('usr-new', '', '+ Nuevo usuario', 'btn')}</div>` : ''),
  body: () => (F.tab || 'usr') == 'usr' ? tw([['Usuario', u => `<b class="mono">${esc(u.usuario)}</b>`], ['Nombre', u => esc(u.nombre)], ['Rol', u => esc(u.rol)], ['Estado', u => badge(u.activo ? 'emitida' : 'anulada').replace(/emitida|anulada/, u.activo ? 'activo' : 'inactivo')], ['Contraseña', u => '<small class="mono mut">hash ' + u.hash.slice(0, 10) + '…</small>'], ['', u => btn('usr-edit', u.id, '✎ Editar')]], DB.usuarios)
    : tw([['Rol', r => `<b>${r}</b>`], ...MODS.map(m => [m[2] + ' ' + m[1], r => `<input type="checkbox" data-rm="${r}" value="${m[0]}" ${(DB.roles[r].includes('*') || DB.roles[r].includes(m[0])) ? 'checked' : ''} ${r == 'propietario' ? 'disabled' : ''}>`]), ['', r => r == 'propietario' ? '' : btn('rol-save', r, 'Guardar', 'btn sm')]], Object.keys(DB.roles))
};
const usrCampos = ed => [{ n: 'usuario', l: 'Usuario' }, { n: 'nombre', l: 'Nombre completo' }, { n: 'rol', l: 'Rol', t: 'select', op: Object.keys(DB.roles) }, { n: 'clave', l: ed ? 'Nueva contraseña (opcional)' : 'Contraseña (mín. 6)', t: 'password' }, ...(ed ? [{ n: 'activo', l: 'Activo', t: 'select', op: [['si', 'Sí'], ['no', 'No']] }] : [])];
ACT['usr-new'] = () => modal('Nuevo usuario', usrCampos(false), {}, o => OP.usrGuardar(o));
ACT['usr-edit'] = id => { const u = DB.usuarios.find(x => x.id == id); modal('Editar usuario ' + u.usuario, usrCampos(true), { ...u, activo: u.activo ? 'si' : 'no', clave: '' }, o => OP.usrGuardar({ ...o, id: u.id, usuario: u.usuario })); };
ACT['rol-save'] = rol => { const mods = $$(`[data-rm="${rol}"]:checked`).map(x => x.value); toast(OP.rolGuardar(rol, mods).msg); };

/* ================= AUDITORÍA Y RESPALDO ================= */
M.auditoria = {
  top: () => `<div class="bar">${fil('q', 'Buscar en la bitácora…')}<select data-f="mod"><option value="">Todos los módulos</option>${opts([...new Set(DB.auditoria.map(a => a.modulo))], F.mod)}</select>${rango()}${btn('bk-exp', '', '⬇ Respaldo (JSON)', 'btn')}${btn('bk-imp', '', '⬆ Restaurar respaldo')}<input type="file" id="bkf" accept=".json" hidden></div>`,
  body: () => tw([['Fecha', a => a.fecha], ['Usuario', a => esc(a.usuario)], ['Módulo', a => esc(a.modulo)], ['Acción', a => esc(a.accion)], ['Detalle', a => esc(a.detalle)]], DB.auditoria.filter(a => like(a, F.q) && (!F.mod || a.modulo == F.mod) && enR(a.fecha)).slice(0, 300))
};
ACT['bk-exp'] = () => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([OP.backupExport()], { type: 'application/json' })), download: 'respaldo_virgen_natividad_' + hoyL() + '.json' }); a.click(); toast('Respaldo descargado'); };
ACT['bk-imp'] = () => $('#bkf').click();

/* ================= Shell: render, eventos, login ================= */
function render() {
  $('#side').innerHTML = `<div class="sb-h"><span class="logo">VN</span><b>Virgen Natividad</b></div>` + MODS.filter(m => puede(m[0])).map(m => `<button data-m="${m[0]}" class="${m[0] == MOD ? 'on' : ''}"><i>${m[2]}</i>${m[1]}</button>`).join('') + '<div class="sb-f"><i></i><i></i><i></i><i></i></div>';
  $('#ttl').textContent = (MODS.find(m => m[0] == MOD) || [])[1];
  pane(M[MOD].top() + '<div id="cuerpo">' + M[MOD].body() + '</div>'); $('#app').classList.remove('open');
}
const cuerpo = () => $('#cuerpo').innerHTML = M[MOD].body();
function go(m) { if (!puede(m)) return toast('Sin permiso'); MOD = m; F = {}; render(); }
$('#side').onclick = e => { const b = e.target.closest('[data-m]'); if (b) go(b.dataset.m); };
$('#burger').onclick = () => $('#app').classList.toggle('open');
$('#pane').onclick = e => {
  const t = e.target.closest('[data-tab]'); if (t) { F.tab = t.dataset.tab; return render(); }
  const a = e.target.closest('[data-a]'); if (a && ACT[a.dataset.a]) ACT[a.dataset.a](a.dataset.id, a);
};
$('#pane').oninput = e => {
  const t = e.target, f = t.dataset.f;
  if (f) { F[f] = t.type == 'checkbox' ? t.checked : t.value; return (f == 'rep' || f == 'grupo') ? render() : cuerpo(); }
  if (t.dataset.no) { NO[t.dataset.no] = t.type == 'number' ? t.value : t.value; if (e.type == 'input' || t.tagName == 'SELECT') $('#calc') && ($('#calc').innerHTML = calc()); }
  if (t.dataset.nc) { const [i, k] = t.dataset.nc.split(':'); NO.comp[i][k] = t.value; $('#calc').innerHTML = calc(); }
  if (t.id == 'pCli') { POS.cli = t.value; render(); }
};
$('#pane').onchange = e => {
  const t = e.target;
  if (t.dataset.no == 'codigoColor') { const f = DB.formulas.find(x => x.codigoColor.toLowerCase() == t.value.trim().toLowerCase() && x.componentes && x.componentes.length); if (f && NO.comp.every(c => !c.codigo)) { NO.nombreColor = NO.nombreColor || f.nombreColor; NO.marca = NO.marca || f.marca; NO.comp = f.componentes.map(c => ({ ...c })); toast('Fórmula existente cargada: ' + f.codigoColor); render(); } }
  if (t.id == 'bkf' && t.files[0]) { const rd = new FileReader(); rd.onload = () => { toast(OP.backupImport(rd.result).msg); render(); }; rd.readAsText(t.files[0]); }
};
$('#fLogin').onsubmit = e => {
  e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), r = OP.login(f.u, f.p);
  if (!r.ok) { $('#lerr').textContent = r.msg; return; }
  $('#lerr').textContent = ''; e.target.reset(); $('#login').hidden = true; $('#app').hidden = false; $('#personal').classList.add('wide');
  $('#usr').textContent = user.nombre + ' · ' + user.rol; MOD = MODS.find(m => puede(m[0]))[0]; F = {}; render();
};
$('#salir').onclick = () => { OP.logout(); $('#app').hidden = true; $('#login').hidden = false; $('#personal').classList.remove('wide'); };
