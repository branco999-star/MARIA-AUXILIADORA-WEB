// Menu button on phones: the header stays on screen, so the menu is always at hand
(function () {
  'use strict';
  var btn = document.getElementById('burger'), menu = document.getElementById('menu');
  var set = function (open) {
    menu.classList.toggle('abierto', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  };
  var isOpen = function () { return btn.getAttribute('aria-expanded') === 'true'; };
  btn.addEventListener('click', function () { set(!isOpen()); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  document.addEventListener('click', function (e) { if (isOpen() && !e.target.closest('.cab-p')) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) { set(false); btn.focus(); } });
})();
