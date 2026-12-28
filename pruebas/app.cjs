// Prueba la app en un navegador de verdad, en una subcarpeta como la de GitHub Pages.
// Uso: node pruebas/app.cjs [carpeta-para-capturas]   (necesita Playwright)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const capturas = process.argv[2];
const TIPOS = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
let mal = 0;
const ok = (c, m, extra = '') => { if (!c) mal++; console.log(`${c ? 'bien ' : 'MAL  '} ${m}${c ? '' : ' ' + JSON.stringify(extra)}`); };

function servir(raiz) {
  return new Promise(si => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split(/[?#]/)[0]);
      const f = path.join(raiz, u.slice('/recetas/'.length) || 'index.html');
      if (!u.startsWith('/recetas/') || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'content-type': TIPOS[f.split('.').pop()] || 'text/plain', 'cache-control': 'max-age=600' });
      fs.createReadStream(f).pipe(r);
    }).listen(0, () => si({ s, url: `http://localhost:${s.address().port}/recetas/` }));
  });
}
async function nueva(nav, url, opciones = {}, reloj) {
  const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce', locale: 'es-ES', ...opciones });
  const p = await ctx.newPage(), errores = [], fuera = [];
  p.on('console', m => m.type() === 'error' && errores.push(m.text()));
  p.on('pageerror', e => errores.push(e.message));
  p.on('request', q => !q.url().startsWith(url) && !q.url().startsWith('data:') && !q.url().startsWith('blob:') && fuera.push(q.url()));
  await p.addInitScript(() => {
    window.pitidos = 0;
    const crea = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () { window.pitidos++; return crea.call(this); };
  });
  if (reloj) await p.clock.install({ time: new Date('2027-01-10T18:00:00') });
  await p.goto(url); await p.waitForSelector('h1');
  return { ctx, p, errores, fuera };
}
const ir = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(80); };

