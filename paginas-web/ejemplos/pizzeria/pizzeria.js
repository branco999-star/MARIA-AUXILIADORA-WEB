// Pizzeria demo: page behaviour (scroll story, cookie notice, menu order). The 3D scenes live in pizzeria-3d.js
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, body = document.body, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const waLink = text => `https://wa.me/${body.dataset.wa}?text=${encodeURIComponent(text)}`;
const hasWebGL = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
let still = calm || !hasWebGL; if (still) root.classList.add('fija');

/* ---------- Header ---------- */
const cab = $('#cab'), menu = $('#menu'), burger = $('#burger');
const setMenu = open => { menu.classList.toggle('abierto', open); cab.classList.toggle('con-menu', open); burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú'); };
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('abierto')) { setMenu(false); burger.focus(); } });

/* ---------- Order ---------- */
const order = new Map(), money = n => (body.dataset.currency + n.toFixed(2).replace('.', body.dataset.decimal)).replace(' ', '\u00a0');
for (const li of $$('#pizzas li')) {
  const name = li.dataset.nombre, price = Number(li.dataset.precio), box = document.createElement('div'); box.className = 'compra';
  box.innerHTML = '<span class="precio"></span><span class="cuenta"><button type="button" class="menos" hidden>−</button><output hidden>0</output><button type="button" class="mas">+</button></span>';
  $('.precio', box).textContent = money(price); const minus = $('.menos', box), plus = $('.mas', box), out = $('output', box);
  minus.setAttribute('aria-label', `Quitar una ${name}`); plus.setAttribute('aria-label', `Añadir una ${name}`); li.append(box);
  const change = d => { const n = Math.min(20, Math.max(0, (order.get(name)?.n || 0) + d)); n ? order.set(name, { n, price }) : order.delete(name); out.textContent = n; const had = document.activeElement === minus; minus.hidden = out.hidden = !n; if (!n && had) plus.focus(); drawOrder(); };
  minus.addEventListener('click', () => change(-1)); plus.addEventListener('click', () => change(1));
}
function drawOrder() {
  const rows = [...order], n = rows.reduce((a, [, o]) => a + o.n, 0), total = rows.reduce((a, [, o]) => a + o.n * o.price, 0);
  $('#pedido').hidden = !n; if (!n) return;
  $('#resumen').textContent = `${n} ${n === 1 ? 'pizza' : 'pizzas'} · ${money(total)}`;
  $('#enviar').href = waLink(`${body.dataset.intro} Quisiera pedir:\n${rows.map(([k, o]) => `- ${o.n} x ${k}`).join('\n')}\nTotal: ${money(total)}`);
}

/* ---------- Scroll story ---------- */
const track = $('#inicio'), stage = $('#escena'), texts = $$('.txt'), steps = $$('#pasos li'), pct = $('#pct'), dialog = $('#cookies');
let lib = null, story = null, T = 0, cur = 0, step = -1, last = 0;
const range = () => track.offsetHeight - stage.offsetHeight;
function readScroll() {
  const top = track.getBoundingClientRect().top; cab.classList.toggle('solido', still ? scrollY > 60 : top < -range() - 8);
  if (still) return; const p = Math.min(1, Math.max(0, -top / range())); T = p * 8; const below = Math.max(0, Math.round(top)); stage.style.setProperty('--tapado', below + 'px'); stage.style.setProperty('--escala', 1 - below / innerHeight); pct.textContent = Math.round(p * 100) + '%';
}
function showStep(t) {
  const s = t < .78 ? 0 : Math.min(7, Math.floor(t + .12)); if (s === step) return; step = s;
  texts.forEach(e => e.classList.toggle('activo', Number(e.dataset.paso) === s));
  steps.forEach((li, i) => { li.classList.toggle('hecho', i + 1 < s); const b = li.firstElementChild; i + 1 === s ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
}
addEventListener('scroll', readScroll, { passive: true }); addEventListener('resize', readScroll);
$('#pasos').addEventListener('click', e => { const b = e.target.closest('button'); if (b) scrollTo({ top: track.offsetTop + Number(b.dataset.ir) / 8 * range(), behavior: 'smooth' }); });
addEventListener('pointermove', e => { const x = e.clientX / innerWidth * 2 - 1, y = e.clientY / innerHeight * 2 - 1; story?.pointer(x, y); if (jar) { const r = $('#ticket').getBoundingClientRect(); jar.pointer((e.clientX - r.left) / r.width * 2 - 1.45, (e.clientY - r.top) / r.height * 2 - .8); } }, { passive: true });
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - last) / 1000); last = ms;
  if (jar && dialog.open) { jar.render(ms / 1000); if (warm) return; }
  if (!story) return; const r = track.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  cur += (T - cur) * (1 - Math.exp(-dt * 7)); if (Math.abs(T - cur) < .0004) cur = T;
  showStep(cur); story.render(cur, ms / 1000); if (!warm) { warm = true; stage.classList.add('lista'); }
}
let warm = false, jar = null;

