// Usage: node bocetos/build.mjs
// Writes bocetos/{a,b,c}/index.html and bocetos/index.html. The three home page sketches share the
// texts and products below, so comparing them means comparing design only. Styles: bocetos/{a,b,c}.css
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT = path.dirname(process.argv[1]);
const wa = t => `https://wa.me/51999759353?text=${encodeURIComponent(t)}`;
const WA = wa("Hola, vi su página web y quisiera una cotización.");
const MAPA = "https://maps.app.goo.gl/oevsQRWjF39uYiZ79";
const ext = 'target="_blank" rel="noopener"';
const g = f => `../../assets/galeria/${f}.webp`;

/* ---------- Shared content ---------- */
const T = {
  linea: "Imprenta, librería y bazar",
  lead: "Más de 50 años haciendo cajas y bolsas con tu logo, invitaciones, sellos y copias. Desde una sola fotocopia hasta el millar.",
  prod: "¿Qué necesitas imprimir?",
  prodSub: "Toca un producto y te lo cotizamos por WhatsApp.",
  neg: "Tres negocios en una sola tienda",
  pasos: "Pedir es fácil",
  web: "Tu negocio en internet",
  webTxt: "Creamos páginas web para pequeños negocios, MYPES y empresas. Desde S/ 247, con tu .com incluido el primer año.",
  op: "Lo que dicen nuestros clientes",
  con: "Visítanos o escríbenos",
};
const PRODUCTOS = [
  ["Cajas con tu logo", "Para envíos, pizzas, tortas y delivery. Tu logo desde 20 soles.", "serigrafia/foto-02", 554, 554],
  ["Invitaciones", "Bautizos, matrimonios, 15 años y baby shower.", "invitaciones/cumpleanos-08", 1100, 1556],
  ["Bolsas kraft", "Con asa, tipo sobre o de fondo cuadrado.", "bolsas-kraft/foto-01", 639, 468],
  ["Sellos", "Automáticos, de bolsillo y de madera.", "sellos/foto-06", 1000, 996],
  ["Tarjetas y volantes", "De presentación, publicidad y eventos.", "tarjetas-y-volantes/foto-02", 1000, 750],
  ["Impresiones y copias", "A4 y A3, a color y en blanco y negro.", "impresiones-y-copias/foto-01", 700, 496],
  ["Anillados y empastados", "Para tesis, manuales y trabajos.", "corte-y-anillado/foto-02", 771, 772],
  ["Copas y placas", "Grabadas en vidrio, bronce y acrílico.", "copas-personalizadas/foto-01", 738, 1040],
];
const VENTAJAS = [
  ["Delivery gratis", "En Chosica, según el pedido"],
  ["Muestra antes de imprimir", "Apruebas el diseño y recién imprimimos"],
  ["Al por mayor y menor", "Precio de mayorista en pedidos grandes"],
];
const NEGOCIOS = [
  ["Imprenta", "Cajas, bolsas, tarjetas, boletas, sellos, serigrafía, empastados y diseño gráfico."],
  ["Librería", "Útiles escolares y de oficina, cuadernos, folders, agendas y libros contables."],
  ["Bazar", "Recuerdos para eventos, diplomas, cuadros, copas, placas, imágenes de santos y cirios."],
];
const PASOS = [
  ["Escríbenos", "Mándanos tu diseño o cuéntanos tu idea por WhatsApp, o pásate por la tienda."],
  ["Aprueba la muestra", "Te damos el precio y una muestra digital. Imprimimos cuando nos dices que sí."],
  ["Recoge o te lo llevamos", "Pagas con Yape, Plin, transferencia o efectivo."],
];
const NAV = [["#productos", "Productos"], ["#tienda", "La tienda"], ["#pedir", "Cómo pedir"], ["#contacto", "Contacto"]];

