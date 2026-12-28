// Usage: FFMPEG=<path to ffmpeg.exe> node tools/build-gallery.mjs [category id ...]
// With category ids, only those galleries are rebuilt and merged into the existing galeria.json.
// With --extras, nothing is rebuilt: only the EXTRAS (catalog photos already on the site) are re-applied.
// Needs the local server running (npm run serve) to render PDF pages with pdf.js in Chromium.
// Reads the original material folders (never modified) and writes web-ready copies to assets/galeria/:
//   photos -> WebP (no metadata), videos -> 480px H.264 + AAC audio + WebP poster,
//   PDF catalogs -> one WebP per page. Also writes assets/galeria/galeria.json for the site.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, statSync, mkdtempSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import { tmpdir } from "os";
import { softenPhoto, softenBandVideo } from "./soft-blur.mjs";

const FFMPEG = process.env.FFMPEG || "ffmpeg";
const SERVER = "http://localhost:3000";
const OUT = "assets/galeria";

const CATEGORIES = [
  // Real orders only. Clients' business contact data is their own advertising (approved); clips showing a person's full name stay out
  { id: "tazas-personalizadas", title: "Tazas personalizadas", folder: "Tazas personalizadas",
    alts: ["Tazas con el logo de un restaurante y de una tienda de accesorios"],
    // Clients' phone numbers: four corners around each one, softened along the slant of the text
    soft: { "restaurant-mary.jpg": { r: 9, quads: [[[184, 336], [404, 328], [404, 378], [184, 386]], [[550, 339], [764, 361], [764, 406], [550, 386]]] } }, softBand: true },
  { id: "bolsas-kraft", title: "Bolsas kraft", folder: "Bolsas kraft" },
  { id: "cajas-con-tu-logo", title: "Cajas con tu logo", folder: "Cajas con tu logo" },
  { id: "cirios-velas-y-velones", title: "Cirios, velas y velones", folder: "Cirios, velas y velones" },
  { id: "llaveros-y-souvenirs", title: "Llaveros y souvenirs", folder: "Llaveros y souvenirs" },
  { id: "invitaciones", title: "Invitaciones", folder: "Invitaciones" },
  { id: "cuadros-de-promocion", title: "Cuadros de promoción", folder: "cuadros de promocion" },
  { id: "diseno-grafico", title: "Diseño gráfico", folder: "diseño grafico", blur: {
    "PM (1).jpeg": { x: 70, y: 1450, w: 1030, h: 130 },
    "PM (2).jpeg": { x: 20, y: 455, w: 440, h: 150 },
    "PM (3).jpeg": [{ x: 360, y: 275, w: 345, h: 60 }, { x: 205, y: 455, w: 600, h: 175 }],
    "PM (4).jpeg": { x: 230, y: 1270, w: 470, h: 130 },
  } },
  { id: "impresiones-y-copias", title: "Impresiones y copias", folder: "Impresiones y copias",
    alts: ["Impresiones a todo color de documentos y volantes"] },
  { id: "diagramacion", title: "Diagramación", folder: "Diagramacion",
    alts: ["Volante diagramado para una cevichería con fotos de los platos"] },
  // Only these files, in this order: the shop's own photos first, then two generic product shots
  { id: "sellos", title: "Sellos", folder: "sellos", pick: [
    ["2026-11-03 at 11.58.45 PM.jpeg", "Sellos automáticos de colores en el mostrador de la imprenta"],
    ["2026-11-03 at 11.58.46 PM (1).jpeg", "Sellos automáticos Trodat en negro, rojo y azul en la tienda"],
    ["2026-11-03 at 11.58.46 PM.jpeg", "Sellos de bolsillo Trodat de varios colores en la tienda"],
    ["2026-11-03 at 11.58.46 PM 1.jpeg", "Vitrina de la imprenta con sellos automáticos y de bolsillo"],
    ["2026-11-03 at 11.58.46 PM (2).jpeg", "Sello de madera con mango"],
    ["2026-11-04 at 10.25.43 PM 6.jpeg", "Sellos automáticos redondos Trodat"],
    ["2026-11-04 at 10.25.43 PM.jpeg", "Sello de madera con mango rojo y su impresión"],
  ] },
  { id: "serigrafia", title: "Serigrafía", folder: "Serigrafia",
    alts: ["Bolsas kraft con la carta de un restaurante impresa en serigrafía", "Caja kraft con logo impreso en serigrafía", "Bolsa kraft con logo impreso en serigrafía"],
    soft: { "10.26.07 PM (1).jpeg": { r: 4, quads: [[[183, 320], [321, 402], [309, 426], [171, 343]]] } } },
  { id: "enmicados", title: "Enmicados", folder: "Enmicados",
    alts: ["Enmicadora plastificando una lámina"] },
  { id: "empastados", title: "Empastados", folder: "Empastados",
    alts: ["Empastado de tapa dura azul con letras doradas"],
    // The cover shows the authors' and teacher's full names: blur only that block of text
    blur: { "10.26.20": { x: 375, y: 790, w: 390, h: 335 } } },
  { id: "corte-y-anillado", title: "Corte y anillado", folder: "Corte y anillado",
    alts: ["Guillotina cortando un taco de hojas", "Documentos anillados con espiral y tapas de colores"] },
  // The mock-up with three clients' cards is left out: with their data blurred it no longer reads well
  { id: "tarjetas-y-volantes", title: "Tarjetas y volantes", folder: "Tarjetas y volantes", pick: [
    ["10.26.42 PM.jpeg", "Volante turístico «Vive Cumbe, la ruta de los deseos»"],
    ["10.26.52 PM.jpeg", "Taco de tarjetas de presentación a todo color para un equipo de sonido"],
  ], blur: { "10.26.52 PM.jpeg": { x: 640, y: 265, w: 140, h: 90 } } },
  { id: "placas-de-reconocimiento", title: "Placas de reconocimiento", folder: "Placas de reconocimiento", pick: [
    ["10.00.53 PM.jpeg", "Placa de acrílico con base azul en su estuche rojo"],
    ["10.00.52 PM (1).jpeg", "Reconocimiento de acrílico rojo para una empresa en su estuche"],
    ["10.00.52 PM.jpeg", "Plato recordatorio de metal con placa dorada grabada"],
    ["10.00.53 PM (1).jpeg", "Reconocimiento de vidrio con laurel grabado en su estuche"],
    ["10.09.23 PM.jpeg", "Placa dorada de reconocimiento sobre base de ónix"],
    ["10.09.23 PM (1).jpeg", "Placa de mármol conmemorativa de una obra municipal"],
  ], blur: {
    "10.00.52 PM.jpeg": { x: 230, y: 785, w: 450, h: 70 },
    "10.00.53 PM (1).jpeg": { x: 380, y: 790, w: 330, h: 60 },
    "10.00.53 PM.jpeg": { x: 290, y: 650, w: 390, h: 52 },
    "10.09.23 PM (1).jpeg": [{ x: 260, y: 782, w: 460, h: 40 }, { x: 220, y: 898, w: 550, h: 172 }],
    "10.09.23 PM.jpeg": [{ x: 240, y: 745, w: 430, h: 40 }, { x: 485, y: 920, w: 180, h: 45 }],
  } },
  { id: "copas-personalizadas", title: "Copas personalizadas", folder: "Copas personalizadas",
    alts: ["Copas de aniversario con nombres en letras doradas y lazos rosados"],
    crop: { "10.09.23 PM.jpeg": { x: 0, y: 160, w: 738, h: 1040 } } },
  { id: "imagenes-de-santos", title: "Imágenes de santos", folder: "magenes de santos" },
  // Generic CC0 photos (sources and licences in tools/genericas-fuentes.json), kept in the git-ignored genericas/ folder
  { id: "sobres-y-folders", title: "Sobres y folders", folder: "genericas/sobres-y-folders",
    alts: ["Folders colgantes de colores en un archivador", "Folders de cartulina con pestañas en un archivador", "Escritorio con sobre kraft y tarjeta", "Sobre rosado colgado con una pinza"] },
  { id: "agendas", title: "Agendas", folder: "genericas/agendas",
    alts: ["Persona escribiendo en una agenda anillada", "Agendas y cuadernos rosados sobre un escritorio blanco", "Agenda de tapa blanca con dos lapiceros"] },
  { id: "libros-contables", title: "Libros contables", folder: "genericas/libros-contables",
    alts: ["Contabilidad con calculadora y laptop sobre el escritorio", "Calculadora azul con lápiz y notas adhesivas"] },
  { id: "cintas-de-embalaje-y-film", title: "Cintas de embalaje y film", folder: "genericas/cintas-de-embalaje-y-film",
    alts: ["Caja blanca sellada con cinta de embalaje", "Cajas de cartón embaladas"] },
  { id: "escaneos", title: "Escaneos", folder: "genericas/escaneos",
    alts: ["Persona colocando un documento en el escáner", "Escaneo de una hoja en una impresora multifuncional"] },
  { id: "tipeos", title: "Tipeos", folder: "genericas/tipeos",
    alts: ["Manos tipeando un documento en una laptop", "Manos escribiendo en el teclado de una laptop"] },
  { id: "creacion-de-paginas-web", title: "Creación de páginas web", folder: "genericas/creacion-de-paginas-web",
    alts: ["Página web de la imprenta vista en una computadora", "Página web de la imprenta vista en un celular"] },
  // Own videos (own music only, no copyrighted songs, no real children), kept in a git-ignored folder: [file, alt, group, poster second]
  { id: "videos-promocionales", title: "Vídeos para tu negocio", folder: "Videos promocionales/web 2026-12", pick: [
    ["1-hamburguesas.mp4", "Publicidad de una hamburguesería de ejemplo (Vídeo Completo)", "Publicidad para tu negocio, desde S/ 60", 10],
    ["2-restaurante.mp4", "Publicidad de un restaurante de ejemplo (Vídeo Completo)", "Publicidad para tu negocio, desde S/ 60", 7.2],
    ["3-si-no-te-ven.mp4", "Publicidad «Si no te ven, no te compran»", "Publicidad para tu negocio, desde S/ 60", 18.5],
    ["4-desde-tu-volante.mp4", "Vídeo hecho a partir del volante de la imprenta", "Vídeo a partir de tu volante", 11.5],
    ["5-volante-para-todos.mp4", "Volante animado: cómo funciona y para qué negocios", "Volante animado, S/ 35 más con tus 1,000 volantes", 3],
    ["6-volante-corto.mp4", "Volante animado de la imprenta, 13 segundos", "Volante animado, S/ 35 más con tus 1,000 volantes", 4],
    ["8-de-pelicula.mp4", "Vídeo de promoción «¡Tu promoción, de película!»", "Graduación y promoción, S/ 85", 1.4],
  ] },
  // One diploma per template; children's faces, names, group photos and class lists are blurred
  { id: "diplomas", title: "Diplomas", folder: "Diplomas", pick: [
    ["9.53.06 PM (2).jpeg", "Diploma de egresada con diseño «Mi Dulce Princesa»"],
    ["9.53.08 PM (1).jpeg", "Diploma de egresado con diseño «Mi Príncipe Roblox»"],
    ["9.53.10 PM.jpeg", "Diploma de egresado con diseño «Héroe Galaxy»"],
    ["9.53.13 PM (3).jpeg", "Diploma de promoción con diseño «Zona Gamer»"],
    ["9.53.13 PM (4).jpeg", "Diploma de promoción con diseño «TikTok Queen»"],
  ], blur: {
    "9.53.06 PM (2).jpeg": [{"x": 192,
    "y": 384,
    "w": 180,
    "h": 138}, {"x": 192,
    "y": 734,
    "w": 198,
    "h": 58}, {"x": 504,
    "y": 270,
    "w": 168,
    "h": 132}, {"x": 732,
    "y": 204,
    "w": 300,
    "h": 186}, {"x": 828,
    "y": 426,
    "w": 204,
    "h": 198}, {"x": 492,
    "y": 570,
    "w": 174,
    "h": 132}, {"x": 714,
    "y": 654,
    "w": 306,
    "h": 174}],
    "9.53.08 PM (1).jpeg": [{"x": 189,
    "y": 378,
    "w": 214,
    "h": 176}, {"x": 126,
    "y": 806,
    "w": 164,
    "h": 57}, {"x": 554,
    "y": 252,
    "w": 189,
    "h": 176}, {"x": 750,
    "y": 208,
    "w": 321,
    "h": 208}, {"x": 813,
    "y": 435,
    "w": 195,
    "h": 208}, {"x": 529,
    "y": 573,
    "w": 189,
    "h": 139}, {"x": 743,
    "y": 662,
    "w": 296,
    "h": 189}],
    "9.53.10 PM.jpeg": [{"x": 811,
    "y": 228,
    "w": 165,
    "h": 215}, {"x": 741,
    "y": 741,
    "w": 291,
    "h": 63}, {"x": 171,
    "y": 177,
    "w": 285,
    "h": 184}, {"x": 253,
    "y": 374,
    "w": 209,
    "h": 203}, {"x": 146,
    "y": 602,
    "w": 310,
    "h": 190}],
    "9.53.13 PM (3).jpeg": [{"x": 427,
    "y": 305,
    "w": 229,
    "h": 213}, {"x": 399,
    "y": 622,
    "w": 183,
    "h": 61}, {"x": 831,
    "y": 244,
    "w": 130,
    "h": 107}, {"x": 1067,
    "y": 274,
    "w": 107,
    "h": 91}, {"x": 762,
    "y": 480,
    "w": 290,
    "h": 198}, {"x": 1036,
    "y": 442,
    "w": 198,
    "h": 290}],
    "9.53.13 PM (4).jpeg": [{"x": 400,
    "y": 360,
    "w": 224,
    "h": 160}, {"x": 381,
    "y": 693,
    "w": 216,
    "h": 77}, {"x": 832,
    "y": 248,
    "w": 144,
    "h": 144}, {"x": 1088,
    "y": 272,
    "w": 80,
    "h": 96}, {"x": 760,
    "y": 512,
    "w": 320,
    "h": 224}, {"x": 1056,
    "y": 464,
    "w": 224,
    "h": 320}],
  } },
];
// Originals live in the git-ignored material/ folder
for (const c of CATEGORIES) c.folder = `material/${c.folder}`;
// Catalog photos and posters kept in assets/img/, added at the end of a gallery: [file, alt, group title]
// The two almanac posters (almanaques-publicitarios, gran-campana-de-almanaques) are out: they show 2019 and 2022 calendars
const PROMO = "Promociones";
const EXTRAS = {
  "diplomas": [
    ["cuadro-mi-dulce-princesa-super-biomadera-3d.webp", "Cuadro de promoción «Mi Dulce Princesa», línea Súper Biomadera 3D"],
    ["cuadro-heroe-galaxy-super-biomadera-3d.webp", "Cuadro de promoción «Héroe Galaxy», línea Súper Biomadera 3D"],
    ["cuadro-mi-principe-roblox-super-biomadera-3d.webp", "Cuadro de promoción «Mi Príncipe Roblox», línea Súper Biomadera 3D"],
    ["cuadro-mi-princesa-kpop-super-biomadera-3d.webp", "Cuadro de promoción «Mi Princesa KPOP», línea Súper Biomadera 3D"],
    ["cuadro-piedra-sinterizada-azul-elegancia.webp", "Cuadro de promoción en piedra sinterizada azul, línea Elegancia"],
    ["cuadro-piedra-sinterizada-rosada-elegancia.webp", "Cuadro de promoción en piedra sinterizada rosada, línea Elegancia"],
    ["diplomas-3d-personalizados.webp", "Diplomas 3D personalizados: Inicial, primaria y secundaria. Con la foto y el diseño que elija tu promoción.", PROMO],
    ["diplomas-escolares.webp", "Diplomas escolares: Modelos para todos los niveles, con las fotos de toda la promoción.", PROMO],
    ["combo-diplomas-llaveros.webp", "Combo diplomas + llaveros: Súper combo de graduación: diplomas y llaveros personalizados a un precio especial.", PROMO],
  ],
  "cuadros-de-promocion": [
    ["cuadro-piedra-sinterizada-rosada-elegancia.webp", "Cuadro «Piedra Sinterizada Rosada», línea Elegancia, 50.5 x 65.5 cm", "Línea Elegancia y Brillante, 50.5 x 65.5 cm"],
    ["cuadro-piedra-sinterizada-azul-elegancia.webp", "Cuadro «Piedra Sinterizada Azul», línea Elegancia, 50.5 x 65.5 cm", "Línea Elegancia y Brillante, 50.5 x 65.5 cm"],
    ["cuadro-mi-princesa-kpop-brillante.webp", "Cuadro «Mi Princesa KPOP», línea Brillante, 50.5 x 65.5 cm", "Línea Elegancia y Brillante, 50.5 x 65.5 cm"],
    ["cuadro-mi-principe-roblox-brillante.webp", "Cuadro «Mi Príncipe Roblox», línea Brillante, 50.5 x 65.5 cm", "Línea Elegancia y Brillante, 50.5 x 65.5 cm"],
    ["cuadro-bella-princesa-brillante.webp", "Cuadro «Bella Princesa», línea Brillante, 50.5 x 65.5 cm", "Línea Elegancia y Brillante, 50.5 x 65.5 cm"],
    ["cuadro-heroe-galaxy-brillante.webp", "Cuadro «Héroe Galaxy», línea Brillante, 50.5 x 65.5 cm", "Línea Elegancia y Brillante, 50.5 x 65.5 cm"],
    ["cuadro-lila-princesa-brillante.webp", "Cuadro «Lila Princesa», línea Brillante, 50.5 x 65.5 cm", "Línea Elegancia y Brillante, 50.5 x 65.5 cm"],
    ["cuadro-azul-principe-brillante.webp", "Cuadro «Azul Príncipe», línea Brillante, 50.5 x 65.5 cm", "Línea Elegancia y Brillante, 50.5 x 65.5 cm"],
    ["cuadro-rosado-perlado-brillante.webp", "Cuadro «Rosado Perlado», línea Brillante, 50.5 x 65.5 cm", "Línea Elegancia y Brillante, 50.5 x 65.5 cm"],
    ["cuadro-azul-acero-brillante.webp", "Cuadro «Azul Acero», línea Brillante, 50.5 x 65.5 cm", "Línea Elegancia y Brillante, 50.5 x 65.5 cm"],
    ["cuadro-mi-princesa-kpop-super-biomadera-3d.webp", "Cuadro «Mi Princesa KPOP», línea Súper Biomadera 3D, 58.5 x 45.5 cm", "Súper Biomadera 3D, 58.5 x 45.5 cm"],
    ["cuadro-mi-principe-roblox-super-biomadera-3d.webp", "Cuadro «Mi Príncipe Roblox», línea Súper Biomadera 3D, 58.5 x 45.5 cm", "Súper Biomadera 3D, 58.5 x 45.5 cm"],
    ["cuadro-mi-dulce-princesa-super-biomadera-3d.webp", "Cuadro «Mi Dulce Princesa», línea Súper Biomadera 3D, 58.5 x 45.5 cm", "Súper Biomadera 3D, 58.5 x 45.5 cm"],
    ["cuadro-heroe-galaxy-super-biomadera-3d.webp", "Cuadro «Héroe Galaxy», línea Súper Biomadera 3D, 58.5 x 45.5 cm", "Súper Biomadera 3D, 58.5 x 45.5 cm"],
    ["cuadro-mi-princesa-kpop-biomadera.webp", "Cuadro «Mi Princesa KPOP», línea Biomadera, 33 x 45 cm", "Biomadera, 33 x 45 cm"],
    ["cuadro-mi-principe-roblox-biomadera.webp", "Cuadro «Mi Príncipe Roblox», línea Biomadera, 33 x 45 cm", "Biomadera, 33 x 45 cm"],
  ],
  "cajas-con-tu-logo": [
    ["todo-cajas.webp", "Todo Cajas: Cajas de envío, pizza, torta y delivery. Tu logo desde 20 soles, al por mayor y menor.", PROMO],
  ],
  "bolsas-kraft": [
    ["bolsas-de-papel-kraft.webp", "Bolsas de papel kraft: Con asa, tipo sobre o de fondo cuadrado — impresas con el logo de tu negocio.", PROMO],
  ],
  "invitaciones": [
    ["tarjetas-e-invitaciones.webp", "Tarjetas e invitaciones: Bautizos, matrimonios, 15 años y baby shower. Delivery gratis y 10% de descuento por aquí.", PROMO],
  ],
  "impresiones-y-copias": [
    ["impresiones-y-copias.webp", "Impresiones y copias: A color y blanco y negro, A4 y A3. También tipeos, escaneos y búsqueda de información.", PROMO],
  ],
  "sellos": [
    ["sellos-nuevos-modelos.webp", "Sellos — nuevos modelos: Sellos automáticos, de bolsillo y de madera. Delivery gratis en Chosica.", PROMO],
  ],
  "llaveros-y-souvenirs": [
    ["cuadros-personalizados.webp", "Cuadros personalizados: Cuadros para difuntos, para matrimonios y personalizados con foto y dedicatoria.", PROMO],
    ["recuerdos-y-souvenirs.webp", "Recuerdos y souvenirs: Para bautizos, matrimonios, 15 años, baby shower y todo evento.", PROMO],
  ],
  "cirios-velas-y-velones": [
    ["velas-personalizadas.webp", "Velas personalizadas: Velas decoradas para fiestas patronales, misas y celebraciones.", PROMO],
    ["cirios-velas-y-velones.webp", "Cirios, velas y velones: Gran variedad de cirios, velones y velas decoradas. También rosarios y denarios.", PROMO],
  ],
  "imagenes-de-santos": [
    ["imagenes-de-santos.webp", "Imágenes de santos: Imágenes religiosas de distintos tamaños para tu casa, tu negocio o de regalo.", PROMO],
    ["rosarios-denarios-y-pulseras.webp", "Rosarios, denarios y pulseras: Pulseras, rosarios y denarios — ideales para detalles y recuerdos.", PROMO],
  ],
  "copas-personalizadas": [
    ["copas-personalizadas.webp", "Copas personalizadas: Copas grabadas con los nombres de los novios. Para matrimonios y aniversarios.", PROMO],
    ["copas-de-regalo.webp", "Copas de regalo: Grabadas con el nombre y la dedicatoria que quieras. Día de la Madre, cumpleaños y detalles.", PROMO],
  ],
  "placas-de-reconocimiento": [
    ["placas-de-reconocimiento.webp", "Placas de reconocimiento: Para ascensos, jubilaciones y aniversarios. En vidrio, bronce y acrílico.", PROMO],
    ["placas-para-instituciones.webp", "Placas para instituciones: Colegios, empresas e instituciones. Con el escudo o logo grabado.", PROMO],
    ["recordatorios-en-vidrio.webp", "Recordatorios en vidrio: Varios modelos y tamaños. Grabamos el texto, la fecha y el logo que necesites.", PROMO],
  ],
};
// In these galleries the catalog photos go first (they show the product better than blurred client photos)
const EXTRAS_FIRST = ["diplomas", "cuadros-de-promocion"];
// Photos of another gallery that open this one: [gallery, file ending]
const BORROWED_FIRST = { "bolsas-kraft": ["serigrafia", "foto-01.webp"] };
const withExtras = list => list.map(cat => {
  const [from, file] = BORROWED_FIRST[cat.id] || [];
  const borrowed = from ? list.find(c => c.id === from).items.filter(it => it.src.endsWith(file)) : [];
  const add = (EXTRAS[cat.id] || []).map(([file, alt, group]) => {
    const src = `assets/img/${file}`;
    const { w, h } = probeSize(src);
    return { type: "image", ...(group && { group }), src, thumb: src, w, h, alt };
  });
  const own = [...borrowed, ...cat.items.filter(it => !it.src.startsWith("assets/img/") && !(from && it.src.includes(from)))];
  return { ...cat, items: EXTRAS_FIRST.includes(cat.id) ? [...add, ...own] : [...own, ...add] };
});
const EXTRAS_ONLY = process.argv[2] === "--extras";
const ONLY = EXTRAS_ONLY ? [] : process.argv.slice(2);
const todo = EXTRAS_ONLY ? [] : ONLY.length ? CATEGORIES.filter(c => ONLY.includes(c.id)) : CATEGORIES;
if (ONLY.length && todo.length !== ONLY.length) throw new Error("Unknown category id in: " + ONLY.join(", "));

