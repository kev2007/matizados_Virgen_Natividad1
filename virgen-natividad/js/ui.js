/* =====================================================
   Pie de página y asistente
   Textos de ayuda, atención al cliente y chatbot.
   Proyecto integrador · Análisis y Diseño de Software
   ===================================================== */

/* Pie de página: atención al cliente, acerca de, ayuda */
const INFO={devol:['Política de devolución y reembolso','Aceptamos devoluciones de productos sellados dentro de 7 días con comprobante. Los matizados preparados a medida solo se cambian si presentan defecto de mezcla.'],prop:['Política de propiedad intelectual','Las fórmulas de color registradas pertenecen al cliente y al negocio; no se comparten con terceros sin autorización.'],envio:['Información de envío','Entregas locales en Cusco el mismo día para pedidos confirmados antes de las 3 p. m. Recojo gratuito en tienda.'],report:['Reportar actividad sospechosa','Escríbenos a contacto@virgennatividad.pe o por WhatsApp si detectas cobros o mensajes dudosos a nombre del negocio.'],acerca:['Acerca de Virgen Natividad','Negocio cusqueño en Santiago dedicado a pinturas, thinner, barnices, masillas y matizado automotriz para talleres, pintores y particulares.'],mision:['Misión y visión','Misión: productos y servicios de calidad con asesoría técnica. Visión: ser referente local en matizado, por precisión y confianza.'],contacto:['Contáctanos','Santiago, Cusco · Lun–Sáb 8:00–19:00 · contacto@virgennatividad.pe'],carreras:['Carreras profesionales','Buscamos matizadores y personal de ventas con conocimiento técnico. Envía tu CV al correo de contacto.'],faq:['Centro de ayuda y preguntas frecuentes','¿Cómo repito un color? Da tu DNI y el código. ¿Emiten factura? Sí, con RUC. ¿Precios con IGV? Sí, incluyen 18 %. También puedes usar el asistente 💬.'],seg:['Centro de seguridad','Tus datos (DNI/RUC, teléfono) se protegen según la Ley N.° 29733 y solo el personal autorizado puede verlos.'],compra:['Protección de compras','Todo pedido genera comprobante y descuenta stock real; si hay diferencia, la corregimos o reembolsamos.'],socio:['Asóciate con nosotros','Proveedores y talleres aliados: escríbenos para ser parte de la red de Virgen Natividad.']};
$$('footer a').forEach(a=>a.onclick=()=>{const i=INFO[a.dataset.i];$('#dT').textContent=i[0];$('#dB').textContent=i[1];$('#dlg').showModal()});

/* Chatbot */
const say=(t,u)=>{const p=document.createElement('p');p.textContent=t;if(u)p.className='u';$('#chm').append(p);$('#chm').scrollTop=1e9};
const SUG=['Horario de atención','¿Cómo pido un matizado?','Precio de thinner','¿Qué productos venden?'];
const sug=l=>$('#chs').innerHTML=l.map(s=>`<button>${esc(s)}</button>`).join('');
$('#chatBtn').onclick=()=>{$('#chat').classList.toggle('on');if(!$('#chm').children.length){say('¡Hola! Soy el asistente de Virgen Natividad. ¿En qué te ayudo con pinturas, productos o stock?');sug(SUG)}};
$('#chatX').onclick=()=>$('#chat').classList.remove('on');
$('#chf').onsubmit=e=>{e.preventDefault();const i=e.target.firstElementChild;if(i.value.trim())ask(i.value.trim());i.value=''};
$('#chs').onclick=e=>e.target.tagName=='BUTTON'&&ask(e.target.textContent);
