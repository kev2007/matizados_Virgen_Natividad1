/* =====================================================
   Chatbot automático
   Responde con una base de conocimiento del negocio y
   con los datos reales de productos (precio y stock).
   Si no entiende, intenta con tu Apps Script.
   ===================================================== */
const sinTildes = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const SUG0 = SUG;

// Intenciones: [patrón, respuesta]
const INTENCIONES = [
  [/^(hola|buenas|buen dia|buenos dias|buenas tardes|hey|holi)/, '¡Hola! 👋 Soy el asistente de Virgen Natividad. Pregúntame por precios, stock, matizados, horarios o comprobantes.'],
  [/horario|hora de|abren|atienden|cierran|abierto/, 'Atendemos de lunes a sábado, de 8:00 a 19:00 en Santiago, Cusco.'],
  [/donde|ubicacion|direccion|llegar|local|tienda/, 'Estamos en Santiago, Cusco. Puedes recoger tus pedidos en tienda sin costo.'],
  [/contacto|telefono|whatsapp|correo|llamar|escribir/, 'Escríbenos a contacto@virgennatividad.pe o visítanos en el local. También puedes dejar tu solicitud de matizado en esta página.'],
  [/boleta|factura|comprobante|igv|ruc|sunat/, 'Emitimos boleta (DNI), factura (RUC) o nota de venta. Todos los precios incluyen IGV del 18 %.'],
  [/pago|pagar|yape|plin|tarjeta|efectivo|transferencia/, 'Los medios de pago los confirmas al cerrar tu pedido en tienda. Siempre recibes tu comprobante.'],
  [/matiz|formula|igualar|igualacion|codigo de color|muestra/, 'Para un matizado necesito: código de color (o muestra), marca/modelo del vehículo, acabado y cantidad. Baja a "Solicitar servicio de color" y deja tu DNI: tu fórmula queda guardada para repetirla igual cuando quieras. 🎨'],
  [/acabado|brillante|mate|metalic/, 'Preparamos acabados brillante, mate y metálico. Indícalo al solicitar tu matizado.'],
  [/envio|delivery|entrega|domicilio/, 'Entregas locales en Cusco para pedidos confirmados temprano. El recojo en tienda es gratis.'],
  [/devol|reembolso|cambio|garantia/, 'Aceptamos devoluciones de productos sellados dentro de 7 días con comprobante. Un matizado a medida solo se cambia si hay defecto de mezcla.'],
  [/descuento|oferta|promocion|mayor|taller/, 'A talleres y pintores frecuentes les ofrecemos atención por volumen. Consúltalo en tienda con tu DNI/RUC.'],
  [/catalogo|productos|que venden|que tienen|categoria/, () => 'Vendemos: ' + [...new Set(prods.map(p => p.categoria))].join(', ') + '. Dime cuál te interesa y te doy precio y stock.'],
  [/barato|economic/, () => { const p = [...prods].sort((a, b) => a.precio - b.precio)[0]; return p ? `Lo más económico: ${p.nombre} a ${money(p.precio)}.` : null; }],
  [/gracias|genial|ok perfecto/, '¡Con gusto! Estoy aquí para lo que necesites. 😊'],
  [/chau|adios|hasta luego/, '¡Hasta pronto! Gracias por visitar Virgen Natividad.']
];

// Intenciones solo para el administrador con sesión iniciada
function respuestaAdmin(q) {
  if (!user || !user.own) return null;
  const bajos = prods.filter(p => p.stock <= p.stockMinimo);
  if (/stock bajo|alerta|critico|reabastec/.test(q)) return bajos.length ? 'Stock crítico:\n' + bajos.map(p => `• ${p.nombre} (${p.stock}/${p.stockMinimo})`).join('\n') : 'Sin alertas de stock ✅';
  if (/ventas de hoy|vendi hoy/.test(q)) return 'Revisa el Panel para ver las ventas de hoy y la gráfica de 7 días.';
  return null;
}

// Busca productos nombrados en la pregunta
function buscarProductos(q) {
  const t = q.split(/[^a-z0-9]+/).filter(x => x.length > 3).map(x => x.slice(0, 5));
  if (!t.length) return [];
  return prods.filter(p => { const n = sinTildes(p.nombre + ' ' + p.categoria); return t.some(x => n.includes(x)); }).slice(0, 4);
}

function respuestaLocal(texto) {
  const q = sinTildes(texto);
  const adm = respuestaAdmin(q); if (adm) return adm;
  for (const [re, r] of INTENCIONES) if (re.test(q)) { const x = typeof r == 'function' ? r() : r; if (x) return x; }
  const hits = buscarProductos(q);
  if (hits.length) return hits.map(p => `• ${p.nombre}\n   ${money(p.precio)} · ${p.stock > 0 ? p.stock + ' disponibles' : 'agotado'}`).join('\n');
  return null;
}

async function ask(m) {
  say(m, 1);
  const wait = document.createElement('p'); wait.textContent = 'escribiendo…'; wait.className = 'wait'; $('#chm').append(wait); $('#chm').scrollTop = 1e9;
  await new Promise(r => setTimeout(r, 450));
  let t = respuestaLocal(m);
  if (!t) { try { const r = await api('chatbotResponder', m); t = r.texto || (typeof r == 'string' ? r : null); } catch (e) { } }
  wait.remove();
  say(t || 'No estoy seguro de haber entendido 🤔. Prueba con: horario, precio de un producto, matizado o comprobantes. También puedes escribirnos a contacto@virgennatividad.pe.');
  sug(SUG0);
}
