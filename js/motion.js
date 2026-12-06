/* =========================================================
   RAJ PAIK — Motion layer
   Custom cursor · magnetic buttons · word-mask headlines ·
   diagonal image wipes · parallax · scroll progress
   All effects are disabled for prefers-reduced-motion.
   ========================================================= */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root = document.documentElement;
  if (reduce) return;
  root.classList.add('motion');

var lerp = function (a, b, t) { return a + (b - a) * t; };

/* ---------- 0. Social icons draw themselves in when the row is seen ---------- */
var srow = document.querySelector('.social-row');
if (srow && 'IntersectionObserver' in window) {
  var sio = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return;
    sio.disconnect();
    srow.classList.add('draw');
    setTimeout(function () { srow.classList.add('drawn'); }, 1900);
  }, { threshold: 0.3 });
  sio.observe(srow);
} else if (srow) { srow.classList.add('drawn'); }

  /* ---------- 1. Scroll progress hairline ---------- */
  var bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  /* ---------- 2. Headline word-mask reveal ---------- */
  function splitWords(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    var i = 0;
    nodes.forEach(function (node) {
      var parts = node.textContent.split(/(\s+)/);
      var frag = document.createDocumentFragment();
      parts.forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
        var mask = document.createElement('span');
        mask.className = 'w-mask';
        var w = document.createElement('span');
        w.className = 'w';
        w.style.setProperty('--wi', i++);
        w.textContent = p;
        mask.appendChild(w);
        frag.appendChild(mask);
      });
      node.parentNode.replaceChild(frag, node);
    });
    el.classList.add('wsplit');
  }
  var heads = document.querySelectorAll('.display, .h2, .hero-tag');
  heads.forEach(splitWords);

  /* ---------- 3. Diagonal wipe on imagery + stagger lists ---------- */
  document.querySelectorAll('.slot').forEach(function (s) {
    // the hero portrait is the page's Largest Contentful Paint — keep it visible from the first frame
    if (!s.closest('.bigger') && !s.closest('.hero-portrait')) s.classList.add('wipe');
  });
  document.querySelectorAll('.timeline li, .journey li, .topic, .media-cats li, .focus li, .pillar, .post, .filters .filter, .media-empty > div').forEach(function (el) {
    var siblings = Array.prototype.indexOf.call(el.parentNode.children, el);
    el.style.setProperty('--si', siblings);
    el.classList.add('stagger');
  });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      // A fully clipped element never reports as intersecting, so wipes are
      // triggered through their (unclipped) parent.
      (en.target._wipes || []).forEach(function (w) { w.classList.add('is-in'); });
      if (!en.target._wipeOnly) en.target.classList.add('is-in');
      io.unobserve(en.target);
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.wsplit, .stagger').forEach(function (el) { io.observe(el); });
  document.querySelectorAll('.wipe').forEach(function (w) {
    var p = w.parentElement;
    if (!p._wipes) {
      p._wipes = [];
      if (!p.classList.contains('stagger') && !p.classList.contains('wsplit')) p._wipeOnly = true;
      io.observe(p);
    }
    p._wipes.push(w);
  });

  /* ---------- 4. Parallax + scroll-linked effects ---------- */
  var parallax = Array.prototype.slice.call(document.querySelectorAll('.slot')).filter(function (s) { return s.querySelector('img'); });
  var portrait = document.querySelector('.hero-portrait');
  var heroCopy = document.querySelector('.hero-copy');
  var plane = document.querySelector('.hero-geo .plane');
  var lines = document.querySelectorAll('.hero-geo span');
  var bigger = document.querySelector('.bigger');
  var ticking = false;
  // When the portrait stacks above the words (phones, small tablets), drifting it down while the
  // words lift would make the two run into each other: the drift only runs side by side.
  var stacked = false;
  function checkStacked() {
    stacked = !!portrait && getComputedStyle(portrait).order === '-1';
    if (stacked) {
      if (portrait) portrait.style.transform = '';
      if (heroCopy) { heroCopy.style.transform = ''; heroCopy.style.opacity = ''; }
    }
  }
  checkStacked();
  window.addEventListener('resize', checkStacked, { passive: true });

  function onScroll() {
    var y = window.scrollY;
    var vh = window.innerHeight;
    var max = document.documentElement.scrollHeight - vh;
    bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';

    // Hero: portrait drifts slower, copy lifts and fades, geometry slides on the diagonal
    if (y < vh * 1.2) {
      var p = y / vh;
      if (portrait && !stacked) portrait.style.transform = 'translate3d(0,' + (y * 0.12) + 'px,0)';
      if (heroCopy && !stacked) { heroCopy.style.transform = 'translate3d(0,' + (y * -0.08) + 'px,0)'; heroCopy.style.opacity = String(Math.max(0, 1 - p * 1.1)); }
      if (plane) plane.style.transform = 'translate3d(' + (y * 0.06) + 'px,' + (y * 0.1) + 'px,0)';
      lines.forEach(function (l, i) { l.style.translate = (y * (0.15 + i * 0.08)) + 'px 0'; });
    }

    // Image parallax inside frames
    parallax.forEach(function (s) {
      if (s.closest('.hero')) return;
      var r = s.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var c = (r.top + r.height / 2 - vh / 2) / vh; // -1..1
      s.style.setProperty('--py', (c * -6).toFixed(2) + '%');
    });

    // Bigger Picture: background slowly zooms out as it comes into view
    if (bigger) {
      var br = bigger.getBoundingClientRect();
      if (br.top < vh && br.bottom > 0) {
        var t = 1 - Math.min(1, Math.max(0, (br.top + br.height) / (vh + br.height)));
        bigger.style.setProperty('--bz', (1.18 - t * 0.18).toFixed(3));
      }
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- 5. Custom cursor (fine pointers only) ---------- */
  if (!finePointer) return;
  root.classList.add('has-cursor');

  var dot = document.createElement('div');
  var ring = document.createElement('div');
  var label = document.createElement('span');
  dot.className = 'cursor-dot';
  ring.className = 'cursor-ring';
  label.className = 'cursor-label';
  ring.appendChild(label);
  [dot, ring].forEach(function (el) { el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); });

  var mx = -100, my = -100, rx = -100, ry = -100, shown = false, looping = false;
  // The cursor loop only runs while the ring is still catching up — it sleeps when the mouse is still.
  function wake() { if (!looping) { looping = true; requestAnimationFrame(loop); } }
  document.addEventListener('mousemove', function (e) {
    mx = e.clientX; my = e.clientY;
    if (!shown) { rx = mx; ry = my; shown = true; root.classList.add('cursor-on'); }
    wake();
  }, { passive: true });
  document.addEventListener('mouseleave', function () { root.classList.remove('cursor-on'); shown = false; });
  document.addEventListener('mousedown', function () { root.classList.add('cursor-down'); });
  document.addEventListener('mouseup', function () { root.classList.remove('cursor-down'); });

  function loop() {
    rx = lerp(rx, mx, 0.16); ry = lerp(ry, my, 0.16);
    dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
    ring.style.transform = 'translate3d(' + rx.toFixed(2) + 'px,' + ry.toFixed(2) + 'px,0)';
    if (Math.abs(mx - rx) > 0.1 || Math.abs(my - ry) > 0.1) requestAnimationFrame(loop);
    else looping = false;
  }

  // Labelled hover states
  document.querySelectorAll('.venture').forEach(function (el) { el.dataset.cursor = 'Explore'; });
  document.querySelectorAll('.next-venture').forEach(function (el) { el.dataset.cursor = 'Next'; });
  document.querySelectorAll('.hero-portrait').forEach(function (el) { el.dataset.cursor = 'Hello'; });
  document.querySelectorAll('.email-big').forEach(function (el) { el.dataset.cursor = 'Write'; });

  document.addEventListener('mouseover', function (e) {
    var labelled = e.target.closest('[data-cursor]');
    var link = e.target.closest('a, button, [role="button"], input, textarea, select');
    var text = e.target.closest('p, h1, h2, h3, li');
    root.classList.toggle('cursor-label-on', !!labelled);
    root.classList.toggle('cursor-link', !labelled && !!link);
    root.classList.toggle('cursor-text', !labelled && !link && !!text);
    label.textContent = labelled ? labelled.dataset.cursor : '';
  });

  /* ---------- 6. Magnetic buttons ---------- */
  document.querySelectorAll('.btn, .burger, .filter, .social-links a').forEach(function (el) {
    var strength = el.classList.contains('filter') ? 0.2 : el.classList.contains('sl') ? 0.26 : 0.32;
    el.classList.add('magnetic');
    el.addEventListener('mousemove', function (e) {
      var r = el.getBoundingClientRect();
      var x = e.clientX - (r.left + r.width / 2);
      var y = e.clientY - (r.top + r.height / 2);
      el.style.transform = 'translate3d(' + x * strength + 'px,' + y * strength + 'px,0)';
    });
    el.addEventListener('mouseleave', function () { el.style.transform = ''; });
  });

  /* ---------- 7. Tilt + spotlight on cards ---------- */
  document.querySelectorAll('.venture, .pillar').forEach(function (el) {
    el.classList.add('tilt');
    el.addEventListener('mousemove', function (e) {
      var r = el.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--rx', ((0.5 - py) * 4).toFixed(2) + 'deg');
      el.style.setProperty('--ry', ((px - 0.5) * 5).toFixed(2) + 'deg');
      el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    });
    el.addEventListener('mouseleave', function () {
      el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
    });
  });
})();
