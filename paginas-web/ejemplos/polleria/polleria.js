// Rotisserie demo: what to order for N people, order by WhatsApp and table booking.
import { $, $$, el, money, waLink, INTRO, limaNow, clock, showState, order, mobileMenu } from './pedido.js';

const NOON = 720, HOURS = [[NOON, 1380], [NOON, 1380], [NOON, 1380], [NOON, 1380], [NOON, 1380], [NOON, 1440], [NOON, 1440]];
showState(HOURS);
mobileMenu();
const { add, items } = order({ key: 'rescoldo' });

// How many are eating: a quarter chicken each, and drinks from six people on
const FOR = { 1: { cuarto: 1 }, 2: { medio: 1 }, 3: { entero: 1 }, 4: { familiar: 1 }, 5: { familiar: 1, cuarto: 1 }, 6: { entero: 1, medio: 1, chicha: 1 }, 8: { familiar: 1, entero: 1, chicha: 1 } };
const PHOTO = { 1: 'cuarto', 2: 'medio', 3: 'entero', 4: 'familiar', 5: 'familiar', 6: 'llevar', 8: 'llevar' };
let people = 4;
function suggest() {
  const list = Object.entries(FOR[people]), total = list.reduce((s, [id, q]) => s + items[id].price * q, 0);
  $('#s-lista').replaceChildren(...list.map(([id, q]) => el('li', { textContent: `${q} x ${items[id].name}` })));
  $('#s-total').textContent = money(total);
  $('#s-cada').textContent = people > 1 ? `${money(total / people)} por persona` : 'con papas, ensalada y cremas';
  $('#s-foto').src = `/paginas-web/ejemplos/polleria/img/${PHOTO[people]}.webp`;
  for (const b of $$('.numeros button')) b.setAttribute('aria-pressed', +b.dataset.n === people);
}
for (const b of $$('.numeros button')) b.addEventListener('click', () => { people = +b.dataset.n; suggest(); });
$('#s-agrega').addEventListener('click', () => { for (const [id, q] of Object.entries(FOR[people])) add(items[id], q); $('#pedido').showModal(); });
suggest();

// Table booking: the next seven days in Lima and only hours that are still to come
const form = $('#f-reserva'), day = $('#r-dia'), hour = $('#r-hora'), now = limaNow();
const base = new Date(now.date + 'T12:00:00Z');
for (let i = 0; i < 7; i++) {
  const d = new Date(+base + i * 864e5), name = d.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  if (i === 0 && now.min > HOURS[now.day][1] - 120) continue;
  day.append(el('option', { value: i, textContent: i === 0 ? `Hoy, ${name}` : i === 1 ? `Mañana, ${name}` : name[0].toUpperCase() + name.slice(1) }));
}
function hours() {
  const i = +day.value, [from, to] = HOURS[(now.day + i) % 7], before = hour.value;
  const list = [];
  for (let m = from; m <= to - 90; m += 30) if (i || m > now.min + 30) list.push(el('option', { textContent: clock(m) }));
  hour.replaceChildren(...list);
  hour.value = [...hour.options].some((o) => o.value === before) ? before : [...hour.options].some((o) => o.value === '8 p. m.') ? '8 p. m.' : hour.options[0].value;
}
function book() {
  const d = new FormData(form);
  $('#r-enviar').href = waLink([INTRO, 'Quiero reservar una mesa.', d.get('nombre') ? `Nombre: ${d.get('nombre')}` : '', `Personas: ${d.get('personas')}`, `Día: ${day.selectedOptions[0].textContent}`, `Hora: ${d.get('hora')}`].filter(Boolean).join('\n'));
}
form.addEventListener('input', (e) => { if (e.target === day) hours(); book(); });
form.addEventListener('submit', (e) => e.preventDefault());
hours(); book();
