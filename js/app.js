// Pantallas de la app: portada, receta, modo cocina (un paso por pantalla), final y ajustes.
'use strict';

const $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Texto de una receta: se puede poner **negrita**.
const txt = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const DONDE = { crispi: ['En tu Crispi', 'Crispi'], horno: ['En el horno', 'Horno'], sarten: ['En la sartén', 'Sartén'], olla: ['En la olla', 'Olla'], frio: ['Sin cocción', 'Sin cocción'] };
const ESTADO = { probada: 'Probada', 'por-probar': 'Por probar' };
const dibujo = d => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONO = {
  sol: dibujo('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>'),
  atras: dibujo('<path d="M15 4.5L7.5 12l7.5 7.5"/>'),
  ajustes: dibujo('<path d="M3 7h9M18 7h3M3 17h3M12 17h9"/><circle cx="15" cy="7" r="2.8"/><circle cx="9" cy="17" r="2.8"/>'),
  reloj: dibujo('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>'),
  gente: dibujo('<path d="M4 11h16a8 8 0 0 1-16 0ZM8 21h8M9 7q-1-2 0-4M14 7q-1-2 0-4"/>'),
  sitio: dibujo('<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M4 9h16M8 6.2h.01M12 6.2h.01"/>')
};
const recetas = new Map(), errores = [];
const esIphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let ruta = {}, filtro = 'todas', alarmas = [], ajustes = guardado.leer('ajustes', {});

