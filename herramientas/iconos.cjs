// Crea el logo (iconos/logo.svg) y los iconos PNG. Uso: node herramientas/iconos.cjs  (necesita Playwright)
// Logo: una sartén vista desde arriba con un huevo frito; la yema es un temporizador.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const yema = 'M0-62A62 62 0 1 1-62 0L0 0Z'; // tres cuartos de tiempo
const sarten = `<g transform="translate(238 238)">
<g transform="rotate(45)"><rect x="150" y="-31" width="260" height="62" rx="31" fill="#4a2212"/><rect x="196" y="-9" width="190" height="18" rx="9" fill="#7a4326"/></g>
<circle r="186" fill="#4a2212"/><circle r="156" fill="#6b3820"/><path d="M-128-44A136 136 0 0 1-30-132" fill="none" stroke="#8a5233" stroke-width="13" stroke-linecap="round"/>
<path d="M-8-118C38-134 74-104 92-72C112-38 136-22 124 22C114 58 88 64 66 92C42 122 2 130-32 112C-62 96-92 98-112 62C-130 28-104 4-100-30C-96-70-56-102-8-118Z" fill="#fff"/>
<circle r="76" fill="#ffcf4d"/><path d="${yema}" fill="#ff8f1c" transform="scale(1.226)"/><g class="aguja"><path d="M0 0V-52" stroke="#4a2212" stroke-width="15" stroke-linecap="round"/></g><circle r="13" fill="#4a2212"/></g>`;
const css = '@keyframes a{to{transform:rotate(360deg)}}#mover:target .aguja{animation:a 6s linear infinite}@media(prefers-reduced-motion:reduce){#mover:target .aguja{animation:none}}';
fs.writeFileSync(raiz + '/iconos/logo.svg', `<svg xmlns="http://www.w3.org/2000/svg" id="mover" viewBox="44 44 424 424"><style>${css}</style>${sarten}</svg>\n`);
const recetas = [['napolitanas', 'napolitanas', '#ffc53d'], ['tarta-de-queso', 'tarta', '#ffe24d'], ['crumble', 'crumble', '#c3df5c']];
(async () => {
  const nav = await chromium.launch();
  const foto = async (archivo, lado, dentro) => {
    const p = await nav.newPage({ viewport: { width: lado, height: lado } });
    await p.setContent(`<body style="margin:0;background:none">${dentro}`); await p.waitForTimeout(80);
    await p.screenshot({ path: `${raiz}/iconos/${archivo}.png`, omitBackground: true }); await p.close();
  };
  const logo = (lado, escala, radio) => `<svg viewBox="0 0 512 512" width="${lado}" height="${lado}" style="display:block"><defs><clipPath id="c"><rect width="512" height="512" rx="${radio}"/></clipPath></defs><g clip-path="url(#c)"><rect width="512" height="512" fill="#ffc53d"/><g transform="translate(256 256) scale(${escala}) translate(-256 -256)">${sarten}</g></g></svg>`;
  await Promise.all([
    foto('icono-180', 180, logo(180, 1.02, 0)), foto('icono-192', 192, logo(192, 1.02, 112)), foto('icono-512', 512, logo(512, 1.02, 112)),
    foto('icono-maskable-512', 512, logo(512, .92, 0)),
    ...recetas.map(([id, d, color]) => foto('atajo-' + id, 192, `<div style="background:${color};display:grid;place-items:center;height:192px"><img style="width:150px" src="data:image/svg+xml;base64,${fs.readFileSync(`${raiz}/dibujos/${d}.svg`, 'base64')}"></div>`))
  ]);
  await nav.close();
})();
