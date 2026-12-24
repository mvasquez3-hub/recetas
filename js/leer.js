// Lee los archivos de recetas. Lo usan la app y el service worker.
// Permite dos cosas que el JSON normal no deja: líneas que empiezan por // y una coma de más al final.
self.leerDatos = texto => JSON.parse(texto
  .replace(/^\uFEFF/, '')
  .replace(/^[ \t]*\/\/.*$/gm, '')
  .replace(/,(\s*\n\s*[}\]])/g, '$1'));

// Todos los dibujos que usa una receta, con su ruta.
self.dibujosDe = r => [...new Set([r.dibujo, ...(r.fases || []).flatMap(f => (f.pasos || []).map(p => p.dibujo))]
  .filter(Boolean))].map(d => 'dibujos/' + d);
