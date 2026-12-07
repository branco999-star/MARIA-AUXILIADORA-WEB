// Restaurant demo: arrow buttons for the sides carousel (hidden when there is nothing to scroll)
(function () {
  'use strict';
  var track = document.getElementById('sidesTrack');
  if (!track) return;
  var prev = document.querySelector('.r-arrow.prev');
  var next = document.querySelector('.r-arrow.next');

  var update = function () {
    var max = track.scrollWidth - track.clientWidth;
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= max - 2;
  };
  var step = function (dir) {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({ left: dir * track.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' });
  };

  prev.addEventListener('click', function () { step(-1); });
  next.addEventListener('click', function () { step(1); });
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
