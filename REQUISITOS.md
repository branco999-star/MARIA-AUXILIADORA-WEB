# Requisitos — Web Imprenta "María Auxiliadora"

## Objetivo
Web de una sola página para la Imprenta, Librería y Bazar "María Auxiliadora" (Chosica, Lima). Debe mostrar todo lo que hace el negocio y conseguir que el visitante **pida una cotización por WhatsApp**.

- **Público:** negocios que necesitan cajas, bolsas, boletas y almanaques con su logo; familias que organizan eventos (bautizos, matrimonios, 15 años, baby shower); colegios y padres de familia (diplomas y cuadros de promoción); vecinos de Chosica (copias, útiles, artículos religiosos).
- **Acción principal:** escribir por WhatsApp al 999 759 353.

## Base de diseño
- La base es la web anterior, en `referencia/imprentamariaauxiliadora.html`. Se conservan su diseño, sus secciones, sus colores, la tipografía Outfit y sus textos.
- **Tono:** cercano, colorido y comercial, como la fachada de la tienda (azul, amarillo y rojo).
- **Lo memorable:** la foto real de la fachada azul y amarilla en la portada, ligeramente girada, con tarjetas flotantes.
- **Colores de la fachada:** las palabras destacadas de los títulos van en azul con un trazo de rotulador amarillo debajo (en modo oscuro, en amarillo). Sin degradados morados ni fucsias.

## Requisitos

### Contenido y secciones
- [x] Barra superior con dirección, WhatsApp, horario y "autorizada por SUNAT"
- [x] Menú con logo y enlaces a Servicios, Promociones, Productos, Cuadros y Contacto
- [x] Portada con título, oferta de 10 % por la web, botón de WhatsApp y foto de la fachada
- [x] Sección "Tres negocios en una sola tienda" (Imprenta, Librería, Bazar)
- [x] Sección "Todo lo que hacemos" con los servicios
- [x] Galería de 21 promociones con filtros por categoría
- [x] En «Todos» solo se ven las 8 primeras promociones y un botón «Ver las 21 promociones» muestra el resto (los filtros por categoría muestran todas las suyas)
- [x] Al pulsar una promoción se abre en grande con botón "Pedir esto por WhatsApp"
- [x] Sección "Productos estrella"
- [x] Galería de 16 cuadros de promoción en tres líneas (Elegancia/Brillante, Súper Biomadera 3D, Biomadera)
- [x] Sección "Pedir es en 3 pasos"
- [x] Contacto con dirección, WhatsApp, otro celular, correo, horario, formas de pago y enlace a Google Maps
- [x] Formulario de cotización que abre WhatsApp con el mensaje ya escrito
- [x] Pie con razón social y RUC
- [x] Botón flotante de WhatsApp siempre visible

