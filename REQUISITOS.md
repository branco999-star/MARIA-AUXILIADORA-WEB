# Requisitos — Web Imprenta "María Auxiliadora"

## Objetivo
Web de una sola página para la Imprenta, Librería y Bazar "María Auxiliadora" (Chosica, Lima). Debe mostrar todo lo que hace el negocio y conseguir que el visitante **pida una cotización por WhatsApp**.

- **Público:** negocios que necesitan cajas, bolsas, boletas y almanaques con su logo; familias que organizan eventos (bautizos, matrimonios, 15 años, baby shower); colegios y padres de familia (diplomas y cuadros de promoción); vecinos de Chosica (copias, útiles, artículos religiosos).
- **Acción principal:** escribir por WhatsApp al 999 759 353.

## Diseño «La máquina» (2026-12-27)
Elegido por el negocio entre cuatro bocetos. Sustituye al diseño anterior (portada con escenas, carrusel de servicios, promociones y cuadros en secciones propias).

- **Tono:** oficio y orgullo de imprenta, directo y con color.
- **Lo memorable:** una máquina de imprimir en 3D, con los rodillos girando, de la que sale una hoja con el logo y «Más de 50 años». La ilustración es propia; no es una foto de la máquina real.
- **Colores:** azul, amarillo y rojo de la fachada, con azul marino de apoyo. El cian, magenta, amarillo y negro solo aparecen en los rodillos, porque son las tintas de imprenta.
- **Letras:** Archivo (títulos) y Figtree (texto), servidas desde la propia web, con licencia libre (OFL).
- **Estructura:** portada → pedir precio → franja de temporada → productos → tienda → cómo pedir → páginas web → contacto.

## Requisitos