/* ---------- Shared pieces ---------- */
const icoWa = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2m5.8 14.16c-.25.69-1.44 1.32-1.99 1.4-.53.08-1.2.11-1.94-.12-.45-.14-1.02-.33-1.76-.65-3.1-1.34-5.12-4.46-5.28-4.67-.15-.21-1.26-1.67-1.26-3.19s.8-2.27 1.08-2.58c.28-.31.61-.38.82-.38h.59c.19.01.44-.07.69.53.25.61.86 2.12.94 2.27.08.15.13.33.03.53-.1.21-.15.33-.3.51-.15.18-.32.4-.45.54-.15.15-.31.31-.13.61.18.31.79 1.3 1.69 2.11 1.16 1.03 2.14 1.35 2.45 1.5.31.15.49.13.67-.08.18-.2.77-.9.98-1.21.2-.31.41-.26.69-.15.28.1 1.79.84 2.09.99.31.15.51.23.59.36.07.13.07.74-.18 1.44"/></svg>';
const icoMenu = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
const NOMBRES = { a: "Taller con orgullo", b: "Tinta en movimiento", c: "Geométrico" };

// Same numbers and names as the PDF sent by WhatsApp
const OPCIONES = [["prensa", "La máquina"], ["a", "Taller"], ["b", "Tinta"], ["c", "Formas"]];
const opcion = id => { const i = OPCIONES.findIndex(o => o[0] === id); return `Opción ${i + 1}: ${OPCIONES[i][1]}`; };
const tira = (id, extra = "") => `<aside class="tira" aria-label="Cambiar de opción">${extra}<div class="wrap">
  ${OPCIONES.map(([k, n], i) => `<a href="../${k}/"${k === id ? ' aria-current="page"' : ""}><b>${i + 1}</b> ${n}</a>`).join("\n  ")}
</div></aside>`;

const cabecera = () => `<header class="cab"><div class="wrap">
  <a class="marca" href="#inicio"><img src="../../assets/img/logo.webp" alt="" width="384" height="384"><span><b>María Auxiliadora</b><small>${T.linea}</small></span></a>
  <button class="abre-menu" type="button" aria-label="Abrir menú" aria-expanded="false" aria-controls="menu">${icoMenu}</button>
  <nav class="menu" id="menu" aria-label="Principal">
    ${NAV.map(([h, t]) => `<a href="${h}">${t}</a>`).join("\n    ")}
    <a class="cta-cab" href="${WA}" ${ext}>${icoWa} Cotizar</a>
  </nav>
</div></header>`;

const foto = ([n, , f, w, h], cls = "") => `<img${cls ? ` class="${cls}"` : ""} src="${g(f)}" alt="${n}" width="${w}" height="${h}" loading="lazy" decoding="async">`;
const waProd = n => wa(`Hola, quiero cotizar: ${n}.`);
const opiniones = () => [1, 2, 3].map(() => `<li class="opinion"><p>[Opinión real de un cliente]</p><span>[Nombre y negocio]</span></li>`).join("\n    ");
const datos = () => `<dl class="datos">
      <div><dt>Dirección</dt><dd>Av. 28 de Julio 422, Chosica<br>Al frente de Luz del Sur</dd></div>
      <div><dt>WhatsApp</dt><dd><a href="${WA}" ${ext}>999 759 353</a></dd></div>
      <div><dt>Horario</dt><dd>Lunes a sábado, 8 a.m. a 8 p.m.</dd></div>
      <div><dt>Pagos</dt><dd>Yape, Plin, BCP, BBVA y efectivo</dd></div>
    </dl>`;
const pie = () => `<footer class="pie"><div class="wrap">
  <p><b>MAYOR GRAF S.A.C.</b> RUC 20554569847. Imprenta autorizada por SUNAT.</p>
  <p class="redes"><a href="https://www.facebook.com/imprentamariaauxiliadora/" ${ext}>Facebook</a> <a href="https://www.instagram.com/imprentamariaauxiliadora/" ${ext}>Instagram</a> <a href="https://www.tiktok.com/@imprentamariaaux.peru" ${ext}>TikTok</a></p>
</div></footer>`;

const pagina = (id, cuerpo, extraTira) => `<!doctype html>
<html lang="es-PE"${id === "b" ? ' data-tintas="cmyk"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${opcion(id)} | Imprenta María Auxiliadora</title>
<link rel="icon" href="../../assets/img/favicon.png">
<link rel="stylesheet" href="../comun.css">
<link rel="stylesheet" href="../${id}.css">
</head>
<body>
${tira(id, extraTira)}
${cabecera()}
<main>
${cuerpo}
</main>
${pie()}
<script src="../comun.js" defer></script>
</body>
</html>
`;