### Funcionamiento
- [x] Todos los enlaces de WhatsApp van al 51 999 759 353
- [x] El menú se convierte en hamburguesa en móvil y se cierra al elegir una sección
- [x] Todos los enlaces internos llevan a una sección que existe
- [x] Los filtros de la galería muestran solo la categoría elegida
- [x] La vista ampliada se maneja con teclado (Enter, flechas, Escape) y devuelve el foco al cerrar
- [x] El formulario exige el nombre y no guarda datos
- [x] Modo oscuro: sigue la configuración del sistema y tiene un botón sol/luna en el menú que recuerda la elección
- [x] El modo oscuro cumple contraste AA y no altera las fotos de productos
- [x] En «Todo lo que hacemos», los servicios con material se muestran en un carrusel 3D de tarjetas (foto real, título y contador de fotos/vídeos); al tocar una tarjeta se abre su galería, usable con teclado
- [x] El fondo del carrusel cambia de color con cada tarjeta (paleta de marca) y la tarjeta activa se balancea suavemente (inspirado en el shot "EdTech Mascot Character Animation" de Abron Studio, sin mascota)
- [x] Encima del carrusel hay un solo botón «Toca aquí y mira todos los servicios». Al pulsarlo, los 27 servicios salen como iconos de colores desde el centro del panel, sobre un fondo oscuro de cuadritos (7 columnas con la ✕ en el centro en escritorio; 4 por fila con la ✕ arriba a la derecha en móvil; el recuadro crece si el panel no cabe). Al tocar un icono se cierra el panel y se salta a la tarjeta de ese servicio.
- [x] Nuevos servicios con galería de fotos: Impresiones y copias, Diagramación, Sellos, Serigrafía, Enmicados, Empastados, Corte y anillado y Tarjetas y volantes (salen de la lista simple de servicios)
- [x] En la foto del empastado se difuminan los nombres de los alumnos y la docente (datos personales); el resto de la foto no cambia
- [x] Se difuminan nombres, teléfonos, correos y direcciones en Diseño gráfico, Tarjetas y volantes y Placas de reconocimiento
- [x] Nuevos servicios con fotos propias: Placas de reconocimiento (6), Copas personalizadas (1, recortada sin la pantalla del móvil) e Imágenes de santos (1 vídeo)
- [x] Servicios con fotos genéricas de dominio público (CC0, fuentes en tools/genericas-fuentes.json): Sobres y folders, Agendas, Libros contables, Cintas de embalaje y film, Escaneos y Tipeos; Creación de páginas web usa capturas de esta web
- [x] Diplomas: un diploma por plantilla (5), con caras, nombres, fotos de grupo y listas de alumnos difuminadas. Ya no queda lista simple de servicios: los 27 tienen galería
- [x] En el móvil, las fotos de cada servicio se pasan deslizando el dedo a izquierda o derecha (también siguen las flechas)
- [x] La etiqueta «Servicios» es más grande que las de las demás secciones y más llamativa (degradado rojo de marca, estrella y brillo)
- [x] Las galerías de Diplomas (6 cuadros), Copas personalizadas (2), Imágenes de santos (1) y Cirios, velas y velones (1) suman fotos del catálogo de la propia web
- [x] El contador de fotos y vídeos de cada tarjeta coincide con su galería
- [x] El panel de servicios se cierra con la ✕ central, con Escape o al tocar el fondo, y el foco vuelve al botón.
- [x] El carrusel se mueve con esos botones, flechas, teclas ← → y deslizando en móvil; avanza solo cada 3,5 s cuando está a la vista, se pausa con el ratón o el foco encima, deja de avanzar solo en cuanto el visitante lo usa y no se mueve solo con «reducir movimiento»
- [x] La galería no descarga nada hasta que se abre una categoría (salvo las 8 miniaturas de portada del carrusel)
- [x] Para regenerar la galería tras cambiar las carpetas: `FFMPEG=<ruta a ffmpeg.exe> node tools/build-gallery.mjs` (con `npm run serve` en marcha)

- [x] Nuevo servicio «Vídeos promocionales» (28 servicios): en la lista de Imprenta, en el panel de iconos (la ✕ ocupa 3 filas y los 3 últimos quedan centrados), en el carrusel con 3 vídeos de muestra y en el formulario de cotización. Sin precio en la web (se cotiza por WhatsApp)
- [x] Los vídeos de muestra solo llevan música propia (nada de «Feliz Navidad» ni canciones con derechos). Originales en la carpeta «Videos promocionales» (excluida de git)

- [x] La web no usa morado ni fucsia (salvo los colores oficiales de Yape y Tunki en las formas de pago)

### Calidad
- [x] HTML semántico: `header`, `nav`, `main`, `section`, `footer`; un solo `h1` y títulos sin saltos de nivel
- [x] Sin scroll horizontal a 375 px
- [x] Zonas táctiles de al menos 44×44 px en móvil
- [x] Contraste AA y sin violaciones graves ni críticas de accesibilidad (axe)
- [x] Foco visible en todo lo que se puede pulsar
- [x] Respeta `prefers-reduced-motion`
- [x] SEO: `title`, `meta description`, `lang`, `viewport`, favicon y Open Graph
- [x] Imágenes WebP con `width`/`height` y `loading="lazy"` salvo las primeras visibles
- [x] Página inicial de menos de 1,5 MB
- [x] Consola sin errores y sin recursos 404

