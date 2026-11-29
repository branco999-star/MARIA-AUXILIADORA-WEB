// Plan Negocio demo: mobile menu, gallery filters, photo viewer and quote form to WhatsApp
(function () {
  'use strict';
  var WA = 'https://wa.me/51999759353?text=';

  // ----- Mobile menu -----
  var burger = document.getElementById('burger');
  var mMenu = document.getElementById('mMenu');
  if (burger && mMenu) {
    var setMenu = function (open) {
      mMenu.hidden = !open;
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      burger.querySelector('use').setAttribute('href', open ? '#i-x' : '#i-menu');
    };
    burger.addEventListener('click', function () { setMenu(mMenu.hidden); });
    mMenu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !mMenu.hidden) { setMenu(false); burger.focus(); }
    });
  }

  // ----- Gallery filters -----
  var gal = document.getElementById('gal');
  var filterBtns = document.querySelectorAll('[data-filter]');
  Array.prototype.forEach.call(filterBtns, function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.getAttribute('data-filter');
      Array.prototype.forEach.call(filterBtns, function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      Array.prototype.forEach.call(gal.children, function (li) {
        li.hidden = f !== 'todo' && li.getAttribute('data-cat') !== f;
      });
    });
  });

  // ----- Photo viewer -----
  var lb = document.getElementById('lb');
  if (gal && lb) {
    var lbImg = document.getElementById('lbImg');
    var lbTitle = document.getElementById('lbTitle');
    var lbWa = document.getElementById('lbWa');
    var current = 0;
    var opener = null;
    var visible = function () {
      return Array.prototype.filter.call(gal.querySelectorAll('li'), function (li) { return !li.hidden; })
        .map(function (li) { return li.querySelector('button'); });
    };
    var show = function (i) {
      var items = visible();
      current = (i + items.length) % items.length;
      var b = items[current];
      var img = b.querySelector('img');
      var title = b.querySelector('span').textContent;
      lbImg.src = b.getAttribute('data-full');
      lbImg.alt = img.alt;
      lbTitle.textContent = title + ' · ' + (current + 1) + ' de ' + items.length;
      lbWa.href = WA + encodeURIComponent('Hola, vi en su página la foto de "' + title + '" y quisiera cotizar algo así.');
    };
    var close = function () {
      lb.hidden = true;
      document.body.style.overflow = '';
      if (opener) opener.focus();
    };
    gal.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      opener = b;
      show(visible().indexOf(b));
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
      document.getElementById('lbClose').focus();
    });
    document.getElementById('lbClose').addEventListener('click', close);
    document.getElementById('lbPrev').addEventListener('click', function () { show(current - 1); });
    document.getElementById('lbNext').addEventListener('click', function () { show(current + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(current - 1);
      else if (e.key === 'ArrowRight') show(current + 1);
      else if (e.key === 'Tab') {
        // Keep focus inside the viewer
        var f = lb.querySelectorAll('button, a');
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    // Phone swipe
    var x0 = null;
    lb.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  // ----- Quote form -> WhatsApp -----
  var form = document.getElementById('cotiza');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.nombre;
      if (!name.value.trim()) {
        name.setAttribute('aria-invalid', 'true');
        name.focus();
        return;
      }
      name.removeAttribute('aria-invalid');
      var txt = 'Hola Imprenta María Auxiliadora, quisiera una cotización.\n\n' +
        'Nombre: ' + name.value.trim() + '\n' +
        'Necesito: ' + form.servicio.value +
        (form.cantidad.value.trim() ? '\nCantidad: ' + form.cantidad.value.trim() : '') +
        (form.mensaje.value.trim() ? '\nDetalles: ' + form.mensaje.value.trim() : '');
      window.open(WA + encodeURIComponent(txt), '_blank', 'noopener');
    });
  }
})();
