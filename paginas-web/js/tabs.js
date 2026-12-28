// Plans on phones: one tab per plan. A link such as /paginas-web/#plan-premium opens that plan
(function () {
  'use strict';
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tabs [role="tab"]'));
  var pick = function (i, focus) {
    tabs.forEach(function (t, k) {
      t.setAttribute('aria-selected', k === i ? 'true' : 'false');
      t.tabIndex = k === i ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = k !== i;
    });
    if (focus) tabs[i].focus();
  };
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pick(i); });
    t.addEventListener('keydown', function (e) {
      var to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      pick((to + tabs.length) % tabs.length, true);
    });
  });
  var fromHash = function () {
    var i = tabs.map(function (t) { return '#' + t.getAttribute('aria-controls'); }).indexOf(location.hash);
    if (i < 0) return;
    pick(i);
    document.getElementById('planes').scrollIntoView();
  };
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
