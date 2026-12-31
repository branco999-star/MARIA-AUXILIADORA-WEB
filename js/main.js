(function(){
  'use strict';
  var WA = 'https://wa.me/51999759353?text=';
  // The web discount is for printing only: these galleries, and the form options marked data-dscto
  var DSCTO = ['cajas-con-tu-logo', 'invitaciones', 'bolsas-kraft', 'sellos', 'tarjetas-y-volantes', 'impresiones-y-copias', 'corte-y-anillado', 'empastados', 'enmicados', 'serigrafia', 'diagramacion'];

  /* Año */
  document.getElementById('year').textContent = new Date().getFullYear();

  /* Modo oscuro */
  var root = document.documentElement;
  var themeBtn = document.getElementById('themeToggle');
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  function applyTheme(t){
    root.setAttribute('data-theme', t);
    var dark = t === 'dark';
    themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    themeBtn.setAttribute('aria-label', dark ? 'Activar modo claro' : 'Activar modo oscuro');
    themeMeta.setAttribute('content', dark ? '#0B1023' : '#1339C9');
  }
  applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  themeBtn.addEventListener('click', function(){
    var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(t);
    try { localStorage.setItem('theme', t); } catch (e) {}
  });
  // Follow system changes while the visitor has not picked a theme
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  if (mq.addEventListener) mq.addEventListener('change', function(e){
    var saved = null;
    try { saved = localStorage.getItem('theme'); } catch (err) {}
    if (!saved) applyTheme(e.matches ? 'dark' : 'light');
  });

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Cabecera: transparente sobre la portada, de papel al bajar */
  var nav = document.getElementById('nav');
  var fab = document.getElementById('fab');
  var hero = document.getElementById('inicio');
  var onScroll = function(){
    nav.classList.toggle('papel', window.scrollY > 40);
    // The hero has its own WhatsApp button: the floating one waits until that one is gone
    fab.classList.toggle('fuera', window.scrollY < hero.offsetHeight * .6);
  };
  window.addEventListener('scroll', onScroll, {passive:true}); onScroll();

  /* Portada: la máquina solo se mueve si el visitante acepta animaciones y no ahorra datos */
  var press = hero.querySelector('video'), pressBtn = document.getElementById('heroPause');
  var saveData = navigator.connection && navigator.connection.saveData;
  if (!reduceMotion && !saveData){
    var pressStart = function(){
      press.src = window.matchMedia('(max-width:1000px)').matches ? press.dataset.movil : press.dataset.pc;
      press.addEventListener('playing', function(){ press.classList.add('listo'); pressBtn.hidden = false; }, {once:true});
      var p = press.play(); if (p) p.catch(function(){ /* autoplay blocked: the still image stays */ });
    };
    if (document.readyState === 'complete') pressStart(); else window.addEventListener('load', pressStart);
  }
  pressBtn.addEventListener('click', function(){
    var stop = !press.paused;
    if (stop) press.pause(); else press.play();
    pressBtn.setAttribute('aria-pressed', stop ? 'true' : 'false');
    pressBtn.setAttribute('aria-label', stop ? 'Reanudar la animación' : 'Pausar la animación');
  });

  /* Menú móvil */
  var burger = document.getElementById('burger');
  var menu = document.getElementById('menu');
  var setMenu = function(open){
    menu.classList.toggle('abierto', open);
    nav.classList.toggle('abierta', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  };
  burger.addEventListener('click', function(){ setMenu(!menu.classList.contains('abierto')); });
  menu.addEventListener('click', function(e){ if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', function(e){ if (!nav.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && menu.classList.contains('abierto')){ setMenu(false); burger.focus(); }
  });

  /* Los 29 servicios, plegados hasta que se piden */
  var allBtn = document.getElementById('verTodos'), allBox = document.getElementById('servicios');
  var setAll = function(open){
    allBox.hidden = !open;
    allBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    allBtn.textContent = open ? 'Ver menos' : 'Ver los 29 servicios';
  };
  allBtn.addEventListener('click', function(){
    setAll(allBox.hidden);
    if (!allBox.hidden) document.getElementById('todosTit').focus({preventScroll:true});
  });
  // Old links to #servicios, #promociones or #cuadros still land on the products
  var oldHash = function(){
    if (!/^#(servicios|promociones|cuadros)$/.test(location.hash)) return;
    setAll(true);
    allBox.scrollIntoView();
  };
  window.addEventListener('hashchange', oldHash); oldHash();

  /* Capas (galería, visor, catálogo): cada una ocupa un paso del historial, para que el botón
     «atrás» del celular la cierre en vez de salir de la página */
  var layers = [], layerClosing = false;
  // adopt: the visitor already arrived with a history entry of its own (a link to #catalogo)
  function openLayer(close, adopt){
    layers.push(close);
    history[adopt ? 'replaceState' : 'pushState']({ layer: layers.length }, '');
  }
  // Every close button and Escape goes through "back", so the history never gets out of step
  function closeLayer(){
    if (layerClosing || !layers.length) return;
    layerClosing = true;
    history.back();
  }
  window.addEventListener('popstate', function(e){
    var depth = (e.state && e.state.layer) || 0;
    layerClosing = false;
    while (layers.length > depth) layers.pop()();
  });
  window.addEventListener('pageshow', function(){ layerClosing = false; });
  // After a reload no layer is open any more
  if (history.state && history.state.layer) history.replaceState(null, '');

  /* Galería por categorías */
  var gal = document.getElementById('gal'),
      galTitle = document.getElementById('galTitle'),
      galBody = document.getElementById('galBody'),
      galWa = document.getElementById('galWa'),
      gvWa = document.getElementById('gvWa'),
      galView = document.getElementById('galView'),
      galMedia = document.getElementById('galMedia'),
      galCaption = document.getElementById('galCaption'),
      galData = null, galCat = null, galIdx = 0, galOpener = null, galThumb = null;

  function loadGaleria(){
    if (!galData) galData = fetch('assets/galeria/galeria.json').then(function(r){
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
    return galData;
  }
  function el(tag, attrs, text){
    var e = document.createElement(tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text) e.textContent = text;
    return e;
  }
  function renderGaleria(cat){
    galBody.textContent = '';
    // Some services show a <template> of the page before the photos: the web plans, or what a graduation frame includes
    var intro = { 'creacion-de-paginas-web': 'galPlanes', 'cuadros-de-promocion': 'galCuadros' }[cat.id.split(' ')[0]];
    if (intro) galBody.appendChild(document.getElementById(intro).content.cloneNode(true));
    var groups = [];
    cat.items.forEach(function(it, i){
      var name = it.group || (it.type === 'video' ? 'Vídeos' : 'Fotos');
      var g = groups.filter(function(x){ return x.name === name; })[0];
      if (!g){ g = { name: name, items: [] }; groups.push(g); }
      g.items.push({ it: it, i: i });
    });
    groups.forEach(function(g){
      var sec = el('div', { 'class': 'gal-group' });
      sec.appendChild(el('h3', {}, g.name + ' (' + g.items.length + ')'));
      var grid = el('div', { 'class': 'gal-grid' });
      g.items.forEach(function(x){
        var b = el('button', { 'class': 'gal-thumb', type: 'button', 'aria-label': 'Ver ' + x.it.alt });
        b.appendChild(el('img', { src: x.it.thumb, alt: '', loading: 'lazy', decoding: 'async', width: 360, height: Math.round(360 * x.it.h / x.it.w) }));
        if (x.it.type === 'video') b.appendChild(el('span', { 'class': 'gal-play', 'aria-hidden': 'true' }));
        b.addEventListener('click', function(){ openView(x.i, b); });
        grid.appendChild(b);
      });
      sec.appendChild(grid);
      galBody.appendChild(sec);
    });
  }
  function galDscto(id){
    return id.split(' ').every(function(x){ return DSCTO.indexOf(x) >= 0; }) ? ' con el 10 % de descuento por pedir desde la web.' : '.';
  }
  function openGaleria(id, opener){
    galOpener = opener;
    galTitle.textContent = opener.dataset.title;
    galWa.href = WA + encodeURIComponent('Hola, vi en la página web la galería de "' + galTitle.textContent + '" y quisiera cotizar' + galDscto(id));
    galBody.textContent = 'Cargando…';
    gal.hidden = false;
    openLayer(closeGaleria);
    document.body.style.overflow = 'hidden';
    document.getElementById('galClose').focus();
    loadGaleria().then(function(data){
      // "a b" opens both galleries as one
      var ids = id.split(' ');
      var found = ids.map(function(x){ return data.filter(function(c){ return c.id === x; })[0]; }).filter(Boolean);
      // Joint galleries may share photos: each one is shown once
      var items = found.reduce(function(all, c){ return all.concat(c.items); }, []);
      galCat = { id: id, items: items.filter(function(it, i){ return items.findIndex(function(x){ return x.src === it.src; }) === i; }) };
      renderGaleria(galCat);
    }).catch(function(){ galBody.textContent = 'No se pudo cargar la galería. Inténtalo de nuevo.'; });
  }
  function closeGaleria(){
    closeView();
    gal.hidden = true;
    document.body.style.overflow = '';
    if (galOpener) galOpener.focus();
  }
  function showView(i, dir){
    var items = galCat.items;
    galIdx = (i + items.length) % items.length;
    var it = items[galIdx];
    galMedia.textContent = '';
    var m = it.type === 'video'
      ? el('video', { src: it.src, poster: it.poster, controls: '', playsinline: '', preload: 'metadata', width: it.w, height: it.h, 'aria-label': it.alt })
      : el('img', { src: it.src, alt: it.alt, width: it.w, height: it.h });
    galMedia.appendChild(m);
    galCaption.textContent = it.alt + ' · ' + (galIdx + 1) + ' de ' + items.length;
    // The message says which photo it is, so the shop can find it in the same gallery
    gvWa.href = WA + encodeURIComponent('Hola, vi en la página web "' + it.alt + '" (' + galTitle.textContent + ', ' + (it.type === 'video' ? 'vídeo' : 'foto') + ' ' + (galIdx + 1) + ' de ' + items.length + ') y quisiera cotizar algo así' + galDscto(galCat.id));
    // After a swipe the new photo slides in from the side the finger moved away from
    if (dir && !reduceMotion && m.animate){
      m.animate([{ transform: 'translateX(' + (dir * 60) + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'ease-out' });
    }
  }
  function openView(i, thumb){
    galThumb = thumb;
    galView.hidden = false;
    openLayer(closeView);
    showView(i);
    document.getElementById('gvClose').focus();
  }
  function closeView(){
    if (galView.hidden) return;
    galView.hidden = true;
    galMedia.textContent = '';
    if (galThumb) galThumb.focus();
  }

  document.querySelectorAll('[data-gal]').forEach(function(b){
    b.addEventListener('click', function(){ openGaleria(b.dataset.gal, b); });
  });
  document.getElementById('galClose').addEventListener('click', closeLayer);
  document.getElementById('gvClose').addEventListener('click', closeLayer);
  document.getElementById('gvPrev').addEventListener('click', function(){ showView(galIdx - 1); });
  document.getElementById('gvNext').addEventListener('click', function(){ showView(galIdx + 1); });
  // Swipe left or right with a finger to move between photos; vertical moves and pinch-zoom stay native
  var gvX = null, gvY = null, gvSwiped = false;
  galView.addEventListener('pointerdown', function(e){
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    gvX = e.clientX; gvY = e.clientY; gvSwiped = false;
  });
  galView.addEventListener('pointerup', function(e){
    if (gvX === null) return;
    var dx = e.clientX - gvX, dy = e.clientY - gvY;
    gvX = gvY = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2){
      var dir = dx < 0 ? 1 : -1;
      gvSwiped = true;
      showView(galIdx + dir, dir);
    }
  });
  galView.addEventListener('pointercancel', function(){ gvX = gvY = null; });
  // The tap that ends a swipe must not also close the viewer or press a button
  galView.addEventListener('click', function(e){
    if (gvSwiped){ e.stopImmediatePropagation(); e.preventDefault(); gvSwiped = false; }
  }, true);
  gal.addEventListener('click', function(e){ if (e.target === gal) closeLayer(); });
  galView.addEventListener('click', function(e){ if (e.target === galView) closeLayer(); });
  document.addEventListener('keydown', function(e){
    if (gal.hidden) return;
    var viewing = !galView.hidden;
    if (e.key === 'Escape'){ e.preventDefault(); closeLayer(); return; }
    if (viewing && e.key === 'ArrowLeft') showView(galIdx - 1);
    if (viewing && e.key === 'ArrowRight') showView(galIdx + 1);
    // Keep keyboard focus inside the open layer
    if (e.key === 'Tab'){
      var layer = viewing ? galView : gal.querySelector('.gal-panel');
      var f = layer.querySelectorAll('button, a[href], video[controls]');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    }
  });

  /* Visor tipo libro: por ahora solo el catálogo de páginas web. Otro catálogo se añade en CATS */
  var cat = document.getElementById('cat');
  if (cat){
    var CATS = {
      web: {
        n: 18, dir: 'assets/catalogo-web/', hash: '#catalogo-web', name: 'catálogo de páginas web', title: ['de ', 'páginas web'],
        // [name in the index, first page, short name for the jump buttons]
        sections: [
          ['Portada', 1], ['¿Por qué una web?', 2], ['Los planes, de un vistazo', 3, 'Planes'], ['Mini web', 4, 'Mini web'], ['Emprendedor', 6, 'Emprendedor'],
          ['Negocio', 8, 'Negocio'], ['Premium', 10, 'Premium'], ['Más ejemplos', 12], ['Promoción web + impresos', 16, 'Promoción'], ['Cómo trabajamos', 17], ['Contacto', 18]
        ],
        // Example site shown on each page, and what the green button asks for
        demos: { 5: ['Kuyay', 'restaurante'], 7: ['Buril', 'grabados'], 9: ['Nébula', 'peluqueria'], 11: ['nuestra web', ''], 12: ['Confeti', 'regalos'], 13: ['Bodas', 'bodas'], 14: ['estos ejemplos', '#ejemplo-hamburgueseria'], 15: ['estos ejemplos', '#ejemplo-hamburgueseria'] },
        ask: { 'Mini web': 'la Mini web', 'Emprendedor': 'el plan Emprendedor', 'Negocio': 'el plan Negocio', 'Premium': 'el plan Premium', 'Promoción web + impresos': 'la promoción web + impresos' }
      }
    };
    var catId = 'web', CAT = CATS.web, CAT_N = CAT.n;
    var catBook = document.getElementById('catBook'),
        catLeft = catBook.querySelector('.cat-left img'),
        catRight = catBook.querySelector('.cat-right img'),
        catLeaf = catBook.querySelector('.cat-leaf'),
        catFront = catLeaf.querySelector('.cat-front img'),
        catBack = catLeaf.querySelector('.cat-back img'),
        catShades = catLeaf.querySelectorAll('.cat-shade'),
        catCount = document.getElementById('catCount'),
        catBar = document.getElementById('catBar'),
        catWa = document.getElementById('catWa'),
        catIndex = document.getElementById('catIndex'),
        catIndexBtn = document.getElementById('catIndexBtn'),
        catZoom = document.getElementById('catZoom'),
        catZoomBody = document.getElementById('catZoomBody');
    var catSpreadMq = window.matchMedia('(min-width: 900px) and (min-aspect-ratio: 1/1)');
    // Straight to each plan, without opening the index
    var catJumps = document.getElementById('catJumps');
    CAT.sections.forEach(function(s){
      if (!s[2]) return;
      var b = el('button', { type: 'button', 'data-sec': s[0] }, s[2]);
      b.addEventListener('click', function(){ catGo(s[1]); });
      catJumps.appendChild(b);
    });
    var catPage = 1, catOpener = null, catAnim = null, catCache = {}, catThumbsBuilt = false;

    var catSrc = function(n){ return CAT.dir + 'pagina-' + (n < 10 ? '0' : '') + n + '.webp'; };
    var catSpread = function(){ return catSpreadMq.matches; };
    // In book mode pages pair as [—,1] [2,3] … [66,—]; on phones one page at a time
    var catPair = function(n){
      if (!catSpread()) return [null, n];
      var l = n % 2 === 0 ? n : n - 1;
      return [l >= 1 ? l : null, l + 1 <= CAT_N ? l + 1 : null];
    };
    var catLoad = function(n){
      if (!n) return Promise.resolve();
      var key = catId + n;
      if (!catCache[key]){
        var im = new Image();
        im.src = catSrc(n);
        catCache[key] = im.decode ? im.decode().catch(function(){}) : Promise.resolve();
      }
      // Never keep the reader waiting on a slow page for long
      return Promise.race([catCache[key], new Promise(function(r){ setTimeout(r, 1500); })]);
    };
    var catSection = function(n){ return CAT.sections.filter(function(s){ return s[1] <= n; }).pop()[0]; };
    var catSet = function(img, n){
      img.parentNode.classList.toggle('is-empty', !n);
      if (n){
        img.src = catSrc(n);
        img.alt = 'Página ' + n + ' del ' + CAT.name + (catId === 'web' ? ': ' + catSection(n) : '');
      } else {
        img.removeAttribute('src');
        img.alt = '';
      }
    };
    var catLabel = function(p){
      return p[0] && p[1] ? 'Páginas ' + p[0] + ' y ' + p[1] : 'Página ' + (p[1] || p[0]);
    };
    // A page still turning when the catalog closes must not write its address again
    var catUrl = function(){ if (!cat.hidden) history.replaceState(history.state, '', CAT.hash + '-' + catPage); };
    var catUpdateUi = function(){
      var p = catPair(catPage);
      catCount.textContent = catLabel(p) + ' de ' + CAT_N;
      catBar.style.transform = 'scaleX(' + ((p[1] || p[0]) / CAT_N) + ')';
      catBook.classList.toggle('is-cover', catSpread() && !p[0]);
      catBook.classList.toggle('is-back', catSpread() && !p[1]);
      var atStart = catPage <= 1 || (catSpread() && !p[0]);
      var atEnd = catSpread() ? !p[1] || p[1] >= CAT_N : catPage >= CAT_N;
      document.getElementById('catPrev').disabled = atStart;
      document.getElementById('catFirst').disabled = atStart;
      document.getElementById('catNext').disabled = atEnd;
      document.getElementById('catLast').disabled = atEnd;
      var names = p.filter(Boolean).map(catSection).filter(function(s, i, a){ return a.indexOf(s) === i; });
      var want = names.map(function(s){ return CAT.ask[s]; }).filter(Boolean)[0];
      document.getElementById('catWaTxt').textContent = want ? 'Quiero ' + want.replace(' web + impresos', '') : 'Pedir por WhatsApp';
      catWa.href = WA + encodeURIComponent('Hola, vi el ' + CAT.name + ' en la página web y ' + (want ? 'quiero ' + want : 'me interesa ' + (p[0] && p[1] ? 'lo de las ' : 'lo de la ') + catLabel(p).toLowerCase() + ' (' + names.join(' y ') + ')') + '.');
      var demos = document.getElementById('catDemos');
      demos.textContent = '';
      p.forEach(function(n){
        var d = n && CAT.demos[n], last = demos.lastChild;
        // «#…» is a card of the plans page; both pages of a spread may share it
        var to = d && (d[1][0] === '#' ? '/paginas-web/' + d[1] : d[1] ? '/paginas-web/ejemplos/' + d[1] + '/' : '/');
        if (d && !(last && last.getAttribute('href') === to)) demos.appendChild(el('a', { 'class': 'btn', href: to }, 'Abrir ' + d[0]));
      });
      var on = null;
      Array.prototype.forEach.call(catJumps.children, function(b){
        var is = names.indexOf(b.getAttribute('data-sec')) >= 0;
        if (is){ on = b; b.setAttribute('aria-current', 'true'); } else b.removeAttribute('aria-current');
      });
      if (on) catJumps.scrollLeft = on.offsetLeft - (catJumps.clientWidth - on.offsetWidth) / 2;
      catUrl();
      // Warm up the next and previous pages so turning feels instant
      var step = catSpread() ? 2 : 1;
      [catPage + step, catPage + step + 1, catPage - step].forEach(function(n){ if (n >= 1 && n <= CAT_N) catLoad(n); });
    };
    var catShow = function(n){
      catPage = n;
      var p = catPair(n);
      catSet(catLeft, p[0]);
      catSet(catRight, p[1]);
      catUpdateUi();
    };
    // Page-turn sound, synthesised on the fly (no audio file): a filtered paper rustle plus a soft flap as the page lands
    var CAT_SOUND_KEY = 'catSound';
    var catSoundBtn = document.getElementById('catSoundBtn');
    var catAudio = null, catNoise = null;
    var catSoundOn = true;
    try { catSoundOn = localStorage.getItem(CAT_SOUND_KEY) !== 'off'; } catch (e) {}
    var catSoundUi = function(){
      catSoundBtn.setAttribute('aria-pressed', catSoundOn ? 'true' : 'false');
      catSoundBtn.classList.toggle('is-off', !catSoundOn);
    };
    catSoundUi();
    catSoundBtn.addEventListener('click', function(){
      catSoundOn = !catSoundOn;
      try { localStorage.setItem(CAT_SOUND_KEY, catSoundOn ? 'on' : 'off'); } catch (e) {}
      catSoundUi();
    });
    // Created and resumed inside the visitor's click or key press: Safari only allows audio from a direct gesture
    var catAudioWake = function(){
      if (!catSoundOn) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        if (!catAudio){
          catAudio = new AC();
          // One second of white noise, reused by every turn
          catNoise = catAudio.createBuffer(1, catAudio.sampleRate, catAudio.sampleRate);
          var data = catNoise.getChannelData(0);
          for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        }
        if (catAudio.state === 'suspended') catAudio.resume();
      } catch (e) {}
    };
    var catPlaySound = function(ms){
      if (!catSoundOn || !catAudio) return;
      try {
        var ctx = catAudio, t = ctx.currentTime + .01, d = Math.max(.32, ms / 1000 * .8);
        var out = ctx.createGain();
        out.gain.value = .5;
        out.connect(ctx.destination);

        // Rustle: band-passed noise whose pitch rises as the sheet sweeps over, with small random crinkles
        var src = ctx.createBufferSource();
        src.buffer = catNoise;
        src.playbackRate.value = .9 + Math.random() * .2;
        var hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 500;
        var bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = .7;
        bp.frequency.setValueAtTime(1200, t);
        bp.frequency.exponentialRampToValueAtTime(3800, t + d * .7);
        bp.frequency.exponentialRampToValueAtTime(2000, t + d);
        var env = ctx.createGain();
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(.12, t + .05);
        for (var k = 1; k <= 5; k++){
          env.gain.linearRampToValueAtTime(.1 + Math.random() * .14, t + d * (.12 + k * .1));
        }
        env.gain.linearRampToValueAtTime(.2, t + d * .8);
        env.gain.exponentialRampToValueAtTime(.001, t + d);
        src.connect(hp);
        hp.connect(bp);
        bp.connect(env);
        env.connect(out);
        src.start(t, Math.random() * .4, d + .05);

        // Flap: a short, dull puff of air when the page settles
        var flap = ctx.createBufferSource();
        flap.buffer = catNoise;
        var lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 700;
        var fe = ctx.createGain();
        var tf = t + d * .82;
        fe.gain.setValueAtTime(0, tf);
        fe.gain.linearRampToValueAtTime(.55, tf + .012);
        fe.gain.exponentialRampToValueAtTime(.001, tf + .12);
        flap.connect(lp);
        lp.connect(fe);
        fe.connect(out);
        flap.start(tf, Math.random() * .5, .14);
      } catch (e) {}
    };

    var catGo = function(n){
      n = Math.max(1, Math.min(CAT_N, n));
      var from = catPair(catPage), to = catPair(n);
      if (from[0] === to[0] && from[1] === to[1]) return;
      if (catAnim) catAnim.finish();
      catAudioWake();
      var fwd = (to[1] || to[0]) > (from[1] || from[0]);
      Promise.all([catLoad(to[0]), catLoad(to[1])]).then(function(){
        var spread = catSpread(), opts = { duration: spread ? 700 : 520, easing: 'cubic-bezier(.45,.05,.25,1)' };
        catPlaySound(reduceMotion ? 400 : opts.duration);
        if (reduceMotion){ catShow(n); return; }
        catLeaf.className = 'cat-leaf ' + (spread ? (fwd ? 'on-right' : 'on-left') : 'on-single');
        if (spread){
          // The leaf carries the page being turned: its front is the old page, its back the new one
          catSet(catFront, fwd ? from[1] : from[0]);
          catSet(catBack, fwd ? to[0] : to[1]);
          catSet(fwd ? catRight : catLeft, fwd ? to[1] : to[0]);
          catPage = n;
          catUpdateUi();
          catAnim = catLeaf.animate([
            { transform: 'rotateY(0deg)' }, { transform: 'rotateY(' + (fwd ? -180 : 180) + 'deg)' }
          ], opts);
        } else {
          catSet(catBack, null);
          if (fwd){
            catSet(catFront, from[1]);
            catSet(catRight, to[1]);
          } else {
            catSet(catFront, to[1]);
          }
          catPage = n;
          catUpdateUi();
          catAnim = catLeaf.animate(fwd
            ? [{ transform: 'rotateY(0deg)', opacity: 1 }, { transform: 'rotateY(-100deg)', opacity: 0 }]
            : [{ transform: 'rotateY(-100deg)', opacity: 0 }, { transform: 'rotateY(0deg)', opacity: 1 }], opts);
        }
        Array.prototype.forEach.call(catShades, function(s){
          s.animate([{ opacity: 0 }, { opacity: .45 }, { opacity: 0 }], opts);
        });
        catAnim.onfinish = function(){
          catAnim = null;
          catLeaf.className = 'cat-leaf';
          catShow(catPage);
        };
      });
    };
    var catNext = function(){ catGo(catSpread() ? (catPair(catPage)[1] || CAT_N) + 1 : catPage + 1); };
    var catPrev = function(){ catGo(catSpread() ? (catPair(catPage)[0] || 1) - 1 : catPage - 1); };

    var catBuildIndex = function(){
      if (catThumbsBuilt) return;
      catThumbsBuilt = true;
      var list = document.getElementById('catSections'), grid = document.getElementById('catThumbs');
      list.textContent = grid.textContent = '';
      CAT.sections.forEach(function(s){
        var b = el('button', { type: 'button', 'class': 'cat-sec' });
        b.appendChild(el('span', {}, s[0]));
        b.appendChild(el('small', {}, 'pág. ' + s[1]));
        b.addEventListener('click', function(){ catPick(s[1]); });
        list.appendChild(el('li')).appendChild(b);
      });
      for (var n = 1; n <= CAT_N; n++){
        (function(n){
          var b = el('button', { type: 'button', 'class': 'cat-thumb', 'aria-label': 'Ir a la página ' + n });
          b.appendChild(el('img', { src: catSrc(n).replace('.webp', '-mini.webp'), alt: '', width: 220, height: 330, loading: 'lazy', decoding: 'async' }));
          b.appendChild(el('span', { 'aria-hidden': 'true' }, String(n)));
          b.addEventListener('click', function(){ catPick(n); });
          grid.appendChild(b);
        })(n);
      }
    };
    var catToggleIndex = function(open){
      catBuildIndex();
      catIndex.hidden = !open;
      catIndexBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open){ catIndex.querySelector('.cat-sec').focus(); openLayer(catHideIndex); }
    };
    var catPicked = null;
    var catHideIndex = function(){
      catToggleIndex(false);
      catIndexBtn.focus();
      if (catPicked) catGo(catPicked);
      catPicked = null;
    };
    var catPick = function(n){ catPicked = n; closeLayer(); };

    var catOpenZoom = function(pages){
      catZoomBody.textContent = '';
      pages.forEach(function(n){
        if (n) catZoomBody.appendChild(el('img', { src: catSrc(n), alt: 'Página ' + n + ' ampliada', width: 1400, height: 2100 }));
      });
      catZoom.hidden = false;
      catZoomBody.scrollLeft = 0;
      catZoomBody.scrollTop = 0;
      document.getElementById('catZoomClose').focus();
      openLayer(catCloseZoom);
    };
    var catCloseZoom = function(){
      if (catZoom.hidden) return;
      catZoom.hidden = true;
      catZoomBody.textContent = '';
      document.getElementById('catZoomBtn').focus();
    };

    var catOpen = function(n, opener, id, fromLink){
      id = CATS[id] ? id : 'web';
      if (id !== catId) catThumbsBuilt = false;
      catId = id;
      CAT = CATS[id];
      CAT_N = CAT.n;
      var h = document.getElementById('catTitle');
      h.querySelector('i').textContent = CAT.title[0];
      h.querySelector('span').textContent = CAT.title[1];
      // From a service gallery: close it and give the focus back to its card later
      var swap = !gal.hidden;
      if (swap){ opener = galOpener; closeGaleria(); layers.pop(); }
      catOpener = opener || null;
      cat.hidden = false;
      document.body.style.overflow = 'hidden';
      openLayer(catClose, swap || fromLink);
      catShow(Math.max(1, Math.min(CAT_N, n || 1)));
      cat.classList.remove('is-in');
      void cat.offsetWidth;
      cat.classList.add('is-in');
      document.getElementById('catClose').focus();
    };
    var catClose = function(){
      if (catAnim) catAnim.finish();
      catCloseZoom();
      catToggleIndex(false);
      cat.hidden = true;
      document.body.style.overflow = '';
      if (catOpener) catOpener.focus();
    };

    // Delegated, because the service gallery adds its button later. data-catalogo="web" opens the web pages catalog
    document.addEventListener('click', function(e){
      var b = e.target.closest('[data-catalogo]');
      if (b) catOpen(1, b, b.dataset.catalogo);
    });
    document.getElementById('catClose').addEventListener('click', closeLayer);
    document.getElementById('catNext').addEventListener('click', catNext);
    document.getElementById('catPrev').addEventListener('click', catPrev);
    document.getElementById('catFirst').addEventListener('click', function(){ catGo(1); });
    document.getElementById('catLast').addEventListener('click', function(){ catGo(CAT_N); });
    catIndexBtn.addEventListener('click', function(){ if (catIndex.hidden) catToggleIndex(true); else closeLayer(); });
    document.getElementById('catIndexClose').addEventListener('click', closeLayer);
    document.getElementById('catZoomBtn').addEventListener('click', function(){ catOpenZoom(catPair(catPage)); });
    document.getElementById('catZoomClose').addEventListener('click', closeLayer);
    // Click the right half to turn forward and the left half to turn back, like a real book
    var catX = null, catSwiped = false;
    catBook.addEventListener('click', function(e){
      if (catSwiped){ catSwiped = false; return; }
      var r = catBook.getBoundingClientRect();
      if (e.clientX > r.left + r.width / 2) catNext(); else catPrev();
    });
    // Swipe to turn on touch screens
    catBook.addEventListener('pointerdown', function(e){ if (e.pointerType !== 'mouse'){ catX = e.clientX; catSwiped = false; } });
    catBook.addEventListener('pointerup', function(e){
      if (catX === null) return;
      var dx = e.clientX - catX;
      catX = null;
      if (Math.abs(dx) > 40){ catSwiped = true; if (dx < 0) catNext(); else catPrev(); }
    });
    catBook.addEventListener('pointercancel', function(){ catX = null; });
    // Drag to pan the zoomed page with the mouse
    var catDrag = null;
    catZoomBody.addEventListener('pointerdown', function(e){
      if (e.pointerType !== 'mouse') return;
      catDrag = { x: e.clientX, y: e.clientY, l: catZoomBody.scrollLeft, t: catZoomBody.scrollTop };
      catZoomBody.classList.add('is-drag');
    });
    window.addEventListener('pointermove', function(e){
      if (!catDrag) return;
      catZoomBody.scrollLeft = catDrag.l - (e.clientX - catDrag.x);
      catZoomBody.scrollTop = catDrag.t - (e.clientY - catDrag.y);
    });
    window.addEventListener('pointerup', function(){ catDrag = null; catZoomBody.classList.remove('is-drag'); });
    catSpreadMq.addEventListener('change', function(){ if (!cat.hidden) catShow(catPage); });

    document.addEventListener('keydown', function(e){
      if (cat.hidden) return;
      if (e.key === 'Escape'){
        e.preventDefault();
        closeLayer();
        return;
      }
      if (catZoom.hidden && catIndex.hidden){
        if (e.key === 'ArrowRight'){ e.preventDefault(); catNext(); }
        if (e.key === 'ArrowLeft'){ e.preventDefault(); catPrev(); }
        if (e.key === 'Home'){ e.preventDefault(); catGo(1); }
        if (e.key === 'End'){ e.preventDefault(); catGo(CAT_N); }
      }
      // Keep keyboard focus inside the viewer (or the zoom layer when it is open)
      if (e.key === 'Tab'){
        var layer = catZoom.hidden ? cat : catZoom;
        var f = Array.prototype.filter.call(layer.querySelectorAll('button, a[href]'), function(x){
          return !x.disabled && x.getClientRects().length > 0;
        });
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
      }
    });

    // Shareable links: #catalogo-web opens the cover, #catalogo-web-12 page 12
    var catFromHash = function(e){
      var m = location.hash.match(/^#catalogo-web(?:-(\d+))?$/);
      if (!m || !cat.hidden) return;
      var from = document.createElement('a');
      from.href = document.referrer;
      // Linked from /paginas-web/, or from a link on this page: "back" already leads to where the visitor was.
      // Arriving from outside, the page itself goes underneath so that closing the catalog stays on the site
      var back = !!e || (from.host === location.host && from.pathname.indexOf('/paginas-web') === 0 && history.length > 1);
      if (!back) history.replaceState(null, '', location.pathname + location.search);
      catOpen(m[1] ? +m[1] : 1, null, 'web', back);
    };
    window.addEventListener('hashchange', catFromHash);
    catFromHash();
  }

  /* «Tu negocio en internet»: cada pocos segundos, otra web de ejemplo con su dirección; al tocar un negocio se queda en él */
  var ejBox = document.getElementById('ejemplos');
  if (ejBox){
    var ejWords = ejBox.querySelectorAll('#rubrosUrl span'), ejTabs = ejBox.querySelectorAll('[data-ej]');
    var ejBtn = document.getElementById('rubrosPause'), ejIdx = 0, ejTimer = null, ejSeen = false, ejPaused = reduceMotion;
    var ejShots = [['.browser-view', '-pc.webp'], ['.browser-phone', '-movil.webp']].map(function(v){
      var box = ejBox.querySelector(v[0]);
      return { box: box, end: v[1], imgs: [box.querySelector('img')] };
    });
    // Captures are downloaded one step ahead, not all at once
    var ejLoad = function(i){
      ejShots.forEach(function(s){
        if (s.imgs[i]) return;
        var im = s.imgs[i] = new Image();
        im.alt = ''; im.width = s.imgs[0].width; im.height = s.imgs[0].height;
        im.src = '/paginas-web/assets/img/portafolio/' + ejTabs[i].getAttribute('data-ej') + s.end;
        s.box.appendChild(im);
      });
    };
    var ejShow = function(i){
      var old = ejIdx, tab = ejTabs[i];
      ejIdx = i; ejLoad(i);
      ejWords.forEach(function(w, k){ w.classList.toggle('on', k === i); w.classList.toggle('off', k === old && k !== i); });
      ejTabs.forEach(function(t, k){ t.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      document.getElementById('ejNombre').textContent = tab.getAttribute('data-nombre');
      ejBox.querySelectorAll('[data-ej-link]').forEach(function(a){ a.href = '/paginas-web/ejemplos/' + tab.getAttribute('data-ej') + '/'; });
      ejShots.forEach(function(s){
        // The previous capture stays until the new one is ready
        var swap = function(){ if (ejIdx === i) s.imgs.forEach(function(im, k){ im.classList.toggle('on', k === i); }); };
        s.imgs[i].decode().then(swap, swap);
      });
    };
    var ejPlay = function(){
      clearInterval(ejTimer); ejTimer = null;
      var go = ejSeen && !ejPaused && !document.hidden;
      ejBox.classList.toggle('rota', go);
      ejBtn.setAttribute('aria-pressed', ejPaused ? 'true' : 'false');
      if (!go) return;
      ejLoad((ejIdx + 1) % ejTabs.length);
      ejTimer = setInterval(function(){
        ejShow((ejIdx + 1) % ejTabs.length);
        ejLoad((ejIdx + 1) % ejTabs.length);
      }, 3600);
    };
    if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ ejSeen = es[0].isIntersecting; ejPlay(); }, { threshold: .25 }).observe(ejBox);
    document.addEventListener('visibilitychange', ejPlay);
    ejBtn.addEventListener('click', function(){ ejPaused = !ejPaused; ejPlay(); });
    ejTabs.forEach(function(t, i){ t.addEventListener('click', function(){ ejPaused = true; ejShow(i); ejPlay(); }); });
  }

  /* Pide tu precio -> WhatsApp */
  document.getElementById('cotiza').addEventListener('submit', function(e){
    e.preventDefault();
    var f = e.target, n = f.cantidad.value.trim();
    window.open(WA + encodeURIComponent('Hola, vi su página web y quiero cotizar: ' + f.producto.value + (n ? '. Cantidad: ' + n : '') +
      (f.producto.selectedOptions[0].hasAttribute('data-dscto') ? '. Quisiera el 10 % de descuento por pedir desde la web.' : '.')), '_blank', 'noopener');
  });
})();
