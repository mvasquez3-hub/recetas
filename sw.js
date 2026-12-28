// Versión de la app. Es el ÚNICO sitio donde se cambia.
// Súbela cuando cambies index.html, estilos.css, js/, iconos o fuentes.
// Para añadir o corregir recetas y dibujos NO hace falta: se comprueban solos al abrir la app.
const VERSION = '1.2.0';

const CACHE = 'recetas-' + VERSION;
importScripts('js/leer.js');

const BASE = ['./', 'estilos.css', 'js/leer.js', 'js/tiempos.js', 'js/app.js', 'manifest.webmanifest', 'iconos/logo.svg',
  'fuentes/gabarito.woff2', 'iconos/icono-180.png', 'iconos/icono-192.png', 'iconos/icono-512.png',
  'iconos/icono-maskable-512.png'];
const INDICE = 'recetas/indice.json';

// Baja el índice, las recetas y sus dibujos. Un archivo que falta se salta; sin conexión, falla todo y no se toca nada.
async function bajarDatos(cache) {
  const pedir = async ruta => { const r = await fetch(ruta, { cache }); return r.ok ? [ruta, r] : null; };
  const indice = await pedir(INDICE);
  if (!indice) throw new Error('Falta el índice de recetas');
  const ids = leerDatos(await indice[1].clone().text());
  const recetas = (await Promise.all(ids.map(id => pedir(`recetas/${id}.json`)))).filter(Boolean);
  const dibujos = new Set();
  for (const [, r] of recetas) {
    try { dibujosDe(leerDatos(await r.clone().text())).forEach(d => dibujos.add(d)); } catch { /* receta mal escrita: la app lo avisa */ }
  }
  return [indice, ...recetas, ...(await Promise.all([...dibujos].map(pedir))).filter(Boolean)];
}

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  const [, datos] = await Promise.all([
    c.addAll(BASE.map(r => new Request(r, { cache: 'reload' }))),
    bajarDatos('reload')
  ]);
  await Promise.all(datos.map(([ruta, r]) => c.put(ruta, r)));
})()));

// La web comparte dirección con otras páginas del mismo usuario: solo se borra lo de esta app.
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('recetas-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hay = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    return hay || fetch(e.request);
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'activar') self.skipWaiting();
  if (e.data === 'version') e.source.postMessage({ version: VERSION });
  if (e.data === 'comprobar-recetas') e.waitUntil((async () => {
    let datos;
    try { datos = await bajarDatos('no-cache'); } catch { return; }
    const c = await caches.open(CACHE);
    let cambia = false;
    for (const [ruta, r] of datos) {
      const antes = await c.match(ruta);
      if (antes && await antes.text() === await r.clone().text()) continue;
      await c.put(ruta, r);
      cambia = true;
    }
    if (cambia) e.source.postMessage({ recetasNuevas: true });
  })());
});
