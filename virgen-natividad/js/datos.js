/* =====================================================
   Datos y modo demo
   Copia de tu hoja Inventario_Productos + funciones locales (si no hay Apps Script).
   Proyecto integrador · Análisis y Diseño de Software
   ===================================================== */

const seed=()=>({prods:[[1,'MAT-001','Servicio de Matizado Pintura Lazzumix (1 galon)','Matizados',250,60,3],[2,'BAR-102','Barniz Automotriz CC900 (1/4 kit)','Barnices',95,40,5],[3,'THI-201','Thinner Acrílico (1 galon)','Solventes',25,50,6],[4,'MAS-305','Masilla Plástica Automotriz (1 galon)','Masillas',98,15,4],[5,'MAT-401','Servicio de Matizado Pintura Acrilica (1 galon)','Matizados',120,55,5],[6,'ACC-502','Kit de Lijas (25 unidades)','Accesorios',50,35,4],[7,'MAT-002','Servicio de Matizado Pintura Gloss (1 galon)','Matizados',75,25,5],[8,'PROD-8','Pintura Fleet color (1 galon)','Matizados',200,20,3]].map(r=>({id:r[0],codigo:r[1],nombre:r[2],categoria:r[3],precio:r[4],stock:r[5],stockMinimo:r[6]})),
 clientes:[{id:'CLI-0001',nombre:'Anthony',doc:'61085224',tel:'944183659',dir:'calle nueva'}],
 ventas:[1,2,3,4,5,6,0].map((d,i)=>({id:i+1,cliente:'Cliente Público / Venta Contado',producto:'Thinner Acrílico',cantidad:1+i%3,total:25*(1+i%3)+(i*18),fecha:today(d)+' 10:00:00',comprobante:'Boleta'})),
 formulas:[],compras:[]});
let DB;try{DB=JSON.parse(localStorage.getItem('vn'))||seed()}catch(e){DB=seed()}
// La app conserva una copia local de emergencia y sincroniza el estado completo con MySQL.
// La sincronización remota se habilita después de cargar primero el estado del servidor.
let DB_REMOTE_READY = false;
let DB_SYNC_CHAIN = Promise.resolve();
const save=()=>{
  const snapshot = JSON.stringify(DB);
  try { localStorage.setItem('vn', snapshot); } catch(e) {}
  if (DB_REMOTE_READY) {
    DB_SYNC_CHAIN = DB_SYNC_CHAIN.then(async () => {
      const response = await fetch('/api/estado', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: JSON.parse(snapshot) })
      });
      if (!response.ok) throw new Error('No se pudo guardar en MySQL');
      const live = document.getElementById('live');
      if (live) live.textContent = '● MySQL conectado';
    }).catch(error => {
      console.error('Error sincronizando con MySQL:', error);
      const live = document.getElementById('live');
      if (live) live.textContent = '● Error de sincronización MySQL';
    });
  }
};

async function iniciarBaseRemota() {
  const live = document.getElementById('live');
  try {
    const response = await fetch('/api/estado');
    if (!response.ok) throw new Error('El servidor no respondió correctamente');
    const data = await response.json();
    if (data.state) {
      DB = data.state;
      try { localStorage.setItem('vn', JSON.stringify(DB)); } catch(e) {}
    }
    DB_REMOTE_READY = true;
    if (!data.state) save(); // Inicializa MySQL con los datos iniciales solo si está vacío.
    if (live) live.textContent = '● MySQL conectado';
    const badge = document.getElementById('spDb');
    if (badge) badge.textContent = '● Base de datos MySQL conectada';
    return true;
  } catch (error) {
    console.error('No se pudo conectar con MySQL:', error);
    DB_REMOTE_READY = false;
    if (live) live.textContent = '● Modo local (MySQL desconectado)';
    const badge = document.getElementById('spDb');
    if (badge) badge.textContent = '● Modo local: inicia el servidor para conectar MySQL';
    return false;
  }
}
const GAS=!!(window.google&&google.script&&google.script.run);
const local={
 obtenerProductos:()=>DB.prods,obtenerClientes:()=>DB.clientes,obtenerVentas:()=>DB.ventas,obtenerFormulas:()=>DB.formulas,
 registrarCliente(c){if(DB.clientes.some(x=>x.doc==c.numDoc))return{ok:false,msg:'Cliente duplicado: se cargó su historial'};
  DB.clientes.push({id:'CLI-'+String(DB.clientes.length+1).padStart(4,'0'),nombre:c.nombres,doc:c.numDoc,tel:c.telefono,dir:c.direccion});save();return{ok:true,msg:'Cliente registrado'}},
 registrarVenta(v){const p=DB.prods.find(x=>x.codigo==v.codigo);if(!p)return{ok:false,msg:'Producto no existe'};
  if(v.cantidad>p.stock)return{ok:false,msg:'Stock insuficiente: venta no registrada'};
  p.stock-=v.cantidad;const cl=DB.clientes.find(c=>c.id==v.idCliente);
  DB.ventas.push({id:DB.ventas.length+1,cliente:cl?cl.nombre:'Cliente Público / Venta Contado',producto:p.nombre,cantidad:v.cantidad,total:v.cantidad*v.precioUnitario,fecha:today()+' '+new Date().toTimeString().slice(0,8),comprobante:v.comprobante});save();
  return{ok:true,msg:'Venta registrada'+(p.stock<=p.stockMinimo?' ⚠ Stock mínimo alcanzado':'')}},
 registrarCompra(c){const p=DB.prods.find(x=>x.codigo==c.codigo);if(!p||!c.proveedor)return{ok:false,msg:'Seleccione producto y proveedor'};
  p.stock+=Number(c.cantidad);DB.compras.push(c);save();return{ok:true,msg:'Compra registrada: stock aumentó'}},
 registrarFormula(f){if(!f.codigoColor)return{ok:false,msg:'Código de color obligatorio'};DB.formulas.push({...f,fecha:today()});save();return{ok:true,msg:'Solicitud y fórmula guardadas'}},
 registrarProducto(p){if(!p.codigo||!p.categoria)return{ok:false,msg:'Código y categoría obligatorios'};DB.prods.push({id:DB.prods.length+1,...p});save();return{ok:true,msg:'Producto agregado'}},
 chatbotResponder(m){const q=m.toLowerCase();const low=DB.prods.filter(p=>p.stock<=p.stockMinimo);
  if(/stock|alerta/.test(q))return{texto:low.length?'Stock bajo:\n'+low.map(p=>`• ${p.nombre} (${p.stock})`).join('\n'):'Todo el inventario está sobre su mínimo ✅'};
  if(/hoy|venta/.test(q))return{texto:'Ventas de hoy: '+money(DB.ventas.filter(v=>v.fecha.startsWith(today())).reduce((a,v)=>a+v.total,0))};
  if(/horario|hora/.test(q))return{texto:'Atendemos de lunes a sábado, 8:00 a 19:00.'};
  const hit=DB.prods.find(p=>q.split(/\W+/).some(t=>t.length>3&&p.nombre.toLowerCase().includes(t)));
  return hit?{texto:`${hit.nombre}: ${money(hit.precio)} · stock ${hit.stock}`}:{texto:'Puedo ayudarte con precios, stock, horarios y matizados.'}}};
