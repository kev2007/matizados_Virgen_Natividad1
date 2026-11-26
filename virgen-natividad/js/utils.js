/* =====================================================
   Utilidades
   Selectores, formato de dinero, escape de texto y fechas.
   Proyecto integrador · Análisis y Diseño de Software
   ===================================================== */

const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const IGV=.18,money=n=>'S/ '+Number(n||0).toFixed(2);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=(d=0)=>{const x=new Date(Date.now()-d*864e5);return x.toISOString().slice(0,10)};
const ICON={Matizado:'🎨',Matizados:'🎨',Barnices:'✨',Solventes:'🧪',Masillas:'🧱',Accesorios:'🧰',Pinturas:'🪣'};
