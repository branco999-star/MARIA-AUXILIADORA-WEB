// Hair salon demo: mobile menu, sliders (services and reviews), gallery filters and viewer, booking form to WhatsApp.
// The WhatsApp number comes from <body data-wa="..."> and the greeting from data-intro, so the same file works
// for every country (and, in a demo, the message says it comes from the example).
(function () {
  'use strict';
  var WA = 'https://wa.me/' + document.body.getAttribute('data-wa') + '?text=';
  var INTRO = document.body.getAttribute('data-intro') || 'Hola, vi su página.';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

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

  // ----- Sliders: one slide per view, prev/next buttons and an "1 de 4" counter -----
  each(document.querySelectorAll('[data-slider]'), function (root) {
    var track = root.querySelector('[data-track]');
    var slides = track.children;
    var prev = root.querySelector('[data-prev]');
    var next = root.querySelector('[data-next]');
    var count = root.querySelector('[data-count]');
    var target = null;
    var current = function () { return target !== null ? target : Math.round(track.scrollLeft / track.clientWidth); };
    var go = function (i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      target = i;
      track.scrollTo({ left: i * track.clientWidth, behavior: reduce.matches ? 'auto' : 'smooth' });
    };
    var update = function () {
      var i = Math.round(track.scrollLeft / track.clientWidth);
      if (target !== null && Math.abs(track.scrollLeft - target * track.clientWidth) < 2) target = null;
      if (target !== null) i = target;
      count.textContent = (i + 1) + ' de ' + slides.length;
      prev.disabled = i === 0;
      next.disabled = i === slides.length - 1;
      each(slides, function (s, n) { s.setAttribute('aria-hidden', String(n !== i)); s.inert = n !== i; });
    };
    prev.addEventListener('click', function () { go(current() - 1); });
    next.addEventListener('click', function () { go(current() + 1); });
    track.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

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
      lbWa.href = WA + encodeURIComponent(INTRO + ' Quiero el estilo «' + b.getAttribute('data-title') + '». ¿Qué días tienen libres?');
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

  // ----- Booking form: checks the fields and opens WhatsApp with the request written -----
  var form = document.getElementById('bookForm');
  if (form) {
    var date = form.elements.dia;
    var today = new Date();
    var iso = function (d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
    date.min = iso(today);
    var setError = function (field, msg) {
      field.setAttribute('aria-invalid', msg ? 'true' : 'false');
      document.getElementById(field.id + 'Err').textContent = msg || '';
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements.nombre;
      var svc = form.elements.servicio;
      var ok = true;
      var first = null;
      [[name, name.value.trim().length < 2 ? 'Escribe tu nombre.' : ''],
       [svc, !svc.value ? 'Elige un servicio.' : ''],
       [date, date.value && date.value < date.min ? 'Elige un día a partir de hoy.' : '']].forEach(function (c) {
        setError(c[0], c[1]);
        if (c[1]) { ok = false; first = first || c[0]; }
      });
      if (!ok) { first.focus(); return; }
      var lines = [INTRO + ' Quiero reservar una cita.', 'Nombre: ' + name.value.trim(), 'Servicio: ' + svc.value];
      if (date.value) lines.push('Día: ' + date.value.split('-').reverse().join('/'));
      if (form.elements.hora.value) lines.push('Hora: ' + form.elements.hora.value);
      if (form.elements.nota.value.trim()) lines.push('Comentario: ' + form.elements.nota.value.trim());
      window.open(WA + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    });
  }
})();