### Campaña Almanaques 2027 (portada)
- [x] La portada cambia sola cada 15 segundos entre 7 escenas: fachada → 3 vídeos de almanaques (cada vez con más presencia de la campaña) → páginas web → horario de atención → pagos y datos de la empresa
- [x] Escena 5, anuncio «Tu negocio ahora en internet»: el anuncio de páginas web y un botón «Quiero mi página web» (WhatsApp con el mensaje listo)
- [x] Escena 6, anuncio «Estamos atendiendo»: lunes a sábado de 8:00 a.m. a 8:00 p.m., botones «Escríbenos» (WhatsApp) y «Cómo llegar» (Google Maps)
- [x] Escena 7, anuncio de pagos: Yape, Plin, BCP y BBVA, MAYOR GRAF S.A.C. con RUC, y las cuentas (BCP, CCI y BBVA) en texto que se puede copiar
- [x] Los anuncios salen de la carpeta «PORTADA-PAGINA DE INICIO» (PDF originales sin tocar, excluidos de git); se convirtieron a WebP sin metadatos en assets/img/
- [x] Los vídeos se ven en una tarjeta vertical tipo móvil y solo se descargan cuando les toca
- [x] Los vídeos tienen sonido: empiezan silenciados (los navegadores no permiten reproducir sonido automáticamente) y el botón de altavoz o la burbuja «Toca para escuchar» lo activan para toda la visita
- [x] Los vídeos de las galerías también tienen sonido (salvo el de Bolsas kraft, que no tiene audio en el original)
- [x] Botones de WhatsApp de la campaña con el mensaje "Hola, quiero cotizar almanaques 2027 para mi negocio."
- [x] Avanza sola desde la primera escena (aunque el ratón esté encima); barras de progreso, flechas sutiles ‹ › y botón de pausa para navegar
- [x] Con "movimiento reducido" activado las escenas siguen avanzando, pero sin animaciones ni vídeo automático
- [x] En las escenas de la campaña, «Mira el catálogo» sustituye a «Ver modelos»; la galería de Almanaques (3 vídeos) sigue en el carrusel de Servicios
- [x] Para regenerar los clips de la portada: `FFMPEG=<ruta a ffmpeg.exe> node tools/build-hero-clips.mjs`

### Catálogo de calendarios 2027 (visor propio)
Origen: catálogo FlipHTML5 "CATALOGO CALENDARIO NAVARRETE 2027" (68 páginas). Cambios pedidos: la página 1 pasa a ser la portada propia de la imprenta y se quitan las páginas 67 (agendas Navarrete) y 68 (contraportada Navarrete). Resultado: 66 páginas.
- [x] Botón «Mira el catálogo» en las 3 escenas de la campaña de la portada y en una franja destacada propia («Catálogo de calendarios 2027», antes de Promociones) con la portada en 3D
- [x] La portada del catálogo de la escena 4 se puede pulsar y abre el catálogo
- [x] Franja roja «Nuevo: Catálogo de calendarios 2027 · Míralo aquí» encima de todo (lo primero que se ve al entrar), que abre el catálogo
- [x] Mini portada flotante abajo a la izquierda (WhatsApp sigue a la derecha) que abre el catálogo; se puede cerrar y no reaparece en la misma visita; se aparta con el menú móvil abierto
- [x] En escritorio la mini portada flotante es más grande (112 px de ancho, antes 78 px); en móvil mantiene su tamaño
- [x] El catálogo se abre en un visor a pantalla completa con efecto de pasar página (libro abierto a doble página en escritorio, una página en móvil)
- [x] Al pasar página suena un susurro de papel generado en el navegador (sin archivos de audio); el botón «Sonido» del visor lo silencia y la elección se recuerda en las siguientes visitas
- [x] Botones para ir directamente a la portada (|‹) y a la última página (›|)
- [x] Se navega con flechas, teclado (← →), deslizando el dedo y con un índice por secciones (Cromos, Anuales, Decorativos, Edinas, Cuatrimestrales, Escritorio, Tarjeta, Pared y bolsillo, Imágenes 2027)
- [x] Contador "Página N de 66" y botón de WhatsApp que pide el modelo citando la página que se está viendo
- [x] Ampliar una página para leer los códigos (zoom)
- [x] Enlace directo para compartir: `#catalogo` abre el catálogo (y `#catalogo-12` en la página 12); la franja usa el ancla `#calendarios-2027`
- [x] Las páginas solo se descargan al abrir el catálogo y de forma progresiva (la actual y las vecinas)
- [x] Usable con teclado y lector de pantalla; Escape cierra y el foco vuelve al botón que lo abrió
- [x] Con «reducir movimiento» las páginas cambian sin animación de giro
- [x] Para regenerar las páginas: `FFMPEG=<ruta a ffmpeg.exe> node tools/build-catalog.mjs <carpeta con p01.webp…p68.webp> <portada.jpg>`

