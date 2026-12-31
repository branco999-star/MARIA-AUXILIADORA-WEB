// Pastry shop demo: the picture of the cake changes while the customer chooses, with its price and the first day it can be ready.
import { $, $$, money, waLink, INTRO, limaNow, showState, mobileMenu } from './pedido.js';

showState([[540, 1200], null, [540, 1200], [540, 1200], [540, 1200], [540, 1200], [540, 1200]]);
mobileMenu();

const form = $('#f-torta'), date = $('#fecha'), note = $('#fecha-nota');
const BASE = { 10: 65, 20: 98, 30: 145, 50: 230 }, WAIT = { 10: 2, 20: 2, 30: 2, 50: 4 };
// Pictures rendered with tools/torta-3d.py, one per combination: <portions>-<flavour>-<filling>.webp
const FILE = { Chocolate: 'chocolate', Vainilla: 'vainilla', 'Red velvet': 'redvelvet', 'Lúcuma': 'lucuma', 'Limón': 'limon', 'Manjar blanco': 'manjar', 'Fresas con crema': 'fresas' };
// Where the message plate is in each size: centre x, centre y and width, in % of the picture; and how much to zoom in
const PLATE = { 10: [48.5, 67.1, 48, 1.14], 20: [48.6, 67, 43, 1.1], 30: [48.8, 71.6, 38, 1.15], 50: [49, 72.6, 32.4, 1.3] };
for (const i of $$('.chips.color input')) i.nextElementSibling.style.setProperty('--c', i.dataset.masa || i.dataset.color);

const iso = (d) => d.toISOString().slice(0, 10);
const long = (s) => new Date(s + 'T12:00:00Z').toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const monday = (s) => new Date(s + 'T12:00:00Z').getUTCDay() === 1;
function firstDay(portions) {
  let d = new Date(+new Date(limaNow().date + 'T12:00:00Z') + WAIT[portions] * 864e5);
  if (monday(iso(d))) d = new Date(+d + 864e5);
  return iso(d);
}

let wanted = '';
async function show(portions, flavour, filling) {
  const src = `/paginas-web/ejemplos/pasteleria/img/tortas/${portions}-${FILE[flavour]}-${FILE[filling]}.webp`, view = $('.vista');
  if (src === wanted) return;
  wanted = src;
  const next = Object.assign(new Image(), { src });
  view.classList.add('cambia');
  try { await next.decode(); } catch { /* keep the previous picture */ }
  if (src !== wanted) return; // the customer has already chosen something else
  if (next.naturalWidth) {
    $('#foto').src = src;
    const [x, y, w, z] = PLATE[portions];
    view.style.setProperty('--x', x + '%'); view.style.setProperty('--y', y + '%'); view.style.setProperty('--w', w); view.style.setProperty('--z', z);
  }
  view.classList.remove('cambia');
}

function draw() {
  const d = new FormData(form), portions = d.get('porciones'), flavour = $('[name=sabor]:checked'), filling = $('[name=relleno]:checked');
  const text = d.get('mensaje').trim(), total = BASE[portions] + +filling.dataset.suma;
  show(portions, flavour.value, filling.value);
  const plate = $('#placa'); // the customer's words are only ever written as text
  plate.textContent = text || 'Tu mensaje';
  plate.classList.toggle('vacia', !text);
  plate.style.setProperty('--letras', Math.max(10, plate.textContent.length));
  $('#foto').alt = `Tu torta de ${flavour.value.toLowerCase()} con ${filling.value.toLowerCase()}, para ${portions} personas${text ? `. Dice: ${text}` : ''}`;
  const first = firstDay(portions);
  date.min = first;
  let ok = true, msg = `Puede estar lista desde el ${long(first)}.`;
  if (date.value && date.value < first) { ok = false; msg = `Muy pronto: la podemos tener el ${long(first)}.`; }
  else if (date.value && monday(date.value)) { ok = false; msg = 'Los lunes no abrimos. Elige otro día.'; }
  else if (date.value) msg = `Lista el ${long(date.value)}, desde las 9 a. m.`;
  note.textContent = msg; note.classList.toggle('mal', !ok);
  $('#r-texto').textContent = `Torta de ${flavour.value.toLowerCase()} con ${filling.value.toLowerCase()}, para ${portions}`;
  $('#r-precio').textContent = money(total);
  $('#r-enviar').href = waLink([INTRO, 'Quiero encargar una torta:', `• Para ${portions} personas`, `• Sabor: ${flavour.value}`, `• Relleno: ${filling.value}`, text ? `• Mensaje: «${text}»` : '', date.value && ok ? `• Para el ${long(date.value)}` : '• Fecha: por coordinar', `Precio: ${money(total)}`].filter(Boolean).join('\n'));
}
form.addEventListener('input', draw);
form.addEventListener('submit', (e) => e.preventDefault());
for (const a of $$('[data-porciones]')) a.addEventListener('click', () => { $(`[name=porciones][value="${a.dataset.porciones}"]`).checked = true; draw(); });
draw();
