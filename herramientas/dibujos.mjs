// Crea los dibujos animados de los pasos (dibujos/*.svg) a partir de piezas comunes.
// Uso: node herramientas/dibujos.mjs
// Un dibujo hecho a mano también vale: basta con dejarlo en dibujos/ con otro nombre.
// Todos miden 300 x 160. Se mueven solo si se abren como "dibujo.svg#mover"; si no, quedan quietos.
import { writeFileSync } from 'node:fs';

const L = '#8f5a1f', D = '#fbe3ae', R = '#efbd68', T = '#d98a35', C = '#4a2212', A = '#c92f16', O = '#3a1a0d';
const trazo = `stroke="${L}" stroke-width="2"`, osc = `stroke="${O}" stroke-width="3"`;
const linea = `fill="none" stroke-linecap="round" stroke-linejoin="round"`;
const rect = (x, y, w, h, r, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${extra}/>`;
const elip = (x, y, a, b, extra) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" ${extra}/>`;
const via = (d, extra) => `<path d="${d}" ${extra}/>`;
const g = (clase, dentro, tr = '') => `<g${clase ? ` class="${clase}"` : ''}${tr ? ` transform="${tr}"` : ''}>${dentro}</g>`;
const en = (x, y, dentro, clase = '') => g('', clase ? g(clase, dentro) : dentro, `translate(${x} ${y})`);
const flecha = (d, clase = '') => via(d, `${linea} stroke="${A}" stroke-width="5"${clase ? ` class="${clase}"` : ''}`);
// Animación: nombre de la clase, segundos, fotogramas y punto de giro.
const an = (n, s, f, o = '0 0', ritmo = 'ease-in-out') => `@keyframes ${n}{${f}}.${n}{animation:${n} ${s}s ${ritmo} infinite;transform-origin:${o}}`;
const BASE = 'svg:not(:target) *{animation:none!important}@media(prefers-reduced-motion:reduce){*{animation:none!important}}';
let cuantos = 0;
const guarda = (n, dentro, css = '') => {
  writeFileSync(new URL(`../dibujos/${n}.svg`, import.meta.url),
    `<svg xmlns="http://www.w3.org/2000/svg" id="mover" viewBox="0 0 300 160"><style>${css}${BASE}</style>${dentro}</svg>\n`);
  cuantos++;
};

/* ---------- Piezas ---------- */
const VAPOR = an('vap', 2.6, '0%{opacity:0;transform:translateY(8px)}40%{opacity:1}100%{opacity:0;transform:translateY(-10px)}');
const vapor = (x, y) => en(x, y, [0, 24, 48].map(d => via(`M${d} 24q-8-7 0-14t0-14`, `${linea} stroke="#fff" stroke-width="5"`)).join(''), 'vap');
const CALOR = an('cal', 1.6, '0%,100%{opacity:.35}50%{opacity:1}');
const calor = (x, y, n = 3) => en(x, y, Array.from({ length: n }, (_, i) => flecha(`M${i * 34} 0q-6 5 0 10t0 10`)).join(''), 'cal');
// Freidora: cristal visto de frente, con el aparato encima.
const crispi = (dentro, { rejilla = 1, tapa = 1, x = 70, w = 160 } = {}) =>
  via(`M${x} 46h${w}l-10 86q-2 14-16 14H${x + 26}q-14 0-16-14Z`, `fill="#fff" fill-opacity=".55" ${osc}`) +
  (rejilla ? via(`M${x + 16} 122H${x + w - 16}`, `${linea} stroke="${O}" stroke-width="4" stroke-dasharray="12 7"`) : '') + dentro +
  (tapa ? rect(x - 6, 12, w + 12, 32, 12, `fill="${O}"`) + rect(x + w / 2 - 16, 22, 32, 11, 5, 'fill="#ffc53d"') : '');
const horno = (dentro, { puerta = 0, luz = 1 } = {}) =>
  rect(62, 8, 176, 144, 10, `fill="#fff" ${osc}`) +
  [86, 110, 190, 214].map(x => elip(x, 23, 6, 6, `fill="${O}"`)).join('') +
  rect(78, 40, 144, 98, 6, `fill="${luz ? '#ffd98a' : '#cbb8a6'}" ${osc}`) + dentro +
  (puerta ? via('M78 138L66 152H234L222 138Z', `fill="#fff" ${osc}`) : rect(100, 33, 100, 5, 2, `fill="${O}"`));
const molde = (dentro, x = 90, y = 70, w = 120, h = 56) =>
  dentro + via(`M${x} ${y}V${y + h}H${x + w}V${y}`, `${linea} stroke="${O}" stroke-width="5"`);
const bol = dentro => via('M70 62H230Q226 144 150 144T70 62Z', `fill="#fff" ${osc}`) + dentro;
const masa = color => via('M80 88H220Q206 134 150 134T80 88Z', `fill="${color}"`);
const brocha = `${rect(-5, -52, 10, 34, 4, `fill="${A}"`)}${rect(-10, -20, 20, 8, 2, `fill="${O}"`)}${via('M-10-12H10L8 6Q0 10-8 6Z', `fill="#ffe9b0" ${trazo}`)}`;
const varillas = `${rect(-5, -58, 10, 34, 4, `fill="${O}"`)}${via('M0-24Q-20 0 0 16Q20 0 0-24M0-24V16', `${linea} stroke="${O}" stroke-width="3"`)}`;
const cuchara = `${rect(-4, -62, 8, 50, 4, `fill="${L}"`)}${elip(0, -4, 12, 15, `fill="${L}"`)}`;
const manzana = (x, y, s = 1, color = '#a9cc3c') => g('', via('M0-14Q-22-26-26-2Q-26 26-6 26Q0 23 6 26Q26 26 26-2Q22-26 0-14Z', `fill="${color}" stroke="#5f7a17" stroke-width="2"`) +
  via('M0-14Q0-24 7-28', `${linea} stroke="${O}" stroke-width="4"`) + via('M5-20Q16-30 23-20Q13-14 5-20Z', 'fill="#5f7a17"'), `translate(${x} ${y}) scale(${s})`);
const limon = (x, y, s = 1) => g('', elip(0, 0, 24, 24, 'fill="#f7d31e" stroke="#a8860a" stroke-width="2"') + elip(0, 0, 18, 18, 'fill="#fff6b8"') +
  via('M0-16V16M-14-8L14 8M-14 8L14-8', `${linea} stroke="#f0c800" stroke-width="3"`), `translate(${x} ${y}) scale(${s})`);
const huevo = (x, y, s = 1) => g('', via('M0-20Q16-8 16 6Q16 20 0 20T-16 6Q-16-8 0-20Z', `fill="#f3c9a0" ${trazo}`), `translate(${x} ${y}) scale(${s})`);
const napo = (color, letra) => rect(-58, -26, 116, 52, 24, `fill="${color}" ${trazo}`) +
  via('M-30-20Q-38 0-26 20M26-20Q18 0 30 20', `${linea} stroke="${L}" stroke-width="3"`) +
  (letra ? `<text y="10" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="28" fill="${O}">${letra}</text>` : '');
// Napolitana vista de lado, para meterla en la freidora.
const lado = (x, y, color, w = 40) => rect(x, y, w, 20, 10, `fill="${color}" ${trazo}`) + rect(x + w / 2 - 9, y + 7, 7, 6, 2, `fill="${C}"`) + rect(x + w / 2 + 3, y + 7, 7, 6, 2, `fill="${C}"`);
const dados = (color, y = 96, filas = 3, x0 = 92, x1 = 208) => {
  let s = '';
  for (let f = 0; f < filas; f++) for (let x = x0 + (f % 2) * 8; x <= x1 - 14; x += 17)
    s += rect(x, y + f * 15, 13, 13, 3, `fill="${color}" stroke="#a8860a" stroke-width="1.5" transform="rotate(${(x * 7 + f * 31) % 24 - 12} ${x + 6} ${y + f * 15 + 6})"`);
  return s;
};
const migas = (color, y, x0 = 92, x1 = 208, filas = 2) => {
  let s = '';
  for (let f = 0; f < filas; f++) for (let x = x0 + (f % 2) * 6; x <= x1; x += 12)
    s += elip(x, y + f * 9 + (x * 5 % 4), 6 + x % 3, 5 + x % 2, `fill="${color}" stroke="${L}" stroke-width="1.5"`);
  return s;
};
const tarta = (y, color = '#ffe28a', clase = '') => rect(94, y + 30, 112, 16, 2, `fill="${T}"`) +
  g(clase, via(`M94 ${y + 32}V${y + 6}Q150 ${y - 4} 206 ${y + 6}V${y + 32}Z`, `fill="${color}"`));
const nevera = dentro => rect(92, 6, 116, 148, 12, `fill="#fff" ${osc}`) + via('M92 48H208', `stroke="${O}" stroke-width="3"`) +
  via('M106 20V36M106 60V92', `${linea} stroke="${O}" stroke-width="6"`) + dentro;
const FRIO = an('frio', 2.4, '0%,100%{opacity:.4;transform:rotate(0)}50%{opacity:1;transform:rotate(40deg)}');
const copo = (x, y) => en(x, y, via('M-10 0H10M-5-9L5 9M-5 9L5-9', `${linea} stroke="#8fb9b4" stroke-width="4"`), 'frio');
const reloj = (x, y) => en(x, y, elip(0, 0, 26, 26, `fill="#fff" ${osc}`) + via('M0 0V-9', `${linea} stroke="${O}" stroke-width="4"`) +
  g('giro', via('M0 0V-18', `${linea} stroke="${A}" stroke-width="4"`)));
const GIRO = an('giro', 4, 'to{transform:rotate(360deg)}', '0 0', 'linear');
const PINTA = (de, a) => an('pin', 3, `0%,100%{transform:translateX(${de}px)}50%{transform:translateX(${a}px)}`);

/* ---------- Napolitanas ---------- */
{
  const p = (c, f) => rect(50 + c * 67, 22 + f * 58, 66, 58, 0, `fill="${D}" ${trazo}`);
  const css = [0, 1, 2].flatMap(c => [0, 1].map(f => an(`p${c}${f}`, 5, `0%,45%{transform:none}65%,90%{transform:translate(${(c - 1) * 14}px,${f ? 7 : -7}px)}100%{transform:none}`))).join('') +
    an('v', 5, '0%,5%{transform:scaleY(0)}30%,55%{transform:scaleY(1);opacity:1}65%,100%{opacity:0;transform:scaleY(1)}', '0 12px') +
    an('h', 5, '0%,25%{transform:scaleX(0)}42%,55%{transform:scaleX(1);opacity:1}65%,100%{opacity:0;transform:scaleX(1)}', '40px 0');
  const corte = `stroke="${A}" stroke-width="4" stroke-dasharray="9 7"`;
  guarda('napolitanas-cortar', [0, 1, 2].map(c => [0, 1].map(f => g(`p${c}${f}`, p(c, f))).join('')).join('') +
    g('v', via('M117 12V148M184 12V148', corte)) + g('h', via('M40 80H261', corte)), css);
}
guarda('napolitanas-chocolate',
  g('a', rect(96, 30, 108, 48, 8, `fill="${C}"`) + rect(106, 38, 88, 32, 5, 'fill="#6b3820"')) +
  g('b', rect(96, 82, 108, 48, 8, `fill="${C}"`) + rect(106, 90, 88, 32, 5, 'fill="#6b3820"')) +
  via('M82 80H218', `class="c" stroke="${A}" stroke-width="4" stroke-dasharray="9 7"`),
  an('a', 4, '0%,35%{transform:translateY(2px)}60%,90%{transform:translateY(-10px)}100%{transform:translateY(2px)}') +
  an('b', 4, '0%,35%{transform:translateY(-2px)}60%,90%{transform:translateY(10px)}100%{transform:translateY(-2px)}') +
  an('c', 4, '0%{opacity:0}20%,40%{opacity:1}60%,100%{opacity:0}'));
guarda('napolitanas-primera',
  rect(110, 24, 134, 116, 0, `fill="${D}" ${trazo}`) +
  g('sol', rect(110, 24, 48, 116, 0, `fill="${D}" ${trazo}`), '') +
  g('tira', rect(82, 38, 18, 88, 4, `fill="${C}"`)) + g('fle', flecha('M76 16Q104-2 134 14M124 5L134 14L121 19')),
  an('sol', 5, '0%,40%{transform:scaleX(-1)}70%,92%{transform:scaleX(1);fill:#efbd68}100%{transform:scaleX(-1)}', '110px 0') +
  an('tira', 5, '0%{opacity:0;transform:translateY(-30px)}15%,48%{opacity:1;transform:none}56%,100%{opacity:0}') +
  an('fle', 5, '0%,25%{opacity:0}38%,60%{opacity:1}72%,100%{opacity:0}') + 'svg .sol{transform-origin:110px 0;transform:scaleX(-1)}');
guarda('napolitanas-segunda',
  g('hoja', rect(100, 24, 150, 116, 0, `fill="${D}" ${trazo}`)) + g('tira', rect(116, 38, 18, 88, 4, `fill="${C}"`)) +
  g('rollo', rect(62, 24, 46, 116, 14, `fill="${R}" ${trazo}`) + via('M78 36V128M92 36V128', `${linea} stroke="${L}" stroke-width="2"`)) +
  g('fle', flecha('M160 82H208M196 70L208 82L196 94')),
  an('hoja', 5, '0%,35%{transform:scaleX(1)}75%,92%{transform:scaleX(.12)}100%{transform:scaleX(1)}', '250px 0') +
  an('rollo', 5, '0%,35%{transform:none}75%,92%{transform:translateX(138px)}100%{transform:none}') +
  an('tira', 5, '0%{opacity:0;transform:translateY(-30px)}18%,40%{opacity:1;transform:none}48%,100%{opacity:0}') +
  an('fle', 5, '0%,18%{opacity:0}28%,45%{opacity:1}55%,100%{opacity:0}'));
guarda('napolitanas-aplastar',
  via('M36 134H264', `${linea} stroke="${O}" stroke-width="4"`) +
  g('rollo', rect(88, 72, 124, 60, 30, `fill="${R}" ${trazo}`) + rect(118, 95, 22, 15, 4, `fill="${C}"`) + rect(160, 95, 22, 15, 4, `fill="${C}"`)) +
  g('mano', rect(92, 46, 116, 18, 9, `fill="#f3c9a0" ${trazo}`) + rect(134, 8, 34, 42, 8, `fill="#f3c9a0" ${trazo}`)) +
  flecha('M56 60V104M44 92L56 104L68 92') + flecha('M244 60V104M232 92L244 104L256 92'),
  an('rollo', 3, '0%,25%{transform:scale(1)}55%,80%{transform:scale(1.18,.62)}100%{transform:scale(1)}', '150px 132px') +
  an('mano', 3, '0%,25%{transform:none}55%,80%{transform:translateY(23px)}100%{transform:none}'));
guarda('napolitanas-nevera', nevera(g('entra', [0, 1, 2].map(i => rect(126, 60 + i * 29, 66, 21, 10, `fill="${D}" ${trazo}`)).join(''))) + copo(56, 50) + copo(246, 90) + copo(60, 118),
  FRIO + an('entra', 5, '0%{opacity:0;transform:translateX(60px)}25%,90%{opacity:1;transform:none}100%{opacity:0}'));
guarda('crispi-engrasar', crispi(en(150, 112, brocha, 'pin'), { tapa: 0 }) + rect(80, 116, 0, 0, 0, ''), PINTA(-46, 46));
guarda('napolitanas-meter', crispi(g('x1', lado(92, 98, D, 36)) + g('x2', lado(132, 98, D, 36)) + g('x3', lado(172, 98, D, 36)) + calor(116, 56)),
  CALOR + [1, 2, 3].map(i => an('x' + i, 6, `0%,${i * 8}%{opacity:0;transform:translateY(-34px)}${i * 8 + 10}%,94%{opacity:1;transform:none}100%{opacity:0}`)).join(''));
{
  // Cinco giros: el tono se va dorando.
  const tonos = [D, '#f7d28e', '#f2c274', '#eab05a', '#e29e47', T];
  [['B', 1], ['A', 1], ['B', 1], ['A', 0], ['B', 0]].forEach(([l, pinta], i) => {
    const antes = l === 'A' ? 'B' : 'A';
    guarda(`napolitanas-girar-${i + 1}`,
      g('', g('uno', napo(tonos[i], antes)) + g('dos', napo(tonos[i + 1], l)), 'translate(150 102) scale(1.3)') +
      flecha('M76 46Q150 0 224 46M222 26L224 46L204 45', 'fle') + (pinta ? en(150, 82, brocha, 'pin') : ''),
      an('uno', 5, '0%,12%{transform:none;opacity:1}28%{transform:translateY(-22px) scaleY(0);opacity:1}29%,100%{transform:scaleY(0);opacity:0}') +
      an('dos', 5, '0%,28%{transform:translateY(-22px) scaleY(0)}44%,96%{transform:none;opacity:1}100%{opacity:0}') +
      an('fle', 5, '0%,40%{opacity:1}52%,100%{opacity:.25}') +
      (pinta ? an('pin', 5, '0%,46%{opacity:0;transform:translateX(-44px)}54%{opacity:1;transform:translateX(-44px)}70%{transform:translateX(44px)}86%{opacity:1;transform:translateX(-30px)}94%,100%{opacity:0;transform:translateX(-30px)}') : '') +
      'svg .uno{opacity:0}svg .pin{transform:translateX(-44px)}');
  });
}
guarda('napolitanas-esperar', elip(150, 132, 112, 14, `fill="#fff" ${osc}`) + [68, 118, 168].map(x => en(x + 32, 108, g('', napo(T), 'scale(.56)'))).join('') +
  en(150, 86, g('', napo(T), 'scale(.56)')) + vapor(126, 36), VAPOR);
guarda('napolitanas-tanda', elip(62, 138, 50, 9, `fill="#fff" ${osc}`) + [24, 64].map(x => lado(x, 116, T, 34)).join('') + lado(44, 95, T, 34) +
  crispi([[142, 'x1'], [178, 'x2'], [214, 'x3']].map(([x, c]) => g(c, lado(x, 100, D, 32))).join('') + calor(160, 56), { x: 124, w: 140 }),
  CALOR + [1, 2, 3].map(i => an('x' + i, 6, `0%,${i * 8}%{opacity:0;transform:translateY(-30px)}${i * 8 + 10}%,94%{opacity:1;transform:none}100%{opacity:0}`)).join(''));

/* ---------- Tarta de queso ---------- */
guarda('tarta-sacar', nevera('') + g('sale', rect(118, 74, 66, 38, 6, `fill="#fff6d8" ${trazo}`) + rect(112, 66, 78, 12, 5, `fill="${A}"`)) +
  g('sale2', huevo(236, 116) + huevo(264, 122)) + g('sale3', via('M28 146V88L40 70H60L72 88V146Z', `fill="#fff" ${osc}`) + rect(28, 100, 44, 22, 0, 'fill="#ffe24d"')) + copo(150, 28),
  FRIO + an('sale', 5, '0%,10%{transform:none}40%,90%{transform:translateY(34px)}100%{transform:none}') +
  an('sale2', 5, '0%,20%{opacity:0;transform:translateX(-50px)}50%,92%{opacity:1;transform:none}100%{opacity:0}') + an('sale3', 5, '0%,30%{opacity:0;transform:translateX(50px)}60%,92%{opacity:1;transform:none}100%{opacity:0}'));
guarda('tarta-molde', molde(rect(92, 118, 116, 8, 2, 'fill="#ffe9b0"')) + en(150, 112, brocha, 'pin'), PINTA(-44, 44));
guarda('horno-encender', horno(calor(116, 46, 3) + g('', calor(116, 108, 3)) + via('M80 90H220', `stroke="${O}" stroke-width="3"`)) +
  en(110, 23, elip(0, 0, 9, 9, `fill="${A}"`) + via('M0 0V-7', `${linea} stroke="#fff" stroke-width="3"`), 'gira'),
  CALOR + an('gira', 3, '0%,15%{transform:rotate(-90deg)}60%,100%{transform:rotate(90deg)}'));
guarda('tarta-base', molde(migas(T, 111, 100, 202, 2)) + g('vaso', rect(118, 40, 64, 62, 6, `fill="#fff" fill-opacity=".75" ${osc}`)) + flecha('M56 52V94M44 82L56 94L68 82') + flecha('M244 52V94M232 82L244 94L256 82'),
  an('vaso', 2.4, '0%,100%{transform:translateY(-16px)}50%{transform:translateY(5px)}'));
guarda('tarta-hornear-base', horno(molde(rect(112, 100, 76, 9, 2, `fill="${T}"`), 110, 72, 80, 38) + via('M80 114H220', `stroke="${O}" stroke-width="3"`) + calor(116, 46) + calor(116, 117)), CALOR);
guarda('tarta-templar', molde(rect(93, 112, 114, 12, 2, `fill="${T}"`)) + g('papel', via('M118 100L176 94L184 110L124 110Z', `fill="#fff" ${trazo}`)) + vapor(126, 44),
  VAPOR + an('papel', 3, '0%,100%{transform:translate(-14px,0)}50%{transform:translate(16px,0)}'));
guarda('tarta-batir', bol(masa('#fff1c4')) + en(150, 0, rect(-46, 6, 92, 34, 14, `fill="${A}"`) + rect(40, 14, 44, 14, 7, `fill="${O}"`) +
  [-18, 18].map(x => en(x, 40, g('gir', via('M0 0V50M0 50Q-15 66 0 82Q15 66 0 50', `${linea} stroke="${O}" stroke-width="4"`)))).join(''), 'mez'),
  an('gir', .5, '0%,100%{transform:scaleX(1)}50%{transform:scaleX(.45)}') + an('mez', 3, '0%,100%{transform:translateX(-14px)}50%{transform:translateX(14px)}'));
guarda('tarta-huevos', bol(masa('#fff1c4') + g('yema', elip(128, 96, 17, 8, 'fill="#ffb92e"'))) + en(128, 42, via('M-18 0Q-16-22 0-22L4-12L-3-5L3 2Z', `fill="#f3c9a0" ${trazo}`) + via('M22-2Q18-24 6-23L9-12L3-5L10 3Z', `fill="#f3c9a0" ${trazo}`)) + en(196, 98, varillas, 'mez'),
  an('yema', 3, '0%{transform:translateY(-44px);opacity:0}15%{opacity:1}40%,80%{transform:none;opacity:1}100%{opacity:0}') + an('mez', 1.2, '0%,100%{transform:translateX(-12px)}50%{transform:translateX(12px)}'));
guarda('tarta-resto', bol(masa('#fff1c4')) + limon(44, 60) + g('cae', [118, 130, 142].map((x, i) => elip(x, 54 + i * 9, 3, 6, 'fill="#f7d31e"')).join('')) + en(184, 98, varillas, 'mez') +
  via('M252 24V50L240 66V120H276V66L264 50V24Z', `fill="#fff" ${osc}`) + rect(240, 80, 36, 18, 0, 'fill="#ffe24d"'),
  an('cae', 2, '0%{transform:translateY(-30px);opacity:0}30%{opacity:1}100%{transform:translateY(26px);opacity:0}') + an('mez', 1.4, '0%,100%{transform:translateX(-14px)}50%{transform:translateX(14px)}'));
guarda('tarta-echar', g('golpe', molde(rect(93, 112, 114, 12, 2, `fill="${T}"`) + g('sube', rect(93, 82, 114, 30, 0, 'fill="#fff1c4"')) + g('bur', [116, 146, 180].map((x, i) => elip(x, 100 - i * 5, 5, 5, `fill="#fff" ${trazo}`)).join('')))) +
  g('jarra', via('M196 10H254L246 52H212L190 22Z', `fill="#fff" ${osc}`) + via('M192 24Q178 44 176 84', `${linea} stroke="#fff1c4" stroke-width="9"`)) + via('M60 136H240', `${linea} stroke="${O}" stroke-width="4"`),
  an('sube', 6, '0%{transform:scaleY(0)}45%,94%{transform:scaleY(1)}100%{transform:scaleY(0)}', '0 112px') + an('jarra', 6, '0%,45%{opacity:1}54%,100%{opacity:0}') +
  an('golpe', 6, '0%,60%{transform:none}64%{transform:translateY(-10px)}67%{transform:none}72%{transform:translateY(-10px)}75%{transform:none}80%{transform:translateY(-10px)}83%,100%{transform:none}') +
  an('bur', 6, '0%,62%{opacity:0}68%{opacity:1;transform:none}92%,100%{opacity:0;transform:translateY(-24px)}'));
{
  const TIEMBLA = an('tiem', 1.4, '0%,100%{transform:skewX(-4deg)}50%{transform:skewX(4deg)}', '150px 100px');
  const peque = `<g transform="translate(45 26) scale(.7)">${molde(tarta(76, '#ffd76a', 'tiem'))}</g>`;
  guarda('tarta-hornear', horno(peque + via('M80 116H220', `stroke="${O}" stroke-width="3"`) + calor(116, 44) + calor(116, 118)), CALOR + TIEMBLA);
  guarda('tarta-puerta', horno(peque + via('M80 116H220', `stroke="${O}" stroke-width="3"`), { puerta: 1, luz: 0 }) + vapor(244, 92) + reloj(32, 50), VAPOR + GIRO);
}
guarda('tarta-fuera', molde(tarta(76, '#ffd76a')) + vapor(126, 34) + reloj(250, 60), VAPOR + GIRO);
guarda('tarta-nevera', nevera(g('entra', `<g transform="translate(66 38) scale(.56)">${molde(tarta(76, '#ffd76a'))}</g>`) + via('M120 112H196', `stroke="${O}" stroke-width="3"`)) + copo(56, 40) + copo(56, 112) + reloj(250, 80),
  FRIO + GIRO + an('entra', 6, '0%{opacity:0;transform:translateX(50px)}20%,92%{opacity:1;transform:none}100%{opacity:0}'));

/* ---------- Crumble ---------- */
const cristal = (dentro, tapa = 0) => crispi(dentro, { rejilla: 0, tapa });
guarda('crumble-untar', cristal(en(150, 128, brocha, 'pin') + via('M92 142H208', `${linea} stroke="#ffe24d" stroke-width="5"`)), PINTA(-44, 44));
guarda('crumble-cortar', manzana(66, 78, 1.5) + flecha('M116 80H146M136 70L146 80L136 90') + g('salta', dados('#fff3c0', 58, 3, 166, 262)),
  an('salta', 3, '0%{opacity:0;transform:translateX(-24px)}30%,90%{opacity:1;transform:none}100%{opacity:0}'));
guarda('crumble-mezclar', cristal(g('rev', dados('#fff0b0', 98, 3))) + en(184, 104, cuchara, 'mez') + limon(38, 44, .9) + g('cae', [104, 118, 132, 146].map((x, i) => elip(x, 54 + i % 2 * 9, 3, 3, `fill="${T}"`)).join('')),
  an('mez', 1.6, '0%,100%{transform:translateX(-46px) rotate(-10deg)}50%{transform:translateX(6px) rotate(10deg)}') + an('rev', 1.6, '0%,100%{transform:translateX(-3px)}50%{transform:translateX(3px)}') +
  an('cae', 2, '0%{transform:translateY(-20px);opacity:0}30%{opacity:1}100%{transform:translateY(34px);opacity:0}'));
guarda('crumble-hornear', cristal(dados('#fff0b0', 98, 3) + calor(116, 58), 1), CALOR);
guarda('crumble-remover', cristal(g('rev', dados('#ffe08a', 98, 3))) + en(170, 104, cuchara, 'mez') + vapor(92, 40),
  VAPOR + an('mez', 1.6, '0%,100%{transform:translateX(-40px) rotate(-10deg)}50%{transform:translateX(20px) rotate(10deg)}') + an('rev', 1.6, '0%,100%{transform:translateX(-3px)}50%{transform:translateX(3px)}'));
{
  const dedos = [0, 13, 26, 39].map((x, i) => rect(x, 30 - (i === 1 || i === 2 ? 0 : 5), 11, 30, 5, `fill="#f3c9a0" ${trazo}`)).join('') + rect(-2, 0, 54, 36, 14, `fill="#f3c9a0" ${trazo}`);
  guarda('crumble-migas', bol(migas(D, 96, 88, 212, 3)) + en(86, 34, dedos, 'm1') + en(164, 34, dedos, 'm2') + g('cae', migas(D, 92, 108, 196, 1)),
    an('m1', 1.2, '0%,100%{transform:none}50%{transform:translate(8px,5px)}') + an('m2', 1.2, '0%,100%{transform:none}50%{transform:translate(-8px,-3px)}') +
    an('cae', 1.2, '0%{opacity:0;transform:translateY(-6px)}40%{opacity:1}100%{opacity:0;transform:translateY(12px)}'));
}
guarda('crumble-reposar', cristal(dados('#ffe08a', 98, 3)) + vapor(126, 44) + reloj(262, 60), VAPOR + GIRO);
guarda('crumble-repartir', cristal(dados('#ffe08a', 112, 2) + g('cae', migas(D, 92))) + flecha('M46 48V90M36 58L46 48L56 58M36 80L46 90L56 80'),
  an('cae', 4, '0%{opacity:0;transform:translateY(-44px)}40%,90%{opacity:1;transform:none}100%{opacity:0}'));
guarda('crumble-dorar', cristal(dados('#ffe08a', 112, 2) + migas(D, 92) + g('dora', migas(T, 92)) + g('bur', [94, 204, 98, 200].map((x, i) => elip(x, 116 + i * 6, 4, 4, `fill="#fff" ${trazo}`)).join('')) + calor(116, 56), 1),
  CALOR + an('dora', 5, '0%{opacity:0}70%,95%{opacity:1}100%{opacity:0}') + an('bur', 1.4, '0%{opacity:0;transform:translateY(6px)}50%{opacity:1}100%{opacity:0;transform:translateY(-8px)}'));
guarda('crumble-esperar', cristal(dados('#ffe08a', 112, 2) + migas(T, 92)) + vapor(126, 40) + reloj(262, 60), VAPOR + GIRO);
guarda('crumble-nata', via('M92 108H208L196 144H104Z', `fill="#fff" ${osc}`) + migas(T, 98, 104, 196, 2) + g('nata', via('M116 96Q104 78 128 74Q124 54 148 54Q150 38 160 48Q178 50 172 70Q198 74 184 96Z', `fill="#fff" ${trazo}`)),
  an('nata', 4, '0%{opacity:0;transform:translateY(-30px)}35%,92%{opacity:1;transform:none}100%{opacity:0}'));

/* ---------- Portadas (400 x 250) ---------- */
const portada = (n, dentro) => { writeFileSync(new URL(`../dibujos/${n}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 250">${dentro}</svg>\n`); cuantos++; };
portada('tarta', elip(206, 222, 176, 20, `fill="${O}" opacity=".2"`) + elip(206, 206, 176, 26, `fill="#fff" ${osc}`) +
  via('M52 112L352 126V200L52 186Z', 'fill="#fff1c4" stroke="#fff1c4" stroke-width="10" stroke-linejoin="round"') +
  via('M52 170L352 184V202L52 188Z', `fill="${T}" stroke="${T}" stroke-width="10" stroke-linejoin="round"`) +
  via('M52 108L286 44Q346 74 352 122Z', 'fill="#ffd35c" stroke="#ffd35c" stroke-width="10" stroke-linejoin="round"') +
  via('M92 107L282 56Q324 78 330 113Z', 'fill="#ffe28a"') + limon(262, 84, 1.15) + limon(222, 96, .8) +
  via('M40 196Q34 190 40 184L46 190Z', `fill="${T}"`) + elip(30, 206, 5, 4, `fill="${T}"`));
portada('crumble', elip(196, 226, 150, 16, `fill="${O}" opacity=".2"`) +
  via('M44 84H336L316 204Q312 226 288 226H92Q68 226 64 204Z', `fill="#fff" fill-opacity=".6" ${osc}`) +
  via('M56 130H324L313 200Q310 216 286 216H94Q70 216 67 200Z', 'fill="#ffe08a"') + dados('#fff0b0', 146, 4, 82, 306) +
  Array.from({ length: 4 }, (_, f) => Array.from({ length: 19 - f }, (_, i) => elip(62 + f * 7 + i * 14.4, 128 - f * 9 + (i * 5 % 6), 10 + i % 4, 8 + i % 3, `fill="${[T, R, '#e6a54e'][(i + f) % 3]}" stroke="${L}" stroke-width="1.5"`)).join('')).join('') +
  manzana(338, 192, 1.6) + manzana(48, 204, 1.1, '#c4dc5a'));
{
  const una = `<path d="M46 118Q30 62 86 56L262 34Q326 30 330 84Q332 132 290 142L98 168Q56 168 46 118Z" fill="url(#g)"/><path d="M92 62L260 41Q300 40 314 62Q290 52 262 55L98 76Q70 80 58 98Q62 68 92 62Z" fill="#ffd27a"/><path d="M138 57Q128 106 146 160M190 50Q180 100 198 153M242 44Q232 94 250 147" fill="none" stroke="#8f4310" stroke-width="4" stroke-linecap="round"/><ellipse cx="82" cy="113" rx="42" ry="54" fill="#f7d08a"/><path d="M82 72Q50 76 52 114Q54 152 84 154Q112 152 112 112Q110 84 86 84Q66 86 66 112Q68 138 86 138" fill="none" stroke="#c2661c" stroke-width="5" stroke-linecap="round"/><rect x="76" y="98" width="22" height="13" rx="4" fill="${C}"/><rect x="74" y="142" width="22" height="9" rx="4" fill="${C}"/>`;
  portada('napolitanas', `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f0a03a"/><stop offset="1" stop-color="#c2661c"/></linearGradient><g id="n">${una}</g></defs><path d="M96 158L374 120L388 146L110 186Z" fill="${O}" opacity=".22"/><use href="#n" x="58" y="-22"/><path d="M30 236L318 196L336 222L60 248Z" fill="${O}" opacity=".22"/><use href="#n" x="-12" y="74"/>`);
}
console.log(cuantos + ' dibujos');