### Contenido y secciones
- [x] Portada con el titular «Todo para tu negocio, oficina y colegio» (propuesto por Branco el 2026-12-28; sustituye a «Impreso con orgullo en Chosica»), botón de WhatsApp y la máquina en movimiento, con botón de pausa; el celular descarga una imagen y un vídeo más ligeros
- [x] En la portada, sin bajar: «10 % de descuento pidiendo por la web», qué es la tienda (imprenta, librería y bazar en Chosica) y una línea de confianza (delivery gratis en Chosica y Chaclacayo, Yape y Plin, autorizada por SUNAT)
- [x] Precios a la vista en su tarjeta: tazas desde S/ 4.80, 1,000 volantes de 1/4 de hoja a S/ 100 y vídeos promocionales desde S/ 60
- [x] Graduación tiene tarjeta propia, que abre juntos los cuadros y los diplomas, sin fotos repetidas
- [x] El 10 % de descuento es solo para productos de imprenta (confirmado el 2026-12-28). Los textos de la web lo anuncian sin ese detalle, porque confundía; los mensajes de WhatsApp de cada producto solo lo piden en cajas, bolsas, invitaciones, sellos, tarjetas y volantes, copias, anillados, empastados, enmicados, boletas, serigrafía y diagramación
- [x] Contador de visitas de Vercel (sin cookies) en la portada y en `/paginas-web/`; solo funciona en la web publicada (`js/visitas.js`)
- [x] Las visitas propias no se cuentan: cada celular o PC de la imprenta abre una vez `/?no-contar=1` (`/?no-contar=0` lo deshace)
- [x] Un solo formulario corto, «Pide tu precio ahora» (producto y cantidad), con el 10 % de descuento por pedir desde la web; no trae ningún producto elegido, y abre WhatsApp con el mensaje escrito, que menciona el descuento si el producto es de imprenta; no guarda datos
- [x] Franja de temporada: catálogo de páginas web. La campaña de almanaques 2027 terminó el 2026-12-28 y se quitó de toda la web (franja, catálogo, servicios, formulario y pie)
- [x] Una sola sección de productos: los 11 más pedidos en grande y un botón «Ver los 29 servicios» con la lista completa. Va justo después de la portada, y cada producto lleva «Ver fotos» (o «Ver vídeos»)
- [x] Al tocar un producto se abren primero sus fotos, con un botón verde grande «Pedir por WhatsApp» siempre visible abajo
- [x] Al ampliar una foto o un vídeo, debajo aparece «Pedir esto por WhatsApp»; el mensaje dice qué producto y qué foto es
- [x] El botón «atrás» del celular cierra la foto, la galería o el catálogo sin salir de la web
- [x] «Ver productos» se ve en la portada también en el celular
- [x] Encima de los productos, aviso «También somos librería y bazar» con el botón «Pedir útiles»
- [x] Tazas (desde S/ 4.80) y polos están en la lista de servicios y en el formulario
- [x] En el celular, el botón flotante de WhatsApp es solo el icono, para no tapar textos
- [x] Los carteles de promociones (19) y los 16 cuadros de promoción están dentro de la galería de su producto. Se dejaron fuera 2 carteles de almanaques con calendarios de 2019 y 2022
- [x] Los beneficios de los cuadros dicen «Graduación 2027»
- [x] «Tres negocios en una sola tienda» (Imprenta, Librería, Bazar), con la foto de la fachada y las listas completas plegadas
- [x] «Pedir es fácil» en 3 pasos
- [x] «Tu negocio en internet»: ventana de navegador que enseña, uno a uno, los mejores ejemplos (seis como máximo, uno por tipo de negocio) en ordenador y en celular, con su dirección (www. TU PASTELERÍA .com). Desde el 2026-12-31: Mordisco, Bodas, Nébula, Migaluna, Chusco y Buril. Al tocar un negocio se queda en él y «Ver ejemplo» abre esa web. Con botón de pausa y quieta con «reducir movimiento». Las direcciones llevan espacios para no parecer un dominio de otra empresa
- [x] Seleccionados el 2026-12-28: Kuyay, María Auxiliadora Bodas, Nébula, Confeti y Buril. Volpizza se quitó hasta que esté terminada. «Trama» (imprenta) solo está en la página de planes, para no ofrecer webs a la competencia
- [x] Contacto con dirección, WhatsApp, otro celular, correo, horario, pagos, cuentas para transferir (plegadas), mapa, «Cómo llegar» y «Ver opiniones en Google»
- [x] «Lo que opinan de nosotros»: tres opiniones reales de clientes en Google Maps, copiadas palabra por palabra (leídas el 28-12-2026), con el apellido abreviado y enlace a todas. Solo de clientes: no se usan las del equipo ni la nota media, que las incluye
- [x] En el celular, la foto de cada producto va arriba y el texto debajo, sin taparla
- [x] La tarjeta de vídeos muestra el vídeo del catálogo que se abre, con un botón de reproducir
- [x] Todos los botones de WhatsApp son verdes
- [x] La tarjeta de volantes muestra un volante real (Cumbe) y la de bolsas, una bolsa con logo («Hard Rolls»), que también abre su galería. Trabajos propios confirmados por Branco el 25-12-2026
- [x] Los archivos de los calendarios 2027 siguen en el proyecto para la próxima campaña, pero no se publican (`.vercelignore`). Los enlaces antiguos (`#catalogo`, `#calendarios-2027`) llevan a la portada
- [x] Botón de WhatsApp siempre a mano: el de la portada al entrar y uno flotante al bajar
- [x] Pie con razón social, RUC y redes sociales

