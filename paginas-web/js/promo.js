// Hides the promotion (section, menu item and hero button) the day after data-until, in Peru time
(function () {
  'use strict';
  var sec = document.querySelector('[data-until]');
  if (!sec) return;
  // Peru is UTC-5 all year: the promotion ends when December 25 is over there
  var end = Date.parse(sec.getAttribute('data-until') + 'T23:59:59-05:00');
  if (Date.now() <= end) return;
  Array.prototype.forEach.call(document.querySelectorAll('[data-promo]'), function (e) { e.hidden = true; });
})();
