// Vet demo: the weight sets the price, and the animal grows with it.
import { $, $$, waLink, INTRO, showState, mobileMenu } from './pedido.js';

showState([null, ...Array(6).fill([540, 1200])]);
mobileMenu();

// Bath price by weight: [up to kg, price]
const BATH = [[5, 35], [10, 45], [20, 60], [35, 80], [50, 100]];
const FLAT = { Consulta: 40, Vacuna: 45 };
const CUT = 25;
// A real animal for each weight: [up to kg, picture, what it looks like]
const DOGS = [[5, 'perro-5', 'este chihuahua'], [10, 'perro-10', 'este jack russell'], [20, 'perro-20', 'este mestizo'], [35, 'perro-35', 'este labrador'], [50, 'perro-50', 'este pastor alemán']];
const CATS = [[2, 'gato-2', 'este gatito'], [5, 'gato-5', 'este gato adulto'], [10, 'gato-10', 'este gato grandote']];
const form = $('#f-peso'), weight = $('#peso');

function draw() {
  const d = new FormData(form), cat = d.get('tipo') === 'Gato', service = d.get('servicio');
  weight.max = cat ? 10 : 50;
  const kg = +weight.value;
  const price = FLAT[service] ?? (cat ? 50 : BATH.find(([max]) => kg <= max)[1]) + (service === 'Baño y corte' ? CUT : 0);
  const [, pet, like] = (cat ? CATS : DOGS).find(([max]) => kg <= max), src = `/paginas-web/ejemplos/veterinaria/img/peso/${pet}.webp`;
  if (!$('#mascota').src.endsWith(src)) $('#mascota').src = src;
  $('.animal').style.setProperty('--h', cat ? .5 + kg / 10 * .28 : .42 + Math.sqrt(kg / 50) * .56);
  $('.animal').classList.toggle('cortado', pet === 'perro-20'); // this photo has no feet: it leans on the edge
  $('.a-num').classList.toggle('dos', kg > 9);
  $('.animal').classList.toggle('ancho', pet === 'perro-50'); // long tail: it may leave the panel
  $('#num').textContent = kg;
  $('#parecido').textContent = `Como ${like}`;
  $('#kg').textContent = kg + ' kg';
  const what = `${service} para ${cat ? 'gato' : 'perro'} de ${kg} kg`;
  $('#det').textContent = what;
  $('#total').textContent = 'S/ ' + price;
  $('#pedir').href = waLink([INTRO, 'Quiero una cita:', `• ${what}`, `• Precio en la web: S/ ${price}`, '• Mi mascota se llama: '].join('\n'));
}
form.addEventListener('input', draw);
form.addEventListener('submit', (e) => e.preventDefault());
for (const a of $$('[data-servicio]')) a.addEventListener('click', () => { $(`[name=servicio][value="${a.dataset.servicio}"]`).checked = true; draw(); });
draw();
// Load the other animals ahead, once the page is quiet, so the change is instant
(window.requestIdleCallback || setTimeout)(() => { for (const [, pet] of [...DOGS, ...CATS]) new Image().src = `/paginas-web/ejemplos/veterinaria/img/peso/${pet}.webp`; });
