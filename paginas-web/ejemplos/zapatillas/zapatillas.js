// Sneaker shop demo: measure the foot in centimetres, get the size and see only the pairs that fit.
import { $, $$, waLink, INTRO, showState, mobileMenu } from './pedido.js';

showState(Array(7).fill([600, 1260]));
mobileMenu();

// Example size chart (cm -> size). Every brand has its own: replace it with the shop's.
const SIZES = { 22: 35, 22.5: 35, 23: 36, 23.5: 37, 24: 38, 24.5: 38, 25: 39, 25.5: 40, 26: 41, 26.5: 41, 27: 42, 27.5: 43, 28: 44, 28.5: 44, 29: 45 };
const cm = $('#cm'), shoes = $$('.zap');
const size = () => SIZES[cm.value];
const fits = (li) => li.dataset.tallas.split(' ').includes(String(size()));

function measure() {
  // The slider shares the ruler's 0-30 cm scale, but adult sizes only go from 22 to 29
  cm.value = Math.min(29, Math.max(22, cm.value));
  const n = shoes.filter(fits).length;
  $('#pie').style.setProperty('--w', cm.value / 30);
  $('#r-cm').textContent = `${cm.value.replace('.', ',')} cm`;
  cm.setAttribute('aria-valuetext', `${cm.value} centímetros, talla ${size()}`);
  $('#r-talla').textContent = size();
  $('#r-n').textContent = n ? `${n} ${n === 1 ? 'par' : 'pares'} en tu talla` : 'Tu talla la traemos por pedido';
  $('#ver').textContent = n ? 'Ver los pares ↓' : 'Preguntar por WhatsApp';
  if (!$('#filtro').hidden) filter(true);
}
function filter(on) {
  const any = on && shoes.some(fits);
  for (const li of shoes) {
    li.hidden = any && !fits(li);
    const r = $(`input[value="${size()}"]`, li);
    if (any && r) { r.checked = true; link(li); }
  }
  $('#filtro').hidden = !any;
  $('#filtro span').textContent = `Solo talla ${size()}`;
}
function link(li) {
  const t = $('input:checked', li)?.value, { nombre, precio } = li.dataset;
  $('.sep', li).href = waLink([INTRO, `Quiero separar: ${nombre}${t ? `, talla ${t}` : ''} (S/ ${precio}).`, t ? '¿Lo tienes?' : '¿Qué tallas tienes?'].join('\n'));
  $('.sep', li).firstChild.textContent = t ? `Separar talla ${t}` : 'Separar';
}
cm.addEventListener('input', measure);
$('#ver').addEventListener('click', () => {
  if (!shoes.some(fits)) { open(waLink(`${INTRO}\nMi pie mide ${cm.value} cm (talla ${size()}). ¿Qué modelos me puedes traer?`), '_blank', 'noopener'); return; }
  filter(true); $('#pares').scrollIntoView();
});
$('#todas').addEventListener('click', () => { filter(false); $('#pares h2').scrollIntoView({ block: 'center' }); });
for (const li of $$('.rejilla li')) li.addEventListener('change', () => link(li));
measure();
