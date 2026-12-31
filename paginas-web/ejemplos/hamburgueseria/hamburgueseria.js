// Burger bar demo: menu filter, burger built layer by layer, 2x1 on Tuesdays and order by WhatsApp.
import { $, $$, el, money, limaNow, showState, order, mobileMenu } from './pedido.js';

showState(Array(7).fill([17 * 60, 23 * 60]));
mobileMenu();
const tuesday = limaNow().day === 2;
const { add } = order({ key: 'mordisco', discount: (lines) => { const c = lines.find((l) => l.id === 'clasica'); return tuesday && c ? Math.floor(c.qty / 2) * c.price : 0; } });

for (const b of $$('[data-f]')) b.addEventListener('click', () => {
  for (const x of $$('[data-f]')) x.setAttribute('aria-pressed', x === b);
  for (const li of $$('.platos li')) li.hidden = b.dataset.f !== 'todo' && li.dataset.tipo !== b.dataset.f;
});

// Every layer comes from the same photo. In its pixels: [left, width, what hangs below its seat, how much it raises the next one]
const LAYER = {
  'pan-abajo': [328, 1342, 0, 378], lechuga: [102, 1612, 178, 40], tomate: [364, 1184, 38, 150],
  carne: [258, 1286, 28, 350], queso: [220, 1224, 288, 40], cebolla: [296, 1116, 80, 180], 'pan-arriba': [182, 1404, 130, 526],
};
const MAX = 12, START = ['lechuga', 'tomate', 'carne', 'queso', 'cebolla'];
const NAME = { lechuga: 'lechuga', tomate: 'tomate', carne: 'carne', queso: 'queso', cebolla: 'cebolla' };
const PRICE = Object.fromEntries($$('#ingredientes li').map((li) => [li.dataset.capa, +li.dataset.precio]));
const stack = $('#pila');
let layers = [...START], nodes = [];
const count = (k) => layers.filter((x) => x === k).length;
const price = () => 4 + layers.reduce((s, k) => s + PRICE[k], 0);
const recipe = () => Object.keys(NAME).filter(count).map((k) => `${count(k) > 1 ? count(k) + ' ' : ''}${NAME[k]}`).join(', ');

function draw(fresh) {
  const all = ['pan-abajo', ...layers, 'pan-arriba'];
  let seat = 0;
  const seen = {};
  // Keep the pictures that stay, so only the new layer falls
  const pool = nodes; nodes = [];
  all.forEach((k, i) => {
    const j = pool.findIndex((n) => n.dataset.k === k), n = j >= 0 ? pool.splice(j, 1)[0] : el('img', { src: `/paginas-web/ejemplos/hamburgueseria/img/${k}.webp`, alt: '' });
    const [left, width, drop, rise] = LAYER[k];
    seen[k] = (seen[k] || 0) + 1;
    n.dataset.k = k;
    n.classList.toggle('quieta', !fresh && j >= 0);
    n.style.cssText = `left:${left}px;width:${width}px;z-index:${i};transform:translateY(${drop - seat}px)${seen[k] % 2 ? '' : ' scaleX(-1)'}`;
    if (j < 0) stack.append(n);
    nodes.push(n);
    seat += rise;
  });
  pool.forEach((n) => n.remove());
  const box = $('.torre').getBoundingClientRect(), k = Math.min((box.width - 20) / 1760, (box.height - 90) / seat, .46);
  stack.style.transform = `scale(${k})`;
  stack.setAttribute('aria-label', `Tu hamburguesa: pan, ${recipe() || 'sin nada más'}`);
  $('#capas').textContent = `${all.length} de ${MAX} capas`;
  $('#precio-arma').textContent = money(price());
  for (const li of $$('#ingredientes li')) {
    li.querySelector('output').textContent = count(li.dataset.capa);
    li.querySelector('[data-menos]').disabled = !count(li.dataset.capa);
    li.querySelector('[data-mas]').disabled = all.length >= MAX;
  }
}
$('#ingredientes').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const k = b.closest('li').dataset.capa;
  if (b.matches('[data-mas]')) layers.push(k); else layers.splice(layers.lastIndexOf(k), 1);
  draw();
});
$('#reinicia').addEventListener('click', () => { layers = [...START]; draw(); });
$('#agrega-arma').addEventListener('click', () => add({ id: 'arma:' + [...layers].sort().join('+'), name: 'Mi hamburguesa', price: price(), note: recipe() || 'solo pan' }));
addEventListener('resize', () => draw());
draw(true);
