/* =========================================================
   RAJ PAIK — Day / Night
   Night is the default brand look. The sun/moon toggle switches
   themes with a circular reveal that spreads from the toggle
   (View Transitions API), falling back to a colour crossfade.
   The choice is remembered per visitor (localStorage).
   ========================================================= */
(function () {
  var root = document.documentElement;
  var KEY = 'rp-theme';
  var meta = document.querySelector('meta[name="theme-color"]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function current() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }

  function sync(t) {
    if (meta) meta.setAttribute('content', t === 'light' ? '#F2F0EA' : '#08090B');
    document.querySelectorAll('.theme-toggle').forEach(function (b) {
      var label = t === 'light' ? 'Switch to night mode' : 'Switch to day mode';
      b.setAttribute('aria-pressed', String(t === 'light'));
      b.setAttribute('aria-label', label);
      b.title = label;
    });
  }

  function apply(t) {
    if (t === 'light') root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme');
    try { localStorage.setItem(KEY, t); } catch (e) {}
    sync(t);
  }

  function toggle(e) {
    var next = current() === 'light' ? 'dark' : 'light';
    var r = e.currentTarget.getBoundingClientRect();
    var x = r.left + r.width / 2, y = r.top + r.height / 2;

    if (document.startViewTransition && !reduce) {
      var end = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      var vt = document.startViewTransition(function () { apply(next); });
      vt.ready.then(function () {
        root.animate(
          { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 950, easing: 'cubic-bezier(.7, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(function () {});
    } else {
      root.classList.add('theme-fallback');
      apply(next);
      setTimeout(function () { root.classList.remove('theme-fallback'); }, 700);
    }
  }

  sync(current());
  document.querySelectorAll('.theme-toggle').forEach(function (b) { b.addEventListener('click', toggle); });
})();