## Supuestos
- La paleta se centra en los colores de la fachada: azul, amarillo y rojo (con azul oscuro y rojo oscuro de apoyo). Se quitan el rosa y el morado; verde y naranja se mantienen solo como acentos. Solo se oscurecen los colores que no cumplan el contraste AA.
- Los textos se toman tal cual de la web anterior; se consideran ya revisados.
- Los datos de contacto, el RUC, la oferta del 10 %, "delivery gratis" y "tu logo desde 20 soles" se dan por vigentes.
- Las imágenes son las mismas de la web anterior (ya optimizadas en WebP, sin metadatos).
- Catálogo: "en la primera página un botón «Mira el catálogo»" se interpreta como la portada de la web (las escenas de la campaña), que es lo primero que se ve. Se usa un visor propio en vez de incrustar FlipHTML5 para no mostrar publicidad ni la marca del proveedor, y para que cargue rápido.
- Catálogo: las páginas interiores conservan el texto lateral pequeño "Calendarios Navarrete 2027", que forma parte de la imagen original.

## Cambios respecto a la web anterior
- Separada en `index.html`, `css/`, `js/` y `assets/img/` (antes era un solo archivo de 2,2 MB con las imágenes en base64).
- Imágenes con carga diferida: al abrir la página solo se descargan el logo y la fachada.
- Contraste AA: se oscurecieron los colores que no se leían bien con texto blanco (etiquetas rosa, verde y naranja; tarjetas de "Productos estrella" con degradado claro; Plin). Los botones de WhatsApp mantienen su verde y pasan a tener el texto oscuro.
- Accesibilidad: estructura `header`/`nav`/`main`, títulos sin saltos de nivel, foco visible, filtros de 44 px y vista ampliada usable con teclado.
- Corregidos: la tarjeta flotante "Copias A4/A3" tapaba texto en tablet, el botón del menú móvil tenía el icono descolocado y en móvil los controles de la vista ampliada tapaban la imagen.
- Añadidos: imagen para compartir en redes (`og.jpg`), icono para iPhone y etiquetas Open Graph.

## Datos pendientes
- La web está en https://www.imprentamariaauxiliadora.com/ (dominio propio; también responde en mariaauxiliadora-ruby.vercel.app). Ya puesta en `og:url`, `og:image` y `canonical`.
- Confirmar que siguen vigentes: oferta del 10 % por la web y "Graduación 2026". (Antigüedad confirmada por el dueño el 2026-12-13: "Más de 50 años", en el pie.)
- Los vídeos y PDFs de las carpetas de material original no se usan todavía. Para añadir vídeos hace falta `ffmpeg` (no instalado).

## Servicio de páginas web y Google (2026-11-29)

