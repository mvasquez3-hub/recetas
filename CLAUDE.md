# Recetas

App web instalable (PWA) en GitHub Pages para cocinar siguiendo recetas paso a paso. La usa una persona en un Samsung S22 Ultra, un iPhone 11 y un portátil. Habla y escribe **en español**, claro y paso a paso: no maneja mucho GitHub.

**Todo es público.** Nada personal en archivos, commits ni historial: ni nombres, correos, ciudad, familia, fotos ni tiendas locales que den pistas. Firma los commits con el correo `noreply` de GitHub.

## Reglas de una receta

- Orden cronológico: ingredientes (y qué comprar), preparar, cocinar, esperar, problemas y pruebas.
- La página de la receta solo enseña lo justo: dibujo, 3 datos, ingredientes para marcar y, fijo abajo, "Empezar a cocinar". Lo demás va plegado.
- En cada pantalla, un solo botón destacado.
- El temporizador va dentro del paso que lo necesita. Al acabar suena, marca el paso y pasa al siguiente, que **no** empieza solo.
- Una instrucción por paso, **muy corta**: 90 letras como mucho, y mejor 50. Si hay mucho texto, no la siguen. Con dibujo.
- Nunca solo gramos: no hay báscula. Cucharadas, cucharitas, unidades o fracciones del envase; los gramos, entre paréntesis.
- El horno no marca la temperatura: además de los grados, "fuego medio-bajo" y cómo se ve cuando está listo.
- `estado`: "probada" solo si la persona dice que la ha hecho y probado. Lo demás, "por-probar".
- Al mejorar una receta, sube `version` y añade qué cambió en `cambios`, sin borrar lo anterior.
- No copies textos ni fotos de libros o webs. Reescribe y dibuja.
- Los campos están explicados en `GUIA.md`.

## Freidora: Ninja Crispi FN101EUGY

- 4 modos: Keep Warm (70 °C), Roast, Recrisp y Air Fry (la guía lo compara con un horno a 200 °C). **No se elige temperatura**, solo modo y minutos.
- No tiene Bake ni Max Crisp. Las recetas de EE. UU. o de la Crispi Pro no sirven tal cual.
- Recipientes de cristal de 3,8 l (con adaptador) y 1,4 l (sin adaptador). El cristal **no** puede ir al horno.
- El calor viene solo de arriba: lo grueso se dora por fuera y queda crudo. Hay que girar.
- Desaconsejado: masas líquidas, bizcochos y tartas de queso. Brownies, en moldes individuales sobre la rejilla.
- Papel de horno: no recomendarlo, puede volar hasta la resistencia. Papel de aluminio: sí, bien sujeto.
- La masa blanda se pega a la rejilla: engrasarla y enfriar la masa antes.
- Antes de añadir una receta para la Crispi, investiga si este modelo la admite.

## Diseño

- Amarillo intenso, marrón chocolate y blanco. Rojo solo para avisos y flechas. Letra Gabarito.
- Cada receta tiene su color (`color`), sacado de la comida.
- **Nada de azul marino, morado ni degradados oscuros.**
- Botones de 48 px o más, legible a un metro, claro y oscuro, sin desplazamiento lateral a 360 px.

## Técnica

- HTML, CSS y JavaScript normales, sin librerías ni compilación. Rutas siempre relativas: se publica en una subcarpeta.
- `js/tiempos.js`: temporizadores con hora de fin. `js/app.js`: pantallas. `js/leer.js`: lee las recetas. `sw.js`: uso sin internet.
- Versión de la app: solo en `sw.js`. Súbela al cambiar la app. Para recetas y dibujos no hace falta.
- La dirección se comparte con otras webs del mismo usuario: claves de `localStorage` con `recetas:` y cachés con `recetas-`.
- Logo e iconos: `herramientas/iconos.cjs`. Sartén con un huevo cuya yema es un temporizador.
- `README.md` es la presentación para el público: al añadir una receta, ponla en su tabla. Sus imágenes salen de `herramientas/capturas.cjs` y `herramientas/demo.py`; repítelas si cambia el diseño.
- Dibujos: `herramientas/dibujos.mjs` los genera. Un SVG hecho a mano con otro nombre también vale.
- Antes de subir: `node pruebas/datos.mjs` y `node pruebas/app.cjs` (necesita Playwright).
- Con el móvil bloqueado una web puede no sonar. No prometas lo contrario ni digas que algo funciona en un móvil si no se ha probado allí.

## Más adelante, solo si lo pide

Añadir recetas desde la app, lista de la compra, compartir, "¿a qué hora la quieres?", y una app pequeña para el Samsung con widget y alarma propia.