/* ---------- A: Taller con orgullo ---------- */
const A = `<section class="hero" id="inicio">
  <div class="hero-foto"><img src="${g("corte-y-anillado/foto-01")}" alt="Guillotina de imprenta cortando un bloque de impresos" width="1024" height="576" fetchpriority="high"></div>
  <div class="wrap hero-txt">
    <p class="ceja">${T.linea}</p>
    <h1>Impreso con <em>orgullo</em> en Chosica</h1>
    <p class="lead">${T.lead}</p>
    <p class="acciones"><a class="btn" href="${WA}" ${ext}>${icoWa} Pedir cotización</a><a class="enlace" href="#productos">Ver productos</a></p>
  </div>
</section>
<div class="wrap"><ul class="hoja">
  ${VENTAJAS.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join("\n  ")}
</ul></div>

<section class="productos" id="productos"><div class="wrap">
  <div class="tit"><h2>${T.prod}</h2><p>${T.prodSub}</p></div>
  <ul class="rejilla">
    ${PRODUCTOS.map((p, i) => `<li${i < 2 ? ' class="grande"' : ""}><a href="${waProd(p[0])}" ${ext}><span class="marco">${foto(p)}</span><span class="txt"><h3>${p[0]}</h3><p>${p[1]}</p></span></a></li>`).join("\n    ")}
  </ul>
</div></section>

<section class="tienda" id="tienda"><div class="wrap">
  <img src="../../assets/img/fachada.webp" alt="Fachada azul y amarilla de la imprenta en Av. 28 de Julio 422, Chosica" width="1500" height="999" loading="lazy">
  <div>
    <h2>${T.neg}</h2>
    <dl>${NEGOCIOS.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join("")}</dl>
  </div>
</div></section>

<section class="pasos" id="pedir"><div class="wrap">
  <h2>${T.pasos}</h2>
  <ol>${PASOS.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join("")}</ol>
</div></section>

<section class="web"><div class="wrap">
  <div><h2>${T.web}</h2><p>${T.webTxt}</p><a class="btn btn-marino" href="/paginas-web/">Ver planes y ejemplos</a></div>
  <img src="../../paginas-web/assets/img/portafolio/restaurante-pc.webp" alt="Ejemplo de página web para un restaurante" loading="lazy">
</div></section>

<section class="opiniones"><div class="wrap">
  <h2>${T.op}</h2>
  <ul>${opiniones()}</ul>
</div></section>

<section class="contacto" id="contacto"><div class="wrap">
  <div><h2>${T.con}</h2><p class="acciones"><a class="btn" href="${WA}" ${ext}>${icoWa} Escribir por WhatsApp</a><a class="enlace" href="${MAPA}" ${ext}>Cómo llegar</a></p></div>
  ${datos()}
</div></section>`;

/* ---------- B: Tinta en movimiento ---------- */
// Four parallel ink bands following one curve; each band sways on its own delay (see b.css)
const cinta = (d, w) => ["c", "m", "y", "k"].map((t, i) => `<g transform="translate(0 ${i * w})"><g class="onda o${i}"><path d="${d}" stroke="var(--${t})" stroke-width="${w + 12}"/><path d="${d}" stroke="#fff" stroke-opacity=".35" stroke-width="${(w * 0.13).toFixed(1)}" transform="translate(0 ${(-w * 0.24).toFixed(1)})"/></g></g>`).join("");
const rodillo = (x, y, rot, id) => `<g transform="translate(${x} ${y}) rotate(${rot})">
    <defs><linearGradient id="${id}"><stop offset="0" stop-color="#3b3b40"/><stop offset=".22" stop-color="#d9dade"/><stop offset=".38" stop-color="#fff"/><stop offset=".6" stop-color="#8d8e96"/><stop offset="1" stop-color="#232327"/></linearGradient></defs>
    <rect x="-9" y="-158" width="18" height="316" rx="6" fill="#232327"/>
    <rect x="-50" y="-128" width="100" height="256" rx="10" fill="url(#${id})"/>
    ${["c", "m", "y", "k"].map((t, i) => `<rect x="-50" y="${-64 + i * 32}" width="100" height="32" fill="var(--${t})" opacity=".86"/>`).join("")}
    <rect x="-28" y="-128" width="13" height="256" fill="#fff" opacity=".45"/><rect x="26" y="-128" width="24" height="256" rx="8" fill="#000" opacity=".28"/>
    <rect x="-55" y="-138" width="110" height="18" rx="7" fill="#232327"/><rect x="-55" y="120" width="110" height="18" rx="7" fill="#232327"/>
  </g>`;
