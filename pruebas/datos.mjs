// Comprueba que todas las recetas están bien escritas. Uso: node pruebas/datos.mjs
import { readFileSync, existsSync, readdirSync } from 'node:fs';
globalThis.self = globalThis;
await import('../js/leer.js');
const raiz = new URL('../', import.meta.url), lee = r => readFileSync(new URL(r, raiz), 'utf8');
const fallos = [], falla = (id, m) => fallos.push(`${id}: ${m}`);
const ids = leerDatos(lee('recetas/indice.json'));
for (const f of readdirSync(new URL('recetas/', raiz))) if (f !== 'indice.json' && !ids.includes(f.replace('.json', ''))) falla(f, 'no está en indice.json');
for (const id of ids) {
  let r;
  try { r = leerDatos(lee(`recetas/${id}.json`)); } catch (e) { falla(id, e.message); continue; }
  if (r.id !== id) falla(id, 'el "id" no coincide con el nombre del archivo');
  for (const c of ['titulo', 'resumen', 'donde', 'estado', 'version', 'color', 'raciones', 'tiempo', 'ingredientes', 'fases']) if (!r[c]) falla(id, `falta "${c}"`);
  if (!['crispi', 'horno', 'sarten', 'olla', 'frio'].includes(r.donde)) falla(id, `"donde" no vale: ${r.donde}`);
  if (!['probada', 'por-probar'].includes(r.estado)) falla(id, `"estado" no vale: ${r.estado}`);
  for (const d of dibujosDe(r)) if (!existsSync(new URL(d, raiz))) falla(id, `falta ${d}`);
  const pasos = r.fases.flatMap(f => f.pasos);
  pasos.forEach((p, i) => {
    const n = `paso ${i + 1}`;
    if (!p.titulo || !p.texto) falla(id, `${n}: falta el título o el texto`);
    if (p.texto?.length > 170) falla(id, `${n}: texto demasiado largo (${p.texto.length})`);
    if ('minutos' in p && !(p.minutos > 0)) falla(id, `${n}: "minutos" no vale`);
    for (const m of p.mira || []) if (!(m.min < p.minutos)) falla(id, `${n}: "mira" fuera de tiempo`);
    if (p.repetir && !(p.repetir.desde <= p.repetir.hasta && p.repetir.hasta <= pasos.length)) falla(id, `${n}: "repetir" no vale`);
  });
  console.log(`${id}: ${pasos.length} pasos, temporizadores ${pasos.filter(p => p.minutos).map(p => p.minutos).join(' + ')} min`);
}
if (fallos.length) { console.error(fallos.join('\n')); process.exit(1); }
console.log('Todo bien');
