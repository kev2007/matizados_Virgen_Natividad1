/* =====================================================
   NÚCLEO DEL SISTEMA v2
   Base de datos persistente, seguridad, reglas de negocio
   y transacciones. La interfaz solo llama a OP.* / PORTAL.*
   ===================================================== */
const p2 = n => String(n).padStart(2, '0');
const diaL = n => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const hoyL = () => diaL(0);
const ahora = () => { const d = new Date(); return `${hoyL()} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`; };
const r2 = n => Math.round((+n + 1e-9) * 100) / 100, r4 = n => Math.round((+n + 1e-9) * 1e4) / 1e4;

/* ---- SHA-256 (para contraseñas con hash) ---- */
function sha256(txt) {
  const s = unescape(encodeURIComponent(txt)), rr = (v, a) => (v >>> a) | (v << (32 - a)), mp = 2 ** 32, K = [], H = [], isC = {};
  for (let c = 2, n = 0; n < 64; c++) if (!isC[c]) { for (let i = 0; i < 313; i += c) isC[i] = c; if (n < 8) H[n] = (Math.pow(c, .5) * mp) | 0; K[n++] = (Math.pow(c, 1 / 3) * mp) | 0; }
  const bits = s.length * 8, w = []; let a = s + '\x80'; while (a.length % 64 - 56) a += '\x00';
  for (let i = 0; i < a.length; i++) w[i >> 2] |= a.charCodeAt(i) << ((3 - i) % 4) * 8;
  w.push((bits / mp) | 0, bits | 0); let h = H.slice();
  for (let j = 0; j < w.length; j += 16) {
    const x = w.slice(j, j + 16), o = h.slice(); h = h.slice(0, 8);
    for (let i = 0; i < 64; i++) {
      const w15 = x[i - 15], w2 = x[i - 2], e = h[4], A = h[0];
      const t1 = h[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & h[5]) ^ (~e & h[6])) + K[i] + (x[i] = i < 16 ? x[i] : (x[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + x[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
      const t2 = (rr(A, 2) ^ rr(A, 13) ^ rr(A, 22)) + ((A & h[1]) ^ (A & h[2]) ^ (h[1] & h[2]));
      h = [(t1 + t2) | 0].concat(h); h[4] = (h[4] + t1) | 0; h.length = 8;
    }
    for (let i = 0; i < 8; i++) h[i] = (h[i] + o[i]) | 0;
  }
  return h.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}
const hashPass = (u, p) => sha256('vn$' + String(u).toLowerCase() + '$' + p);

/* ---- Módulos y roles ---- */
const MODS = [['dash', 'Panel', '🏠'], ['ventas', 'Ventas', '🧾'], ['matizado', 'Matizados', '🎨'], ['inventario', 'Inventario', '📦'], ['compras', 'Proveedores y compras', '🚚'], ['clientes', 'Clientes', '👥'], ['caja', 'Caja', '💰'], ['reportes', 'Reportes', '📊'], ['usuarios', 'Usuarios y permisos', '🔐'], ['auditoria', 'Auditoría y respaldo', '🛡️']];

/* ---- Migración desde la base anterior (conserva productos, clientes y fórmulas) ---- */
(function migrar() {
  if (DB.v == 2) return;
  DB.v = 2;
  const demo = v => v.producto == 'Thinner Acrílico' && String(v.cliente).startsWith('Cliente Público') && v.comprobante == 'Boleta';
  DB.ventas = (DB.ventas || []).filter(v => !demo(v)).map(v => v.items ? v : { id: 'V-M' + v.id, serie: 'N001-' + String(v.id).padStart(6, '0'), fecha: v.fecha, idCliente: '', cliente: v.cliente, doc: '', tipo: 'Nota de venta', items: [{ codigo: '', nombre: v.producto, cant: v.cantidad, precio: r2(v.total / v.cantidad) }], base: r2(v.total / 1.18), igv: r2(v.total - v.total / 1.18), total: v.total, estado: 'emitida', usuario: 'migrado' });
  DB.prods.forEach(p => { p.costo = p.costo || 0; p.idProv = p.idProv || ''; });
  DB.formulas = (DB.formulas || []).map(f => ({ id: f.id || 'FRM-' + Math.random().toString(36).slice(2, 6), fecha: f.fecha || hoyL(), codigoColor: f.codigoColor, marca: f.marca || '', nombreColor: f.nombreColor || '', idCliente: f.idCliente || '', componentes: f.componentes || [], formula: f.formula || '' }));
  Object.assign(DB, { proveedores: [], compras: [], ordenes: [], caja: [], auditoria: [], pedidos: [], seq: { cli: DB.clientes.length } });
  DB.roles = { propietario: ['*'], apoyo: ['ventas', 'matizado', 'clientes'], matizador: ['matizado'] };
  DB.usuarios = [['USR-0001', 'Wenceslao', 'Wenceslao (Propietario)', 'propietario', '10020147'], ['USR-0002', 'apoyo', 'Personal de apoyo', 'apoyo', 'apoyo123'], ['USR-0003', 'matizador', 'Matizador', 'matizador', 'matiz123']].map(u => ({ id: u[0], usuario: u[1], nombre: u[2], rol: u[3], hash: hashPass(u[1], u[4]), activo: true }));
  save();
})();

/* ---- Corrección: unifica 'Matizado' y 'Matizados' en bases ya guardadas ---- */
DB.prods.forEach(p => { if (p.categoria == 'Matizado') p.categoria = 'Matizados'; });

/* ---- Utilidades de reglas ---- */
const fail = m => { throw new Error(m); };
const nid = (t, p) => { DB.seq[t] = (DB.seq[t] || 0) + 1; return p + String(DB.seq[t]).padStart(4, '0'); };
const log = (m, a, d) => { DB.auditoria.unshift({ id: nid('aud', 'AUD-'), fecha: ahora(), usuario: user ? user.n : '—', modulo: m, accion: a, detalle: d || '' }); if (DB.auditoria.length > 3000) DB.auditoria.length = 3000; };
const puede = m => !!user && (DB.roles[user.rol] || []).some(x => x == '*' || x == m);
const run = (m, f) => { try { if (m && !puede(m)) fail('Sin permiso para el módulo ' + m); const r = f(); save(); return { ok: true, ...r }; } catch (e) { return { ok: false, msg: e.message }; } };
const docOk = d => /^(\d{8}|\d{11})$/.test(d || '');
const movCaja = (tipo, concepto, monto, ref) => DB.caja.unshift({ id: nid('caj', 'CAJ-'), fecha: ahora(), tipo, concepto, monto: r2(monto), ref: ref || '', usuario: user ? user.n : 'web', estado: 'ok' });
const tipoDoc = c => !c || !c.doc ? 'Nota de venta' : c.doc.length == 11 ? 'Factura' : 'Boleta';
const ORD = ['pendiente', 'preparacion', 'terminado', 'entregado'];

/* ---- Venta: TRANSACCIÓN (se valida todo y recién después se escribe) ---- */
function emitir(idCliente, lines, origen) {
  const c = DB.clientes.find(x => x.id == idCliente);
  if (!lines.length) fail('Agrega al menos un producto');
  const need = {};
  const items = lines.map(l => { const p = DB.prods.find(x => x.codigo == l.codigo); if (!p) fail('Producto inexistente: ' + l.codigo); if (!(l.cant > 0)) fail('La cantidad debe ser mayor a 0'); need[p.codigo] = (need[p.codigo] || 0) + +l.cant; return { p, cant: +l.cant }; });
  for (const k in need) { const p = DB.prods.find(x => x.codigo == k); if (need[k] > p.stock) fail(`Stock insuficiente de ${p.nombre} (hay ${p.stock}). La venta no se registró.`); }
  const tipo = tipoDoc(c), serie = { Factura: 'F001', Boleta: 'B001', 'Nota de venta': 'N001' }[tipo];
  const n = DB.ventas.filter(v => String(v.serie).startsWith(serie)).length + 1;
  const det = items.map(i => ({ codigo: i.p.codigo, nombre: i.p.nombre, cant: i.cant, precio: i.p.precio }));
  const total = r2(det.reduce((a, i) => a + i.cant * i.precio, 0));
  items.forEach(i => i.p.stock = r4(i.p.stock - i.cant)); // ← recién aquí se modifica
  const v = { id: nid('ven', 'V-'), serie: serie + '-' + String(n).padStart(6, '0'), fecha: ahora(), idCliente: c ? c.id : '', cliente: c ? c.nombre : 'Cliente general', doc: c ? c.doc : '', tipo, items: det, base: r2(total / 1.18), igv: r2(total - total / 1.18), total, estado: 'emitida', usuario: user ? user.n : 'web', origen: origen || 'mostrador' };
  DB.ventas.unshift(v); movCaja('ingreso', 'Venta ' + v.serie, total, v.id); log('ventas', 'emitir', v.serie + ' S/ ' + total);
  return v;
}

const OP = {
  login: (u, p) => {
    const x = DB.usuarios.find(a => a.usuario.toLowerCase() == String(u).toLowerCase());
    if (!x || !x.activo || x.hash != hashPass(x.usuario, p)) { log('acceso', 'login fallido', u); save(); return { ok: false, msg: 'Acceso denegado: credenciales incorrectas' }; }
    user = { id: x.id, n: x.usuario, nombre: x.nombre, rol: x.rol, own: x.rol == 'propietario' }; log('acceso', 'login', x.usuario); save(); return { ok: true };
  },
  logout: () => { log('acceso', 'logout', user && user.n); save(); user = null; },
  /* Inventario */
  prodGuardar: o => run('inventario', () => {
    if (!o.codigo || !o.nombre || !o.categoria) fail('Código, nombre y categoría son obligatorios');
    if (!(o.precio >= 0) || !(o.stock >= 0) || !(o.stockMinimo >= 0)) fail('Precio, stock y stock mínimo deben ser números ≥ 0');
    if (DB.prods.some(p => p.codigo == o.codigo && p.id != o.id)) fail('Ya existe un producto con ese código');
    if (o.id) Object.assign(DB.prods.find(p => p.id == o.id), o); else DB.prods.push({ ...o, id: Math.max(0, ...DB.prods.map(p => +p.id)) + 1 });
    log('inventario', o.id ? 'editar' : 'crear', o.codigo); return { msg: 'Producto guardado' };
  }),
  prodEliminar: id => run('inventario', () => {
    const p = DB.prods.find(x => x.id == id), u = DB.ventas.some(v => v.items.some(i => i.codigo == p.codigo)) || DB.compras.some(c => c.items.some(i => i.codigo == p.codigo)) || DB.ordenes.some(o => (o.consumo || []).some(i => i.codigo == p.codigo));
    if (u) fail('No se puede eliminar: el producto tiene movimientos (integridad referencial)');
    DB.prods = DB.prods.filter(x => x.id != id); log('inventario', 'eliminar', p.codigo); return { msg: 'Producto eliminado' };
  }),
  /* Clientes */
  cliGuardar: o => run('clientes', () => {
    if (!o.nombre || !o.tel) fail('Nombre y teléfono son obligatorios');
    if (!docOk(o.doc)) fail('Documento inválido: 8 dígitos (DNI) u 11 (RUC)');
    if (DB.clientes.some(c => c.doc == o.doc && c.id != o.id)) fail('Cliente duplicado: ya existe ese documento');
    if (o.id) Object.assign(DB.clientes.find(c => c.id == o.id), o); else DB.clientes.push({ ...o, id: nid('cli', 'CLI-') });
    log('clientes', o.id ? 'editar' : 'crear', o.nombre); return { msg: 'Cliente guardado' };
  }),
  cliEliminar: id => run('clientes', () => {
    if (DB.ventas.some(v => v.idCliente == id) || DB.ordenes.some(o => o.idCliente == id)) fail('No se puede eliminar: el cliente tiene ventas u órdenes (integridad referencial)');
    DB.clientes = DB.clientes.filter(c => c.id != id); log('clientes', 'eliminar', id); return { msg: 'Cliente eliminado' };
  }),
  /* Proveedores y órdenes de compra */
  provGuardar: o => run('compras', () => {
    if (!o.nombre) fail('El nombre del proveedor es obligatorio'); if (o.ruc && !/^\d{11}$/.test(o.ruc)) fail('El RUC debe tener 11 dígitos');
    if (o.id) Object.assign(DB.proveedores.find(p => p.id == o.id), o); else DB.proveedores.push({ ...o, id: nid('prv', 'PRV-') });
    log('compras', 'proveedor', o.nombre); return { msg: 'Proveedor guardado' };
  }),
  provEliminar: id => run('compras', () => {
    if (DB.compras.some(c => c.idProv == id) || DB.prods.some(p => p.idProv == id)) fail('No se puede eliminar: tiene compras o productos asociados');
    DB.proveedores = DB.proveedores.filter(p => p.id != id); log('compras', 'eliminar proveedor', id); return { msg: 'Proveedor eliminado' };
  }),
  ocCrear: (idProv, lines) => run('compras', () => {
    const pv = DB.proveedores.find(x => x.id == idProv); if (!pv) fail('Seleccione un proveedor'); if (!lines.length) fail('Agrega productos a la orden');
    lines.forEach(l => { if (!DB.prods.some(p => p.codigo == l.codigo)) fail('Producto inexistente'); if (!(l.cant > 0) || !(l.costo >= 0)) fail('Cantidad y costo deben ser válidos'); });
    const o = { id: nid('oc', 'OC-'), fecha: ahora(), idProv, proveedor: pv.nombre, items: lines.map(l => ({ ...l, nombre: DB.prods.find(p => p.codigo == l.codigo).nombre })), total: r2(lines.reduce((a, l) => a + l.cant * l.costo, 0)), estado: 'pendiente' };
    DB.compras.unshift(o); log('compras', 'crear OC', o.id); return { msg: 'Orden ' + o.id + ' creada' };
  }),
  ocRecibir: id => run('compras', () => {
    const o = DB.compras.find(x => x.id == id); if (!o || o.estado != 'pendiente') fail('La orden no está pendiente');
    o.items.forEach(l => { const p = DB.prods.find(x => x.codigo == l.codigo); p.stock = r4(p.stock + l.cant); p.costo = l.costo; });
    o.estado = 'recibida'; o.fechaRecep = ahora(); movCaja('egreso', 'Compra ' + o.id + ' · ' + o.proveedor, o.total, o.id); log('compras', 'recibir OC', o.id);
    return { msg: 'Orden recibida: stock actualizado y egreso registrado en caja' };
  }),
  ocAnular: id => run('compras', () => { const o = DB.compras.find(x => x.id == id); if (!o || o.estado != 'pendiente') fail('Solo se anulan órdenes pendientes'); o.estado = 'anulada'; log('compras', 'anular OC', id); return { msg: 'Orden anulada' }; }),
  /* Ventas */
  ventaEmitir: (idCli, lines) => run('ventas', () => { const v = emitir(idCli, lines); return { msg: 'Comprobante ' + v.serie + ' emitido', data: v }; }),
  ventaAnular: id => run('ventas', () => {
    const v = DB.ventas.find(x => x.id == id); if (!v || v.estado == 'anulada') fail('La venta no existe o ya está anulada');
    v.items.forEach(i => { const p = DB.prods.find(x => x.codigo == i.codigo); if (p) p.stock = r4(p.stock + i.cant); });
    v.estado = 'anulada'; DB.caja.filter(m => m.ref == v.id).forEach(m => m.estado = 'anulado'); log('ventas', 'anular', v.serie); return { msg: 'Venta anulada: stock y caja revertidos' };
  }),
  pedidoConfirmar: id => run('ventas', () => {
    const p = DB.pedidos.find(x => x.id == id); if (!p || p.estado != 'pendiente') fail('El pedido no está pendiente'); if (!p.idCliente) fail('Registra primero al cliente con el documento ' + p.doc);
    const v = emitir(p.idCliente, p.items, 'web'); p.estado = 'confirmado'; p.venta = v.id; return { msg: 'Pedido confirmado: ' + v.serie };
  }),
  pedidoRechazar: id => run('ventas', () => { const p = DB.pedidos.find(x => x.id == id); if (!p || p.estado != 'pendiente') fail('El pedido no está pendiente'); p.estado = 'rechazado'; log('ventas', 'rechazar pedido', id); return { msg: 'Pedido rechazado' }; }),
  /* Matizados */
  ordGuardar: (o, id) => run('matizado', () => {
    const c = DB.clientes.find(x => x.id == o.idCliente); if (!c) fail('Seleccione un cliente');
    if (!o.codigoColor) fail('El código de color es obligatorio'); if (!o.marca || !o.modelo) fail('Marca y modelo del vehículo son obligatorios'); if (!(o.vol > 0)) fail('El volumen debe ser mayor a 0');
    const comp = (o.comp || []).filter(x => x.codigo); if (!comp.length) fail('Fórmula sin componentes: agrega al menos un insumo');
    comp.forEach(x => { if (!DB.prods.some(p => p.codigo == x.codigo)) fail('Insumo inexistente'); if (!(+x.pct > 0)) fail('Cada proporción debe ser mayor a 0'); });
    const suma = r2(comp.reduce((a, x) => a + +x.pct, 0)); if (Math.abs(suma - 100) > .01) fail('Las proporciones suman ' + suma + ' %, deben sumar 100 %');
    const consumo = comp.map(x => ({ codigo: x.codigo, nombre: DB.prods.find(p => p.codigo == x.codigo).nombre, pct: +x.pct, cant: r4(o.vol * x.pct / 100) }));
    let ord = id && DB.ordenes.find(x => x.id == id); if (ord && ord.consumido) fail('La orden ya consumió insumos: no se puede editar');
    const base = { idCliente: c.id, cliente: c.nombre, doc: c.doc, codigoColor: o.codigoColor, nombreColor: o.nombreColor || '', marca: o.marca, modelo: o.modelo, acabado: o.acabado, tipoPintura: o.tipoPintura, vol: +o.vol, precio: +o.precio || 0, comp: comp.map(x => ({ codigo: x.codigo, pct: +x.pct })), consumo };
    if (ord) Object.assign(ord, base); else { ord = { id: nid('ord', 'ORD-'), fecha: ahora(), estado: 'pendiente', consumido: false, usuario: user.n, ...base }; DB.ordenes.unshift(ord); }
    const txt = base.comp.map(x => x.codigo + ' ' + x.pct + '%').join(' + ');
    if (!DB.formulas.some(f => f.codigoColor == o.codigoColor && f.marca == o.marca && f.formula == txt)) DB.formulas.unshift({ id: nid('frm', 'FRM-'), fecha: ahora(), codigoColor: o.codigoColor, marca: o.marca, nombreColor: o.nombreColor || '', idCliente: c.id, componentes: base.comp, formula: txt });
    log('matizado', id ? 'editar orden' : 'crear orden', ord.id + ' ' + o.codigoColor); return { msg: 'Orden ' + ord.id + ' guardada y fórmula registrada' };
  }),
  ordConsumir: id => run('matizado', () => {
    const o = DB.ordenes.find(x => x.id == id); if (o.consumido) fail('Los insumos ya fueron descontados'); if (!o.consumo.length) fail('Completa la fórmula primero');
    o.consumo.forEach(x => { const p = DB.prods.find(a => a.codigo == x.codigo); if (x.cant > p.stock) fail('Insumo insuficiente: ' + p.nombre + ' (hay ' + p.stock + ', necesita ' + x.cant + ')'); });
    o.consumo.forEach(x => { const p = DB.prods.find(a => a.codigo == x.codigo); p.stock = r4(p.stock - x.cant); });
    o.consumido = true; log('matizado', 'consumo de insumos', o.id); return { msg: 'Insumos descontados del inventario' };
  }),
  ordEstado: (id, nuevo) => run('matizado', () => {
    const o = DB.ordenes.find(x => x.id == id), i = ORD.indexOf(o.estado), j = ORD.indexOf(nuevo);
    if (j != i + 1) fail('Transición no permitida'); if (nuevo == 'preparacion' && !o.consumo.length) fail('Completa la fórmula antes de preparar');
    if (nuevo == 'terminado' && !o.consumido) fail('Confirma el consumo de insumos antes de terminar');
    o.estado = nuevo; if (nuevo == 'entregado' && o.precio > 0) movCaja('ingreso', 'Matizado ' + o.id, o.precio, o.id); log('matizado', 'estado → ' + nuevo, o.id); return { msg: 'Orden ' + o.id + ': ' + nuevo };
  }),
  /* Caja */
  cajaMov: o => run('caja', () => {
    if (!['ingreso', 'egreso'].includes(o.tipo)) fail('Tipo inválido'); if (!o.concepto) fail('El concepto es obligatorio'); if (!(o.monto > 0)) fail('El monto debe ser mayor a 0');
    movCaja(o.tipo, o.concepto, o.monto, ''); log('caja', o.tipo, o.concepto + ' S/ ' + o.monto); return { msg: 'Movimiento registrado' };
  }),
  /* Usuarios y roles */
  usrGuardar: o => run('usuarios', () => {
    if (!o.usuario || !o.nombre || !o.rol) fail('Usuario, nombre y rol son obligatorios');
    const x = o.id && DB.usuarios.find(u => u.id == o.id);
    if (!x && DB.usuarios.some(u => u.usuario.toLowerCase() == o.usuario.toLowerCase())) fail('Ese usuario ya existe');
    if (!x && (o.clave || '').length < 6) fail('La contraseña debe tener al menos 6 caracteres');
    if (x && o.clave && o.clave.length < 6) fail('La contraseña debe tener al menos 6 caracteres');
    if (x && x.id == user.id && o.activo == 'no') fail('No puedes desactivar tu propio usuario');
    if (x && x.rol == 'propietario' && o.rol != 'propietario' && DB.usuarios.filter(u => u.rol == 'propietario' && u.activo).length < 2) fail('Debe existir al menos un propietario activo');
    if (x) { Object.assign(x, { nombre: o.nombre, rol: o.rol, activo: o.activo != 'no' }); if (o.clave) x.hash = hashPass(x.usuario, o.clave); }
    else DB.usuarios.push({ id: nid('usr', 'USR-'), usuario: o.usuario, nombre: o.nombre, rol: o.rol, hash: hashPass(o.usuario, o.clave), activo: true });
    log('usuarios', x ? 'editar' : 'crear', o.usuario); return { msg: 'Usuario guardado' };
  }),
  rolGuardar: (rol, mods) => run('usuarios', () => { if (rol == 'propietario') fail('El propietario siempre tiene acceso total'); DB.roles[rol] = mods; log('usuarios', 'permisos', rol + ': ' + mods.join(',')); return { msg: 'Permisos de ' + rol + ' actualizados' }; }),
  /* Respaldo */
  backupExport: () => { log('auditoria', 'respaldo exportado'); save(); return JSON.stringify(DB); },
  backupImport: txt => run('auditoria', () => {
    let d; try { d = JSON.parse(txt); } catch (e) { fail('El archivo no es un respaldo válido'); }
    if (d.v != 2 || !['prods', 'clientes', 'ventas', 'usuarios', 'roles'].every(k => d[k])) fail('Respaldo incompatible');
    DB = d; log('auditoria', 'respaldo restaurado'); return { msg: 'Respaldo restaurado' };
  })
};

/* ---- Portal del cliente (sin sesión: solo crea pedidos y solicitudes, NO ventas) ---- */
const PORTAL = {
  pedido: (doc, lines) => {
    if (!docOk(doc)) return { ok: false, msg: 'Ingresa un DNI (8 dígitos) o RUC (11) válido' };
    if (!lines.length) return { ok: false, msg: 'El carrito está vacío' };
    const c = DB.clientes.find(x => x.doc == doc), total = r2(lines.reduce((a, l) => { const p = DB.prods.find(x => x.codigo == l.codigo); return a + (p ? p.precio * l.cant : 0); }, 0));
    const ped = { id: nid('ped', 'PED-'), fecha: ahora(), doc, idCliente: c ? c.id : '', cliente: c ? c.nombre : 'Cliente web (sin registrar)', items: lines, total, estado: 'pendiente' };
    DB.pedidos.unshift(ped); log('pedidos', 'pedido web', ped.id); save(); return { ok: true, msg: 'Pedido ' + ped.id + ' enviado. Lo confirmamos en tienda.' };
  },
  solicitud: f => {
    if (!docOk(f.doc)) return { ok: false, msg: 'Ingresa un DNI (8) o RUC (11) válido' }; if (!f.nombre || !f.tel) return { ok: false, msg: 'Nombre y teléfono son obligatorios' }; if (!f.codigo) return { ok: false, msg: 'El código de color es obligatorio' };
    let c = DB.clientes.find(x => x.doc == f.doc); if (!c) { c = { id: nid('cli', 'CLI-'), nombre: f.nombre, doc: f.doc, tel: f.tel, dir: '' }; DB.clientes.push(c); }
    const o = { id: nid('ord', 'ORD-'), fecha: ahora(), estado: 'pendiente', consumido: false, usuario: 'web', origen: 'web', idCliente: c.id, cliente: c.nombre, doc: c.doc, codigoColor: f.codigo, nombreColor: f.formula || '', marca: f.marca || '', modelo: '', acabado: 'Brillante', tipoPintura: 'Por definir', vol: +f.galones || .25, precio: 0, comp: [], consumo: [] };
    DB.ordenes.unshift(o); log('matizado', 'solicitud web', o.id); save(); return { ok: true, msg: 'Solicitud ' + o.id + ' recibida. Te contactaremos.', orden: o };
  }
};