const B = `<section class="hero" id="inicio">
  <svg class="cinta arriba" viewBox="0 0 1440 330" fill="none" aria-hidden="true">${cinta("M-80 84C140 0 330 190 600 104S960 40 1220 118", 32)}${rodillo(1236, 168, 8, "m1")}</svg>
  <svg class="cinta abajo" viewBox="0 0 1440 330" fill="none" aria-hidden="true">${cinta("M204 112C420 56 560 220 860 140S1260 56 1540 140", 32)}${rodillo(196, 162, -8, "m2")}</svg>
  <div class="wrap hero-txt">
    <p class="ceja">${T.linea}</p>
    <h1>Impreso con <span class="sobre" data-t="orgullo">orgullo</span> en Chosica</h1>
    <p class="lead">${T.lead}</p>
    <p class="acciones"><a class="btn" href="${WA}" ${ext}>${icoWa} Pedir cotización</a><a class="btn btn-linea" href="#productos">Ver productos</a></p>
  </div>
</section>

<section class="ventajas" aria-label="Ventajas"><ul class="wrap">
  ${VENTAJAS.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join("\n  ")}
</ul></section>

<section class="productos" id="productos"><div class="wrap">
  <h2>${T.prod}</h2><p class="sub">${T.prodSub}</p>
  <ul class="rejilla">
    ${PRODUCTOS.map(p => `<li><a href="${waProd(p[0])}" ${ext}><span class="marco">${foto(p)}</span><h3>${p[0]}</h3><p>${p[1]}</p></a></li>`).join("\n    ")}
  </ul>
</div></section>

<section class="tienda" id="tienda">
  <div class="wrap"><h2>${T.neg}</h2></div>
  <ul>${NEGOCIOS.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join("")}</ul>
</section>

<section class="pasos" id="pedir"><div class="wrap">
  <h2>${T.pasos}</h2>
  <ol>${PASOS.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join("")}</ol>
</div></section>

<section class="web"><div class="wrap">
  <img src="../../paginas-web/assets/img/portafolio/restaurante-pc.webp" alt="Ejemplo de página web para un restaurante" loading="lazy">
  <div><h2>${T.web}</h2><p>${T.webTxt}</p><a class="btn" href="/paginas-web/">Ver planes y ejemplos</a></div>
</div></section>

<section class="opiniones"><div class="wrap">
  <h2>${T.op}</h2>
  <ul>${opiniones()}</ul>
</div></section>

<section class="contacto" id="contacto">
  <svg class="cinta" viewBox="0 0 1440 250" fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${cinta("M-80 90C200 0 420 170 720 80S1240 10 1540 90", 34)}</svg>
  <div class="wrap">
    <div><h2>${T.con}</h2><p class="acciones"><a class="btn" href="${WA}" ${ext}>${icoWa} Escribir por WhatsApp</a><a class="btn btn-linea" href="${MAPA}" ${ext}>Cómo llegar</a></p></div>
    ${datos()}
  </div>
</section>`;

