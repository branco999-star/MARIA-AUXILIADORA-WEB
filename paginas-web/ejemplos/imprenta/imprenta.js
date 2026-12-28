// Print shop demo: mobile menu, gallery filters and viewer, quote form to WhatsApp and colour switch.
// The WhatsApp number comes from <body data-wa="..."> and the greeting from data-intro, so the same file works
// for every country (and, in a demo, the message says it comes from the example).
(function () {
  'use strict';
  var WA = 'https://wa.me/' + document.body.getAttribute('data-wa') + '?text=';
  var INTRO = document.body.getAttribute('data-intro') || 'Hola, vi su página.';
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  // ----- Mobile menu -----
  var burger = document.getElementById('burger');
  var menu = document.getElementById('menu');
  if (burger && menu) {
    var setMenu = function (open) {
      menu.classList.toggle('abierto', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    };
    burger.addEventListener('click', function () { setMenu(!menu.classList.contains('abierto')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('abierto')) { setMenu(false); burger.focus(); }
    });
  }

  // ----- Gallery filters -----
  var gal = document.getElementById('gal');
  var filterBtns = document.querySelectorAll('[data-filter]');
  each(filterBtns, function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.getAttribute('data-filter');
      each(filterBtns, function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      each(gal.children, function (li) { li.hidden = f !== 'todo' && li.getAttribute('data-cat') !== f; });
    });
  });

  // ----- Photo viewer (native <dialog>: keyboard, focus and Escape come for free) -----
  var lb = document.getElementById('lb');
  if (gal && lb) {
    var lbImg = document.getElementById('lbImg');
    var lbTitle = document.getElementById('lbTitle');
    var lbText = document.getElementById('lbText');
    var lbWa = document.getElementById('lbWa');
    var pos = 0;
    var visible = function () {
      return Array.prototype.filter.call(gal.children, function (li) { return !li.hidden; })
        .map(function (li) { return li.querySelector('button'); });
    };
    var show = function (i) {
      var items = visible();
      pos = (i + items.length) % items.length;
      var b = items[pos];
      var img = b.querySelector('img');
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lbTitle.textContent = b.getAttribute('data-title');
      lbText.textContent = b.getAttribute('data-text');
      lbWa.href = WA + encodeURIComponent(INTRO + ' Quiero precio de «' + b.getAttribute('data-title') + '».');
    };
    gal.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      show(visible().indexOf(b));
      lb.showModal();
    });
    document.getElementById('lbPrev').addEventListener('click', function () { show(pos - 1); });
    document.getElementById('lbNext').addEventListener('click', function () { show(pos + 1); });
    document.getElementById('lbClose').addEventListener('click', function () { lb.close(); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(pos - 1);
      if (e.key === 'ArrowRight') show(pos + 1);
    });
  }

  // ----- Quote form: opens WhatsApp with the request written -----
  var form = document.getElementById('quoteForm');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = form.elements.cantidad.value.trim();
    var text = INTRO + ' Quiero cotizar: ' + form.elements.producto.value + (n ? '. Cantidad: ' + n : '') + '.';
    window.open(WA + encodeURIComponent(text), '_blank', 'noopener');
  });

  // ----- Colour switch: shows the client that the page takes their own brand colours -----
  var tintas = document.getElementById('tintas');
  if (tintas) tintas.addEventListener('click', function () {
    var other = document.documentElement.getAttribute('data-tintas') !== 'otra';
    document.documentElement.setAttribute('data-tintas', other ? 'otra' : 'cmyk');
    tintas.setAttribute('aria-pressed', String(other));
    tintas.textContent = other ? 'Volver a CMYK' : 'Probar otros colores';
  });
})();
