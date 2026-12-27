/* Shared behaviour of the three sketches */
(function(){
  'use strict';
  var WA = 'https://wa.me/51999759353?text=';

  /* Mobile menu */
  var btn = document.querySelector('.abre-menu'), menu = document.querySelector('.menu');
  if (btn && menu){
    var set = function(open){
      menu.classList.toggle('abierto', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    };
    btn.addEventListener('click', function(){ set(!menu.classList.contains('abierto')); });
    menu.addEventListener('click', function(e){ if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', function(e){
      if (e.key === 'Escape' && menu.classList.contains('abierto')){ set(false); btn.focus(); }
    });
  }

  /* Quote bar (sketch C) -> WhatsApp */
  var form = document.querySelector('.cotizador');
  if (form) form.addEventListener('submit', function(e){
    e.preventDefault();
    var n = form.cantidad.value.trim();
    window.open(WA + encodeURIComponent('Hola, quiero cotizar: ' + form.producto.value + (n ? '. Cantidad: ' + n : '') + '.'), '_blank', 'noopener');
  });

  /* Ink switch (sketch B): CMYK or the shop's own colours */
  var tintas = document.querySelector('[data-tintas-btn]');
  if (tintas) tintas.addEventListener('click', function(){
    var tienda = document.documentElement.dataset.tintas !== 'tienda';
    document.documentElement.dataset.tintas = tienda ? 'tienda' : 'cmyk';
    tintas.textContent = tienda ? 'Colores CMYK' : 'Colores de la tienda';
  });

  /* Single sketch: header turns to paper on scroll; the press video plays only if motion is welcome */
  var cab = document.querySelector('.cab'), video = document.querySelector('.escena video');
  if (video){
    var alto = function(){ cab.classList.toggle('papel', window.scrollY > 40); };
    window.addEventListener('scroll', alto, {passive: true}); alto();
    var pausa = document.querySelector('.pausa');
    var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ahorro = navigator.connection && navigator.connection.saveData;
    if (!quieto && !ahorro) window.addEventListener('load', function(){
      video.src = window.matchMedia('(max-width:1000px)').matches ? video.dataset.movil : video.dataset.pc;
      video.addEventListener('playing', function(){ video.classList.add('listo'); pausa.hidden = false; }, {once: true});
      var p = video.play(); if (p) p.catch(function(){});
    });
    pausa.addEventListener('click', function(){
      var parar = !video.paused;
      if (parar) video.pause(); else video.play();
      pausa.setAttribute('aria-pressed', parar ? 'true' : 'false');
      pausa.setAttribute('aria-label', parar ? 'Reanudar la animación' : 'Pausar la animación');
    });
  }
})();
