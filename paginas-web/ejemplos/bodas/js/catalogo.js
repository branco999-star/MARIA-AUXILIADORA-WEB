/* Everything that changes often lives here: products and prices.
   Invitation prices come from "CATALOGO MATRIMONIO IMPRENTA.pdf"; "hoja" is the page of that catalogue.
   precios: [25 units, 50 units, 100 units] in soles, total for the lot. */
const RECUERDOS = [
  { id: "suculenta", nombre: "Suculenta en su cajita", detalle: "Con etiqueta de agradecimiento", img: "/paginas-web/ejemplos/bodas/assets/img/suculenta.webp", estudio: "/paginas-web/ejemplos/bodas/assets/img/estudio-suculenta.webp", video: "/paginas-web/ejemplos/bodas/assets/video/suculenta.mp4", alt: "Suculenta en maceta de barro dentro de una cajita blanca con arco y etiqueta colgante", texto: "Una suculenta en maceta, dentro de una cajita con arco. La etiqueta lleva sus iniciales, sus nombres, la fecha y su frase.", ref: true },
  { id: "sal-y-pimienta", nombre: "Sal y pimienta", detalle: "El recuerdo que da sabor", img: "/paginas-web/ejemplos/bodas/assets/img/sal-y-pimienta.webp", estudio: "/paginas-web/ejemplos/bodas/assets/img/estudio-sal-y-pimienta.webp", video: "/paginas-web/ejemplos/bodas/assets/video/sal-y-pimienta.mp4", alt: "Dos tubitos de vidrio con sal y pimienta atados con un lazo a una tarjeta con iniciales doradas", texto: "Dos tubitos de vidrio con corcho, atados con un lazo a una tarjeta impresa con sus nombres y su fecha.", ref: true },
  { id: "vela", nombre: "Vela con sus nombres", detalle: "Y la fecha de su boda", img: "/paginas-web/ejemplos/bodas/assets/img/vela.webp", estudio: "/paginas-web/ejemplos/bodas/assets/img/estudio-vela.webp", video: "/paginas-web/ejemplos/bodas/assets/video/vela.mp4", alt: "Vela encendida en vaso de vidrio con un dibujo de los novios, sus nombres y la fecha", texto: "Vela en vaso de vidrio, con el dibujo de los novios, sus nombres y la fecha.", ref: true },
  { id: "copas", nombre: "Copas con dedicatoria", detalle: "Para el brindis o de regalo", img: "/paginas-web/ejemplos/bodas/assets/img/copas.webp", estudio: "/paginas-web/ejemplos/bodas/assets/img/copas.webp", alt: "Dos copas con dedicatoria en letras doradas y lazos rosados en el tallo", texto: "Copas personalizadas con sus nombres y la frase que elijan. La foto es de un trabajo hecho en la imprenta.", ref: false },
];

const INVITACIONES = [
  { id: "07", hoja: 7, estilo: "metalizado", nombre: "Gala en dorado", precios: [80, 110, 118] },
  { id: "02", hoja: 2, estilo: "metalizado", nombre: "Corazón en plata", precios: [55, 89, 125] },
  { id: "18", hoja: 18, estilo: "lazo", nombre: "Rosas caladas", precios: [139.5, 189.5, 249.5] },
  { id: "04b", hoja: 4, estilo: "metalizado", nombre: "Vestido azul", precios: [55, 89, 125] },
  { id: "20", hoja: 20, estilo: "relieve", nombre: "Novia en relieve", precios: [99, 179, 245] },
  { id: "30", hoja: 30, estilo: "lazo", nombre: "Rosa con broche", precios: [55.5, 85.5, 135.5] },
  { id: "09a", hoja: 9, estilo: "metalizado", nombre: "Vals dorado", precios: [55, 89, 125] },
  { id: "34", hoja: 34, estilo: "relieve", nombre: "Palomas y rosas", precios: [85.5, 135.5, 195.5] },
  { id: "04a", hoja: 4, estilo: "metalizado", nombre: "Flores doradas", precios: [55, 89, 125] },
  { id: "14", hoja: 14, estilo: "lazo", nombre: "Lazo rojo", precios: [95, 165, 225] },
  { id: "09b", hoja: 9, estilo: "metalizado", nombre: "Corazón y anillos", precios: [55, 89, 125] },
  { id: "32", hoja: 32, estilo: "relieve", nombre: "Vestido y traje", precios: [85.5, 135.5, 195.5] },
  { id: "19", hoja: 19, estilo: "metalizado", nombre: "Marco de corazón", precios: [95, 165, 225] },
  { id: "13", hoja: 13, estilo: "lazo", nombre: "Mariposa calada", precios: [95, 165, 225] },
  { id: "26", hoja: 26, estilo: "metalizado", nombre: "Vestido de flores", precios: [79.5, 99.5, 139.5] },
  { id: "06", hoja: 6, estilo: "metalizado", nombre: "Corazón abierto", precios: [80, 110, 118] },
  { id: "24", hoja: 24, estilo: "relieve", nombre: "Novios en acuarela", precios: [79.5, 99.5, 139.5] },
];