### Funcionamiento
- [x] Todos los enlaces de WhatsApp van al 51 999 759 353
- [x] El menú se convierte en hamburguesa en móvil y se cierra al elegir una sección
- [x] Todos los enlaces internos llevan a una sección que existe; los enlaces antiguos `#servicios`, `#promociones` y `#cuadros` abren la lista completa
- [x] La galería se maneja con teclado (Enter, flechas, Escape), deslizando el dedo en móvil, y devuelve el foco al cerrar
- [x] La galería no descarga nada hasta que se abre un producto
- [x] El número de fotos y vídeos de cada servicio coincide con su galería
- [x] Modo oscuro: sigue la configuración del sistema y tiene un botón que recuerda la elección; no altera las fotos de productos
- [x] Con «reducir movimiento» la máquina queda quieta y su vídeo no se descarga
- [x] Los servicios tienen galería, menos «Polos estampados», que abre WhatsApp hasta tener fotos. Las tazas y los imantados muestran la publicidad de negocios clientes tal cual (aprobado). En las demás fotos se difuminan nombres, teléfonos, correos, direcciones y caras; seis servicios usan fotos genéricas CC0 (fuentes en tools/genericas-fuentes.json)
- [x] «Vídeos para tu negocio» reúne los 7 mejores vídeos en cuatro grupos: publicidad (desde S/ 60), a partir de tu volante (sin precio hasta que lo confirme la tienda), volante animado (S/ 35 más con 1,000 volantes) y graduación (S/ 85). Sin campañas pasadas, sin niños reales y solo con música propia
- [x] Para regenerar la galería tras cambiar las carpetas: `FFMPEG=<ruta a ffmpeg.exe> node tools/build-gallery.mjs` (con `npm run serve` en marcha)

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

### Visor de catálogos (hasta el 2026-12-28 también el de calendarios 2027; ahora solo el de páginas web)
Origen: catálogo FlipHTML5 "CATALOGO CALENDARIO NAVARRETE 2027" (68 páginas). Cambios pedidos: la página 1 pasa a ser la portada propia de la imprenta y se quitan las páginas 67 (agendas Navarrete) y 68 (contraportada Navarrete). Resultado: 66 páginas.
- [x] Botón «Mira el catálogo» en la franja de temporada, con la portada del catálogo, que también se puede pulsar
- [x] El catálogo se abre en un visor a pantalla completa con efecto de pasar página (libro abierto a doble página en escritorio, una página en móvil)
- [x] Al pasar página suena un susurro de papel generado en el navegador (sin archivos de audio); el botón «Sonido» del visor lo silencia y la elección se recuerda en las siguientes visitas
- [x] Botones para ir directamente a la portada (|‹) y a la última página (›|)
- [x] Se navega con flechas, teclado (← →), deslizando el dedo y con un índice por secciones
- [x] Contador "Página N de 16" y botón de WhatsApp que pide el modelo citando la página que se está viendo
- [x] Ampliar una página para leer los códigos (zoom)
- [x] Enlace directo para compartir: `#catalogo-web` abre el catálogo (y `#catalogo-web-12` en la página 12)
- [x] Las páginas solo se descargan al abrir el catálogo y de forma progresiva (la actual y las vecinas)
- [x] Usable con teclado y lector de pantalla; Escape cierra y el foco vuelve al botón que lo abrió
- [x] Con «reducir movimiento» las páginas cambian sin animación de giro
- [x] Para regenerar las páginas: `FFMPEG=<ruta a ffmpeg.exe> node tools/build-catalog.mjs <carpeta con p01.webp…p68.webp> <portada.jpg>`

## Supuestos
- «Siempre a mano» para el botón de WhatsApp: mientras se ve la portada basta con su propio botón; el flotante aparece al bajar.
- El horario dice «Domingos cerrado», que es el habitual, aunque en la campaña de fin de año se abra algún domingo.
- La página `/paginas-web/` conserva su diseño anterior por ahora.
- El titular de la portada y los textos cortos nuevos son redacción propia, ya vista por el negocio en los bocetos.
- Catálogo: se usa un visor propio en vez de incrustar FlipHTML5 para no mostrar publicidad ni la marca del proveedor. Las páginas interiores conservan el texto lateral «Calendarios Navarrete 2027», que forma parte de la imagen original.

