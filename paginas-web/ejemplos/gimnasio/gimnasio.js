// Gym demo: cost per visit in every plan, today's classes in Lima time and a free first class.
import { $, $$, el, clock, waLink, INTRO, limaNow, showState, mobileMenu } from './pedido.js';

const WEEK = [360, 1380];
showState([[480, 780], WEEK, WEEK, WEEK, WEEK, WEEK, [420, 1200]]);
mobileMenu();

// Plans
const plans = $$('.tarjetas li'), monthly = +plans[0].dataset.precio;
function perVisit() {
  const days = +$('[name=dias]:checked').value;
  let best = Infinity;
  for (const li of plans) {
    const months = +li.dataset.meses, price = +li.dataset.precio, visits = days * 52 / 12 * months, saved = monthly * months - price;
    best = Math.min(best, price / visits);
    $('.visita b', li).textContent = 'S/ ' + (price / visits).toFixed(2);
    $('.ahorro', li).textContent = saved ? `Ahorras S/ ${saved}` : 'Para probar';
    $('.btn', li).href = waLink([INTRO, `Quiero el plan de ${$('h3', li).textContent} (S/ ${price}).`, `Iría ${days} ${days === 1 ? 'día' : 'días'} por semana.`].join('\n'));
  }
  $('#frase').textContent = `Con ${days} ${days === 1 ? 'día' : 'días'} por semana, cada visita te sale desde S/ ${best.toFixed(2)}.`;
}
$('#f-dias').addEventListener('input', perVisit);
perVisit();

// Classes: [start in minutes, length, name, coach]
const A = [[390, 50, 'Funcional', 'con Diego'], [540, 50, 'Baile', 'con Lucía'], [1080, 50, 'Fuerza', 'con Diego'], [1140, 50, 'Baile', 'con Lucía'], [1200, 50, 'Box', 'con Renzo']];
const B = [[390, 50, 'Spinning', 'con Renzo'], [540, 50, 'Yoga', 'con Carla'], [1080, 50, 'Funcional', 'con Diego'], [1140, 50, 'Spinning', 'con Renzo'], [1200, 50, 'Yoga', 'con Carla']];
const CLASSES = { 1: A, 2: B, 3: A, 4: B, 5: A, 6: [[480, 50, 'Funcional', 'con Diego'], [600, 50, 'Baile', 'con Lucía'], [1020, 50, 'Box', 'con Renzo']] };
const NAMES = { 1: 'lunes', 2: 'martes', 3: 'miércoles', 4: 'jueves', 5: 'viernes', 6: 'sábado' };
const { day: today, min: now } = limaNow();
function classes(day) {
  const isToday = day === today, next = isToday ? CLASSES[day].find(([t]) => t > now) : null;
  $('#dia-t').textContent = isToday ? 'hoy' : `${NAMES[day]}`;
  for (const b of $$('#tabs button')) b.setAttribute('aria-pressed', +b.dataset.dia === day);
  $('#horario').replaceChildren(...CLASSES[day].map((c) => {
    const [start, length, name, coach] = c, on = isToday && now >= start && now < start + length;
    const li = el('li', { className: isToday && now >= start + length ? 'paso' : '' }, el('time', { textContent: clock(start) }), el('b', { textContent: name }, el('small', { textContent: `${coach} · ${length} min` })));
    if (on || c === next) li.append(el('span', { className: 'marca-h', textContent: on ? 'Ahora' : 'Próxima' }));
    return li;
  }));
}
for (const d of Object.keys(NAMES)) {
  const b = el('button', { type: 'button', onclick: () => classes(+d) }, NAMES[d][0].toUpperCase() + NAMES[d].slice(1, 3), el('span', { className: 'sr', textContent: NAMES[d].slice(3) }));
  b.dataset.dia = d;
  $('#tabs').append(b);
}
// Once today's classes are over, start on the next day that has some
const left = CLASSES[today]?.some(([t, length]) => t + length > now);
classes(left ? today : today < 6 ? today + 1 : 1);

// Free class
const trial = $('#f-prueba');
function invite() {
  const d = new FormData(trial), name = d.get('nombre').trim();
  $('#enviar').href = waLink([INTRO, 'Quiero mi primera clase gratis.', `• Busco: ${d.get('meta').toLowerCase()}`, `• Puedo en la ${d.get('hora').toLowerCase()}`, name ? `• Soy ${name}` : ''].filter(Boolean).join('\n'));
}
trial.addEventListener('input', invite);
trial.addEventListener('submit', (e) => e.preventDefault());
invite();
