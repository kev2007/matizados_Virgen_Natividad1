/* =====================================================
   Imágenes del sitio
   Cada imagen intenta, en este orden:
     1) tu foto propia en  img/<clave>.jpg   (ej. img/THI-201.jpg, img/hero.jpg)
     2) una foto real de Wikimedia Commons (licencia libre)
     3) una ilustración SVG con la paleta del proyecto (nunca se ve un ícono roto)
   Para usar fotos de tu local, solo copia los archivos en la carpeta img/.
   ===================================================== */
const PAL = ['#E2928D', '#E6C570', '#4F766F', '#F4CAAB', '#6D7172'];
const hue = cod => { let h = 0; for (const c of cod) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const uri = svg => 'data:image/svg+xml,' + encodeURIComponent(svg);
const commons = f => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(f) + '?width=800';

// Fotos reales (Wikimedia Commons) por categoría y por zona del sitio
const FOTOS = {
  hero: 'Kabina Lakiernicza 2.jpg', cabina: 'Paint booths.jpg', tienda: 'Paint cans in store.jpg',
  Matizados: 'Color Mixer.jpg', Matizado: 'Color Mixer.jpg', Barnices: 'Yat vernik.JPG', Solventes: 'Thinner premium, in bottle.jpg',
  Masillas: 'Tarros-pinturas-sipa02.jpg', Accesorios: 'Painting materials.jpg', Pinturas: 'Paint cans in store.jpg',
  asesoria: 'Paint Vendor.jpg', tintes: 'Tónovací pasty.jpg'
};

// Qué envase dibujamos en la ilustración de respaldo
const FORMA = { Solventes: 'botella', Masillas: 'tarro', Accesorios: 'lijas' };

function lata(p) {
  const i = Math.abs(hue(p.codigo)) % 3, c = [PAL[0], PAL[1], PAL[2]][i], d = ['#B9615B', '#B8963A', '#3A5B55'][i];
  const forma = FORMA[p.categoria] || 'lata';
  const defs = `<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${d}"/><stop offset=".4" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></linearGradient></defs>`;
  const fondo = '<rect width="200" height="160" fill="#FCEEE2"/>';
  const sombra = '<ellipse cx="100" cy="142" rx="55" ry="9" fill="#2A333222"/>';
  const etiqueta = `<rect x="64" y="78" width="72" height="34" rx="5" fill="#fff" opacity=".95"/><text x="100" y="99" font-family="monospace" font-size="11" font-weight="700" text-anchor="middle" fill="#2A3332">${p.codigo}</text>`;
  let cuerpo = '';
  if (forma == 'lata') cuerpo = `<rect x="48" y="48" width="104" height="92" rx="6" fill="url(#g)"/><ellipse cx="100" cy="48" rx="52" ry="12" fill="#E9DDD3"/><ellipse cx="100" cy="48" rx="40" ry="8" fill="#BFB3A9"/><path d="M52 40q48-34 96 0" stroke="#6D7172" stroke-width="4" fill="none"/>${etiqueta}`;
  if (forma == 'botella') cuerpo = `<rect x="76" y="30" width="48" height="110" rx="14" fill="url(#g)"/><rect x="88" y="14" width="24" height="20" rx="4" fill="#6D7172"/>${etiqueta}`;
  if (forma == 'tarro') cuerpo = `<rect x="38" y="70" width="124" height="70" rx="10" fill="url(#g)"/><rect x="34" y="58" width="132" height="16" rx="6" fill="#E9DDD3"/>${etiqueta.replace('y="78"', 'y="88"').replace('y="99"', 'y="109"')}`;
  if (forma == 'lijas') cuerpo = [0, 1, 2].map(k => `<rect x="${52 + k * 10}" y="${50 + k * 12}" width="90" height="70" rx="4" fill="${k == 2 ? c : d}" opacity="${1 - k * .15}"/>`).join('') + '<text x="100" y="118" font-size="12" fill="#fff" text-anchor="middle" font-family="monospace">LIJAS</text>';
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160">${defs}${fondo}${sombra}${cuerpo}</svg>`);
}

// Ilustración de respaldo del panel de administrador
function panelImg() {
  const barras = [40, 70, 55, 95, 80, 120].map((v, k) => `<rect x="${24 + k * 26}" y="${130 - v}" width="16" height="${v}" rx="4" fill="${PAL[k % 3]}"/>`).join('');
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160"><rect width="200" height="160" fill="#FCEEE2"/><rect x="8" y="10" width="184" height="140" rx="14" fill="#fff" stroke="#E9DDD3"/>${barras}<rect x="24" y="20" width="60" height="8" rx="4" fill="#E9DDD3"/><circle cx="168" cy="26" r="7" fill="#E2928D"/></svg>`);
}

/* <img> con cadena de respaldo: local → Commons → SVG */
function foto(clave, alt, svg, extra) {
  const cat = FOTOS[clave] ? clave : null;
  const urls = [`img/${clave}.jpg`];
  if (cat) urls.push(commons(FOTOS[cat]));
  urls.push(svg);
  return `<img alt="${esc(alt)}" loading="lazy" src="${urls[0]}" data-chain='${JSON.stringify(urls.slice(1)).replace(/'/g, '&#39;')}' ${extra || ''}>`;
}
// foto de un producto: usa img/<codigo>.jpg y, si no existe, la foto de su categoría
function fotoProd(p) {
  const urls = [`img/${p.codigo}.jpg`];
  if (FOTOS[p.categoria]) urls.push(commons(FOTOS[p.categoria]));
  urls.push(lata(p));
  return `<img alt="${esc(p.nombre)}" loading="lazy" src="${urls[0]}" data-chain='${JSON.stringify(urls.slice(1)).replace(/'/g, '&#39;')}'>`;
}
document.addEventListener('error', e => {
  const im = e.target; if (!im || im.tagName != 'IMG' || !im.dataset.chain) return;
  const rest = JSON.parse(im.dataset.chain); if (!rest.length) return;
  const nxt = rest.shift(); im.dataset.chain = JSON.stringify(rest);
  if (nxt.startsWith('data:')) im.classList.add('fb');
  im.src = nxt;
}, true);
