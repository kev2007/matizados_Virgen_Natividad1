/* =====================================================
   Portal del cliente
   Hero, catálogo, carrito y solicitud de matizado.
   Proyecto integrador · Análisis y Diseño de Software
   ===================================================== */

/* Navegación */
$$('nav button').forEach(b=>b.onclick=()=>{$$('nav button').forEach(x=>x.classList.toggle('on',x==b));$$('.view').forEach(v=>v.classList.toggle('on',v.id==b.dataset.view))});

/* Hero color */
const COL=[['Rojo Cereza','TOY-3R3','#d6203f'],['Azul Perla','NIS-B21','#2f6bff'],['Verde Esmeralda','HYU-G07','#14b87a'],['Violeta Candy','KIA-V44','#7a5cff'],['Naranja Solar','VW-L2K','#ff8a1f'],['Gris Titanio','CHE-S60','#8a93a6']];
$('#sw').innerHTML=COL.map((c,i)=>`<button type="button" style="--c:${c[2]}" data-i="${i}" title="${c[0]}" aria-label="${c[0]}"></button>`).join('');
const pick=i=>{document.documentElement.style.setProperty('--car',COL[i][2]);$$('#sw button').forEach((b,j)=>b.classList.toggle('on',i==j));$('#swInfo').textContent=`${COL[i][0]} · código ${COL[i][1]} · ${COL[i][2]}`;pick.i=i;if($('#chipN')){$('#chipN').textContent=COL[i][0];$('#chipC').textContent=COL[i][1]}};
$('#sw').onclick=e=>e.target.dataset.i&&pick(+e.target.dataset.i);pick(3);
$('#swPedir').onclick=()=>{$('#fMat [name=codigo]').value=COL[pick.i][1];$('#fMat [name=formula]').value=COL[pick.i][0];$('#matizado').scrollIntoView({behavior:'smooth'})};

/* Catálogo */
const grad=p=>{let h=0;for(const c of p.codigo)h=(h*31+c.charCodeAt(0))%360;return`--c1:hsl(${h},70%,38%);--c2:hsl(${(h+60)%360},70%,22%)`};
const stkC=p=>p.stock<=0?['out','Agotado']:p.stock<=p.stockMinimo?['low','Quedan '+p.stock]:['ok','Stock '+p.stock];
function renderCat(){const q=$('#q').value.toLowerCase(),c=$('#cat').value;
 $('#cat-grid').innerHTML=prods.filter(p=>(!c||p.categoria==c)&&(p.nombre+p.codigo).toLowerCase().includes(q)).map(p=>{const s=stkC(p);
  return`<article class="card pc"><div class="im" data-det="${esc(p.codigo)}">${fotoProd(p)}</div><div class="in"><h3>${esc(p.nombre)}</h3><small class="mono mut">${esc(p.codigo)} · ${esc(p.categoria)}</small>
  <div class="r"><span class="pr">${money(p.precio)}</span><span class="stk ${s[0]}">${s[1]}</span></div><button class="btn" data-add="${esc(p.codigo)}" ${p.stock<=0?'disabled':''}>Agregar</button></div></article>`}).join('')||'<p class="mut">Sin resultados</p>'}
$('#q').oninput=renderCat;$('#cat').onchange=renderCat;
$('#cat-grid').onclick=e=>{const c=e.target.dataset.add;if(!c)return;const p=prods.find(x=>x.codigo==c),l=cart.find(x=>x.codigo==c);
 if(l){if(l.n>=p.stock)return toast('No hay más stock');l.n++}else cart.push({codigo:c,nombre:p.nombre,precio:p.precio,n:1});drawCart();toast('Agregado al carrito')};

/* Carrito */
function drawCart(){$('#cartN').textContent=cart.reduce((a,l)=>a+l.n,0);const t=cart.reduce((a,l)=>a+l.n*l.precio,0),sub=t/(1+IGV);
 $('#cartList').innerHTML=cart.map((l,i)=>`<div class="line"><span>${l.n}× ${esc(l.nombre)}</span><span>${money(l.n*l.precio)} <a href="#" data-rm="${i}">✕</a></span></div>`).join('')||'<p class="mut">Tu carrito está vacío</p>';
 $('#cartTot').innerHTML=`<div class="line"><span>Base imponible</span><span>${money(sub)}</span></div><div class="line"><span>IGV 18 %</span><span>${money(t-sub)}</span></div><div class="tot">${money(t)}</div>`}
$('#cartList').onclick=e=>{if(e.target.dataset.rm){e.preventDefault();cart.splice(+e.target.dataset.rm,1);drawCart()}};
$('#cartBtn').onclick=()=>$('#cartPanel').classList.add('on');$('#cartX').onclick=()=>$('#cartPanel').classList.remove('on');
$('#cartGo').onclick=async()=>{const doc=$('#cDoc').value.trim();if(!cart.length)return toast('Carrito vacío');if(!doc)return toast('Ingresa tu DNI o RUC');
 const cl=(await api('obtenerClientes')).find(c=>String(c.doc||c.numDoc||c.dni)==doc);if(!cl)return toast('Documento no registrado: solicita tu registro en el local o por matizado');
 for(const l of cart){const r=await api('registrarVenta',{idCliente:cl.id,codigo:l.codigo,producto:l.nombre,cantidad:l.n,precioUnitario:l.precio,comprobante:doc.length==11?'Factura':'Boleta'});if(!okRes(r))return toast(msgRes(r))}
 cart=[];drawCart();await loadP();renderCat();$('#cartPanel').classList.remove('on');toast('Pedido confirmado. ¡Gracias!')};

/* Matizado cliente */
$('#fMat').onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
 const cs=await api('obtenerClientes');let cl=cs.find(c=>String(c.doc||c.numDoc)==f.doc);
 if(!cl){await api('registrarCliente',{tipoDoc:f.doc.length==11?'RUC':'DNI',numDoc:f.doc,nombres:f.nombre,apellidos:'',telefono:'',direccion:''})}
 const r=await api('registrarFormula',{codigoColor:f.codigo,marca:f.marca,nombreColor:f.formula,formula:f.formula,proporciones:f.formula,idCliente:cl?cl.id:f.doc,galones:f.galones});
 toast(msgRes(r));if(okRes(r)){const fs=(await api('obtenerFormulas')).filter(x=>String(x.idCliente)==String(cl?cl.id:f.doc)||String(x.idCliente)==f.doc);
 $('#histList').innerHTML=fs.map(x=>`<div class="line"><span class="mono">${esc(x.codigoColor)}</span><span>${esc(x.marca||'')} ${esc(x.nombreColor||'')}</span></div>`).join('')}};
