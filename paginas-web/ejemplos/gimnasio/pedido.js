// Shared by the food models: Lima opening hours, prices and an order that is sent as one WhatsApp message.
// Nothing leaves the browser until the customer presses "Enviar" in WhatsApp.
export const WA = document.body.dataset.wa;
export const INTRO = document.body.dataset.intro;
export const money = (n) => 'S/ ' + n.toFixed(2);
export const waLink = (text) => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
export const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

// Day of the week (0 = Sunday), minutes since midnight and calendar date in Lima, wherever the visitor is
export function limaNow(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Lima', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map((x) => [x.type, x.value]));
  return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), min: +p.hour * 60 + +p.minute, date: `${p.year}-${p.month}-${p.day}` };
}
export const clock = (min) => { const h = Math.floor(min / 60) % 24, m = min % 60; return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'a. m.' : 'p. m.'}`; };
const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
// hours[day] = [opens, closes] in minutes, or null when closed
export function openState(hours, { day, min } = limaNow()) {
  const today = hours[day];
  if (today && min >= today[0] && min < today[1]) return { open: true, text: `Abierto hasta las ${clock(today[1])}` };
  if (today && min < today[0]) return { open: false, text: `Abre hoy a las ${clock(today[0])}` };
  for (let i = 1; i < 8; i++) { const d = (day + i) % 7; if (hours[d]) return { open: false, text: `Abre ${i === 1 ? 'mañana' : 'el ' + DAYS[d]} a las ${clock(hours[d][0])}` }; }
}
export function showState(hours) {
  const s = openState(hours);
  for (const n of $$('[data-estado]')) { n.textContent = s.text; n.classList.toggle('abierto', s.open); }
}

// The order. Expects <dialog id="pedido"> with #lineas, #total, #enviar, #vacio and a form #entrega.
export function order({ key, discount = () => 0 }) {
  const dialog = $('#pedido'), form = $('#entrega');
  let lines = [];
  try { lines = JSON.parse(sessionStorage.getItem(key)) || []; } catch { /* private mode */ }
  const total = () => lines.reduce((s, l) => s + l.price * l.qty, 0) - discount(lines);

  function message() {
    const d = new FormData(form), delivery = d.get('modo') === 'Delivery', off = discount(lines);
    return [INTRO, 'Quiero pedir:', ...lines.map((l) => `• ${l.qty} x ${l.name}${l.note ? ` (${l.note})` : ''}: ${money(l.price * l.qty)}`),
      off ? `Promoción: -${money(off)}` : '', `Total: ${money(total())}${delivery ? ' + delivery' : ''}`, `Entrega: ${d.get('modo')}`,
      delivery && d.get('direccion') ? `Dirección: ${d.get('direccion')}` : '', d.get('nombre') ? `Nombre: ${d.get('nombre')}` : '', `Pago: ${d.get('pago')}`].filter(Boolean).join('\n');
  }
  function draw() {
    const count = lines.reduce((s, l) => s + l.qty, 0), off = discount(lines);
    $('#lineas').replaceChildren(...lines.map((l) => {
      const step = (t, label, by) => el('button', { type: 'button', textContent: t, ariaLabel: `${label} ${l.name}`, onclick: () => { change(l.id, by); ($$('#lineas button').find((b) => b.ariaLabel === `${label} ${l.name}`) || $('#cerrar')).focus(); } });
      return el('li', {}, el('span', { className: 'que' }, el('b', { textContent: l.name }), l.note ? el('small', { textContent: l.note }) : ''),
        el('span', { className: 'cant' }, step('−', 'Quitar uno de', -1), el('span', { textContent: l.qty }), step('+', 'Agregar uno de', 1)), el('span', { className: 'imp', textContent: money(l.price * l.qty) }));
    }));
    $('#vacio').hidden = count > 0;
    $('#con-pedido').hidden = !count;
    $('#descuento').hidden = !off;
    $('#descuento b').textContent = '-' + money(off);
    $('#total').textContent = money(total());
    $('#direccion').hidden = new FormData(form).get('modo') !== 'Delivery';
    $('#enviar').href = waLink(message());
    for (const n of $$('[data-cuenta]')) n.textContent = count;
    for (const n of $$('[data-suma]')) n.textContent = count ? money(total()) : '';
    try { sessionStorage.setItem(key, JSON.stringify(lines)); } catch { /* private mode */ }
  }
  function change(id, by) {
    const l = lines.find((x) => x.id === id);
    l.qty += by;
    lines = lines.filter((x) => x.qty > 0);
    draw();
  }
  function add(item, qty = 1) {
    const l = lines.find((x) => x.id === item.id);
    if (l) l.qty += qty; else lines.push({ ...item, qty });
    draw();
    $('#aviso').textContent = `${item.name}: agregado al pedido`;
    const t = $('#aviso'); t.classList.add('ver'); clearTimeout(add.timer); add.timer = setTimeout(() => t.classList.remove('ver'), 1800);
  }
  const items = Object.fromEntries($$('[data-id]').map((n) => [n.dataset.id, { id: n.dataset.id, name: n.dataset.nombre, price: +n.dataset.precio }]));
  for (const b of $$('[data-agrega]')) b.addEventListener('click', () => add(items[b.dataset.agrega]));
  for (const b of $$('[data-abre-pedido]')) b.addEventListener('click', () => dialog.showModal());
  $('#cerrar').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  form.addEventListener('input', draw);
  form.addEventListener('submit', (e) => e.preventDefault());
  $('#seguir').addEventListener('click', () => dialog.close());
  draw();
  return { add, items };
}

export function mobileMenu() {
  const burger = $('#burger'), menu = $('#menu');
  const set = (open) => { menu.classList.toggle('abierto', open); burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú'); };
  burger.addEventListener('click', () => set(!menu.classList.contains('abierto')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('abierto')) { set(false); burger.focus(); } });
}
