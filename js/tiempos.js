// Temporizadores. Se guarda la hora de fin, no los segundos: así siguen bien
// aunque el móvil se duerma o se recargue la página.
'use strict';

const guardado = {
  leer(clave, porDefecto) {
    try { return JSON.parse(localStorage.getItem('recetas:' + clave)) ?? porDefecto; } catch { return porDefecto; }
  },
  poner(clave, valor) {
    try { localStorage.setItem('recetas:' + clave, JSON.stringify(valor)); return true; } catch { return false; }
  }
};

const sonido = {
  ac: null, bucle: 0,
  // El navegador solo deja sonar después de un toque: se llama al pulsar "Empezar".
  preparar() {
    try {
      this.ac ??= new (window.AudioContext || window.webkitAudioContext)();
      if (this.ac.state !== 'running') this.ac.resume();
    } catch { /* sin sonido */ }
  },
  pitidos(cuantos, vibra) {
    try {
      // En iPhone, para que suene aunque esté puesto el interruptor de silencio.
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      const ac = this.ac;
      if (ac) for (let j = 0; j < cuantos; j++) {
        const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + j * .45;
        o.frequency.value = j % 2 ? 880 : 1175;
        g.gain.setValueAtTime(.4, t);
        g.gain.exponentialRampToValueAtTime(.001, t + .35);
        o.connect(g).connect(ac.destination);
        o.start(t); o.stop(t + .36);
      }
    } catch { /* sin sonido */ }
    try { navigator.vibrate?.(vibra); } catch { /* no vibra */ }
  },
  aviso() { this.pitidos(2, [200]); },
  // Se repite hasta que tocas la pantalla, un minuto como mucho.
  alarma() {
    this.callar();
    let veces = 0;
    const una = () => { this.pitidos(6, [400, 200, 400]); if (++veces >= 12) this.callar(); };
    this.bucle = setInterval(una, 5000);
    una();
  },
  callar() { clearInterval(this.bucle); this.bucle = 0; }
};

const tiempos = {
  recetas: new Map(),
  todo: {},
  alFin() {}, alMirar() {},

  cargar(recetas) {
    this.recetas = recetas;
    this.releer();
    for (const [id, e] of Object.entries(this.todo)) {
      const r = recetas.get(id);
      // Si la receta ha cambiado de versión, los pasos ya no son los mismos.
      if (r && e.version !== r.version) delete this.todo[id];
    }
    this.guardar();
  },
  releer() {
    const t = guardado.leer('marcha', {});
    this.todo = t && typeof t === 'object' && !Array.isArray(t) ? t : {};
  },
  guardar() { guardado.poner('marcha', this.todo); },

  de(id) { return this.todo[id] ??= { version: this.recetas.get(id).version, tanda: 1, pasos: {} }; },
  tanda(id) { return this.todo[id]?.tanda || 1; },
  empezada(id) { const t = this.todo[id]; return !!t && !t.terminada && Object.keys(t.pasos).length > 0; },
  // Al terminar se limpia todo menos lo que siga corriendo, para empezar de cero la próxima vez.
  terminar(id) {
    const t = this.de(id);
    for (const n of Object.keys(t.pasos)) if (!t.pasos[n].fin) delete t.pasos[n];
    t.tanda = 1; t.terminada = true;
    this.guardar();
  },
  paso(id, n) { return this.recetas.get(id)?.pasos[n - 1]; },
  estado(id, n) {
    const total = (this.paso(id, n)?.minutos || 0) * 60000;
    return { hecho: false, fin: 0, queda: total, total, acabo: 0, mirado: 0, ...this.todo[id]?.pasos[n] };
  },
  poner(id, n, cambios) { this.de(id).terminada = false; this.de(id).pasos[n] = { ...this.estado(id, n), ...cambios }; this.guardar(); },
  queda(e) { return e.fin ? Math.max(0, e.fin - Date.now()) : e.queda; },

  // Todos los que corren ahora mismo. Los de "reloj" (esperas largas) no llevan cuenta atrás.
  enMarcha() {
    const lista = [];
    for (const [id, r] of this.recetas) for (const [n, e] of Object.entries(this.todo[id]?.pasos || {}))
      if (e.fin && r.pasos[n - 1]) lista.push({ id, n: +n, e, reloj: !!r.pasos[n - 1].reloj });
    return lista.sort((a, b) => a.e.fin - b.e.fin);
  },
  corriendo(id) { return this.enMarcha().some(t => !t.reloj && (!id || t.id === id)); },

  empezar(id, n) {
    const p = this.paso(id, n), e = this.estado(id, n);
    // Un aparato solo puede hacer una cosa: si otro paso con el mismo aparato corre, se para.
    if (p.modo) for (const t of this.enMarcha())
      if (t.id === id && t.n !== n && this.paso(id, t.n).modo) this.pausar(id, t.n);
    const nuevo = e.hecho || this.queda(e) <= 0;
    const total = nuevo ? p.minutos * 60000 : e.total;
    this.poner(id, n, {
      hecho: false, acabo: 0, total, tanda: this.tanda(id),
      fin: Date.now() + (nuevo ? total : e.queda),
      ...(nuevo && { queda: total, mirado: 0, extra: false })
    });
  },
  pausar(id, n) { const e = this.estado(id, n); if (e.fin) this.poner(id, n, { queda: this.queda(e), fin: 0 }); },
  sumar(id, n) {
    const e = this.estado(id, n), ms = this.paso(id, n).mas * 60000;
    if (e.fin) this.poner(id, n, { fin: e.fin + ms, total: e.total + ms });
    else this.poner(id, n, { hecho: false, acabo: 0, total: ms, queda: ms, fin: Date.now() + ms, extra: true });
  },
  aCero(id, n) { if (this.todo[id]) { delete this.todo[id].pasos[n]; this.guardar(); } },
  marcar(id, n, hecho) {
    const p = this.paso(id, n);
    if (!hecho) return this.aCero(id, n);
    this.poner(id, n, { hecho: true, fin: 0, ...(p.minutos && { queda: 0, acabo: 0 }) });
  },
  recetaACero(id) { delete this.todo[id]; this.guardar(); },
  // Otra tanda: pone a cero desde el paso "desde". La espera de la tanda anterior puede seguir corriendo.
  otraTanda(id, { desde, hasta }) {
    const t = this.de(id);
    for (const n of Object.keys(t.pasos)) if (+n >= desde && !(+n > hasta && t.pasos[n].fin)) delete t.pasos[n];
    t.tanda = (t.tanda || 1) + 1;
    this.guardar();
  },
  siguiente(id, n) {
    const pasos = this.recetas.get(id).pasos;
    for (let k = n + 1; k <= pasos.length; k++) if (!this.estado(id, k).hecho) return k;
    return 0;
  },

  tic() {
    for (const { id, n, e, reloj } of this.enMarcha()) {
      const p = this.paso(id, n), falta = e.fin - Date.now();
      if (falta <= 0) {
        // La espera de una tanda anterior avisa, pero deja el paso libre para la tanda nueva.
        if (this.todo[id].terminada || (e.tanda || 1) < this.tanda(id)) this.aCero(id, n);
        else this.poner(id, n, { hecho: true, fin: 0, queda: 0, acabo: e.fin });
        this.alFin({ id, n, reloj, tarde: -falta > 5000 });
        continue;
      }
      const m = !e.extra && p.mira?.[e.mirado];
      if (m && e.total - falta >= m.min * 60000) {
        this.poner(id, n, { mirado: e.mirado + 1 });
        this.alMirar({ id, n, m });
      }
    }
  }
};
