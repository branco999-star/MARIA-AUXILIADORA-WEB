// Reads plans, examples, promotions, prices and steps from the /paginas-web/ page. Runs inside the browser (page.evaluate).
// Shared by build.mjs and by the test that fails when the catalog no longer matches the page.
exports.scrape = function () {
  var text = function (e) { return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
  var all = function (root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); };
  var amount = function (e) { return (text(e).match(/[\d,]+/) || [''])[0]; };
  return {
    plans: all(document, '.plan').map(function (p) {
      return {
        id: p.id.replace('plan-', ''),
        name: text(p.querySelector('h3')),
        tag: text(p.querySelector('.tag')),
        ideal: text(p.querySelector('.ideal-p')),
        feats: all(p, '.feats li').map(text),
        meta: all(p, '.dat b').map(text)
      };
    }),
    examples: all(document, '.ej').map(function (e) {
      return { id: e.id.replace('ejemplo-', ''), name: e.querySelector('h3').firstChild.textContent.trim(), desc: text(e.querySelector('.ej-txt')) };
    }),
    packs: all(document, '.pack').map(function (k) {
      return { name: text(k.querySelector('h3')), price: amount(k.querySelector('.pack-price')), items: all(k, '.pack-list li').map(function (li) { return text(li.querySelector('b[aria-hidden]') ? li.querySelector('span') : li); }) };
    }),
    from: amount(document.querySelector('.from-price')),
    legal: text(document.querySelector('.packs-legal')),
    steps: all(document, '.steps li').map(function (s) { return [text(s.querySelector('h3')), text(s.querySelector('p'))]; })
  };
};
