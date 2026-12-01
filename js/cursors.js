/* =========================================================
   RAJ PAIK — Flying cursors
   Labelled "multiplayer" cursors that wander a section, glide
   on eased curves, tilt with their velocity, "click" now and
   then, and dodge the visitor's own pointer.
   Disabled for prefers-reduced-motion; paused when off-screen.
   ========================================================= */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var ARROW = '<svg viewBox="0 0 16 22" width="18" height="24" aria-hidden="true"><path d="M1 1v17.5l4.6-4.3 3 6.8 3-1.3-3-6.7H15z" fill="currentColor" stroke="#08090B" stroke-width="1.2" stroke-linejoin="round"/></svg>';

  var CONFIG = {
    '.hero':   ['Manufacturing', 'Digital Growth', 'AI & Innovation', 'Strategy', 'Leadership', 'New Ideas'],
    '.bigger': ['Opportunity', 'Technology', 'Creativity', 'Future-ready'],
    '.page-hero': ['Building', 'Learning', 'Growing']
  };

  var mobile = window.matchMedia('(max-width: 700px)').matches;
  var mouse = { x: -9999, y: -9999 };
  window.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

  function rand(a, b) { return a + Math.random() * (b - a); }

  // Decorative: start only after the page has loaded and the browser is idle,
  // so the cursors never compete with the first paint or first interaction.
  var idleReady = false, idleQueue = [];
  function whenIdle(fn) { if (idleReady) fn(); else idleQueue.push(fn); }
  function markIdle() {
    var go = function () { idleReady = true; idleQueue.splice(0).forEach(function (fn) { fn(); }); };
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 1200);
  }
  if (document.readyState === 'complete') markIdle(); else window.addEventListener('load', markIdle, { once: true });

  Object.keys(CONFIG).forEach(function (sel) {
    var host = document.querySelector(sel);
    if (!host) return;
    var labels = CONFIG[sel].slice(0, mobile ? 3 : CONFIG[sel].length);

    var layer = document.createElement('div');
    layer.className = 'fly-layer';
    layer.setAttribute('aria-hidden', 'true');
    host.appendChild(layer);

    var flyers = labels.map(function (text, i) {
      var el = document.createElement('div');
      el.className = 'flyer' + (i % 3 === 1 ? ' flyer-alt' : i % 3 === 2 ? ' flyer-ghost' : '');
      el.innerHTML = ARROW + '<span class="flyer-tag">' + text + '</span><i class="flyer-ping"></i>';
      layer.appendChild(el);
      return {
        el: el, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0,
        next: 0, speed: rand(0.018, 0.032), delay: i * 260, born: false
      };
    });

    var w = 0, h = 0, active = false, last = 0;
    // Section position is cached and only re-read after a scroll/resize — never forced every frame.
    var rect = null, rectDirty = true;
    function measure() { w = host.clientWidth; h = host.clientHeight; rectDirty = true; }
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', function () { rectDirty = true; }, { passive: true });

    function pickTarget(f, now) {
      // keep clear of the top nav and the very edges
      f.tx = rand(w * 0.05, Math.max(w * 0.3, w - 190)); // leave room for the label
      f.ty = rand(Math.min(140, h * 0.2), h * 0.86);
      f.next = now + rand(2200, 5200);
    }

    flyers.forEach(function (f) {
      // enter from off-screen edges
      var side = Math.random() < 0.5 ? -60 : w + 60;
      f.x = side; f.y = rand(h * 0.2, h * 0.8);
      pickTarget(f, 0);
    });

    function click(f) {
      f.el.classList.remove('clicking');
      void f.el.offsetWidth;
      f.el.classList.add('clicking');
    }

    function tick(now) {
      if (!active) return;
      var dt = Math.min(48, now - (last || now)) / 16.67;
      last = now;
      if (rectDirty) { rect = host.getBoundingClientRect(); rectDirty = false; }

      flyers.forEach(function (f) {
        if (now < f.delay) return;
        if (!f.born) { f.born = true; f.el.classList.add('born'); }
        if (now > f.next) {
          pickTarget(f, now);
          if (Math.random() < 0.45) setTimeout(function () { click(f); }, rand(900, 1600));
        }

        // spring toward target
        var ax = (f.tx - f.x) * f.speed * 0.06;
        var ay = (f.ty - f.y) * f.speed * 0.06;

        // dodge the visitor's pointer
        var mx = mouse.x - rect.left, my = mouse.y - rect.top;
        var dx = f.x - mx, dy = f.y - my;
        var d2 = dx * dx + dy * dy;
        if (d2 < 150 * 150) {
          var d = Math.sqrt(d2) || 1;
          var push = (150 - d) / 150;
          ax += (dx / d) * push * 2.4;
          ay += (dy / d) * push * 2.4;
          if (push > 0.6 && now > f.next - 1500) f.next = now; // flee somewhere new
        }

        f.vx = (f.vx + ax * dt) * 0.9;
        f.vy = (f.vy + ay * dt) * 0.9;
        f.x += f.vx * dt; f.y += f.vy * dt;

        var tilt = Math.max(-18, Math.min(18, f.vx * 2.2));
        f.el.style.transform = 'translate3d(' + f.x.toFixed(1) + 'px,' + f.y.toFixed(1) + 'px,0)';
        f.el.style.setProperty('--tilt', tilt.toFixed(1) + 'deg'); // only the arrow tilts; the label stays level
      });
      requestAnimationFrame(tick);
    }

    var visible = false;
    function startIfVisible() {
      if (visible && !active) { active = true; last = 0; measure(); requestAnimationFrame(tick); }
    }
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) whenIdle(startIfVisible);
      else active = false;
    }).observe(host);
  });
})();