## Datos pendientes
- La web está en https://www.imprentamariaauxiliadora.com/ (dominio propio; también responde en mariaauxiliadora-ruby.vercel.app). Ya puesta en `og:url`, `og:image` y `canonical`.
- Confirmado el 2026-12-27: sigue vigente el 10 % por pedir desde la web y los cuadros pasan a «Graduación 2027». (Antigüedad confirmada el 2026-12-13: «Más de 50 años».)
- Fijo (01) 3612212: dado de baja (confirmado el 2026-12-27). Se quitó de los 5 carteles y de los 2 vídeos (bolsas y cajas) que lo mostraban; no volver a usarlo. Si se rehacen esas dos galerías, hay que taparlo otra vez en el vídeo.
- Las fotos de "Promociones" con nombres o rostros de clientes (recordatorios, llaveros y placas) se publican con su consentimiento (confirmado el 2026-12-27).
- Confirmado el 2026-12-28: siguen aceptando Tunki y regalando la lámina educativa con cada cuadro. El delivery se pide casi siempre en compras grandes, así que no hace falta indicar un mínimo.
- Más reseñas de clientes en Google: hay 4 que no se pudieron leer sin iniciar sesión.
- Los vídeos e imágenes de la portada anterior siguen en `assets/` sin usarse; se pueden borrar cuando el diseño nuevo esté publicado.

## Servicio de páginas web y Google (2026-11-29)

- [x] `/paginas-web/`: planes, paquetes web + impresos y ejemplos. **Esta es la versión principal y se edita aquí** (la copia de `NEGOCIOS/PÁGINAS WEB` ya no se toca)
- [x] Enlaces desde su propia sección, el menú y el pie
- [x] `robots.txt`, `sitemap.xml` y datos estructurados con los datos ya publicados
- [x] `.vercelignore` permite publicar lo nuevo
- [x] Servicios → «Creación de páginas web»: la galería muestra primero los 4 planes con captura y precio (los mismos que `/paginas-web/`) y un botón a la página completa
- [x] Catálogo de páginas web (18 páginas) en el visor de catálogos: se abre desde la galería «Creación de páginas web», desde `/paginas-web/` y con el enlace `#catalogo-web`
- [x] El catálogo toma precios y textos de `/paginas-web/`; un test avisa si dejan de coincidir. Para rehacerlo, con el servidor en marcha: `node tools/catalogo-web/build.mjs [archivo.pdf]`
- [x] La franja de temporada y el enlace del pie llevan al catálogo de páginas web
- [x] Sección «Web + impresos» destacada en `/paginas-web/` (fondo azul, ilustración, sellos de ahorro, acceso desde la portada y el menú)
- [x] Cada plan dice para quién es («Ideal si…»), en la página y en el catálogo; la etiqueta «Recomendado» se queda en Negocio
- [x] Franja de rubros en `/paginas-web/`
- [x] Las direcciones de ejemplo llevan espacios («TU RESTAURANTE») para no enviar a nadie a webs ajenas: tunegocio.com ya es de otra persona
- [x] Imagen cuadrada del anuncio: `node tools/anuncio-cuadrado/build.mjs <archivo.jpg>` (con el servidor en marcha)
- [x] Precios a pedido: en público solo «Desde S/ 247» y el total de las tres promociones; un test vigila que no aparezca ningún otro. La lista completa está fuera del proyecto
- [x] Promoción web + impresos vigente todo 2027, sin fecha a la vista: se oculta sola al acabar el 31 de diciembre de 2027 (hora de Perú). Dice «Llévate todo por», nunca «gratis», porque el cliente paga el paquete
- [x] La página avisa de que la renovación se comunica por escrito antes de empezar
- [x] En los planes hay un botón «Volver al inicio» arriba y otro al final, que llevan a la portada de la imprenta
- [ ] Alta en Google Search Console y envío del sitemap

## Carpeta de modelos de ejemplo (`paginas-web/ejemplos/`, 2026-12-11)

Cada modelo de web nuevo (restaurante, peluquería…) va en su propia carpeta `paginas-web/ejemplos/<modelo>/`, con todo lo suyo: `index.html`, su CSS, su JS e `img/`. Las fuentes se comparten en `paginas-web/assets/fonts/`.