/* ---------- C: Geométrico ---------- */
const FORMAS = {
  q: '<path d="M0 0H100A100 100 0 0 1 0 100Z"/>',
  t: '<path d="M0 0H100L0 100Z"/>',
  c: '<circle cx="50" cy="50" r="50"/>',
  h: '<path d="M0 0H100A50 50 0 0 1 0 0Z"/><path d="M0 50H100A50 50 0 0 1 0 50Z"/>',
  s: '<path d="M0 22 22 0H8L0 8ZM0 50 50 0H36L0 36ZM0 78 78 0H64L0 64ZM6 100 100 6V0H92L0 92V100ZM34 100 100 34V20L20 100ZM62 100 100 62V48L48 100ZM90 100 100 90V76L76 100Z"/>',
  f: '<path d="M0 0H100V100H0Z"/>',
};
const forma = (k, color, rot = 0, bg = "") => `<svg class="f" viewBox="0 0 100 100" fill="var(--${color})"${bg ? ` style="background:var(--${bg})"` : ""} aria-hidden="true"><g transform="rotate(${rot} 50 50)">${FORMAS[k]}</g></svg>`;
const fotoC = (i, cls = "") => `<span class="fc ${cls}"><img src="${g(PRODUCTOS[i][2])}" alt="" width="${PRODUCTOS[i][3]}" height="${PRODUCTOS[i][4]}"></span>`;
const GLIFOS = [["q", "azul", 0], ["t", "rojo", 90], ["c", "amarillo", 0], ["s", "azul", 0], ["q", "rojo", 180], ["h", "marino", 0], ["t", "amarillo", 0], ["q", "azul", 270]];
const C = `<section class="hero" id="inicio"><div class="wrap">
  <div class="hero-txt">
    <p class="ceja">${T.linea}</p>
    <h1>Impreso con orgullo en Chosica</h1>
    <p class="lead">${T.lead}</p>
    <p class="acciones"><a class="btn" href="${WA}" ${ext}>${icoWa} Pedir cotización</a><a class="btn btn-linea" href="#productos">Ver productos</a></p>
  </div>
  <div class="mosaico">
    ${[
      forma("f", "amarillo"), forma("s", "azul"), forma("q", "azul", 90), forma("t", "rojo", 90),
      '<span class="fc grande"><img src="../../assets/img/fachada.webp" alt="Fachada azul y amarilla de la imprenta en Chosica" width="1500" height="999" fetchpriority="high"></span>', forma("q", "celeste", 180), forma("f", "marino"),
      fotoC(3), forma("q", "rojo", 0),
      forma("t", "azul", 270), forma("q", "amarillo", 270, "marino"), fotoC(0), forma("c", "azul", 0, "celeste"),
    ].join("\n    ")}
  </div>
</div></section>

<section class="cotiza" aria-labelledby="cot"><div class="wrap">
  <h2 id="cot">Pide tu precio ahora</h2>
  <form class="cotizador">
    <label>¿Qué quieres imprimir?<select name="producto">${PRODUCTOS.map(p => `<option>${p[0]}</option>`).join("")}<option>Otra cosa</option></select></label>
    <label>¿Cuántos?<input name="cantidad" type="text" inputmode="numeric" placeholder="Ej. 100" autocomplete="off"></label>
    <button class="btn" type="submit">${icoWa} Enviar por WhatsApp</button>
  </form>
</div></section>

<section class="productos" id="productos"><div class="wrap">
  <div class="tit"><h2>${T.prod}</h2><p>${T.prodSub}</p></div>
  <ul class="rejilla">
    ${PRODUCTOS.map((p, i) => `<li><a href="${waProd(p[0])}" ${ext}><span class="marco">${foto(p)}</span><span class="txt"><span><h3>${p[0]}</h3><p>${p[1]}</p></span>${forma(...GLIFOS[i])}</span></a></li>`).join("\n    ")}
  </ul>
</div></section>

<section class="ventajas" aria-label="Ventajas"><ul class="wrap">
  ${VENTAJAS.map(([t, d], i) => `<li>${forma(["q", "c", "t"][i], ["azul", "amarillo", "rojo"][i], [0, 0, 0][i])}<span><b>${t}</b>${d}</span></li>`).join("\n  ")}
</ul></section>

<section class="tienda" id="tienda"><div class="wrap">
  <h2>${T.neg}</h2>
  <ul>${NEGOCIOS.map(([t, d], i) => `<li><span class="friso">${[
    [forma("q", "amarillo", 0), forma("s", "celeste"), forma("t", "rojo", 180)],
    [forma("c", "marino"), forma("t", "azul", 90), forma("q", "rojo", 90)],
    [forma("s", "amarillo"), forma("q", "celeste", 180), forma("c", "amarillo")],
  ][i].join("")}</span><h3>${t}</h3><p>${d}</p></li>`).join("")}</ul>
</div></section>

<section class="pasos" id="pedir"><div class="wrap">
  <h2>${T.pasos}</h2>
  <ol>${PASOS.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join("")}</ol>
</div></section>

<section class="web"><div class="wrap">
  <div><h2>${T.web}</h2><p>${T.webTxt}</p><a class="btn btn-amarillo" href="/paginas-web/">Ver planes y ejemplos</a></div>
  <img src="../../paginas-web/assets/img/portafolio/restaurante-pc.webp" alt="Ejemplo de página web para un restaurante" loading="lazy">
</div></section>

<section class="opiniones"><div class="wrap">
  <h2>${T.op}</h2>
  <ul>${opiniones()}</ul>
</div></section>

<section class="contacto" id="contacto"><div class="wrap">
  <div><h2>${T.con}</h2><p class="acciones"><a class="btn" href="${WA}" ${ext}>${icoWa} Escribir por WhatsApp</a><a class="btn btn-linea" href="${MAPA}" ${ext}>Cómo llegar</a></p></div>
  ${datos()}
</div></section>`;