/* ---------- Cookie notice ---------- */
const ticket = $('#ticket'), photo = $('#ckFoto'), COPY = { idle: ['Usamos', '¡Cookies!', $('#ckP').textContent], uno: ['No dejó', 'ni una.', 'Le dijimos que probara una.'], leche: ['¿Y la', 'leche?', 'Vino preparado.'] };
let timers = []; const later = (f, ms) => timers.push(setTimeout(f, ms)), copy = k => { [$('#ckA').textContent, $('#ckB').textContent, $('#ckP').textContent] = COPY[k]; };
const remember = () => { try { sessionStorage.setItem('volpizza-aviso', '1'); } catch { /* private mode */ } };
const seen = () => { try { return sessionStorage.getItem('volpizza-aviso') === '1'; } catch { return false; } };
const picture = name => { photo.hidden = false; photo.src = new URL(`./${name}.webp`, $('.poster').src).href; };
function openNotice() {
  if (dialog.open) return; setMenu(false); ticket.dataset.estado = 'idle'; copy('idle'); $('#ckAjustes').hidden = true; ticket.classList.remove('ajustando'); $('.ck-link').setAttribute('aria-expanded', 'false'); dialog.showModal();
  if (still || !lib) picture('galleta'); else { photo.hidden = true; const old = $('#ckLienzo'), c = old.cloneNode(); old.replaceWith(c); jar = lib.createCookies(c); }
}
dialog.addEventListener('close', () => { timers.forEach(clearTimeout); timers = []; jar?.dispose(); jar = null; remember(); });
const HOVER = { aceptar: 'accept', rechazar: 'reject' };
for (const ev of ['pointerover', 'focusin']) dialog.addEventListener(ev, e => jar?.hover(HOVER[e.target.closest('[data-ck]')?.dataset.ck] || ''));
dialog.addEventListener('click', e => {
  const a = e.target.closest('[data-ck]')?.dataset.ck; if (!a) return;
  if (a === 'cerrar' || a === 'fin' || a === 'guardar') { remember(); dialog.close(); } // before closing: the close event comes late on a busy phone
  if (a === 'ajustes') { const box = $('#ckAjustes'); box.hidden = !box.hidden; ticket.classList.toggle('ajustando', !box.hidden); e.target.closest('button').setAttribute('aria-expanded', !box.hidden); }
  if (a === 'rechazar') { if (!jar) return dialog.close(); jar.setMode('reject'); ticket.dataset.estado = 'adios'; later(() => dialog.close(), 1150); }
  if (a === 'aceptar') {
    if (!jar) { picture('leche'); copy('leche'); ticket.dataset.estado = 'fin'; $('.ck-fin').focus(); return; }
    jar.setMode('accept'); ticket.dataset.estado = 'lluvia'; later(() => { copy('uno'); ticket.dataset.estado = 'fin'; $('.ck-fin').focus({ preventScroll: true }); }, 2050); later(() => copy('leche'), 4950);
  }
});
$('#verCookies').addEventListener('click', openNotice);

/* ---------- Start ---------- */
readScroll(); drawOrder();
if (!still) {
  try {
    await Promise.all([document.fonts.load("700 40px 'Oleo Script'"), document.fonts.load("40px 'Anton'")]).catch(() => {}); // the pizza box is drawn with these fonts
    lib = await import('./pizzeria-3d.js'); cur = T;
    story = lib.createStory($('#lienzo'), { onBackground: (c, dark) => { stage.style.backgroundColor = c; body.classList.toggle('oscuro', dark); } });
  } catch (err) { console.warn('3D no disponible, se muestra la versión fija.', err); still = true; story = null; root.classList.add('fija'); readScroll(); }
}
requestAnimationFrame(frame);
if (!seen()) setTimeout(() => { if (scrollY < innerHeight) openNotice(); }, 1500);
