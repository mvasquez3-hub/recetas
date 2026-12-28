// Crea las imágenes del README: presentacion/portada.png y los fotogramas de presentacion/demo.gif.
// Uso: node herramientas/capturas.cjs && python3 herramientas/demo.py   (necesita Playwright y Pillow)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const raiz = path.join(__dirname, '..'), foto = path.join(os.tmpdir(), 'recetas-demo');
const TIPOS = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const b64 = (f, t) => `data:${t};base64,${fs.readFileSync(f, 'base64')}`;
(async () => {
  fs.rmSync(foto, { recursive: true, force: true }); fs.mkdirSync(foto);
  const s = http.createServer((q, r) => {
    const f = path.join(raiz, q.url.split(/[?#]/)[0].replace(/\/$/, '/index.html'));
    if (!f.startsWith(raiz) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TIPOS[f.split('.').pop()] || 'text/plain' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(si => s.listen(0, si));
  const url = `http://localhost:${s.address().port}/`, nav = await chromium.launch();
  const abrir = async (h, escala) => {
    const p = await nav.newPage({ viewport: { width: 384, height: 780 }, deviceScaleFactor: escala, colorScheme: 'light' });
    await p.addInitScript(() => Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { const l = new EventTarget(); l.release = async () => {}; return l; } } }));
    await p.goto(url + h); await p.waitForSelector('h1'); await p.evaluate(() => document.fonts.ready); return p;
  };
  const adelantar = (p, id, n, seg) => p.evaluate(([i, k, q]) => { const e = tiempos.estado(i, k); tiempos.poner(i, k, { fin: e.fin - q * 1000 }); dibujar(); }, [id, n, seg]);
  const pantallas = async () => {
    const [a, b, c] = await Promise.all([abrir('#/', 2), abrir('#/napolitanas', 2), abrir('#/napolitanas/8', 2)]);
    await c.click('.t [data-a=tiempo]'); await adelantar(c, 'napolitanas', 8, 130);
    await a.waitForTimeout(900);
    const f = await Promise.all([a, b, c].map(async (p, i) => { const x = `${foto}/p${i}.png`; await p.screenshot({ path: x }); return b64(x, 'image/png'); }));
    const t = await nav.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1.5 });
    await t.setContent(`<style>@font-face{font-family:G;src:url(${b64(raiz + '/fuentes/gabarito.woff2', 'font/woff2')});font-weight:400 800}
      body{margin:0;height:630px;overflow:hidden;background:#ffc53d;color:#3a1a0d;font-family:G;display:grid;grid-template-columns:400px 1fr;align-items:center}
      .x{padding-left:48px}.x svg{width:200px;display:block;margin:0 0 14px -10px}h1{font-size:84px;line-height:.95;margin:0 0 14px;font-weight:800}p{font-size:31px;line-height:1.2;margin:0;font-weight:500}
      .m{display:flex;gap:16px;justify-content:center;padding-right:28px;align-items:flex-start;height:630px}.m img{width:226px;border:8px solid #3a1a0d;border-radius:34px;display:block;margin-top:92px}.m img:nth-child(2){margin-top:44px}</style>
      <div class="x">${fs.readFileSync(raiz + '/iconos/logo.svg', 'utf8').replace(/viewBox="[^"]*"/, 'viewBox="44 44 500 500"')}<h1>Recetas</h1><p>Paso a paso, con dibujos y temporizadores.</p></div><div class="m">${f.map(x => `<img src="${x}">`).join('')}</div>`);
    await t.evaluate(() => document.fonts.ready); await t.waitForTimeout(150);
    await t.screenshot({ path: raiz + '/presentacion/portada.png' });
  };
  const demo = async () => {
    const p = await abrir('#/napolitanas', 1); let n = 0;
    const graba = async (cuantos) => { for (let i = 0; i < cuantos; i++) { await p.screenshot({ path: `${foto}/f${String(n++).padStart(3, '0')}.png` }); await p.waitForTimeout(90); } };
    await graba(5); await p.locator('.ingredientes label').nth(0).click(); await graba(2); await p.locator('.ingredientes label').nth(1).click(); await graba(3);
    await p.click('text=Empezar a cocinar'); await p.waitForTimeout(300);
    await graba(16);
    for (let i = 0; i < 2; i++) { await p.click('[data-a=siguiente]'); await p.waitForTimeout(330); await graba(i ? 18 : 12); }
    await p.evaluate(() => { location.hash = '#/napolitanas/8'; }); await p.waitForTimeout(350); await graba(6);
    await p.click('.t [data-a=tiempo]'); for (let i = 0; i < 16; i++) { await adelantar(p, 'napolitanas', 8, 22.3); await graba(1); }
    await p.waitForTimeout(500); await graba(16);
  };
  await Promise.all([pantallas(), demo()]);
  await nav.close(); s.close(); console.log(foto);
})();