/* ---------- The chosen direction: a press on the shop's blue wall ---------- */
const PRENSA = `<section class="hero" id="inicio">
  <div class="escena">
    <picture><source media="(max-width:1000px)" srcset="movil.webp" width="1000" height="1900"><img src="portada.webp" alt="Una máquina de imprenta saca una hoja amarilla que dice: más de 50 años imprimiendo en Chosica" width="2400" height="1240" fetchpriority="high"></picture>
    <video muted loop playsinline preload="none" data-pc="portada.mp4" data-movil="movil.mp4" aria-hidden="true" tabindex="-1"></video>
  </div>
  <button class="pausa" type="button" aria-pressed="false" aria-label="Pausar la animación" hidden><svg class="pause" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg><svg class="play" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button>
  <div class="wrap hero-txt">
    <h1>Impreso con <em>orgullo</em> en Chosica</h1>
    <p class="lead">Cajas y bolsas con tu logo, invitaciones, sellos y copias. Desde una sola fotocopia hasta el millar.</p>
    <p class="acciones"><a class="btn" href="${WA}" ${ext}>${icoWa} Pedir cotización</a><a class="enlace" href="#productos">Ver productos</a></p>
  </div>
</section>

<section class="vale wrap" aria-labelledby="cot">
  <form class="cotizador">
    <h2 id="cot">Pide tu precio ahora</h2>
    <label>¿Qué quieres imprimir?<select name="producto">${PRODUCTOS.map(p => `<option>${p[0]}</option>`).join("")}<option>Otra cosa</option></select></label>
    <label>¿Cuántos?<input name="cantidad" type="text" inputmode="numeric" placeholder="Ej. 100" autocomplete="off"></label>
    <button class="btn" type="submit">${icoWa} Enviar por WhatsApp</button>
  </form>
  <ul class="ventajas">
    ${VENTAJAS.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join("\n    ")}
  </ul>
</section>

<section class="productos" id="productos"><div class="wrap">
  <div class="tit"><h2>${T.prod}</h2><p>${T.prodSub}</p></div>
  <ul class="rejilla">
    ${PRODUCTOS.map(p => `<li><a href="${waProd(p[0])}" ${ext}>${foto(p)}<span class="txt"><h3>${p[0]}</h3><p>${p[1]}</p></span></a></li>`).join("\n    ")}
  </ul>
</div></section>

<section class="logo"><div>
  <img src="volantes.webp" alt="Pila de volantes recién impresos que dicen: tu logo aquí" width="1400" height="1100" loading="lazy">
  <div class="logo-txt"><h2>Pon tu logo en todo lo que entregas</h2><p>Volantes, tarjetas, sellos, cajas y bolsas. En cajas y bolsas, tu logo desde 20 soles.</p><a class="btn" href="${wa("Hola, quiero cotizar impresos con mi logo.")}" ${ext}>${icoWa} Cotizar con mi logo</a></div>
</div></section>

<section class="tienda" id="tienda"><div class="wrap">
  <h2>${T.neg}</h2>
  <img class="foto" src="../../assets/img/fachada.webp" alt="Fachada azul y amarilla de la imprenta en Av. 28 de Julio 422, Chosica" width="1500" height="999" loading="lazy">
  <ul>${NEGOCIOS.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join("")}</ul>
</div></section>

<section class="pasos" id="pedir"><div class="wrap">
  <h2>${T.pasos}</h2>
  <ol class="continuo">${PASOS.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join("")}</ol>
</div></section>

<section class="web"><div class="wrap">
  <div><h2>${T.web}</h2><p>${T.webTxt}</p><a class="btn" href="/paginas-web/">Ver planes y ejemplos</a></div>
  <img src="../../paginas-web/assets/img/portafolio/restaurante-pc.webp" alt="Ejemplo de página web para un restaurante" loading="lazy">
</div></section>

<section class="opiniones"><div class="wrap">
  <h2>${T.op}</h2>
  <ul>${opiniones()}</ul>
</div></section>

<section class="contacto" id="contacto">
  <img src="rodillos.webp" alt="" width="2400" height="900" loading="lazy">
  <div class="wrap"><h2>${T.con}</h2>${datos()}
  <p class="acciones"><a class="btn" href="${WA}" ${ext}>${icoWa} Escribir por WhatsApp</a><a class="enlace" href="${MAPA}" ${ext}>Cómo llegar</a></p></div>
</section>`;

