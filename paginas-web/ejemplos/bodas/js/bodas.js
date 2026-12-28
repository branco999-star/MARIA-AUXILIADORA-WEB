(() => {
  const TEL = "51999759353", $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const quiet = matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData;
  const soles = n => "S/ " + (Number.isInteger(n) ? n : n.toFixed(2));
  const CANT = [25, 50, 100];
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const recuerdo = id => RECUERDOS.find(p => p.id === id), invitacion = id => INVITACIONES.find(p => p.id === id);
  const find = id => recuerdo(id) || invitacion(id);
  const foto = p => p.precios ? `/paginas-web/ejemplos/bodas/assets/img/inv/${p.id}.webp` : p.img;
  const titulo = p => p.precios ? `${p.nombre} (modelo ${p.id.toUpperCase()})` : p.nombre;

  /* ---- WhatsApp messages: names and date typed in the label travel with every message ---- */
  const boda = { n1: "", n2: "", fecha: "" };
  const wa = text => {
    const names = [boda.n1, boda.n2].filter(Boolean).join(" y ");
    const extra = names || boda.fecha ? `\nNuestra boda: ${[names, boda.fecha].filter(Boolean).join(", ")}.` : "";
    return `https://wa.me/${TEL}?text=${encodeURIComponent(text + extra)}`;
  };
  document.addEventListener("click", e => { const a = e.target.closest("[data-wa]"); if (a) a.href = wa(a.dataset.wa); }, true);
  $$("[data-wa]").forEach(a => { a.href = wa(a.dataset.wa); });

  /* ---- saved list ---- */
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem("bodas-lista") || "[]").filter(find); } catch { /* private mode or damaged data: start empty */ }
  const heart = (p, cls = "") => `<button class="guardar ${cls}" type="button" data-guardar="${p.id}" aria-pressed="${saved.includes(p.id)}" aria-label="Guardar ${esc(p.nombre)} en mi lista"><svg width="24" height="24" aria-hidden="true"><use href="#corazon"/></svg></button>`;
  function toggle(id) {
    saved = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id];
    try { localStorage.setItem("bodas-lista", JSON.stringify(saved)); } catch { /* still works for this visit */ }
    paintSaved();
  }
  function paintSaved() {
    $$("[data-guardar]").forEach(b => b.setAttribute("aria-pressed", saved.includes(b.dataset.guardar)));
    $("#cuenta").hidden = !saved.length; $("#cuenta span").textContent = saved.length;
    $("[data-abre=lista]").setAttribute("aria-label", saved.length ? `Mi lista, ${saved.length} guardados` : "Mi lista");
    $("#listaVacia").hidden = !!saved.length; $("#listaEnviar").hidden = !saved.length;
    $("#listaItems").innerHTML = saved.map(find).map(p => `<li><div class="cuadro${p.precios ? "" : " lleno"}"><img src="${foto(p)}" alt=""></div><div><h3>${esc(p.nombre)}</h3><p>${p.precios ? "25 desde " + soles(p.precios[0]) : "Precio según cantidad"}</p></div><button class="quitar" type="button" data-guardar="${p.id}" aria-label="Quitar ${esc(p.nombre)}"><svg width="18" height="18" aria-hidden="true"><use href="#x"/></svg></button></li>`).join("");
    if (current) $("#detalleGuardar").textContent = saved.includes(current.id) ? "Quitar de mi lista" : "Guardar en mi lista";
  }
  $("#listaEnviar").addEventListener("click", e => { e.currentTarget.href = wa("Hola, vi la página de bodas y nos gustó esto:\n" + saved.map(find).map(p => "- " + (p.precios ? "Invitación " : "") + titulo(p)).join("\n") + "\n¿Nos pasan el precio?"); }, true);

  /* ---- grids ---- */
  $("#gridRecuerdos").innerHTML = RECUERDOS.map(p => `<li class="ficha"><div class="cuadro"><img src="${p.img}" alt="${esc(p.alt)}" width="900" height="1125" loading="lazy" decoding="async">${p.video ? `<video muted playsinline preload="none" data-src="${p.video}" aria-hidden="true" tabindex="-1"></video>` : ""}</div>${heart(p, "sobre-foto")}<h3><button type="button" data-ficha="${p.id}" aria-haspopup="dialog">${esc(p.nombre)}</button></h3><p>${esc(p.detalle)}</p></li>`).join("");
  const PAGE = 8; let estilo = "", all = false;
  function paintInv() {
    const list = INVITACIONES.filter(p => !estilo || p.estilo === estilo), shown = all ? list : list.slice(0, PAGE);
    $("#gridInvitaciones").innerHTML = shown.map(p => `<li class="ficha invitacion"><div class="cuadro"><img src="${foto(p)}" alt="Invitación de matrimonio, modelo ${esc(p.nombre)}" loading="lazy" decoding="async"></div>${heart(p)}<h3><button type="button" data-ficha="${p.id}" aria-haspopup="dialog">${esc(p.nombre)}</button></h3><p>25 por ${soles(p.precios[0])}</p></li>`).join("");
    $("#verMas").hidden = shown.length === list.length;
    $("#verMas").textContent = `Ver los ${list.length} modelos`;
  }
  $("#verMas").addEventListener("click", () => { all = true; paintInv(); $$("#gridInvitaciones [data-ficha]")[PAGE]?.focus({ preventScroll: true }); });
  $("#filtros").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    estilo = b.dataset.estilo; all = false; $$("#filtros button").forEach(x => x.setAttribute("aria-pressed", x === b)); paintInv();
  });

  /* ---- dialogs ---- */
  const open = d => { if (!d.open) d.showModal(); };
  $$("dialog").forEach(d => d.addEventListener("click", e => { if (e.target === d || e.target.closest(".cerrar") || e.target.closest('a[href^="#"]')) d.close(); }));
  let current = null, qty = 0;
  function detail(p) {
    current = p; qty = 0;
    $("#detalleFoto").className = p.precios ? "invitacion" : ""; $("#detalleFoto").innerHTML = `<div class="cuadro" style="height:100%"><img src="${p.precios ? foto(p) : p.estudio}" alt="${esc(p.alt || "Invitación de matrimonio, modelo " + p.nombre)}"></div>`;
    $("#detalleCod").textContent = p.precios ? `Modelo ${p.id.toUpperCase()}` : "Recuerdo de boda"; $("#t-detalle").textContent = p.nombre;
    $("#detalleTxt").textContent = p.texto || "Invitación de matrimonio del catálogo de la imprenta."; $("#detallePrecios").hidden = !p.precios;
    $("#cantidades").innerHTML = p.precios ? p.precios.map((x, i) => `<label class="cant"><input type="radio" name="cant" value="${i}"${i ? "" : " checked"}><span>${CANT[i]} invitaciones</span><b>${soles(x)}</b></label>`).join("") : "";
    $("#detalleNota").textContent = p.precios ? "¿Necesitan otra cantidad? Pregúntennos por WhatsApp." : p.ref ? "Imagen referencial. El precio depende de la cantidad." : "El precio depende de la cantidad.";
    paintSaved(); open($("#detalle")); $("#detalle").scrollTop = 0;
  }
  $("#cantidades").addEventListener("change", e => { qty = +e.target.value; });
  $("#detalleWa").addEventListener("click", e => { const p = current; e.currentTarget.href = wa(p.precios ? `Hola, vi la página de bodas. Quiero ${CANT[qty]} invitaciones ${titulo(p)}, ${soles(p.precios[qty])}.` : `Hola, vi la página de bodas. Quisiera el precio de este recuerdo: ${p.nombre}.`); }, true);
  $("#detalleGuardar").addEventListener("click", () => toggle(current.id));
  document.addEventListener("click", e => {
    const g = e.target.closest("[data-guardar]"), f = e.target.closest("[data-ficha]"), o = e.target.closest("[data-abre]");
    if (g) toggle(g.dataset.guardar);
    else if (f) { e.preventDefault(); detail(find(f.dataset.ficha)); }
    else if (o) { open($("#" + o.dataset.abre)); if (o.dataset.abre === "cine") $("#cineVideo").play().catch(() => {}); }
  });
  $("#cine").addEventListener("close", () => $("#cineVideo").pause());

  /* ---- keepsake clips: play once on hover, or when the tile is in view on touch screens ---- */
  if (!quiet) {
    const play = v => { if (!v.src) { v.src = v.dataset.src; v.addEventListener("playing", () => v.classList.add("activo")); v.addEventListener("ended", () => v.classList.remove("activo")); } v.currentTime = 0; v.play().catch(() => {}); };
    const tiles = $$("#gridRecuerdos .ficha").filter(t => $("video", t));
    if (matchMedia("(hover: hover)").matches) tiles.forEach(t => t.addEventListener("mouseenter", () => play($("video", t))));
    else { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { play($("video", e.target)); io.unobserve(e.target); } }), { threshold: .75 }); tiles.forEach(t => io.observe(t)); }
  }

  /* ---- header and hero ---- */
  const cab = $("#cab"), hero = $("#inicio");
  new IntersectionObserver(([e]) => cab.classList.toggle("solida", !e.isIntersecting), { rootMargin: "-80px 0px 0px" }).observe(hero);
  const chat = $("#chat"); let vis = new Set();
  const io = new IntersectionObserver(es => { es.forEach(e => vis[e.isIntersecting ? "add" : "delete"](e.target)); chat.classList.toggle("oculto", vis.size > 0); });
  [hero, $("#formNombres")].forEach(x => io.observe(x));
  const v = $("#heroVideo"), pausa = $("#pausa");
  if (!quiet) {
    v.src = matchMedia("(max-aspect-ratio:1/1)").matches ? v.dataset.alto : v.dataset.ancho;
    v.addEventListener("playing", () => { v.classList.add("listo"); pausa.hidden = false; }, { once: true });
    v.play().catch(() => {});
    let stopped = false;
    pausa.addEventListener("click", () => { stopped = !stopped; stopped ? v.pause() : v.play(); pausa.setAttribute("aria-pressed", stopped); pausa.setAttribute("aria-label", stopped ? "Reanudar la animación" : "Pausar la animación"); });
    new IntersectionObserver(([e]) => { if (!stopped) e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }).observe(hero);
  }

  /* ---- label preview ---- */
  let leaves = "";
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) {
    const a = 1.45 - i * .205, x = Math.cos(a) * 150 * s, y = Math.sin(a) * 150, d = a * 180 / Math.PI;
    for (const o of [-1, 1]) leaves += `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(s > 0 ? d - 90 + o * 38 : 270 - d - o * 38).toFixed(1)})" d="M0 0C12-7 26-7 38 0 26 7 12 7 0 0Z" fill="${i % 3 === 1 && o > 0 ? "#a8752a" : "#6d7d52"}"/>`;
  }
  $("#corona").innerHTML = leaves;
  const form = $("#formNombres");
  function label() {
    boda.n1 = $("#n1").value.trim(); boda.n2 = $("#n2").value.trim(); boda.fecha = $("#nf").value.split("-").reverse().join("/");
    const a = boda.n1 || "Valeria", b = boda.n2 || "Andrés", names = `${a} & ${b}`;
    $("#vMono").innerHTML = `${esc(a[0].toUpperCase())}<i> &amp; </i>${esc(b[0].toUpperCase())}`;
    $("#vPareja").textContent = names; $("#vPareja").style.setProperty("--k", Math.min(1, 16 / names.length).toFixed(3));
    $("#vFecha").textContent = (boda.fecha || "18/09/2027").split("/").join(" · "); $("#vFrase").textContent = $("#nt").value;
    $("#etiqueta").setAttribute("aria-label", `Vista previa de la etiqueta: ${names}, ${$("#vFecha").textContent}, ${$("#nt").value}`);
  }
  form.addEventListener("input", label); label();
  form.addEventListener("submit", e => { e.preventDefault(); window.open(wa(`Hola, vi la página de bodas. Queremos la etiqueta para nuestros recuerdos con la frase «${$("#nt").value}».`), "_blank", "noopener"); });

  paintInv(); paintSaved();
})();
