/* =========================================================
   RAJ PAIK — Content sections, contact form, analytics
   Reads window.RP_SITE (js/site-config.js).
   ========================================================= */
(function () {
  'use strict';
  var cfg = window.RP_SITE || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var safeUrl = function (u) { return /^(https?:|\/|assets\/)/.test(String(u || '')) ? u : '#'; };

  /* ---------- Analytics (GA4, consent first) ---------- */
  var ga = (cfg.analytics || {}).ga4Id;
  var KEY = 'rp-analytics';
  var consent = null;
  try { consent = localStorage.getItem(KEY); } catch (e) {}
  function loadGA() {
    if (!ga || window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ga);
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga);
    document.head.appendChild(s);
  }
  window.rpTrack = function (name, params) { if (window.gtag) window.gtag('event', name, params || {}); };
  if (ga && /^G-[A-Z0-9]+$/.test(ga)) {
    if (consent === 'yes') loadGA();
    else if (consent !== 'no') {
      var bar = document.createElement('div');
      bar.className = 'consent';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Analytics consent');
      bar.innerHTML = '<p>This site can use Google Analytics cookies to understand visits. Nothing is collected unless you accept. <a href="privacy.html">Privacy</a></p>' +
        '<div><button class="btn btn-ghost btn-sm" data-c="no">Decline</button><button class="btn btn-solid btn-sm" data-c="yes">Accept</button></div>';
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('[data-c]'); if (!b) return;
        try { localStorage.setItem(KEY, b.dataset.c); } catch (err) {}
        if (b.dataset.c === 'yes') loadGA();
        bar.remove();
      });
      document.body.appendChild(bar);
    }
  }
  // Click tracking: CTAs, ventures, outbound (social, YouTube), email
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a, button'); if (!a) return;
    var href = a.getAttribute('href') || '';
    var label = (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (/^mailto:/.test(href)) return window.rpTrack('email_click', { link_text: label });
    if (/^https?:/.test(href) && a.hostname !== location.hostname) {
      return window.rpTrack(/youtube\.com|youtu\.be/.test(href) ? 'youtube_click' : 'outbound_click', { link_url: href, link_text: label });
    }
    if (a.classList.contains('venture') || a.classList.contains('next-venture')) return window.rpTrack('venture_click', { link_url: href, link_text: label });
    if (a.classList.contains('btn')) return window.rpTrack('cta_click', { link_url: href, link_text: label });
  });

  /* ---------- Conversations with Raj (YouTube) ---------- */
  var yt = cfg.youtube || {};
  var vSec = $('[data-videos]');
  if (vSec && yt.videos && yt.videos.length) {
    var ch = $('[data-youtube-channel]', vSec);
    if (ch && yt.channel) ch.href = safeUrl(yt.channel); else if (ch) ch.remove();
    $('[data-video-grid]', vSec).innerHTML = yt.videos.map(function (v) {
      var id = String(v.id || '').replace(/[^\w-]/g, '');
      return '<figure class="video"><button class="video-play" type="button" data-yt="' + id + '" aria-label="Play video: ' + esc(v.title) + '">' +
        '<img src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt="" loading="lazy" decoding="async"><span class="video-btn" aria-hidden="true">▶</span></button>' +
        '<figcaption>' + esc(v.title) + '</figcaption></figure>';
    }).join('');
    vSec.addEventListener('click', function (e) {
      var b = e.target.closest('[data-yt]'); if (!b) return;
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + b.dataset.yt + '?autoplay=1&rel=0';
      f.title = b.getAttribute('aria-label').replace('Play video: ', '');
      f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.loading = 'lazy';
      b.replaceWith(f);
      window.rpTrack('video_play', { video_id: b.dataset.yt });
    });
    vSec.hidden = false;
  }

  /* ---------- Behind the Businesses (real photos only) ---------- */
  var bSec = $('[data-behind]');
  var photos = cfg.behindTheBusinesses || [];
  if (bSec && photos.length) {
    $('[data-behind-grid]', bSec).innerHTML = photos.map(function (p) {
      return '<figure class="behind-item"><img src="' + esc(safeUrl(p.src)) + '" alt="' + esc(p.alt) + '" loading="lazy" decoding="async">' +
        '<figcaption><span>' + esc(p.venture) + '</span>' + esc(p.caption) + '</figcaption></figure>';
    }).join('');
    bSec.hidden = false;
  }

  /* ---------- Media list ---------- */
  var media = cfg.media || [];
  var mList = $('[data-media-list]');
  if (mList && media.length) {
    mList.innerHTML = media.map(function (m) {
      var d = m.date ? new Date(m.date + 'T00:00:00') : null;
      var when = d && !isNaN(d) ? d.toLocaleDateString('en-IN', { year: 'numeric', month: 'short' }) : '';
      return '<a class="media-item" href="' + esc(safeUrl(m.url)) + '" target="_blank" rel="noopener"><span class="m-type">' + esc(m.type) + '</span>' +
        '<b>' + esc(m.title) + '</b><span class="m-meta">' + esc(m.outlet) + (when ? ' · ' + when : '') + '</span><span class="arr" aria-hidden="true">↗</span></a>';
    }).join('');
    mList.hidden = false;
    var empty = $('[data-media-empty]'); if (empty) empty.hidden = true;
  }

  /* ---------- Contact form (shown only when the server can deliver email) ---------- */
  var form = $('[data-contact-form]');
  if (form && window.fetch) {
    var started = Date.now();
    fetch('/api/contact/status', { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (s) { if (s && s.enabled) form.hidden = false; })
      .catch(function () {});

    var status = $('.cf-status', form);
    var btn = $('button[type="submit"]', form);
    var say = function (msg, kind) { status.textContent = msg; status.dataset.kind = kind || ''; };
    var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {};
      ['name', 'email', 'company', 'subject', 'message', 'website'].forEach(function (k) { data[k] = (form.elements[k].value || '').trim(); });
      var bad = null;
      ['name', 'email', 'subject', 'message'].forEach(function (k) { form.elements[k].removeAttribute('aria-invalid'); if (!bad && !data[k]) bad = k; });
      if (!bad && !EMAIL.test(data.email)) bad = 'email';
      if (bad) {
        form.elements[bad].setAttribute('aria-invalid', 'true');
        form.elements[bad].focus();
        return say(bad === 'email' && data.email ? 'Please enter a valid email address.' : 'Please fill in all required fields.', 'error');
      }
      data.elapsed = Date.now() - started;
      btn.disabled = true; say('Sending…');
      fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, body: j }; }); })
        .then(function (res) {
          if (res.ok) {
            form.reset(); say('Thank you. Your message has been sent, and I\'ll reply by email.', 'ok');
            window.rpTrack('generate_lead', { method: 'contact_form' });
          } else if (res.status === 429) {
            say('Too many messages from this connection. Please try again later or email hello@rajpaik.com.', 'error');
          } else {
            say((res.body && res.body.error) || 'The message could not be sent. Please email hello@rajpaik.com directly.', 'error');
          }
        })
        .catch(function () { say('Network error. Please check your connection or email hello@rajpaik.com.', 'error'); })
        .then(function () { btn.disabled = false; });
    });
  }
})();
