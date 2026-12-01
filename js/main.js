(function () {
  document.documentElement.classList.remove('no-js');

  /* Sticky nav: transparent -> charcoal on scroll */
  var nav = document.querySelector('.nav');
  var onScroll = function () { nav && nav.classList.toggle('scrolled', window.scrollY > 24); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Mobile menu */
  var burger = document.querySelector('.burger');
  if (burger) {
    var setOpen = function (open) {
      nav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); });
    document.querySelectorAll('.mobile-menu a').forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
  }

  /* Active nav link on the homepage */
  var sections = document.querySelectorAll('main section[id]');
  var links = document.querySelectorAll('.nav-links a[href*="#"]');
  if (sections.length && links.length && 'IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (l) { l.classList.toggle('active', l.getAttribute('href').split('#')[1] === en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* Reveal on scroll */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* Insights: category filter + search */
  var filters = document.querySelectorAll('.filter');
  var items = document.querySelectorAll('.post, .topic');
  var empty = document.querySelector('.empty-state');
  var search = document.querySelector('[data-topic-search]');
  var activeCat = 'all';
  function applyFilter() {
    var q = search ? search.value.trim().toLowerCase() : '';
    var shown = 0;
    items.forEach(function (p) {
      var match = (activeCat === 'all' || p.dataset.cat === activeCat) && (!q || p.textContent.toLowerCase().indexOf(q) !== -1);
      p.hidden = !match;
      if (match) shown++;
    });
    if (empty) empty.hidden = shown > 0;
  }
  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      activeCat = btn.dataset.filter;
      filters.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      applyFilter();
    });
  });
  if (search) search.addEventListener('input', applyFilter);

  /* Copy email */
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var label = btn.querySelector('.lbl');
      var done = function () {
        btn.dataset.copied = 'true';
        if (label) { var t = label.textContent; label.textContent = 'Copied'; setTimeout(function () { label.textContent = t; btn.dataset.copied = 'false'; }, 1800); }
      };
      if (navigator.clipboard) navigator.clipboard.writeText(btn.dataset.copy).then(done, function () {});
    });
  });

  /* Year */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