/* ---------- Comparison page ---------- */
const NOTAS = {
  a: ["Seria y de oficio. La foto de la máquina manda.", "Tus diseños 1, 4 y 5, con la estructura de Vistaprint.", "Necesita una buena foto de la máquina de la tienda."],
  b: ["Creativa y con color. Se entiende «imprenta» al instante.", "Tus diseños 3 y 2, con la estructura de Ooprint.", "Arriba puedes cambiar entre tintas CMYK y los colores de la tienda."],
  c: ["Moderna y ordenada. Pide precio en la primera pantalla.", "Tu diseño 6, con la estructura de Onlineprinters.", "Es la que menos depende de tener fotos nuevas."],
};
const comparar = `<!doctype html>
<html lang="es-PE">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Comparar bocetos | Imprenta María Auxiliadora</title>
<link rel="icon" href="../assets/img/favicon.png">
<link rel="stylesheet" href="comun.css">
<style>
body{font-family:'Figtree',sans-serif;background:#e9ebef;color:#16181d;padding-block:40px 64px}
h1{font-size:clamp(1.8rem,4vw,2.6rem);line-height:1.1;letter-spacing:-.02em}
.wrap{max-width:1500px}
.intro{max-width:60ch;margin:10px 0 32px}
.tres{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
article{background:#fff;border-radius:12px;padding:20px;display:flex;flex-direction:column}
h2{font-size:1.35rem;margin-bottom:10px}
.vistas{display:grid;grid-template-columns:1fr 23%;gap:10px;align-items:start;margin-bottom:16px}
.vistas img{border:1px solid #cfd3da;border-radius:6px;width:100%}
article ul{list-style:disc;padding-left:20px;margin-bottom:18px}
article li{margin-bottom:4px}
.abrir{margin-top:auto;background:#16181d;color:#fff;border-radius:8px;min-height:48px;display:grid;place-items:center;font-weight:700}
.abrir:hover{background:#3a3f4a}
:focus-visible{outline:3px solid #1339C9;outline-offset:3px}
@media (max-width:1000px){.tres{grid-template-columns:1fr}}
</style>
</head>
<body><main class="wrap">
<h1>Tres bocetos para la nueva portada</h1>
<p class="intro">Los textos y los productos son los mismos en los tres. Fíjate solo en el diseño: cuál se parece más a la imprenta y en cuál encuentras antes lo que buscas.</p>
<div class="tres">
${Object.keys(NOMBRES).map(k => `<article><h2>${k.toUpperCase()}. ${NOMBRES[k]}</h2>
<div class="vistas"><img src="capturas/${k}-pc.webp" alt="Boceto ${k.toUpperCase()} en ordenador" width="1440" height="1500"><img src="capturas/${k}-movil.webp" alt="Boceto ${k.toUpperCase()} en celular" width="375" height="1700"></div>
<ul>${NOTAS[k].map(n => `<li>${n}</li>`).join("")}</ul>
<a class="abrir" href="${k}/">Abrir boceto ${k.toUpperCase()}</a></article>`).join("\n")}
</div>
</main></body>
</html>
`;

const save = (f, s) => { mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); writeFileSync(path.join(OUT, f), s); };
save("a/index.html", pagina("a", A));
save("b/index.html", pagina("b", B, '<button type="button" data-tintas-btn>Colores de la tienda</button>'));
save("c/index.html", pagina("c", C));
save("prensa/index.html", pagina("prensa", PRENSA));
save("comparar/index.html", comparar.replaceAll('="comun.css"', '="../comun.css"').replaceAll('"../assets', '"../../assets').replaceAll('src="capturas', 'src="../capturas').replace(/href="([abc])\/"/g, 'href="../$1/"'));
save("index.html", '<!doctype html><html lang="es-PE"><meta charset="utf-8"><meta name="robots" content="noindex"><title>4 opciones para la nueva web | Imprenta María Auxiliadora</title><meta http-equiv="refresh" content="0;url=prensa/"><p><a href="prensa/">Ver el boceto</a></p></html>\n');
console.log("bocetos: a, b, c, index");
