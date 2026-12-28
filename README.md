# Recetas

Mis recetas paso a paso, con dibujos y temporizadores. Se instala en el móvil o el portátil desde el navegador y funciona sin internet.

## Corregir una receta

1. Abre `recetas/` y entra en el archivo de la receta, por ejemplo `napolitanas.json`.
2. Pulsa el lápiz (Edit), cambia el texto entre comillas y pulsa **Commit changes**.
3. Abre la app con internet. En unos minutos saldrá «Hay una versión nueva»: pulsa **Actualizar**.

Si cambias el orden o el número de pasos, sube `"version"`, para que los temporizadores a medias no se mezclen.

## Añadir una receta

1. En `recetas/`, crea un archivo con nombre en minúsculas, sin tildes y con guiones: `lentejas.json`.
2. Copia el ejemplo de abajo y cámbialo.
3. Añade su nombre a `recetas/indice.json`, en una línea nueva: `"lentejas",`.

Las líneas que empiezan por `//` son comentarios y se pueden dejar. Si hay un error, la portada dice en qué archivo.

```jsonc
{
  // Igual que el nombre del archivo, sin .json
  "id": "lentejas",
  "titulo": "Lentejas",
  "resumen": "Una frase que diga cómo son.",
  // crispi, horno, sarten, olla o frio (sin cocción)
  "donde": "olla",
  // probada o por-probar
  "estado": "por-probar",
  "version": 1,
  // amarillo, limon, manzana, tomate, naranja o crema
  "color": "tomate",
  "raciones": "4 raciones",
  "tiempo": "50 min",
  "ingredientes": [
    {
      "lista": [
        ["Lentejas", "1 vaso"],
        ["Zanahorias", "2"]
      ]
    }
  ],
  // Cada fase es un bloque de pasos, en el orden en que se hacen
  "fases": [
    {
      "titulo": "Prepara",
      "pasos": [
        {
          "titulo": "Corta la verdura",
          "texto": "En trozos pequeños.",
          // Lo que se usa en este paso (opcional)
          "cantidades": ["2 zanahorias"]
        }
      ]
    },
    {
      "titulo": "Cocina",
      "pasos": [
        {
          "titulo": "Cuécelas",
          "texto": "Tapadas y a fuego bajo.",
          // Cómo poner el aparato (opcional)
          "modo": "Fuego bajo",
          // Con minutos aparece el temporizador
          "minutos": 35,
          // Botón para darle más tiempo (opcional)
          "mas": 5,
          // Avisos antes del final (opcional)
          "mira": [{ "min": 25, "texto": "Prueba si están blandas." }]
        }
      ]
    }
  ],
  "problemas": [
    ["Quedan duras", "5 minutos más y un poco de agua."]
  ],
  "cambios": [
    { "version": 1, "estado": "por-probar", "texto": "Primera versión." }
  ]
}
```

Otros campos: `"dibujo": "archivo.svg"` en la receta o en un paso (los archivos están en `dibujos/`), `"comprar": ["texto"]`, `"datos": ["texto"]`, `"reloj": true` para esperas largas (dice a qué hora estará, sin sonar) y `"repetir": { "desde": 8, "hasta": 13, "veces": 2 }` para las tandas.

En el Samsung, al mantener pulsado el icono salen accesos directos a las recetas. Se cambian en `shortcuts`, en `manifest.webmanifest`, subiendo después la versión en `sw.js`.

## Cuidado

- Este repositorio y la web son públicos: nada personal aquí. Las notas se guardan solo en cada aparato.
- Con el móvil bloqueado el aviso puede no sonar. El modo cocina deja la pantalla encendida para evitarlo.

La letra es [Gabarito](https://github.com/naipefoundry/gabarito), con licencia SIL Open Font (`fuentes/OFL.txt`).
