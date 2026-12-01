/* =========================================================
   RAJ PAIK — "The Build Sequence"
   A pinned, scroll-scrubbed scene: blueprint grid draws itself,
   the word BUILD assembles from scattered 3D fragments, three
   floors stack into a building, a construction meter counts up,
   and the whole structure lifts away into the next section.
   Fully reversible — scroll up and it deconstructs.
   + Bigger Picture "aperture": a diagonal window that opens
   with scroll position.
   ========================================================= */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  // progress of p inside [a,b] → 0..1
  var seg = function (p, a, b) { return clamp((p - a) / (b - a), 0, 1); };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  var easeInOut = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  var scene = document.querySelector('.build');
  if (scene) setupBuild(scene);
  var bigger = document.querySelector('.bigger');
  if (bigger && !reduce) setupAperture(bigger);

  function setupBuild(scene) {
    if (reduce) {
      scene.classList.add('build-static');
      var fimg = scene.querySelector('.build-final-img');
      if (fimg) fimg.style.backgroundImage = 'url("' + fimg.getAttribute('data-src') + '?auto=format&fit=crop&w=3840&h=2160&q=82")';
      return;
    }
    root.classList.add('build-live');

    var stage = scene.querySelector('.build-stage');
    var mosaic = scene.querySelector('.build-mosaic');
    var letters = Array.prototype.slice.call(scene.querySelectorAll('.build-word .bl'));
    // markup lists top floor first; build from the foundation up
    var floors = Array.prototype.slice.call(scene.querySelectorAll('.floor')).reverse();
    var intro = scene.querySelector('.build-intro');
    var outro = scene.querySelector('.build-outro');
    var meterNum = scene.querySelector('.build-meter b');
    var meterBar = scene.querySelector('.build-meter i');
    var phaseLbl = scene.querySelector('.build-phase');
    var coords = scene.querySelector('.build-coords');

    /* --- Image mosaic ---
       The backdrop is a grid of empty "blueprint cells". At each stage
       the tiles flip over in a diagonal wave (bottom-left → top-right,
       the brand's angle) to reveal that stage's photograph, stitched
       across all tiles. At the end the tiles break away toward you.
       Each stage's image is set in data-stage-1..4 on .build-mosaic. */
    var STAGE_AT = [0.02, 0.31, 0.52, 0.66]; // Blueprint, Foundation, Structure, Future
    var stageImgs = [1, 2, 3, 4].map(function (k) { return mosaic.getAttribute('data-stage-' + k); });
    var tiles = [], cols = 0, rows = 0;

    // Photos are fetched uncropped, in their own proportions, and cropped on screen
    // (cover), so they are never squeezed. The width is picked for this screen: wide
    // enough to stay sharp when a landscape photo is enlarged to cover a tall phone
    // (cover width × device pixel ratio, capped at 2×), never more than that.
    var FULL_W = (function () {
      var need = Math.max(window.innerWidth, window.innerHeight * 1.5) * Math.min(window.devicePixelRatio || 1, 2);
      return Math.min(3840, Math.max(1200, Math.ceil(need / 200) * 200)); // 200px steps keep the CDN cache warm
    })();
    function sized(url) {
      if (!/images\.unsplash\.com/.test(url)) return url;
      return url.split('?')[0] + '?auto=format&fit=max&q=80&w=' + FULL_W;
    }
    // ~3 KB blurred preview, shown instantly so a tile is never an empty black square
    function tiny(url) {
      if (!/images\.unsplash\.com/.test(url)) return url;
      return url.split('?')[0] + '?auto=format&fit=max&q=40&w=64&blur=30';
    }

    // Natural aspect ratio of each stage photo (filled in once loaded)
    var aspects = [1.5, 1.5, 1.5, 1.5];

    // Proportional "cover" crop of each stage photo across the whole mosaic:
    // scale to cover, centre, then give every tile its own window onto it.
    function layoutFaces() {
      var W = mosaic.clientWidth, H = mosaic.clientHeight;
      if (!W || !H) return;
      var geo = aspects.map(function (A) {
        var bw, bh;
        if (W / H > A) { bw = W; bh = W / A; } else { bh = H; bw = H * A; }
        return { bw: bw, bh: bh, ox: (W - bw) / 2, oy: (H - bh) / 2 };
      });
      tiles.forEach(function (T) {
        var tx = T.el.offsetLeft, ty = T.el.offsetTop;
        T.faces.forEach(function (F, k) {
          var g = geo[k];
          F.el.style.backgroundSize = g.bw.toFixed(1) + 'px ' + g.bh.toFixed(1) + 'px';
          F.el.style.backgroundPosition = (g.ox - tx).toFixed(1) + 'px ' + (g.oy - ty).toFixed(1) + 'px';
        });
      });
    }

    function buildMosaic() {
      var mob = window.innerWidth < 700;
      var c = mob ? 4 : 8, r = mob ? 7 : 5;
      if (c === cols && r === rows && tiles.length) return;
      cols = c; rows = r; tiles = [];
      mosaic.innerHTML = '';
      mosaic.style.gridTemplateColumns = 'repeat(' + cols + ', 1fr)';
      mosaic.style.gridTemplateRows = 'repeat(' + rows + ', 1fr)';
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) {
          var tile = document.createElement('div');
          tile.className = 'tile';
          var faces = stageImgs.map(function (u, k) {
            var f = document.createElement('div');
            f.className = 'face face-' + (k + 1);
            if (bgFor[k]) f.style.backgroundImage = bgFor[k];
            tile.appendChild(f);
            return { el: f, last: -1 };
          });
          mosaic.appendChild(tile);
          var nx = x / (cols - 1), ny = y / (rows - 1);
          tiles.push({
            el: tile, faces: faces, last: -1,
            d: (nx + (1 - ny)) / 2,            // diagonal wave order
            sx: nx - 0.5, sy: ny - 0.5,         // for the break-away spread
            j: (Math.sin((x + 1) * 12.9898 + (y + 1) * 78.233) * 43758.5453) % 1  // per-tile jitter
          });
        }
      }
      layoutFaces();
    }
    // Background for each stage: the blurred preview first, then the full photo layered
    // on top of it once it has downloaded *and* decoded (so it never paints half-ready).
    var bgFor = [null, null, null, null];
    function applyStage(k) {
      var faces = mosaic.querySelectorAll('.face-' + (k + 1));
      for (var i = 0; i < faces.length; i++) faces[i].style.backgroundImage = bgFor[k];
    }
    function fetchImg(src, done) {
      var im = new Image();
      im.decoding = 'async';
      im.onload = function () {
        var go = function () { done(im); };
        if (im.decode) im.decode().then(go, go); else go();
      };
      im.onerror = function () { done(null); };
      im.src = src;
    }
    var finalImg = scene.querySelector('.build-final-img');
    // 1) previews straight away (5 × ~3 KB); they also tell us each photo's proportions
    var previewsStarted = false;
    function loadPreviews() {
      if (previewsStarted) return;
      previewsStarted = true;
      stageImgs.forEach(function (src, k) {
        fetchImg(tiny(src), function (im) {
          if (!im) return;
          aspects[k] = im.naturalWidth / im.naturalHeight;
          if (!bgFor[k]) { bgFor[k] = 'url("' + tiny(src) + '")'; applyStage(k); }
          layoutFaces();
        });
      });
      if (finalImg) finalImg.style.backgroundImage = 'url("' + tiny(finalImg.getAttribute('data-src')) + '")';
    }
    // 2) full photos one after another, in the order they appear on scroll
    var mediaStarted = false;
    function loadMedia() {
      if (mediaStarted) return;
      mediaStarted = true;
      var queue = stageImgs.map(function (src, k) { return { k: k, src: src }; });
      if (finalImg) queue.push({ k: -1, src: finalImg.getAttribute('data-src') });
      (function next() {
        var item = queue.shift();
        if (!item) return;
        var full = sized(item.src);
        fetchImg(full, function (im) {
          if (im) {
            if (item.k < 0) {
              finalImg.style.backgroundImage = 'url("' + full + '"), url("' + tiny(item.src) + '")';
            } else {
              aspects[item.k] = im.naturalWidth / im.naturalHeight;
              bgFor[item.k] = 'url("' + full + '"), url("' + tiny(item.src) + '")';
              applyStage(item.k);
              layoutFaces();
            }
          }
          next();
        });
      })();
    }
    // build the 200-element mosaic when the browser is idle, not during first paint
    var buildSoon = function () { buildMosaic(); loadPreviews(); if (typeof render === 'function') render(); };
    if ('requestIdleCallback' in window) requestIdleCallback(buildSoon, { timeout: 1500 }); else setTimeout(buildSoon, 300);
    // Full photos start once the hero has finished loading (so they never compete with
    // it), or earlier if the visitor is already scrolling toward the section.
    var afterLoad = function (fn) { if (document.readyState === 'complete') setTimeout(fn, 0); else window.addEventListener('load', function () { setTimeout(fn, 0); }, { once: true }); };
    afterLoad(loadMedia);
    if ('IntersectionObserver' in window) {
      var mio = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { mio.disconnect(); loadPreviews(); loadMedia(); } }, { rootMargin: '60% 0px' });
      mio.observe(scene);
    }

    // pre: 0 when the section first peeks in at the bottom of the screen, 1 when it locks in place.
    // The blueprint photo flips in during this approach, so the screen is never an empty black panel.
    function renderMosaic(p, pre) {
      tiles.forEach(function (T) {
        var jit = Math.abs(T.j) * 0.03;
        T.faces.forEach(function (F, k) {
          var a = STAGE_AT[k] + T.d * 0.1 + jit;
          var t = easeOut(seg(p, a, a + 0.06));
          if (k === 0) { var b = T.d * 0.45 + jit * 3; t = Math.max(t, easeOut(seg(pre, b, b + 0.4))); }
          var q = Math.round(t * 200) / 200;
          if (q === F.last) return;
          F.last = q;
          F.el.style.opacity = Math.min(1, q * 2.5).toFixed(3);
          F.el.style.transform = q >= 1 ? 'none' :
            'rotateY(' + ((1 - q) * -100).toFixed(1) + 'deg) scale(' + (0.82 + q * 0.18).toFixed(3) + ')';
        });
        // final break-away: tiles lift toward the viewer and scatter outward
        var o = easeInOut(seg(p, 0.86 + T.d * 0.05, 0.95 + T.d * 0.05));
        var oq = Math.round(o * 200) / 200;
        if (oq === T.last) return;
        T.last = oq;
        T.el.style.transform = oq === 0 ? 'none' :
          'translate3d(' + (T.sx * oq * 420).toFixed(1) + 'px,' + (T.sy * oq * 320).toFixed(1) + 'px,' + (oq * 520).toFixed(1) + 'px) rotateX(' + (T.sy * oq * -50).toFixed(1) + 'deg) rotateY(' + (T.sx * oq * 50).toFixed(1) + 'deg)';
        T.el.style.opacity = (1 - oq).toFixed(3);
      });
    }

    /* --- Letter fragments: deterministic scatter --- */
    var seeds = letters.map(function (l, k) {
      var s = Math.sin((k + 1) * 91.7) * 10000; s -= Math.floor(s);
      var t = Math.sin((k + 1) * 47.3) * 10000; t -= Math.floor(t);
      return {
        x: (s - .5) * 900, y: (t - .5) * 700, z: -600 - s * 900,
        rx: (t - .5) * 160, ry: (s - .5) * 220, rz: (s - t) * 120,
        a: 0.2 + k * 0.035
      };
    });

    var word = scene.querySelector('.build-word');
    var lastLetter = letters[letters.length - 1];
    var isBuilt = false;
    var finalLayer = scene.querySelector('.build-final');
    var finalImg = finalLayer.querySelector('.build-final-img');

    var labels = ['Blueprint', 'Foundation', 'Structure', 'Future', 'Complete'];
    var vh = window.innerHeight, top = 0, span = 1, ticking = false, lastPct = -1;

    function measure() {
      vh = window.innerHeight;
      var r = scene.getBoundingClientRect();
      top = r.top + window.scrollY;
      span = Math.max(1, scene.offsetHeight - vh);
    }

    function render() {
      ticking = false;
      var p = clamp((window.scrollY - top) / span, 0, 1);
      var pre = clamp((window.scrollY - top + vh) / vh, 0, 1);
      stage.style.setProperty('--p', p.toFixed(4));

      // 1. image mosaic flips through the stages
      renderMosaic(p, pre);

      // intro copy fades as letters arrive
      intro.style.opacity = (Math.max(seg(pre, 0.55, 0.95), seg(p, 0, 0.06)) * (1 - seg(p, 0.2, 0.3))).toFixed(3);
      intro.style.transform = 'translate3d(0,' + (-40 * seg(p, 0.2, 0.3)).toFixed(1) + 'px,0)';

      // finale timing (86% → 100% of the scene)
      var fin = easeInOut(seg(p, 0.86, 1));

      // 2. BUILD assembles from 3D fragments — then becomes BUILT
      letters.forEach(function (l, k) {
        var s = seeds[k];
        var t = easeInOut(seg(p, s.a, s.a + 0.24));
        var inv = 1 - t;
        l.style.transform =
          'translate3d(' + (s.x * inv).toFixed(1) + 'px,' + (s.y * inv - fin * 36).toFixed(1) + 'px,' + (s.z * inv).toFixed(1) + 'px)' +
          ' rotateX(' + (s.rx * inv).toFixed(1) + 'deg) rotateY(' + (s.ry * inv).toFixed(1) + 'deg) rotateZ(' + (s.rz * inv).toFixed(1) + 'deg)';
        l.style.opacity = Math.min(1, 0.08 + t * 1.2).toFixed(3);
        l.classList.toggle('locked', t > 0.995);
      });
      var built = p >= 0.9;
      if (built !== isBuilt) {
        isBuilt = built;
        lastLetter.textContent = built ? 'T' : 'D';
        lastLetter.classList.remove('swap'); void lastLetter.offsetWidth; lastLetter.classList.add('swap');
        word.setAttribute('aria-label', built ? 'Built' : 'Build');
      }

      // 3. floors stack bottom-up: foundation → structure → future — and stay standing
      floors.forEach(function (f, k) {
        var a = 0.5 + k * 0.1;
        var t = easeOut(seg(p, a, a + 0.12));
        f.style.transform = 'translate3d(0,' + ((1 - t) * (vh * 0.7) - fin * 36).toFixed(1) + 'px,0) scaleX(' + lerp(0.6, 1, t).toFixed(3) + ')';
        f.style.opacity = t.toFixed(3);
        f.classList.toggle('set', t > 0.98);
      });

      // 3b. the finished building: revealed behind the breaking tiles, settling from a slow push-in
      var reveal = seg(p, 0.86, 0.94);
      finalLayer.style.opacity = reveal.toFixed(3);
      finalImg.style.transform = 'scale(' + lerp(1.22, 1.02, easeOut(seg(p, 0.86, 1))).toFixed(4) + ')';
      finalLayer.style.setProperty('--sweep', (seg(p, 0.9, 1) * 160 - 30).toFixed(1) + '%');

      // 4. outro line
      var o = seg(p, 0.88, 0.98);
      outro.style.opacity = o.toFixed(3);
      outro.style.transform = 'translate3d(0,' + ((1 - easeOut(o)) * 40).toFixed(1) + 'px,0)';

      // meter + phase label + live coordinates
      var pct = Math.round(seg(p, 0.02, 0.86) * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        meterNum.textContent = (pct < 10 ? '0' : '') + pct;
        meterBar.style.transform = 'scaleX(' + (pct / 100) + ')';
        phaseLbl.textContent = labels[pct >= 100 ? 4 : pct >= 78 ? 3 : pct >= 64 ? 2 : pct >= 40 ? 1 : 0];
        coords.textContent = 'X ' + String(Math.round(p * 1200)).padStart(4, '0') + '  ·  Y ' + String(Math.round(p * 800)).padStart(3, '0');
      }
      scene.classList.toggle('is-complete', pct >= 100);
    }

    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(render); } }
    measure(); render();
    window.addEventListener('scroll', onScroll, { passive: true });
    // re-crop on every size change (phone address bar showing/hiding, rotation, window resize)
    window.addEventListener('resize', function () { buildMosaic(); layoutFaces(); measure(); render(); });
    window.addEventListener('load', function () { measure(); render(); });
  }

  /* --- Bigger Picture: diagonal aperture opens with scroll --- */
  function setupAperture(sec) {
    sec.classList.add('aperture');
    var ticking = false;
    function render() {
      ticking = false;
      var r = sec.getBoundingClientRect(), vh = window.innerHeight;
      // 0 when the section's top hits the viewport bottom, 1 when its top reaches 25% of the viewport
      var t = easeOut(clamp((vh - r.top) / (vh * 0.75), 0, 1));
      // a slanted window that widens from a sliver to full bleed
      var l = lerp(42, 0, t), rr = lerp(58, 100, t), sk = lerp(10, 0, t);
      sec.style.clipPath = 'polygon(' + (l + sk) + '% 0, ' + (rr + sk) + '% 0, ' + (rr - sk) + '% 100%, ' + (l - sk) + '% 100%)';
      sec.style.setProperty('--ap', t.toFixed(3));
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(render); } }, { passive: true });
    window.addEventListener('resize', render);
    render();
  }
})();