// Human names for the PDF catalogs, keyed by a fragment of the file name
const CATALOG_NAMES = [
  [/CUMPLEA/i, "Catálogo de cumpleaños", "cumpleanos"],
  [/MATRIMONIO/i, "Catálogo de matrimonio", "matrimonio"],
  [/MISA DE HONRAS/i, "Catálogo de misa de honras", "misa-de-honras"],
  [/CUADRO PROMOCION/i, "Catálogo de cuadros de promoción (nivel inicial)", "cuadros-inicial"],
];

const ff = args => execFileSync(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", ...args]);
const probeSize = file => {
  const out = execFileSync(FFMPEG.replace(/ffmpeg(\.exe)?$/i, m => m.replace("ffmpeg", "ffprobe")),
    ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", file]).toString().trim();
  const [w, h] = out.split(",").map(Number);
  return { w, h };
};
const pad = n => String(n).padStart(2, "0");
const kb = f => Math.round(statSync(f).size / 1024);

if (!ONLY.length && !EXTRAS_ONLY) rmSync(OUT, { recursive: true, force: true });
const manifest = [];
const TMP = mkdtempSync(path.join(tmpdir(), "gallery-"));
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${SERVER}/index.html`);

for (const cat of todo) {
  const dir = `${OUT}/${cat.id}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const files = cat.pick ? cat.pick.map(([name]) => readdirSync(cat.folder).find(f => f.endsWith(name))) : readdirSync(cat.folder).sort();
  if (files.some(f => !f)) throw new Error(`${cat.title}: a picked file is missing`);
  const items = [];
  let nPhoto = 0, nVideo = 0;

  for (const f of files.filter(f => /\.jpe?g$/i.test(f))) {
    const base = `${dir}/foto-${pad(++nPhoto)}`;
    let src = path.join(cat.folder, f);
    const soft = Object.entries(cat.soft || {}).find(([k]) => f.includes(k));
    if (soft) { const { w, h } = probeSize(src), clean = path.join(TMP, 'photo.png'); softenPhoto(src, clean, w, h, soft[1].quads, soft[1].r); src = clean; }
    // Personal data (names, phones, emails) is blurred region by region; an optional crop drops phone-screen UI
    const hit = obj => obj && Object.entries(obj).find(([k]) => f.includes(k));
    const b = hit(cat.blur), crop = hit(cat.crop);
    const zones = b ? [].concat(b[1]) : [];
    // Chroma planes are half size, so the radius must stay under a quarter of the zone's short side
    const blurR = z => Math.max(2, Math.min(20, Math.floor(Math.min(z.w, z.h) / 4) - 1));
    let pre = zones.map((z, i) => `split[a${i}][b${i}];[b${i}]crop=${z.w}:${z.h}:${z.x}:${z.y},boxblur=${blurR(z)}:${blurR(z) < 12 ? 8 : 4}[c${i}];[a${i}][c${i}]overlay=${z.x}:${z.y},`).join("");
    if (crop) pre += `crop=${crop[1].w}:${crop[1].h}:${crop[1].x}:${crop[1].y},`;
    ff(["-i", src, "-map_metadata", "-1", "-vf", `${pre}scale='min(1200,iw)':-2`, "-c:v", "libwebp", "-quality", "80", `${base}.webp`]);
    ff(["-i", src, "-map_metadata", "-1", "-vf", `${pre}scale='min(360,iw)':-2`, "-c:v", "libwebp", "-quality", "70", `${base}-mini.webp`]);
    const { w, h } = probeSize(`${base}.webp`);
    const alt = (cat.pick && cat.pick[nPhoto - 1][1]) || (cat.alts && cat.alts[nPhoto - 1]) || `${cat.title} — foto ${nPhoto}`;
    items.push({ type: "image", src: `${base}.webp`, thumb: `${base}-mini.webp`, w, h, alt });
  }

  for (const f of files.filter(f => /\.mp4$/i.test(f))) {
    const base = `${dir}/video-${pad(++nVideo)}`;
    let src = path.join(cat.folder, f);
    if (cat.softBand) { const clean = path.join(TMP, 'video.mp4'); softenBandVideo(src, clean, 480, 270); src = clean; }
    ff(["-i", src, "-map_metadata", "-1", "-vf", "scale='min(480,iw)':-2,fps=24", "-c:v", "libx264", "-preset", "slow", "-crf", "31",
      "-profile:v", "main", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-ac", "2", "-movflags", "+faststart", `${base}.mp4`]);
    const [, alt, group, at] = (cat.pick && cat.pick[nVideo - 1]) || [];
    ff(["-ss", String(at || 1), "-i", `${base}.mp4`, "-frames:v", "1", "-c:v", "libwebp", "-quality", "75", `${base}.webp`]);
    ff(["-i", `${base}.webp`, "-vf", "scale=360:-2", "-c:v", "libwebp", "-quality", "70", `${base}-mini.webp`]);
    const { w, h } = probeSize(`${base}.mp4`);
    items.push({ type: "video", ...(group && { group }), src: `${base}.mp4`, poster: `${base}.webp`, thumb: `${base}-mini.webp`, w, h, alt: alt || `${cat.title} — vídeo ${nVideo}` });
  }

  for (const f of files.filter(f => /\.pdf$/i.test(f))) {
    const [, group, slug] = CATALOG_NAMES.find(([re]) => re.test(f)) || [null, f.replace(/\.pdf$/i, ""), "catalogo"];
    const url = `${SERVER}/${encodeURI(`${cat.folder}/${f}`)}`;
    const count = await page.evaluate(async url => {
      const pdfjs = await import("/node_modules/pdfjs-dist/build/pdf.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = "/node_modules/pdfjs-dist/build/pdf.worker.mjs";
      window.__doc = await pdfjs.getDocument({ url }).promise;
      return window.__doc.numPages;
    }, url);
    for (let i = 1; i <= count; i++) {
      const pages = await page.evaluate(async i => {
        const p = await window.__doc.getPage(i);
        const render = async width => {
          const base = p.getViewport({ scale: 1 });
          const viewport = p.getViewport({ scale: width / base.width });
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
          await p.render({ canvas, canvasContext: ctx, viewport }).promise;
          return { data: canvas.toDataURL("image/webp", width > 500 ? 0.8 : 0.7), w: canvas.width, h: canvas.height };
        };
        return { full: await render(1100), mini: await render(360) };
      }, i);
      const base = `${dir}/${slug}-${pad(i)}`;
      writeFileSync(`${base}.webp`, Buffer.from(pages.full.data.split(",")[1], "base64"));
      writeFileSync(`${base}-mini.webp`, Buffer.from(pages.mini.data.split(",")[1], "base64"));
      items.push({ type: "page", group, src: `${base}.webp`, thumb: `${base}-mini.webp`, w: pages.full.w, h: pages.full.h, alt: `${group} — página ${i}` });
    }
    console.log(`  ${cat.title}: ${group} (${count} páginas)`);
  }

  const total = items.reduce((s, it) => s + kb(it.src) + kb(it.thumb) + (it.poster && it.poster !== it.src ? kb(it.poster) : 0), 0);
  console.log(`${cat.title}: ${items.length} elementos, ${(total / 1024).toFixed(1)} MB`);
  manifest.push({ id: cat.id, title: cat.title, items });
}

await browser.close();
// Partial runs keep the other galleries as they are, in CATEGORIES order
let out = manifest;
if (ONLY.length || EXTRAS_ONLY) {
  const old = JSON.parse(readFileSync(`${OUT}/galeria.json`, "utf8"));
  out = CATEGORIES.map(c => manifest.find(m => m.id === c.id) || old.find(m => m.id === c.id)).filter(Boolean);
}
writeFileSync(`${OUT}/galeria.json`, JSON.stringify(withExtras(out)));
console.log(`${OUT}/galeria.json`);
