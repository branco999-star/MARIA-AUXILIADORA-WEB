// Visit counter (Vercel Web Analytics, no cookies). Only on the published site: the address does not exist on localhost
(function(){
  'use strict';
  if (!/(^|\.)imprentamariaauxiliadora\.com$/.test(location.hostname)) return;
  window.va = window.va || function(){ (window.vaq = window.vaq || []).push(arguments); };
  var s = document.createElement('script');
  s.defer = true;
  s.src = '/_vercel/insights/script.js';
  document.head.appendChild(s);
})();
