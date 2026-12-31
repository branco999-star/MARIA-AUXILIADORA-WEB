// «← Volver» button for the example websites (paginas-web/ejemplos/<model>/).
// tools/poner-volver.mjs adds this file to every model.
(function () {
  var slug = (location.pathname.match(/\/ejemplos\/([a-z0-9-]+)/) || [])[1] || '';
  var from = null;
  try { from = document.referrer ? new URL(document.referrer) : null; } catch (e) { /* unreadable referrer */ }
  if (from && (from.origin !== location.origin || from.pathname.indexOf('/ejemplos/') > -1)) from = null;
  var entries = history.length;

  var css = document.createElement('style');
  css.textContent =
    '.volver-web{position:fixed;z-index:14;left:max(14px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));' +
    'display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 18px 0 14px;border-radius:999px;' +
    'background:#fff;color:#16130f;border:1px solid rgba(22,19,15,.18);font:700 16px/1 system-ui,-apple-system,"Segoe UI",sans-serif;' +
    'letter-spacing:0;text-transform:none;text-decoration:none;box-shadow:0 2px 5px rgba(22,19,15,.2),0 8px 22px rgba(22,19,15,.22)}' +
    '.volver-web svg{width:20px;height:20px;flex:none}' +
    '.volver-web:hover{background:#f3efe8;color:#16130f}.volver-web:active{transform:scale(.97)}' +
    '.volver-web:focus-visible{outline:3px solid #16130f;outline-offset:2px;box-shadow:0 0 0 7px #fff}' +
    // The pizzeria order bar uses the same corner
    'body:has(.pedido:not([hidden])) .volver-web{bottom:96px}' +
    '@media print{.volver-web{display:none}}';
  document.head.appendChild(css);

  var a = document.createElement('a');
  a.className = 'volver-web';
  // Home visitors return to its web section; everybody else, to this model's card
  a.href = from && from.pathname === '/' ? '/#tu-negocio-en-internet' : '/paginas-web/' + (slug ? '#ejemplo-' + slug : '');
  a.setAttribute('aria-label', 'Volver a la página anterior');
  a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>Volver';
  a.addEventListener('click', function (e) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    // Straight from our site and still on the entry page: go back to the exact spot
    if (from && entries > 1 && history.length === entries && !location.hash) { e.preventDefault(); history.back(); }
  });
  document.body.appendChild(a);
})();
