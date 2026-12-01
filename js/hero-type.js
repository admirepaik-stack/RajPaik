/* =========================================================
   RAJ PAIK — Interactive hero type
   1. Heading (RAJ PAIK): every letter responds to the cursor's
      distance — its variable font weight thins and it leans toward
      the pointer, easing back as the pointer leaves. Click (or tap)
      sends a bounce wave through the letters.
   2. Tagline: hovering a line rolls each letter up in a staggered
      wave to reveal a brighter copy, with an underline sweep.
   Runs after motion.js (which wraps words in .w for the load reveal).
   ========================================================= */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var heading = document.querySelector('.hero h1.display');
  var tagline = document.querySelector('.hero .hero-tag');
  if (!heading) return;

  /* Wrap every visible character of `root` in spans built by `make(ch, i)` */
  function splitChars(root, make) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [], out = [], i = 0;
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var frag = document.createDocumentFragment();
      Array.prototype.forEach.call(node.textContent, function (ch) {
        if (/\s/.test(ch)) { frag.appendChild(document.createTextNode(ch)); return; }
        var el = make(ch, i++);
        frag.appendChild(el); out.push(el);
      });
      node.parentNode.replaceChild(frag, node);
    });
    return out;
  }

  /* ---------- 1. Heading: weight field + lean ---------- */
  heading.classList.add('type-live');
  // accessible name: read the visible words with spacing (the <br> between them has no text)
  var headingLabel = (heading.innerText || heading.textContent).replace(/\s+/g, ' ').trim();
  var letters = splitChars(heading, function (ch) {
    var s = document.createElement('span');
    s.className = 'hl'; s.textContent = ch;
    s.setAttribute('aria-hidden', 'true');
    return s;
  });
  heading.setAttribute('aria-label', headingLabel);

  var BASE = 700, THIN = 200, RADIUS = 120;
  // ripple size follows the heading size (≈1.3 letter heights), so it feels the same on phone and desktop
  function measureRadius() { RADIUS = Math.max(60, parseFloat(getComputedStyle(heading).fontSize) * 1.3); }
  measureRadius();
  window.addEventListener('resize', measureRadius);
  var state = letters.map(function () { return { w: BASE, x: 0, y: 0 }; });
  var mouse = { x: -9999, y: -9999, active: false };

  function point(x, y) { mouse.x = x; mouse.y = y; mouse.active = true; kick(); }
  window.addEventListener('mousemove', function (e) { point(e.clientX, e.clientY); }, { passive: true });
  heading.addEventListener('touchmove', function (e) { var t = e.touches[0]; point(t.clientX, t.clientY); }, { passive: true });
  heading.addEventListener('touchend', function () { mouse.active = false; kick(); });
  document.addEventListener('mouseleave', function () { mouse.active = false; kick(); });

  var raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }
  function tick() {
    raf = 0;
    var moving = false;
    letters.forEach(function (el, i) {
      var s = state[i], tw = BASE, tx = 0, ty = 0;
      if (mouse.active) {
        var r = el.getBoundingClientRect();
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        var dx = mouse.x - cx, dy = mouse.y - cy;
        var f = Math.exp(-(dx * dx + dy * dy) / (RADIUS * RADIUS));   // 1 at the letter, → 0 far away
        tw = BASE - (BASE - THIN) * f;
        tx = Math.max(-10, Math.min(10, dx * 0.08 * f));
        ty = Math.max(-8, Math.min(8, dy * 0.06 * f));
      }
      s.w += (tw - s.w) * 0.14; s.x += (tx - s.x) * 0.14; s.y += (ty - s.y) * 0.14;
      if (Math.abs(tw - s.w) > 0.5 || Math.abs(tx - s.x) > 0.05 || Math.abs(ty - s.y) > 0.05) moving = true;
      el.style.fontWeight = Math.round(s.w);
      el.style.setProperty('--lx', s.x.toFixed(2) + 'px');
      el.style.setProperty('--ly', s.y.toFixed(2) + 'px');
    });
    if (moving) kick();
  }

  // click / tap: a bounce wave travels across the letters
  heading.addEventListener('click', function () {
    letters.forEach(function (el, i) {
      el.classList.remove('hop'); void el.offsetWidth;
      el.style.setProperty('--hd', (i * 55) + 'ms');
      el.classList.add('hop');
    });
  });
  letters.forEach(function (el) { el.addEventListener('animationend', function () { el.classList.remove('hop'); }); });

  /* ---------- 2. Tagline: rolling letters ---------- */
  if (tagline) {
    tagline.classList.add('type-live');
    Array.prototype.forEach.call(tagline.children, function (line) {
      line.classList.add('tl');
      var plain = line.textContent.replace(/\s+/g, ' ').trim();
      splitChars(line, function (ch, i) {
        var rc = document.createElement('span');
        rc.className = 'rc'; rc.setAttribute('aria-hidden', 'true');
        rc.style.setProperty('--ci', i);
        var a = document.createElement('span'); a.className = 'rc-a'; a.textContent = ch;
        var b = document.createElement('span'); b.className = 'rc-b'; b.textContent = ch;
        rc.appendChild(a); rc.appendChild(b);
        return rc;
      });
      var sr = document.createElement('span');
      sr.className = 'sr-only'; sr.textContent = plain;   // screen readers read the line, not letters
      line.appendChild(sr);
      // touch: tap a line to play the roll once
      line.addEventListener('touchstart', function () {
        line.classList.add('is-on');
        clearTimeout(line._t);
        line._t = setTimeout(function () { line.classList.remove('is-on'); }, 1400);
      }, { passive: true });
    });
  }
})();
