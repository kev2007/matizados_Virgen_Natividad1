/* =====================================================
   Portal del cliente v2 (correcciones de seguridad)
   El cliente ya NO puede registrar ventas: envía pedidos
   pendientes y solicitudes de matizado que el personal confirma.
   ===================================================== */
$('#cartGo').onclick = () => {
  const r = PORTAL.pedido($('#cDoc').value.trim(), cart.map(l => ({ codigo: l.codigo, cant: l.n })));
  toast(r.msg); if (r.ok) { cart = []; drawCart(); $('#cartPanel').classList.remove('on'); }
};
$('#fMat').onsubmit = e => {
  e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), r = PORTAL.solicitud(f); toast(r.msg);
  if (r.ok) { $('#histList').innerHTML = DB.ordenes.filter(o => o.doc == f.doc).map(o => `<div class="line"><span class="mono">${esc(o.codigoColor)}</span><span>${esc(o.estado)}</span></div>`).join(''); e.target.reset(); }
};