- Los modelos se crean en el proyecto del portafolio (`NEGOCIOS/PÁGINAS WEB/planes/<modelo>/`) y se envían aquí con `node tools/enviar-ejemplo.mjs <modelo> "nombre con tildes"` (por ejemplo `peluqueria "peluquería"`), ejecutado desde allí. El script adapta las rutas y la franja de ejemplo (sin precio del plan, con «Quiero una así» al 999 759 353). Si se vuelve a enviar, la carpeta del modelo se reemplaza entera.
- [x] Cada modelo tiene un botón «← Volver» siempre a la vista, abajo a la izquierda, que devuelve al visitante a donde estaba. Se añade con `node tools/poner-volver.mjs` después de cada envío (2026-12-31)
- Después, aquí: tarjeta `ej` en la sección «Entra y míralas» de `paginas-web/index.html`, capturas en `paginas-web/assets/img/portafolio/`, tests y commit.
- [x] Restaurante en `/paginas-web/ejemplos/restaurante/`. La dirección antigua `/paginas-web/restaurante/` redirige allí.
- [x] Peluquería (plan Negocio, «Nébula Salón», inventado) en `/paginas-web/ejemplos/peluqueria/`, con tarjeta en la página de planes. Solo la versión de Perú: esta web es para público de Perú e hispanohablante; las versiones de Italia van en otro portafolio.
- [x] (2026-12-28) Cuatro ejemplos inventados más, solo en soles, con tarjeta y tests (`tests/ejemplos.spec.js`): regalos personalizados «Confeti» (Negocio), imprenta y publicidad «Trama» (Negocio), grabados y letreros «Buril» (Emprendedor) y pizzería animada en 3D «Volpizza» (Premium).
- [x] (2026-12-31) Seis ejemplos inventados más, con tarjeta, capturas, catálogo y tests: hamburguesería «Mordisco» (Premium), pastelería «Migaluna», zapatillas «Trote», pollería «Rescoldo» y gimnasio «Fierro» (Negocio) y veterinaria «Chusco» (Emprendedor). Las capturas de cada tarjeta se hacen con `node tools/capturas-ejemplo.mjs <modelo>`

## Página de planes y catálogo, nuevo diseño (2026-12-28)

**Tono:** el de la portada «La máquina». **Lo memorable:** una calle de negocios, donde cada web de ejemplo es el escaparate de una tiendita con toldo.

- [x] `/paginas-web/` usa las letras y colores de la portada, también en tema oscuro, y conserva «Tu negocio, en internet»
- [x] La calle enseña cinco tiendas que abren su web de ejemplo y una sexta, «¿Y el tuyo?», que abre WhatsApp
- [x] Las trece webs de ejemplo salen antes que los planes
- [x] Los cuatro planes se comparan en una tabla en ordenador y con pestañas en celular, cada uno con un ejemplo distinto: Mini web con Kuyay, Emprendedor con Buril, Negocio con Nébula (desde el 2026-12-31) y Premium con nuestra propia web
- [x] Las promociones parecen boletas, con los mismos precios (337, 1,037 y 1,647)
- [x] El catálogo tiene 18 hojas nuevas de proporción 2:3, hechas por `tools/catalogo-web/build.mjs` con los textos de la página
- [x] El visor tiene botones para saltar a cada plan, abrir la web de la hoja y pedir ese plan por WhatsApp, y cabe entero desde 320 px
- [x] En celular, el menú de tres rayitas queda siempre a la vista, arriba a la derecha
- [ ] Volpizza no está terminada: no sale en la portada, ni en esta página, ni en el catálogo. Cuando lo esté, vuelve como ejemplo Premium
- Las webs de muestra antiguas (`emprendedor/`, `negocio/`, `mini-web-2/`) siguen en su dirección, pero la página ya no las enlaza
- Borrador por revisar: los textos cortos nuevos de la página y de las hojas 2 y 3 del catálogo