/* ---------- Tiempo en texto ---------- */
const reloj = ms => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`; };
const hora = ts => {
  const d = new Date(ts), hm = d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  const dias = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
  return dias === 0 ? hm : dias === 1 ? `mañana, ${hm}` : dias === -1 ? `ayer, ${hm}` : `${d.toLocaleDateString('es', { day: 'numeric', month: 'long' })}, ${hm}`;
};
const duracion = min => min % 60 ? `${min} minutos` : min === 60 ? '1 hora' : `${min / 60} horas`;

/* ---------- Pantalla encendida ---------- */
const pantalla = {
  fija: false, cierre: null, fallo: false, pedida: false,
  async poner(si) {
    this.fija = si;
    try { sessionStorage.setItem('recetas:fija', si ? '1' : ''); } catch { /* da igual */ }
    if (!si) { this.fallo = false; const c = this.cierre; this.cierre = null; await c?.release().catch(() => {}); return this.pintar(); }
    if (this.cierre || document.hidden) return this.pintar();
    try {
      const c = await navigator.wakeLock.request('screen');
      if (!this.fija) { c.release(); return; }
      this.cierre = c; this.fallo = false;
      c.addEventListener('release', () => { if (this.cierre === c) this.cierre = null; this.pintar(); });
    } catch { this.fallo = true; }
    this.pintar();
  },
  pintar() {
    document.querySelectorAll('.pantalla').forEach(b => {
      const si = this.fija && !!this.cierre;
      b.setAttribute('aria-pressed', si);
      b.title = si ? 'La pantalla no se apaga' : 'Dejar la pantalla encendida';
    });
    const a = $('#aviso-pantalla');
    // En los pasos sin temporizador no hace falta avisar, salvo que lo hayas pedido tú.
    const importa = this.pedida || ruta.vista !== 'paso' || tiempos.paso(ruta.id, ruta.paso)?.minutos;
    if (a) a.hidden = !(this.fija && this.fallo && importa);
  }
};
const botonPantalla = `<button class="boton redondo pantalla" data-a="pantalla" aria-pressed="false" aria-label="Pantalla siempre encendida">${ICONO.sol}</button>`;
const avisoPantalla = '<p id="aviso-pantalla" class="mensaje" hidden>Este aparato no deja la pantalla siempre encendida. Si se apaga, puede no sonar.</p>';

/* ---------- Piezas ---------- */
const quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const imagen = (d, mueve) => d ? `<img src="dibujos/${esc(d)}${mueve && !quieto() ? '#mover' : ''}" alt="">` : '';
const cantidades = p => p.cantidades?.length ? `<ul class="cantidades" aria-label="Lo que necesitas">${p.cantidades.map(c => `<li>${txt(c)}</li>`).join('')}</ul>` : '';
const caja = (id, n, p) => !p.minutos ? '' : `<div class="t" data-r="${esc(id)}" data-n="${n}"><div class="nivel"></div>
  ${p.modo ? `<div class="modo">${esc(p.modo)}</div>` : ''}<output></output>
  <div class="botones"><button class="boton lleno" data-a="tiempo"></button>${p.mas ? `<button class="boton" data-a="mas">+${p.mas} min</button>` : ''}<button class="boton" data-a="cero">A cero</button>${esIphone && ajustes.reloj && !p.reloj ? '<a class="boton" data-a="reloj">Al Reloj</a>' : ''}</div>
  <p class="mensaje" aria-live="polite"></p></div>`;
const botonTanda = (id, p) => {
  if (!p.repetir) return '';
  const t = tiempos.tanda(id), fin = t >= (p.repetir.veces || 2);
  return `${fin ? `<p class="mensaje">Ya llevas ${t} tandas.</p>` : ''}<button class="boton ${fin ? '' : 'lleno'} separado" data-a="tanda">${fin ? 'Hacer otra tanda' : `Empezar la tanda ${t + 1}`}</button>`;
};

/* ---------- Portada ---------- */
function verPortada() {
  const usados = Object.keys(DONDE).filter(d => [...recetas.values()].some(r => r.donde === d));
  if (!usados.includes(filtro)) filtro = 'todas';
  const chip = (v, t) => `<button class="boton" data-a="filtro" data-v="${v}" aria-pressed="${filtro === v}">${t}</button>`;
  return `<header class="banda color cabeza"><div class="dentro"><div class="marca"><img src="iconos/logo.svg${quieto() ? '' : '#mover'}" alt=""><h1 tabindex="-1">Recetas</h1><a class="boton redondo" href="#/ajustes" aria-label="Ajustes y notas">${ICONO.ajustes}</a></div><div id="marcha"></div></div></header>
  <section class="banda"><div class="dentro">
  ${usados.length > 1 ? `<div class="filtros" role="group" aria-label="Dónde se hace">${chip('todas', 'Todas')}${usados.map(d => chip(d, DONDE[d][1])).join('')}</div>` : ''}
  <div class="lista">${[...recetas.values()].filter(r => filtro === 'todas' || r.donde === filtro).map(r =>
    `<a class="receta" href="#/${esc(r.id)}" data-color="${esc(r.color)}"><div><h2>${esc(r.titulo)}</h2><p>${esc(DONDE[r.donde]?.[0] || r.donde)}</p><p>${esc(r.tiempo)}</p><span class="etiqueta ${esc(r.estado)}">${esc(ESTADO[r.estado] || r.estado)}</span></div>${imagen(r.dibujo)}</a>`).join('')}
  ${errores.map(e => `<div class="error"><b>No se puede abrir «${esc(e.id)}»</b><p>${esc(e.que)}</p></div>`).join('')}</div></div></section>`;
}

/* ---------- Receta: qué es, qué necesitas y empezar ---------- */
const tengo = id => { const t = guardado.leer('tengo:' + id, []); return Array.isArray(t) ? t : []; };
const plegado = (titulo, dentro) => `<details><summary>${titulo}</summary><div class="plegado">${dentro}</div></details>`;
function verReceta(r) {
  const mios = tengo(r.id);
  let i = 0;
  const dato = (icono, t) => t ? `<li>${ICONO[icono]}<span>${esc(t)}</span></li>` : '';
  return `<div class="arriba"><a class="boton volver" href="#/">${ICONO.atras}Recetas</a><span class="etiqueta ${esc(r.estado)}">${esc(ESTADO[r.estado] || r.estado)}</span></div>
  <header class="color plato"><div class="dentro">${imagen(r.dibujo)}<h1 tabindex="-1">${esc(r.titulo)}</h1>
  <ul class="datos">${dato('sitio', DONDE[r.donde]?.[1] || r.donde)}${dato('reloj', r.tiempo)}${dato('gente', r.raciones)}</ul></div></header>
  <section class="banda"><div class="dentro"><h2>Ingredientes</h2>
  ${r.ingredientes.map(g => `${g.titulo ? `<h3>${esc(g.titulo)}</h3>` : ''}<ul class="ingredientes">${g.lista.map(([a, b]) => `<li><label><input type="checkbox" data-tengo="${i}" ${mios.includes(i++) ? 'checked' : ''}><span>${esc(a)}</span><b>${esc(b)}</b></label></li>`).join('')}</ul>`).join('')}
  ${(r.comprar || []).map(c => `<p class="consejo">${txt(c)}</p>`).join('')}</div></section>
  <section class="banda"><div class="dentro">
  ${plegado(`Ver los ${r.pasos.length} pasos`, r.fases.map(f => `<h3>${esc(f.titulo)}</h3><ol class="pasos">${f.pasos.map(p => { const si = tiempos.estado(r.id, p.n).hecho; return `<li><a href="#/${esc(r.id)}/${p.n}"><span class="numero ${si ? 'si' : ''}">${si ? '✓' : p.n}</span><span>${esc(p.titulo)}</span>${p.minutos ? `<b>${p.minutos >= 60 ? duracion(p.minutos) : p.minutos + ' min'}</b>` : ''}</a></li>`; }).join('')}</ol>`).join(''))}
  ${r.problemas?.length ? plegado('Si algo va mal', r.problemas.map(([a, b]) => `<h3>${esc(a)}</h3><p>${txt(b)}</p>`).join('')) : ''}
  ${plegado('Pruebas y notas', `${(r.cambios || []).map(c => `<h3>Versión ${esc(c.version)} · ${esc(ESTADO[c.estado] || c.estado)}</h3><p>${txt(c.texto)}</p>`).join('')}<div class="separado">${formNota(r)}</div><ul class="apuntes" id="apuntes">${listaNotas(r.id)}</ul>`)}
  </div></section>`;
}
const porDonde = id => tiempos.siguiente(id, 0) || recetas.get(id).pasos.length;

/* ---------- Modo cocina ---------- */
function verPaso(r, n) {
  const p = r.pasos[n - 1], t = tiempos.tanda(r.id);
  return `<div class="guia"><div class="arriba"><a class="boton volver" href="#/${esc(r.id)}">${ICONO.atras}Paso ${n} de ${r.pasos.length}</a>${botonPantalla}</div>
  <div class="avance" aria-hidden="true">${r.pasos.map(q => `<i data-avance="${q.n}"></i>`).join('')}</div>
  <div class="escena">${imagen(p.dibujo, true)}</div>
  <div class="guia-texto">${t > 1 ? `<p class="tanda">Tanda ${t}</p>` : ''}<h1 tabindex="-1">${esc(p.titulo)}</h1><p>${txt(p.texto)}</p>${cantidades(p)}${caja(r.id, n, p)}${botonTanda(r.id, p)}${avisoPantalla}</div></div>`;
}
function verFinal(r) {
  return `<div class="guia"><div class="arriba"><a class="boton volver" href="#/${esc(r.id)}">${ICONO.atras}La receta</a></div><div class="escena">${imagen(r.dibujo)}</div>
  <div class="guia-texto"><h1 tabindex="-1">¿Cómo salió?</h1>${formNota(r, true)}<ul class="apuntes" id="apuntes">${listaNotas(r.id)}</ul></div></div>`;
}

/* ---------- Notas ---------- */
const notas = () => { const n = guardado.leer('notas', {}); return n && typeof n === 'object' && !Array.isArray(n) ? n : {}; };
const formNota = (r, opciones) => `<form data-nota="${esc(r.id)}">${opciones ? `<div class="opciones" role="group" aria-label="Resultado">${['Muy bien', 'Regular', 'Mal'].map(o => `<button type="button" class="boton" data-a="opcion" aria-pressed="false">${o}</button>`).join('')}</div>` : ''}
  <label class="separado" for="nota">¿Qué cambiarías?</label><textarea id="nota" maxlength="2000">${esc(guardado.leer('borrador:' + r.id, ''))}</textarea>
  <div class="botones"><button class="boton lleno">Guardar nota</button><button type="button" class="boton" data-a="copiar">Copiar todo</button></div><p class="mensaje" id="nota-aviso" role="status"></p></form>`;
const listaNotas = id => (notas()[id] || []).map(n => `<li><b>${esc(new Date(n.fecha).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }))}</b><button class="boton" data-a="borrar-nota" data-id="${esc(n.id)}">Borrar</button><p>${esc(n.texto)}</p></li>`).join('');
const repasarNotas = id => { const l = $('#apuntes'); if (l) l.innerHTML = listaNotas(id); };
function textoReceta(r) {
  const cambios = (r.cambios || []).map(c => `- Versión ${c.version} (${ESTADO[c.estado] || c.estado}): ${c.texto}`);
  const mias = (notas()[r.id] || []).map(n => `- ${new Date(n.fecha).toLocaleDateString('es')}: ${n.texto}`);
  return [`Ayúdame a mejorar esta receta a partir de mis notas y dime qué cambiarías en la siguiente versión.`, ``, `${r.titulo}, versión ${r.version}. ${DONDE[r.donde]?.[0] || r.donde}. ${r.raciones}.`, ``,
    `Ingredientes`, ...r.ingredientes.flatMap(g => g.lista.map(([a, b]) => `- ${a}: ${b}`)), ``, `Pasos`,
    ...r.pasos.map(p => `${p.n}. ${p.titulo}. ${p.texto}${p.minutos ? ` [${p.modo ? p.modo + ', ' : ''}${duracion(p.minutos)}]` : ''}`),
    ...(cambios.length ? [``, `Pruebas anteriores`, ...cambios] : []), ``, `Mis notas`, ...(mias.length ? mias : ['- Aún no hay notas.'])].join('\n').replace(/\*\*/g, '');
}
async function copiar(texto, aviso) {
  try { await navigator.clipboard.writeText(texto); aviso.textContent = 'Copiado. Pégalo en un chat.'; }
  catch { const t = $('#nota'); t.value = texto; t.select(); aviso.textContent = 'No se pudo copiar solo. Te lo he dejado seleccionado en el cuadro.'; }
}
async function exportar() {
  const datos = JSON.stringify({ app: 'recetas', formato: 1, notas: notas() }, null, 2), d = new Date();
  const nombre = `notas-recetas-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
  const archivo = new File([datos], nombre, { type: 'application/json' });
  if (esIphone && navigator.canShare?.({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(archivo); a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function importar(archivo) {
  const aviso = $('#ajustes-aviso');
  try {
    const d = JSON.parse(await archivo.text());
    if (d?.app !== 'recetas' || !d.notas || typeof d.notas !== 'object') throw 0;
    const todas = notas();
    let nuevas = 0, repetidas = 0;
    for (const [id, lista] of Object.entries(d.notas)) {
      if (!/^[a-z0-9-]+$/.test(id) || !Array.isArray(lista)) continue;
      const mias = todas[id] ??= [];
      for (const n of lista) {
        if (typeof n?.texto !== 'string' || typeof n.id !== 'string' || !Number.isFinite(n.fecha)) continue;
        if (mias.some(m => m.id === n.id)) { repetidas++; continue; }
        mias.push({ id: n.id, fecha: n.fecha, texto: n.texto.slice(0, 2000) }); nuevas++;
      }
      mias.sort((a, b) => b.fecha - a.fecha);
    }
    aviso.textContent = !guardado.poner('notas', todas) ? 'No se pudieron guardar: el almacenamiento está lleno o bloqueado.'
      : `Notas añadidas: ${nuevas}.${repetidas ? ` Ya las tenías: ${repetidas}.` : ''}`;
  } catch { aviso.textContent = 'Ese archivo no es una copia de notas de esta app.'; }
}

/* ---------- Ajustes ---------- */
let instalar = null;
function verAjustes() {
  const suelta = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
  return `<div class="arriba"><a class="boton volver" href="#/">${ICONO.atras}Recetas</a></div><header class="banda color"><div class="dentro"><h1 tabindex="-1">Ajustes y notas</h1></div></header>
  <div class="ajustes"><section class="banda"><div class="dentro"><h2>El aviso</h2><p>Con el móvil bloqueado puede no sonar. Al cocinar, la app deja la pantalla encendida.</p><button class="boton lleno separado" data-a="probar">Probar el sonido</button></div></section>
  ${esIphone ? `<section class="banda"><div class="dentro"><h2>Alarma en el Reloj del iPhone</h2><p>El temporizador del Reloj suena aunque el iPhone esté bloqueado. Prepáralo una vez:</p>
  <ol><li>Abre la app Atajos y crea uno nuevo.</li><li>Añade la acción «Obtener números de la entrada», con «Entrada del atajo».</li><li>Debajo, añade «Iniciar temporizador». En la duración elige «Números» y deja minutos.</li><li>Llámalo exactamente <b>Recetas reloj</b>.</li></ol>
  <button class="boton separado" data-a="ajuste-reloj" aria-pressed="${!!ajustes.reloj}">${ajustes.reloj ? 'Quitar el botón «Al Reloj»' : 'Ya está: mostrar el botón «Al Reloj»'}</button></div></section>` : ''}
  ${suelta ? '' : `<section class="banda"><div class="dentro"><h2>Instalar la app</h2>${instalar ? '<button class="boton lleno" data-a="instalar">Instalar en este aparato</button>' : esIphone ? '<p>En Safari, pulsa Compartir y luego «Añadir a pantalla de inicio».</p>' : '<p>En Chrome o Edge, abre el menú y elige «Instalar» o «Añadir a pantalla de inicio».</p>'}</div></section>`}
  <section class="banda"><div class="dentro"><h2>Copia de mis notas</h2><p>Se guardan solo en este aparato. Expórtalas para llevarlas a otro.</p><div class="botones separado"><button class="boton" data-a="exportar">Exportar notas</button><button class="boton" data-a="importar">Importar notas</button></div><input type="file" id="archivo" accept=".json,application/json" hidden><p class="mensaje" id="ajustes-aviso" role="status"></p></div></section>
  <section class="banda"><div class="dentro nota"><p id="version"></p></div></section></div>`;
}

/* ---------- Dibujar lo que cambia ---------- */
const poner = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
function dibujar() {
  document.querySelectorAll('.t').forEach(c => {
    const id = c.dataset.r, n = +c.dataset.n, p = tiempos.paso(id, n), e = tiempos.estado(id, n), q = tiempos.queda(e);
    const o = c.querySelector('output'), b = c.querySelector('[data-a=tiempo]'), cero = c.querySelector('[data-a=cero]'), mas = c.querySelector('[data-a=mas]'), al = c.querySelector('[data-a=reloj]');
    const tocado = q < e.total;
    let texto, boton, msj = '';
    if (p.reloj) {
      texto = e.hecho ? 'Ya está' : e.fin ? `Lista: ${hora(e.fin)}` : duracion(p.minutos);
      boton = e.hecho ? 'Repetir' : 'Empezar a contar';
      if (!e.fin && !e.hecho) msj = `Si empiezas ahora, lista: ${hora(Date.now() + e.total)}.`;
    } else {
      texto = e.hecho ? 'Listo' : reloj(q);
      boton = e.hecho ? 'Repetir' : e.fin ? 'Pausar' : tocado ? 'Seguir' : 'Empezar';
      if (e.hecho && e.acabo) msj = `Acabó a las ${hora(e.acabo)}.`;
      else if (e.fin && e.mirado && !e.extra) msj = p.mira[e.mirado - 1].texto;
      else if (e.fin && !pantalla.cierre) msj = 'Deja la pantalla encendida: apagada, puede no sonar.';
    }
    poner(o, texto); poner(b, boton); poner(c.querySelector('.mensaje'), msj);
    o.classList.toggle('texto', e.hecho || !!p.reloj);
    b.classList.toggle('lleno', !e.fin && !e.hecho);
    b.hidden = !!p.reloj && !!e.fin;
    cero.hidden = e.hecho || (p.reloj ? !e.fin : !!e.fin || !tocado);
    if (mas) mas.hidden = !e.hecho && !e.fin;
    if (al) { al.hidden = e.hecho; al.href = `shortcuts://run-shortcut?name=${encodeURIComponent('Recetas reloj')}&input=text&text=${Math.max(1, Math.ceil(q / 60000))}`; }
    c.classList.toggle('hecho', e.hecho);
    c.style.setProperty('--lleno', p.reloj ? 1 : Math.min(1, q / e.total || 0));
  });
  document.querySelectorAll('[data-avance]').forEach(i => { i.className = +i.dataset.avance === ruta.paso ? 'aqui' : tiempos.estado(ruta.id, +i.dataset.avance).hecho ? 'ya' : ''; });
  // Un solo botón destacado: si el paso tiene temporizador por usar, manda el temporizador.
  const sig = $('#mandos [data-a=siguiente]');
  if (sig) { const e = tiempos.estado(ruta.id, ruta.paso); sig.classList.toggle('lleno', !tiempos.paso(ruta.id, ruta.paso).minutos || e.hecho || !!e.fin); }
  const marcha = tiempos.enMarcha();
  dibujarMarcha(marcha);
  dibujarBarra(marcha);
  dibujarNovedad();
}
// Cambia el HTML solo si la estructura es otra; la cuenta atrás se actualiza aparte.
const estructura = (e, html) => { if (e.dataset.html !== html) { e.dataset.html = html; e.innerHTML = html; } };
const contar = (e, lista) => e.querySelectorAll('output[data-i]').forEach(o => { const t = lista[+o.dataset.i]; poner(o, t.reloj ? `Lista: ${hora(t.e.fin)}` : reloj(tiempos.queda(t.e))); });
function dibujarMarcha(lista) {
  const m = $('#marcha');
  if (!m) return;
  estructura(m, lista.length ? `<div class="marcha separado">${lista.map((t, i) => { const r = recetas.get(t.id); return `<a href="#/${esc(t.id)}/${t.n}"><span><b>${esc(r.titulo)}</b><br>${esc(r.pasos[t.n - 1].titulo)}</span><output data-i="${i}" class="${t.reloj ? 'hora' : ''}"></output></a>`; }).join('')}</div>` : '');
  contar(m, lista);
}
function dibujarBarra(marcha) {
  const barra = $('#barra');
  const fuera = ruta.vista === 'portada' ? [] : marcha.filter(t => {
    if (t.reloj || alarmas.some(a => a.id === t.id && a.n === t.n)) return false;
    const c = document.querySelector(`.t[data-r="${CSS.escape(t.id)}"][data-n="${t.n}"]`)?.getBoundingClientRect();
    return !c || c.bottom < 90 || c.top > innerHeight - $('#pie').offsetHeight - 30;
  });
  estructura(barra, fuera.map((t, i) => `<div class="fila"><a href="#/${esc(t.id)}/${t.n}">${t.id === ruta.id ? `Paso ${t.n}` : esc(recetas.get(t.id).titulo)}: ${esc(recetas.get(t.id).pasos[t.n - 1].titulo)}</a><output data-i="${i}"></output></div>`).join('') +
    alarmas.map((a, i) => {
      const r = recetas.get(a.id), p = r.pasos[a.n - 1], s = tiempos.siguiente(a.id, a.n), otra = a.id !== ruta.id, ir = otra || ruta.vista !== 'paso';
      const que = a.texto ? `${otra ? r.titulo + '. ' : ''}${a.texto}` : `${a.reloj ? 'Ya está' : '¡Tiempo!'} ${otra ? r.titulo + '. ' : ''}${s ? `Ahora: ${r.pasos[s - 1].titulo}` : 'Has terminado'}`;
      return `<div class="fila alarma" role="alert"><p>${esc(que)}</p><div class="botones">${p.mas && !a.texto ? `<button class="boton" data-a="alarma-mas" data-i="${i}">+${p.mas} min</button>` : ''}${ir ? `<a class="boton" href="#/${esc(a.id)}/${s || a.n}" data-a="vale" data-i="${i}">Ir</a>` : ''}<button class="boton" data-a="vale" data-i="${i}">Vale</button></div></div>`;
    }).join(''));
  contar(barra, fuera);
}

/* ---------- Rutas ---------- */
function leerRuta() {
  const [id, paso] = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/');
  if (id === 'ajustes') return { vista: 'ajustes' };
  const r = recetas.get(id);
  if (!r) return { vista: 'portada' };
  if (paso === 'fin') return { vista: 'fin', id };
  const n = Math.floor(+paso);
  return n >= 1 && n <= r.pasos.length ? { vista: 'paso', id, paso: n } : { vista: 'receta', id };
}
// Pasa de una pantalla a otra con una animación corta, si el navegador sabe.
function pintar(opciones = {}) {
  const nueva = leerRuta(), otra = nueva.vista !== ruta.vista || nueva.id !== ruta.id || nueva.paso !== ruta.paso;
  if (!document.startViewTransition || quieto() || !ruta.vista || !otra || document.hidden) return cambiar(opciones);
  document.documentElement.dataset.sentido = nueva.vista === 'paso' && ruta.vista === 'paso' ? (nueva.paso > ruta.paso ? 'adelante' : 'atras') : 'otro';
  const platoDe = id => document.querySelector(`.receta[href="#/${CSS.escape(id || '')}"] img`);
  if (nueva.vista === 'receta') platoDe(nueva.id)?.classList.add('viaja');
  const vieja = ruta.id, t = document.startViewTransition(() => { cambiar(opciones); if (ruta.vista === 'portada') platoDe(vieja)?.classList.add('viaja'); });
  t.ready.catch(() => {}); t.finished.catch(() => {});
}
function cambiar({ foco = true } = {}) {
  const antes = ruta;
  ruta = leerRuta();
  const r = recetas.get(ruta.id), v = $('#vista');
  document.body.dataset.color = r?.color || '';
  document.title = r ? `${r.titulo} · Recetas` : 'Recetas';
  pantalla.pedida = false;
  v.innerHTML = { portada: verPortada, ajustes: verAjustes, receta: () => verReceta(r), paso: () => verPaso(r, ruta.paso), fin: () => verFinal(r) }[ruta.vista]();
  const m = $('#mandos');
  m.hidden = !['receta', 'paso', 'fin'].includes(ruta.vista);
  const atras = si => `<button class="boton redondo" data-a="anterior" aria-label="Paso anterior" ${si ? '' : 'disabled hidden'}>${ICONO.atras}</button>`;
  m.innerHTML = ruta.vista === 'paso' ? `${atras(ruta.paso > 1)}<button class="boton" data-a="siguiente">${ruta.paso === r.pasos.length ? 'Terminar' : 'Siguiente'}</button>`
    : ruta.vista === 'fin' ? '<a class="boton lleno" href="#/">Volver a recetas</a>'
    : ruta.vista === 'receta' ? tiempos.empezada(r.id) ? `<button class="boton" data-a="de-cero">De cero</button><a class="boton lleno" href="#/${esc(r.id)}/${porDonde(r.id)}">Seguir en el paso ${porDonde(r.id)}</a>` : `<a class="boton lleno" href="#/${esc(r.id)}/1">Empezar a cocinar</a>` : '';
  if (ruta.vista === 'paso' && (antes.vista !== 'paso' || antes.id !== ruta.id)) pantalla.poner(true);
  else if (ruta.vista === 'portada' && pantalla.fija && !tiempos.corriendo()) pantalla.poner(false);
  pantalla.pintar();
  dibujar();
  scrollTo(0, 0);
  // La barra de estado del móvil toma el color de la receta.
  const color = getComputedStyle($('.arriba,.color')).backgroundColor;
  document.querySelectorAll('meta[name=theme-color]').forEach(e => { e.content = color; });
  if (ruta.vista === 'ajustes') navigator.serviceWorker?.controller?.postMessage('version');
  if (foco) v.querySelector('h1')?.focus({ preventScroll: true });
}
const irA = h => { history.replaceState(null, '', h); pintar(); };

/* ---------- Avisos ---------- */
tiempos.alFin = ({ id, n, reloj: larga }) => {
  const otroCorre = tiempos.corriendo(id);
  if (!larga) sonido.alarma();
  alarmas = alarmas.filter(a => a.id !== id || !a.texto).concat({ id, n, reloj: larga });
  // Pasa solo al paso siguiente, pero no lo empieza. Si hay otro temporizador en marcha, no te mueve.
  const s = tiempos.siguiente(id, n);
  if (ruta.vista === 'paso' && ruta.id === id && ruta.paso === n && !larga && !otroCorre && s) irA(`#/${id}/${s}`);
  // En la receta, pone al día los pasos hechos y el botón, sin moverte de sitio.
  if (ruta.vista === 'receta' && ruta.id === id) {
    const y = scrollY, abiertos = [...document.querySelectorAll('details')].map(d => d.open);
    cambiar({ foco: false });
    document.querySelectorAll('details').forEach((d, i) => { d.open = abiertos[i]; });
    scrollTo(0, y);
  }
  dibujar();
};
tiempos.alMirar = ({ id, n, m }) => { sonido.aviso(); alarmas = alarmas.filter(a => !(a.id === id && a.texto)).concat({ id, n, texto: m.texto }); dibujar(); };

/* ---------- Toques ---------- */
const accion = {
  tiempo(b, id, n) {
    const e = tiempos.estado(id, n);
    if (e.fin) tiempos.pausar(id, n);
    else {
      sonido.preparar();
      alarmas = alarmas.filter(a => a.id !== id);
      tiempos.empezar(id, n);
      if (!tiempos.paso(id, n).reloj && !pantalla.fija) pantalla.poner(true);
    }
  },
  mas(b, id, n) { sonido.preparar(); alarmas = alarmas.filter(a => a.id !== id || a.n !== n); tiempos.sumar(id, n); },
  cero(b, id, n) { tiempos.aCero(id, n); },
  tanda() {
    const p = recetas.get(ruta.id).pasos.find(x => x.repetir);
    tiempos.otraTanda(ruta.id, p.repetir);
    alarmas = alarmas.filter(a => a.id !== ruta.id);
    irA(`#/${ruta.id}/${p.repetir.desde}`);
  },
  'de-cero'() {
    if (tiempos.corriendo(ruta.id) && !confirm('Hay un temporizador en marcha. ¿Empezar de cero?')) return;
    guardado.poner('tengo:' + ruta.id, []); tiempos.recetaACero(ruta.id); alarmas = alarmas.filter(a => a.id !== ruta.id); cambiar();
  },
  siguiente() {
    const { id, paso } = ruta, r = recetas.get(id), p = r.pasos[paso - 1];
    if (!p.minutos) tiempos.marcar(id, paso, true);
    if (paso < r.pasos.length) return irA(`#/${id}/${paso + 1}`);
    tiempos.terminar(id); guardado.poner('tengo:' + id, []);
    irA(`#/${id}/fin`);
  },
  anterior() { irA(`#/${ruta.id}/${Math.max(1, ruta.paso - 1)}`); },
  pantalla() { pantalla.pedida = true; pantalla.poner(!(pantalla.fija && pantalla.cierre)); },
  filtro(b) { filtro = b.dataset.v; const y = scrollY; pintar({ foco: false }); scrollTo(0, y); $(`[data-v=${filtro}]`)?.focus(); },
  vale(b) { alarmas.splice(+b.dataset.i, 1); },
  'alarma-mas'(b) { const [a] = alarmas.splice(+b.dataset.i, 1); sonido.preparar(); tiempos.sumar(a.id, a.n); if (ruta.id === a.id && ruta.vista === 'paso') irA(`#/${a.id}/${a.n}`); },
  opcion(b) { const si = b.getAttribute('aria-pressed') !== 'true'; b.parentElement.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b && si)); },
  copiar() { return copiar(textoReceta(recetas.get(ruta.id)), $('#nota-aviso')); },
  'borrar-nota'(b) {
    if (!confirm('¿Borrar esta nota?')) return;
    const t = notas(); t[ruta.id] = (t[ruta.id] || []).filter(n => n.id !== b.dataset.id); guardado.poner('notas', t); repasarNotas(ruta.id);
  },
  probar() { sonido.preparar(); setTimeout(() => sonido.pitidos(6, [400, 200, 400]), 150); },
  'ajuste-reloj'() { ajustes.reloj = !ajustes.reloj; guardado.poner('ajustes', ajustes); pintar({ foco: false }); },
  exportar, importar() { $('#archivo').click(); },
  async instalar() { const i = instalar; instalar = null; await i?.prompt(); pintar(); },
  actualizar() {
    if (tiempos.corriendo()) return;
    if (novedad?.postMessage) { recargar = true; novedad.postMessage('activar'); } else location.reload();
  }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const t = b.closest('.t');
  accion[b.dataset.a]?.(b, t?.dataset.r, t ? +t.dataset.n : undefined);
  dibujar();
});
// Cualquier toque calla la alarma. Y si se recargó la página, vuelve a preparar el sonido.
document.addEventListener('pointerdown', () => { sonido.callar(); }, true);
document.addEventListener('click', () => { if (tiempos.corriendo()) sonido.preparar(); }, true);
document.addEventListener('keydown', e => {
  sonido.callar();
  if (ruta.vista !== 'paso' || e.target.closest('textarea,input') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight') accion.siguiente();
  if (e.key === 'ArrowLeft' && ruta.paso > 1) accion.anterior();
});
document.addEventListener('input', e => { if (e.target.id === 'nota') guardado.poner('borrador:' + ruta.id, e.target.value); });
document.addEventListener('change', e => {
  if (e.target.dataset.tengo) guardado.poner('tengo:' + ruta.id, [...document.querySelectorAll('[data-tengo]:checked')].map(c => +c.dataset.tengo));
  if (e.target.id === 'archivo' && e.target.files[0]) { importar(e.target.files[0]); e.target.value = ''; } });
document.addEventListener('submit', e => {
  e.preventDefault();
  const id = e.target.dataset.nota, campo = $('#nota'), opcion = e.target.querySelector('[data-a=opcion][aria-pressed=true]');
  const texto = [opcion?.textContent, campo.value.trim()].filter(Boolean).join('. '), aviso = $('#nota-aviso');
  if (!texto) { aviso.textContent = 'Escribe algo antes de guardar.'; return; }
  const t = notas();
  (t[id] ??= []).unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), fecha: Date.now(), texto });
  if (!guardado.poner('notas', t)) { aviso.textContent = 'No se pudo guardar: el almacenamiento está lleno o bloqueado.'; return; }
  campo.value = ''; guardado.poner('borrador:' + id, '');
  opcion?.setAttribute('aria-pressed', false);
  aviso.textContent = 'Nota guardada en este aparato.';
  repasarNotas(id);
});

