<p align="center">
  <a href="https://mvasquez3-hub.github.io/recetas/"><img src="presentacion/portada.png" alt="Tres pantallas de la app: la lista de recetas, los ingredientes y un paso con su temporizador"></a>
</p>

# Recetas

App para cocinar paso a paso, con dibujos y temporizadores. Se instala en el móvil o el portátil y funciona sin internet.

### [Abrir la app →](https://mvasquez3-hub.github.io/recetas/)

## Por qué existe

Muchas recetas son un bloque de texto, y con las manos llenas de harina es fácil perderse. Aquí cada pantalla dice **una sola cosa**: qué hacer ahora, con un dibujo y, si hay que esperar, su temporizador.

<img src="presentacion/demo.gif" align="right" width="260" alt="Animación: se marcan los ingredientes, se pasan los pasos y al acabar el temporizador la app avisa y pasa al siguiente">

## Qué hace

- **Un paso por pantalla**, con una frase corta y un dibujo animado.
- **Temporizador dentro del paso.** Al acabar suena, vibra y pasa al siguiente, que espera a que tú lo empieces.
- **Ingredientes para marcar** y medidas sin báscula: cucharadas, unidades o trozos.
- **La pantalla no se apaga** mientras cocinas, si el aparato lo permite.
- **Funciona sin internet** después de abrirla una vez.
- **Notas propias** para apuntar cómo salió y qué cambiar.
- **Modo claro y oscuro.**

Sin cuentas, sin anuncios y sin seguimiento. Las notas se quedan en tu aparato.

<br clear="right">

## Recetas

| | Receta | Dónde se hace | Tiempo |
|:-:|---|---|---|
| <img src="dibujos/napolitanas.svg" width="90" alt=""> | [Napolitanas de chocolate](https://mvasquez3-hub.github.io/recetas/#/napolitanas) | Freidora de aire Ninja Crispi | 1 h 45 min |
| <img src="dibujos/tarta.svg" width="90" alt=""> | [Tarta de queso y limón](https://mvasquez3-hub.github.io/recetas/#/tarta-de-queso) | Horno | 2 h + 7 h de reposo |
| <img src="dibujos/crumble.svg" width="90" alt=""> | [Crumble de manzana](https://mvasquez3-hub.github.io/recetas/#/crumble) | Freidora de aire Ninja Crispi | 1 h |

Cada receta lleva una etiqueta: **Probada** o **Por probar**. Ahora mismo las tres están por probar, y se irán ajustando y añadiendo más.

## Instalarla

Abre [la app](https://mvasquez3-hub.github.io/recetas/) y sigue los pasos de tu aparato:

- **Android (Chrome):** menú de los tres puntos → *Añadir a pantalla de inicio* → *Instalar*.
- **iPhone (Safari):** botón *Compartir* → *Añadir a pantalla de inicio*.
- **Portátil (Chrome o Edge):** icono de instalar, en la barra de direcciones.

Con el móvil bloqueado, el aviso puede no sonar. Por eso la app intenta dejar la pantalla encendida.

## Cómo está hecha

HTML, CSS y JavaScript, sin librerías ni compilación. Es una aplicación web instalable (PWA) publicada con GitHub Pages.

| Carpeta | Qué hay |
|---|---|
| `recetas/` | Un archivo por receta |
| `js/` | Pantallas, temporizadores y lectura de recetas |
| `dibujos/` | Los dibujos, hechos para esta app |
| `herramientas/` | Lo que genera los dibujos, el logo y estas imágenes |
| `pruebas/` | Comprobaciones automáticas de la app y las recetas |

¿Quieres corregir o añadir una receta? Está explicado en la [guía](GUIA.md).

La letra es [Gabarito](https://github.com/naipefoundry/gabarito), con licencia [SIL Open Font](fuentes/OFL.txt).
