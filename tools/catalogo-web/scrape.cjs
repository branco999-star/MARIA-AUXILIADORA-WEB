// Reads plans, bundles, prices and texts from the /paginas-web/ page. Runs inside the browser (page.evaluate).
// Shared by build.mjs and by the test that fails when the catalog no longer matches the page.
exports.scrape = function () {
  var text = function (e) { return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
  var all = function (root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); };
  var amount = function (e) { return (text(e).match(/[\d,]+/) || [''])[0]; };
  return {
    plans: all(document, '.plan').map(function (p) {
      var id = p.id.replace('plan-', '');
      return {
        id: id,
        name: id === 'mini' ? 'Mini web' : text(p.querySelector('h3')),
        price: amount(p.querySelector('.price')),
        addon: text(p.querySelector('.addon')),
        tag: text(p.querySelector('.tag')),
        desc: text(p.querySelector('.desc')),
        ideal: text(p.querySelector('.ideal')),
        feats: all(p, '.feats li').map(text),
        meta: all(p, '.meta span').map(text)
      };
    }),
    packs: all(document, '.pack').map(function (k) {
      return {
        name: text(k.querySelector('h3')),
        price: amount(k.querySelector('.pack-price')),
        save: text(k.querySelector('.pack-save b')),
        items: all(k, '.pack-list dt').map(text)
      };
    }),
    packsNote: text(document.querySelector('.packs-note')),
    opts: all(document, '.opt').map(function (o) {
      return {
        title: text(o.querySelector('h3')),
        price: text(o.querySelector('.opt-price')),
        rows: all(o, '.opt-list div').map(function (d) { return [text(d.querySelector('dt')), text(d.querySelector('dd'))]; })
      };
    }),
    maps: text(document.querySelector('.extra-maps p')),
    steps: all(document, '.steps li').map(function (s) { return [text(s.querySelector('h3')), text(s.querySelector('p'))]; }),
    faq: all(document, '.faq details').map(function (d) { return [text(d.querySelector('summary')), text(d.querySelector('p'))]; }),
    valid: text(document.querySelector('.foot-in > span:last-child')).replace('Precios con IGV, v', 'V')
  };
};