- [x] `/paginas-web/`: planes, paquetes web + impresos y ejemplos. **Esta es la versión principal y se edita aquí** (la copia de `NEGOCIOS/PÁGINAS WEB` ya no se toca)
- [x] Enlaces desde la escena 5 de la portada, Servicios, Productos, el pie y el menú móvil
- [x] `robots.txt`, `sitemap.xml` y datos estructurados con los datos ya publicados
- [x] `.vercelignore` permite publicar lo nuevo
- [x] Anuncio de la portada: la franja «¿Quieres ver un ejemplo?» lleva a los planes (en pantallas anchas); en ordenador la imagen se ve grande (hasta 1040 px)
- [x] Servicios → «Creación de páginas web»: la galería muestra primero los 4 planes con captura y precio (los mismos que `/paginas-web/`) y un botón a la página completa
- [x] Catálogo de páginas web (16 páginas) en el mismo visor que el de calendarios: se abre desde la galería «Creación de páginas web», desde `/paginas-web/` y con el enlace `#catalogo-web`
- [x] El catálogo toma precios y textos de `/paginas-web/`; un test avisa si dejan de coincidir. Para rehacerlo, con el servidor en marcha: `node tools/catalogo-web/build.mjs [archivo.pdf]`
- [x] Interruptor de campaña: `data-campana="calendarios"` o `"web"` en la etiqueta `<html>` de `index.html`. Cambia la franja roja, la mini portada, la franja grande y el orden de la portada. Vista previa sin publicar nada: `/?campana=web`
- [x] Sección «Web + impresos» destacada en `/paginas-web/` (fondo azul, ilustración, sellos de ahorro, acceso desde la portada y el menú)
- [x] Cada plan dice para quién es («Ideal si…»), en la página y en el catálogo; la etiqueta «Recomendado» se queda en Negocio
- [x] Anuncio «Tu negocio en internet» entre Promociones y Productos estrella: barra de navegador que cambia de rubro (con botón de pausa; quieta con «reducir movimiento») y franja de rubros en `/paginas-web/`
- [x] Las direcciones de ejemplo llevan espacios («TU RESTAURANTE») para no enviar a nadie a webs ajenas: tunegocio.com ya es de otra persona
- [x] Imagen cuadrada del anuncio: `node tools/anuncio-cuadrado/build.mjs <archivo.jpg>` (con el servidor en marcha)
- [x] Anuncio de la portada sin huecos en ningún tamaño: en celular y tablet, debajo de los botones salen 4 capturas con «Ver ejemplo» (sin precios); la portada no cambia de altura entre escenas
- [x] Precios a pedido: en público solo «Desde S/ 247» y el total de las tres promociones; un test vigila que no aparezca ningún otro. La lista completa está fuera del proyecto
- [x] Promoción web + impresos vigente todo 2027, sin fecha a la vista: se oculta sola al acabar el 31 de diciembre de 2027 (hora de Perú). Dice «Llévate todo por», nunca «gratis», porque el cliente paga el paquete
- [x] La página avisa de que la renovación se comunica por escrito antes de empezar
- [x] En los planes hay un botón «Volver al inicio» arriba y otro al final, que llevan a la portada de la imprenta
- [ ] Alta en Google Search Console y envío del sitemap

## Carpeta de modelos de ejemplo (`paginas-web/ejemplos/`, 2026-12-11)

Cada modelo de web nuevo (restaurante, peluquería…) va en su propia carpeta `paginas-web/ejemplos/<modelo>/`, con todo lo suyo: `index.html`, su CSS, su JS e `img/`. Las fuentes se comparten en `paginas-web/assets/fonts/`.