const pruebas = {
  async 'portada y aspecto'(nav, url) {
    await Promise.all([['light', 360, 740], ['dark', 360, 740], ['light', 320, 568], ['light', 1280, 800], ['dark', 740, 360]].map(async ([tema, ancho, alto]) => {
      const { ctx, p, errores, fuera } = await nueva(nav, url, { viewport: { width: ancho, height: alto }, colorScheme: tema });
      const anchos = [], chicos = new Set();
      const pasos = await p.evaluate(() => [...recetas.values()].flatMap(r => [`#/${r.id}`, ...r.pasos.map(x => `#/${r.id}/${x.n}`), `#/${r.id}/fin`]));
      for (const h of ['#/', '#/ajustes', ...pasos]) {
        await ir(p, h);
        const m = await p.evaluate(() => ({ s: document.documentElement.scrollWidth - innerWidth,
          b: [...document.querySelectorAll('button,a.boton,summary,.pasos a,.ingredientes label')].filter(b => b.offsetWidth && (b.offsetHeight < 48 || b.offsetWidth < 48) && b.checkVisibility()).map(b => b.textContent),
          t: document.querySelector('.guia .t') && document.querySelector('.guia .t [data-a=tiempo]').getBoundingClientRect().bottom > innerHeight - document.querySelector('#pie').offsetHeight,
          r: [...document.images].filter(i => i.complete && !i.naturalWidth).map(i => i.src) }));
        if (m.s > 0) anchos.push([h, m.s]);
        m.b.forEach(x => chicos.add(h + x));
        if (m.t && alto === 740) anchos.push([h, 'el temporizador no cabe sin bajar']);
        if (m.r.length) anchos.push(m.r);
        if (capturas && ['#/', '#/napolitanas', '#/napolitanas/9', '#/napolitanas/1', '#/tarta-de-queso/11', '#/tarta-de-queso/9', '#/crumble/6', '#/crumble', '#/napolitanas/fin', '#/ajustes'].includes(h))
          await p.screenshot({ path: `${capturas}/${tema}-${ancho}-${h.replace(/\W+/g, '_')}.png`, fullPage: false });
      }
      ok(!anchos.length, `${pasos.length + 2} pantallas sin desbordar, ${ancho}x${alto} ${tema}`, anchos);
      ok(!chicos.size, 'botones de 48 px o más', [...chicos]);
      ok(!errores.length && !fuera.length, 'sin errores en la consola ni peticiones a otras webs', [errores, fuera]);
      await ctx.close();
    }));
  },
  async 'direcciones y filtro'(nav, url) {
    const { ctx, p } = await nueva(nav, url);
    ok(await p.locator('.receta').count() === 3, 'la portada tiene 3 recetas');
    await p.click('[data-v=horno]'); ok(await p.locator('.receta').count() === 1, 'filtro Horno');
    await p.click('[data-v=crispi]'); ok(await p.locator('.receta').count() === 2, 'filtro Crispi');
    await p.click('.receta >> nth=0'); await p.waitForTimeout(80); ok(await p.locator('h1').textContent() === 'Napolitanas de chocolate', 'se abre desde la portada');
    for (const [id, t] of [['napolitanas', 'Napolitanas'], ['tarta-de-queso', 'Tarta de queso'], ['crumble', 'Crumble']]) {
      const q = await ctx.newPage(); await q.goto(url + '#/' + id); await q.waitForSelector('h1');
      ok((await q.locator('h1').textContent()).startsWith(t), 'dirección directa ' + id); await q.close();
    }
    await ctx.close();
  },
  async temporizadores(nav, url) {
    const { ctx, p, errores } = await nueva(nav, url, {}, true);
    // Más de 10 s: salta el reloj de golpe, como un móvil que se duerme y despierta.
    const seg = async s => { if (s > 10) { await p.clock.fastForward((s - 1) * 1000); s = 1; } await p.clock.runFor(s * 1000); await p.waitForTimeout(30); };
    const sale = () => p.locator('.t output').first().textContent();
    await ir(p, '#/napolitanas/8');
    ok(await sale() === '6:00', 'el paso 8 empieza en 6:00');
    await p.click('[data-a=tiempo]'); await seg(60); ok(/^5:0[01]$/.test(await sale()), 'cuenta', await sale());
    await p.reload(); await p.waitForSelector('h1'); await seg(1);
    ok(/^4:5\d$/.test(await sale()), 'al recargar sigue por donde iba', await sale());
    await p.click('[data-a=tiempo]'); const parado = await sale(); await seg(30); ok(await sale() === parado, 'pausa');
    await p.click('[data-a=tiempo]');
    await ir(p, '#/'); await seg(2); ok(/^4:\d\d$/.test(await p.locator('#marcha output').textContent()), 'se ve en la portada', await p.locator('#marcha').textContent());
    await ir(p, '#/napolitanas/8'); const antes = await p.evaluate(() => pitidos); await seg(300);
    ok(await p.evaluate(() => pitidos) > antes, 'suena al acabar');
    ok(await p.evaluate(() => location.hash) === '#/napolitanas/9', 'pasa solo al paso siguiente');
    ok(await sale() === '6:00' && await p.locator('.t [data-a=tiempo]').textContent() === 'Empezar', 'el siguiente no empieza solo');
    ok(await p.locator('.alarma').count() === 1, 'se ve el aviso');
    await seg(3); await p.locator('h1').tap(); const n = await p.evaluate(() => pitidos); await seg(20); ok(await p.evaluate(() => pitidos) === n, 'tocar la pantalla calla la alarma');
    await p.click('[data-a=tiempo]'); await ir(p, '#/napolitanas'); await seg(361); await p.waitForTimeout(100);
    ok(await p.locator('.alarma').getByText('Ir', { exact: true }).getAttribute('href') === '#/napolitanas/10', 'en la receta, el aviso lleva al paso siguiente');
    ok((await p.locator('#mandos .lleno').textContent()).includes('Seguir en el paso'), 'se puede seguir donde estaba');
    await p.click('summary >> nth=0'); ok(await p.locator('.pasos .si').count() === 2, 'marca los pasos hechos', await p.locator('.pasos .si').count());
    await ir(p, '#/napolitanas/10');
    // Dos tandas a la vez.
    await ir(p, '#/napolitanas/14'); await p.click('[data-a=tiempo]'); await p.click('[data-a=siguiente]');
    await p.click('[data-a=tanda]'); ok(await p.evaluate(() => location.hash) === '#/napolitanas/8' && await sale() === '6:00', 'la segunda tanda vuelve al paso 8 a cero');
    await p.click('[data-a=tiempo]'); await seg(5); ok(await p.evaluate(() => tiempos.enMarcha().length) === 2, 'una tanda se enfría mientras la otra se hornea');
    await seg(361); await seg(600); ok(!await p.evaluate(() => tiempos.estado('napolitanas', 14).hecho), 'la espera de la tanda 1 no da por hecha la de la 2');
    // Avisos de mirar y minutos de más.
    await ir(p, '#/tarta-de-queso/11'); await p.click('.t [data-a=tiempo]'); await seg(901);
    ok((await p.locator('.alarma').last().textContent()).includes('echa un vistazo'), 'aviso a los 15 min');
    await seg(900); ok((await p.locator('.alarma').last().textContent()).includes('Empieza a mirar'), 'aviso a los 30 min');
    await seg(301); await p.locator('.alarma', { hasText: 'Tiempo' }).locator('[data-a=alarma-mas]').click();
    ok(await p.evaluate(() => location.hash) === '#/tarta-de-queso/11' && /^(5:00|4:59)$/.test(await sale()), '+5 min', await sale());
    // Espera larga: hora, sin cuenta atrás ni sonido.
    await p.evaluate(() => { localStorage.removeItem('recetas:marcha'); }); await p.reload(); await p.waitForSelector('h1');
    await ir(p, '#/tarta-de-queso/14'); await p.click('.t [data-a=tiempo]'); const t = await sale();
    ok(/^Lista: mañana, \d\d:\d\d$/.test(t) || /^Lista: \d\d:\d\d$/.test(t), 'la espera larga dice la hora', t);
    const m = await p.evaluate(() => pitidos); await seg(6 * 3600 + 5); ok(await sale() === 'Ya está' && await p.evaluate(() => pitidos) === m, 'y acaba sin sonar', await sale());
    await p.click('[data-a=siguiente]'); await ir(p, '#/tarta-de-queso'); ok(await p.locator('#mandos .lleno').textContent() === 'Empezar a cocinar', 'al terminar, la próxima vez empieza de cero');
    // Ingredientes marcados y un solo botón destacado.
    await p.locator('.ingredientes label').nth(1).click(); await p.reload(); await p.waitForSelector('h1'); ok(await p.locator('[data-tengo="1"]').isChecked() && await p.locator('[data-tengo]:checked').count() === 1, 'recuerda los ingredientes marcados');
    await ir(p, '#/crumble/4'); ok(await p.locator('.lleno:visible').count() === 1 && await p.locator('.lleno:visible').textContent() === 'Empezar', 'un solo botón destacado');
    ok(!errores.length, 'sin errores', errores);
    await ctx.close();
  },
  async notas(nav, url) {
    const { ctx, p, errores } = await nueva(nav, url, { acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
    await ir(p, '#/crumble/fin'); await p.click('text=Regular'); await p.fill('#nota', 'Más canela <b>x</b>'); await p.click('text=Guardar nota');
    ok((await p.locator('#apuntes p').textContent()) === 'Regular. Más canela <b>x</b>', 'guarda la nota tal cual');
    await p.click('[data-a=copiar]'); await p.waitForTimeout(100); const c = await p.evaluate(() => navigator.clipboard.readText());
    ok(c.includes('Más canela') && c.includes('Segundo horneado') && c.includes('ROAST, 12 minutos'), 'copia la receta con la nota');
    await ir(p, '#/ajustes'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-a=exportar]')]);
    const f = path.join(os.tmpdir(), `notas-${process.pid}.json`); await d.saveAs(f);
    await p.setInputFiles('#archivo', f); await p.waitForTimeout(100); ok((await p.locator('#ajustes-aviso').textContent()).includes('Ya las tenías: 1'), 'importar no repite');
    await p.evaluate(() => localStorage.clear()); await p.setInputFiles('#archivo', f); await p.waitForTimeout(100);
    ok((await p.locator('#ajustes-aviso').textContent()).includes('añadidas: 1'), 'importa en un móvil nuevo');
    fs.writeFileSync(f, '{"x":1}'); await p.setInputFiles('#archivo', f); await p.waitForTimeout(100); ok((await p.locator('#ajustes-aviso').textContent()).includes('no es una copia'), 'rechaza otro archivo');
    fs.unlinkSync(f); ok(!errores.length, 'sin errores', errores);
    await ctx.close();
  },
  async 'pantalla fija'(nav, url) {
    const { ctx, p } = await nueva(nav, url);
    await p.evaluate(() => { window.cierres = []; Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { const l = new EventTarget(); l.release = async () => l.dispatchEvent(new Event('release')); cierres.push(l); return l; } } }); });
    await p.click('.receta >> nth=0'); await p.click('text=Empezar a cocinar'); await p.waitForTimeout(80);
    ok(await p.locator('.pantalla').getAttribute('aria-pressed') === 'true', 'el modo cocina fija la pantalla');
    await p.evaluate(async () => { await cierres[0].release(); document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(80);
    ok(await p.evaluate(() => cierres.length) === 2, 'la vuelve a pedir al regresar');
    await p.click('.pantalla'); ok(await p.locator('.pantalla').getAttribute('aria-pressed') === 'false', 'se puede quitar');
    await p.evaluate(() => { Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: undefined }); }); await p.click('.pantalla'); await p.waitForTimeout(80);
    ok(await p.locator('#aviso-pantalla').isVisible(), 'avisa si el móvil no lo admite');
    await ctx.close();
  },
  async 'sin internet y versiones nuevas'(nav) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'recetas-'));
    fs.cpSync(path.join(__dirname, '..'), dir, { recursive: true, filter: f => !f.includes('.git/') });
    const { s, url } = await servir(dir);
    const { ctx, p, errores } = await nueva(nav, url);
    await p.evaluate(async () => { await caches.open('otra-app'); const r = await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(si => navigator.serviceWorker.addEventListener('controllerchange', si)); return !!r; });
    // Receta nueva: un archivo y una línea en el índice, con comentarios y sin tocar la versión.
    const base = JSON.parse(fs.readFileSync(dir + '/recetas/crumble.json', 'utf8')); base.id = 'nueva'; base.titulo = 'Receta nueva'; base.donde = 'sarten';
    fs.writeFileSync(dir + '/recetas/nueva.json', '// Un comentario\n' + JSON.stringify(base, null, 2).replace(/\n}$/, ',\n}'));
    fs.writeFileSync(dir + '/recetas/indice.json', '[\n  "napolitanas",\n  "tarta-de-queso",\n  "crumble",\n  "nueva",\n]');
    await p.reload(); await p.waitForSelector('#novedad:not([hidden])', { timeout: 8000 });
    ok(true, 'avisa de recetas nuevas sin cambiar la versión');
    await Promise.all([p.waitForEvent('load'), p.click('[data-a=actualizar]')]); await p.waitForSelector('.receta');
    ok(await p.locator('.receta').count() === 4 && await p.locator('[data-v=sarten]').count() === 1, 'la receta nueva aparece con su filtro');
    // Versión nueva con un temporizador en marcha.
    await ir(p, '#/napolitanas/8'); await p.click('.t [data-a=tiempo]');
    fs.writeFileSync(dir + '/sw.js', fs.readFileSync(dir + '/sw.js', 'utf8').replace(/VERSION = '.*?'/, "VERSION = '9.9.9'"));
    await p.evaluate(async () => (await navigator.serviceWorker.ready).update()); await p.waitForSelector('#novedad:not([hidden])', { timeout: 8000 });
    ok(await p.locator('[data-a=actualizar]').count() === 0, 'no deja actualizar con un temporizador en marcha');
    await p.click('.t [data-a=tiempo]'); await Promise.all([p.waitForEvent('load'), p.click('[data-a=actualizar]')]); await p.waitForSelector('h1'); await ir(p, '#/ajustes'); await p.waitForTimeout(200);
    ok((await p.locator('#version').textContent()).includes('9.9.9'), 'se actualiza al pulsar', await p.locator('#version').textContent());
    ok((await p.evaluate(() => caches.keys())).sort().join() === 'otra-app,recetas-9.9.9', 'borra solo sus copias viejas', await p.evaluate(() => caches.keys()));
    // Sin servidor: ni la caché del navegador ni la red.
    s.closeAllConnections(); s.close(); await ctx.setOffline(true); errores.length = 0;
    const q = await ctx.newPage(); q.on('pageerror', e => errores.push(e.message)); await q.goto(url); await q.waitForSelector('.receta');
    ok(await q.locator('.receta').count() === 4, 'abre sin internet');
    const rotas = await q.evaluate(async () => { const r = []; for (const x of recetas.values()) for (const d of dibujosDe(x)) { const f = await fetch(d).catch(() => 0); if (!f?.ok) r.push(d); } return r; });
    ok(!rotas.length, 'todos los dibujos están sin internet', rotas);
    ok(await q.evaluate(async () => { await document.fonts.ready; return document.fonts.check('700 20px Gabarito'); }), 'la letra también');
    ok(!errores.length, 'sin errores', errores);
    await ctx.close(); fs.rmSync(dir, { recursive: true });
  }
};
(async () => {
  const { s, url } = await servir(path.join(__dirname, '..')), nav = await chromium.launch();
  await Promise.all(Object.entries(pruebas).map(async ([n, f]) => { try { await f(nav, url); } catch (e) { ok(false, n, e.message.slice(0, 600)); } }));
  await nav.close(); s.close();
  console.log(mal ? `\n${mal} fallos` : '\nTodo bien'); process.exit(mal ? 1 : 0);
})();
