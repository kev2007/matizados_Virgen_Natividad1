/* =====================================================
   Capa de acceso a datos
   Llama a google.script.run (Google Sheets) o al modo demo.
   Proyecto integrador · Análisis y Diseño de Software
   ===================================================== */

const api=(fn,...a)=>GAS?new Promise((ok,er)=>google.script.run.withSuccessHandler(ok).withFailureHandler(er)[fn](...a)):Promise.resolve(local[fn](...a));
const okRes=r=>typeof r==='string'?!/error|insuficiente|duplicad/i.test(r):r&&r.ok!==false&&r.exito!==false;
const msgRes=r=>typeof r==='string'?r:(r&&(r.msg||r.mensaje||r.texto))||'Listo';
const norm=p=>({id:p.id,codigo:p.codigo,nombre:p.nombre,categoria:p.categoria||p.tipo||'',precio:+p.precio||+p.precioVenta||0,stock:+p.stock||+p.stockActual||0,stockMinimo:+p.stockMinimo||0});
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),3200)};
let prods=[],cart=[],user=null;
const loadP=async()=>{try{prods=(await api('obtenerProductos')).map(norm);$('#live').textContent=GAS?'● Conectado a Google Sheets':'● Base de datos local'}catch(e){prods=seed().prods;toast('Sin conexión: usando datos locales')}};