/* ---------- Versiones nuevas ---------- */
let novedad = null, recargar = false;
function dibujarNovedad() {
  const n = $('#novedad');
  n.hidden = !novedad;
  if (novedad) estructura(n, tiempos.corriendo() ? 'Hay una versión nueva. Podrás ponerla cuando acabe el temporizador.' : 'Hay una versión nueva <button class="boton" data-a="actualizar">Actualizar</button>');
}
async function prepararSinInternet() {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  sw.addEventListener('controllerchange', () => { if (recargar) location.reload(); });
  sw.addEventListener('message', ({ data }) => {
    if (data.recetasNuevas) { novedad ??= true; dibujarNovedad(); }
    if (data.version) poner($('#version'), `Versión ${data.version}. Guardada para usarse sin internet.`);
  });
  try {
    const reg = await sw.register('sw.js', { updateViaCache: 'none' });
    const mira = w => w?.addEventListener('statechange', () => { if (w.state === 'installed' && sw.controller) { novedad = w; dibujarNovedad(); } });
    if (reg.waiting && sw.controller) novedad = reg.waiting;
    mira(reg.installing);
    reg.addEventListener('updatefound', () => mira(reg.installing));
    let ultima = 0;
    const comprobar = async () => {
      if (Date.now() - ultima < 6e5) return;
      ultima = Date.now();
      (await sw.ready).active.postMessage('comprobar-recetas');
      reg.update().catch(() => {});
    };
    if (sw.controller) comprobar(); else ultima = Date.now();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) comprobar(); });
    dibujarNovedad();
  } catch { /* sin service worker la app funciona, pero necesita internet */ }
}

