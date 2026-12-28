// Visit counter (Vercel Web Analytics, no cookies). Only on the published site: the address does not exist on localhost
(function(){
  'use strict';
  // The shop's own phones and computers open /?no-contar=1 once and stop being counted (/?no-contar=0 undoes it).
  // The choice stays in that browser; nothing is sent anywhere.
  var KEY = 'noContar', ask = /[?&]no-contar=([01])(?=&|$)/.exec(location.search), skip = false;
  try {
    if (ask && ask[1] === '1') localStorage.setItem(KEY, '1');
    if (ask && ask[1] === '0') localStorage.removeItem(KEY);
    skip = localStorage.getItem(KEY) === '1';
  } catch (e) { /* private mode: storage may be blocked */ }
  if (ask) {
    var saved = skip === (ask[1] === '1');
    var note = document.createElement('p');
    note.setAttribute('role', 'status');
    note.id = 'avisoVisitas';
    note.textContent = !saved ? 'Este navegador no deja guardar la opción. Ábrelo en una ventana normal, no privada.'
      : skip ? 'Listo: tus visitas ya no se cuentan en este navegador.' : 'Listo: tus visitas vuelven a contarse en este navegador.';
    note.style.cssText = 'position:fixed;left:16px;right:16px;top:88px;z-index:1200;max-width:420px;margin:0 auto;padding:16px 20px;border-radius:12px;background:#0A1A52;color:#fff;font-weight:700;line-height:1.4;text-align:center;box-shadow:0 12px 32px rgba(6,20,84,.4)';
    document.body.appendChild(note);
    setTimeout(function(){ note.remove(); }, 9000);
    // Leave a clean address, so sharing the page from here does not pass the option on
    history.replaceState(null, '', location.pathname + location.hash);
  }
  if (skip) return;
  if (!/(^|\.)imprentamariaauxiliadora\.com$/.test(location.hostname)) return;
  window.va = window.va || function(){ (window.vaq = window.vaq || []).push(arguments); };
  var s = document.createElement('script');
  s.defer = true;
  s.src = '/_vercel/insights/script.js';
  document.head.appendChild(s);
})();