- Los modelos se crean en el proyecto del portafolio (`NEGOCIOS/PÁGINAS WEB/planes/<modelo>/`) y se envían aquí con `node tools/enviar-ejemplo.mjs <modelo> "nombre con tildes"` (por ejemplo `peluqueria "peluquería"`), ejecutado desde allí. El script adapta las rutas y la franja de ejemplo (sin precio del plan, con «Quiero una así» al 999 759 353). Si se vuelve a enviar, la carpeta del modelo se reemplaza entera.
- Después, aquí: tarjeta en `paginas-web/index.html` con clase `plan plan-ejemplo` (el catálogo y los tests de los 4 planes la ignoran), capturas en `paginas-web/assets/img/portafolio/`, tests y commit.
- [x] Restaurante en `/paginas-web/ejemplos/restaurante/`. La dirección antigua `/paginas-web/restaurante/` redirige allí.
- [x] Peluquería (plan Negocio, «Nébula Salón», inventado) en `/paginas-web/ejemplos/peluqueria/`, con tarjeta en la página de planes. Solo la versión de Perú: esta web es para público de Perú e hispanohablante; las versiones de Italia van en otro portafolio.

## Bocetos de rediseño (rama `bocetos`, 2026-12-27)

Tres propuestas de página de inicio para comparar, en `bocetos/` (solo salen en la dirección de prueba de la rama `bocetos`; antes de unir a `main` hay que quitar `bocetos/` de `.vercelignore`). Mezclan los diseños elegidos (`material/referencia/disenos/`) con la estructura de Vistaprint, Ooprint y Onlineprinters. Mismos textos y productos en las tres; solo cambia el diseño.

| | Referencias | Estructura | Tono | Lo memorable |
|---|---|---|---|---|
| **A. Taller con orgullo** | 1, 4 y 5 | Vistaprint: portada con foto, categorías enseguida, bandas partidas | Oficio, seria, cálida | Portada azul marino con foto de máquina y una hoja con marcas de corte |
| **B. Tinta en movimiento** | 3 y 2 | Ooprint: portada centrada, 3 ventajas, cuadrícula 4×2 | Creativa, con color | Cinta de tintas que sale del rodillo y se mueve; se puede cambiar entre CMYK y los colores de la tienda |
| **C. Geométrico** | 6 | Onlineprinters: mosaico, cotizador a la vista, categorías en bloques | Moderna, ordenada | Mosaico de formas en azul, amarillo y rojo mezclado con productos |

- [x] Cada boceto funciona a 375, 768 y 1440 px, sin scroll horizontal y sin errores en consola
- [x] Sin violaciones graves de accesibilidad (axe)
- [x] Mucho más cortos que la web actual (13.001 px en ordenador): entre 4.400 y 4.800 px
- [x] Página para compararlos: `/bocetos/`

Supuestos: titular provisional «Impreso con orgullo en Chosica» (borrador, inspirado en la referencia 1). Huecos marcados: opiniones reales de clientes y foto de la máquina de la tienda (en el A se usa de momento la foto de la guillotina).

### Boceto único «La prensa» (`/bocetos/prensa/`)

Los tres anteriores no convencieron del todo y se pidió uno solo. A, B y C se conservan en `/bocetos/comparar/`.

- **Tono**: imprenta de verdad, directa y con los colores de la tienda (pared azul, amarillo y rojo del letrero, tintas CMYK).
- **Lo memorable**: una máquina de imprenta en 3D que imprime una hoja de «Más de 50 años imprimiendo en Chosica».
- **Referencias**: 1, 3 y 4 (máquina con rodillos y papel saliendo) y la estructura de Vistaprint y Onlineprinters (productos enseguida y pedir precio a la vista).
- [x] Portada legible sobre la imagen (contraste mínimo 4,5:1) de 375 a 1920 px; el texto no pisa la máquina
- [x] «Pide tu precio ahora» abre WhatsApp al 999 759 353 con producto y cantidad
- [x] Menú de celular que abre, cierra y responde a Escape
- [x] Sin scroll horizontal, sin errores en consola y sin fallos graves de accesibilidad (axe)
- La máquina es un dibujo 3D hecho para esta web (`bocetos/prensa/render.mjs` y `video.mjs`), no una foto de la máquina de la tienda.
- Provisional: el titular, las tres opiniones de clientes y que faltan el catálogo de calendarios, las galerías y los vídeos de la web actual.