/* ---------- Arranque ---------- */
async function abrirReceta(id) {
  const resp = await fetch(`recetas/${id}.json`);
  if (!resp.ok) throw new Error(`Falta el archivo recetas/${id}.json`);
  let r;
  try { r = leerDatos(await resp.text()); } catch (e) { throw new Error(`El archivo recetas/${id}.json está mal escrito. Suele ser una coma o unas comillas. (${e.message})`); }
  if (r.id !== id) throw new Error(`Dentro del archivo, "id" tiene que ser "${id}".`);
  for (const campo of ['titulo', 'fases', 'ingredientes']) if (!r[campo]) throw new Error(`Falta "${campo}".`);
  let n = 0;
  r.pasos = r.fases.flatMap(f => f.pasos);
  r.pasos.forEach(p => { p.n = ++n; });
  return r;
}
(async () => {
  try {
    const resp = await fetch('recetas/indice.json');
    if (!resp.ok) throw new Error('No se encuentra la lista de recetas.');
    const ids = leerDatos(await resp.text());
    (await Promise.allSettled(ids.map(abrirReceta))).forEach((x, i) => {
      if (x.status === 'fulfilled') recetas.set(ids[i], x.value); else errores.push({ id: ids[i], que: x.reason.message });
    });
  } catch (e) { errores.push({ id: 'indice.json', que: e.message }); }
  tiempos.cargar(recetas);
  try { if (sessionStorage.getItem('recetas:fija')) pantalla.poner(true); } catch { /* da igual */ }
  new ResizeObserver(() => document.documentElement.style.setProperty('--pie', $('#pie').offsetHeight + 'px')).observe($('#pie'));
  pintar();
  addEventListener('hashchange', () => pintar());
  addEventListener('storage', e => { if (e.key === 'recetas:marcha') { tiempos.releer(); dibujar(); } });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (ruta.vista === 'ajustes') pintar(); });
  const tic = () => { tiempos.tic(); if (tiempos.enMarcha().length || alarmas.length) dibujar(); };
  tic();
  setInterval(tic, 250);
  addEventListener('scroll', () => { if (tiempos.corriendo()) dibujarBarra(tiempos.enMarcha()); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { tic(); if (pantalla.fija) pantalla.poner(true); } });
  prepararSinInternet();
})();
