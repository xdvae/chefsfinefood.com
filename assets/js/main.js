/* The Chef's Fine Food Caterers — site scripts (no dependencies) */
(function () {
  'use strict';

  /* ===== SETTINGS — edit these ===== */
  var WHATSAPP = '919055135000';            // number with country code, no +
  var EMAIL = 'finefoodthechef@gmail.com';
  // Enquiries are saved in the Supabase database and shown at chefsfinefood.com/admin/
  // (public anon key — safe to publish; the database only allows the locked submit function)
  var SUPABASE_URL = 'https://dqtkbmnhrowyblzvuqmd.supabase.co';
  var SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRxdGtibW5ocm93eWJsenZ1cW1kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMyOTEyODgsImV4cCI6MjEwODg2NzI4OH0.HcwmWP6t3EDXelBBJTXMQIaEUQo7guH7Zsf7N1C3nKw';
  var CAN_SAVE = SUPABASE_URL.indexOf('__') !== 0;
  var sbHeaders = { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY };
  /* ================================= */

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ===== VISITOR ANALYTICS — anonymous, first-party, shown in the admin dashboard (Analytics tab) =====
     Random IDs only: no IP address, no name or phone, no third-party cookies.
     The owner's own browser is skipped once they log in to /admin/ (or visit any page with ?notrack=1). */
  var track = function () {};
  (function () {
    var ls = {}, ss = {};
    try { ls = window.localStorage; ss = window.sessionStorage; } catch (e) { return; }
    try {
      if (/[?&]notrack=1/.test(location.search)) ls.setItem('cff_notrack', '1');
      if (/[?&]notrack=0/.test(location.search)) ls.removeItem('cff_notrack');
      if (ls.getItem('cff_notrack') === '1') return;
    } catch (e) { return; }
    if (!CAN_SAVE || location.protocol === 'file:' || navigator.webdriver || /bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)) return;

    var rid = function (p) { return p + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); };
    var now = Date.now(), isNew = false, vid, sid, landing = false;
    try {
      vid = ls.getItem('cff_vid'); if (!vid) { vid = rid('v'); ls.setItem('cff_vid', vid); isNew = true; }
      sid = ss.getItem('cff_sid');
      var last = +ss.getItem('cff_last') || 0;
      if (!sid || now - last > 30 * 60 * 1000) { sid = rid('s'); ss.setItem('cff_sid', sid); landing = true; if (isNew) ss.setItem('cff_new', '1'); }
      ss.setItem('cff_last', String(now));
      isNew = ss.getItem('cff_new') === '1';
    } catch (e) { return; }

    // where the visit came from (worked out once per visit, kept for the session)
    var src = ss.getItem('cff_src'), ref = ss.getItem('cff_ref') || '';
    if (landing || !src) {
      var q = new URLSearchParams(location.search), r = '';
      try { r = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
      if (r === location.hostname.replace(/^www\./, '')) r = '';
      var us = q.get('utm_source');
      src = q.get('gclid') ? 'Google Ads'
        : us ? us.charAt(0).toUpperCase() + us.slice(1)
        : /(^|\.)google\./.test(r) ? 'Google'
        : /bing\.|duckduckgo|yahoo\./.test(r) ? 'Other search'
        : /instagram/.test(r) || /Instagram/.test(navigator.userAgent) ? 'Instagram'
        : /facebook|fb\.com/.test(r) || /FBAN|FBAV/.test(navigator.userAgent) ? 'Facebook'
        : /whatsapp/.test(r) ? 'WhatsApp'
        : /youtube|youtu\.be/.test(r) ? 'YouTube'
        : /chatgpt|openai|perplexity|claude\.ai|gemini|copilot/.test(r) ? 'AI assistant'
        : /wedmegood|weddingwire|weddingbazaar|justdial|sulekha|indiamart/.test(r) ? 'Directory'
        : r ? 'Other website' : 'Direct';
      ref = r;
      try { ss.setItem('cff_src', src); ss.setItem('cff_ref', ref); } catch (e) {}
    }

    var ua = navigator.userAgent;
    var device = /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? 'tablet' : /Mobi|iPhone|Android/.test(ua) ? 'mobile' : 'desktop';
    var browser = /Instagram/.test(ua) ? 'Instagram app' : /FBAN|FBAV/.test(ua) ? 'Facebook app' : /SamsungBrowser/.test(ua) ? 'Samsung'
      : /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /Firefox|FxiOS/.test(ua) ? 'Firefox'
      : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Other';
    var os = /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Other';
    var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var page = location.pathname;
    var queue = [], timer = null;

    var flush = function () {
      clearTimeout(timer); timer = null;
      if (!queue.length) return;
      var body = JSON.stringify({ p: { vid: vid, sid: sid, 'new': isNew, src: src, ref: ref, device: device, browser: browser, os: os,
        tz: tz, lang: navigator.language || '', sw: screen.width, events: queue.splice(0, 30) } });
      try { fetch(SUPABASE_URL + '/rest/v1/rpc/track', { method: 'POST', headers: sbHeaders, body: body, keepalive: true }).catch(function () {}); } catch (e) {}
      if (queue.length) flush();
    };
    track = function (t, label, extra) {
      var e = { t: t, page: page }; if (label) e.label = String(label).replace(/\s+/g, ' ').trim().slice(0, 120);
      if (extra) for (var k in extra) e[k] = extra[k];
      queue.push(e);
      try { ss.setItem('cff_last', String(Date.now())); } catch (er) {}
      // contact clicks leave the page (WhatsApp / phone app), so send them straight away
      if (/^(click_|form_|shortlist|price|menu_download|outbound|directions)/.test(t)) flush();
      else if (!timer) timer = setTimeout(flush, 4000);
    };

    track('pageview', null, { landing: landing });
    flush();

    // time on page (only while the tab is visible) + how far they scrolled
    var active = 0, since = document.hidden ? 0 : Date.now(), maxScroll = 0, ended = false;
    var onScroll = function () {
      var h = document.documentElement, total = h.scrollHeight - innerHeight;
      var pct = total > 0 ? Math.round(100 * (scrollY / total)) : 100;
      if (pct > maxScroll) maxScroll = Math.min(100, pct);
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    var reported = 0, reportedScroll = 0;
    var report = function () {   // send only the time / scroll added since the last report, so totals never double-count
      if (since) { active += Date.now() - since; since = Date.now(); }
      var secs = Math.round(active / 1000) - reported;
      if (secs <= 0 && maxScroll <= reportedScroll) return;
      track('page_end', null, { value: Math.max(0, secs), scroll: maxScroll });
      reported += Math.max(0, secs); reportedScroll = maxScroll; flush();
    };
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { report(); since = 0; }
      else { since = Date.now(); }
    });
    addEventListener('pagehide', function () { if (!ended) { ended = true; report(); } });

    // what they clicked
    var near = function (el, sel) { return el.closest(sel); };
    var waLabel = function (a) {
      if (near(a, '.wa-float')) return 'Floating WhatsApp button';
      if (near(a, '.actbar')) return 'Bottom bar (phone)';
      if (near(a, '.rv-ctas')) return 'Video player: ' + (($('.rv-cap') || {}).textContent || '');
      if (near(a, '.pick-bar')) return 'Menu shortlist';
      if (near(a, '.price-cta')) return 'Price list band';
      if (near(a, '.pkg')) return 'Package: ' + ((near(a, '.pkg').querySelector('h3') || {}).textContent || '');
      if (near(a, '.topbar, .tb-acts')) return 'Top bar';
      if (near(a, 'header, .nav, nav')) return 'Menu / header';
      if (near(a, 'footer')) return 'Footer';
      if (near(a, '.form-ok')) return 'After form: chat on WhatsApp';
      if (near(a, '#bedi-designs')) return 'Bedi: send design photo';
      return (a.textContent || 'WhatsApp link').trim().slice(0, 60) || 'WhatsApp link';
    };
    var where = function (a) {
      return near(a, '.actbar') ? 'Bottom bar (phone)' : near(a, '.topbar, .tb-acts') ? 'Top bar' : near(a, 'header, nav') ? 'Menu / header'
        : near(a, 'footer') ? 'Footer' : near(a, '.price-cta') ? 'Price list band' : near(a, '.cta, .cta-band') ? 'Call-to-action band' : (a.textContent || '').trim().slice(0, 60);
    };
    document.addEventListener('click', function (ev) {
      var el = ev.target.closest && ev.target.closest('a, button, [data-quote]');
      if (!el) return;
      var href = el.getAttribute('href') || '';
      if (el.matches('.reel-open')) {
        var v = el.closest('.reel-frame') && el.closest('.reel-frame').querySelector('video');
        track('reel_play', v ? v.getAttribute('data-cap') : 'Video');
      } else if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href) || /whatsapp:/.test(href)) {
        if (el.closest('.pick-bar')) { var nd = +(($('.pick-bar b') || {}).textContent || 0); track('shortlist_send', nd + (nd === 1 ? ' dish' : ' dishes'), { value: nd }); }
        else if (el.closest('.price-cta') || /price list/i.test(decodeURIComponent(href))) track('price_list', waLabel(el));
        else if (el.hasAttribute('data-wa')) return;           // form WhatsApp button is tracked with the form
        else track('click_whatsapp', waLabel(el));
      } else if (/^tel:/.test(href)) {
        track('click_call', where(el));
      } else if (/^mailto:/.test(href)) {
        track('click_email', where(el));
      } else if (el.hasAttribute('data-quote')) {
        track('click_quote', near(el, '.rv-ctas') ? 'Video player' : where(el));
      } else if (el.hasAttribute('download') || /\.pdf(\?|$)/i.test(href)) {
        track('menu_download', near(el, '.topbar, .tb-acts') ? 'Top bar link' : near(el, 'header, nav') ? 'Menu / header' : near(el, 'footer') ? 'Footer' : 'Download button on page');
      } else if (/maps\.app\.goo\.gl|google\.[a-z.]+\/maps|goo\.gl\/maps/.test(href)) {
        track('directions', where(el));
      } else if (/^https?:\/\//.test(href) && el.hostname && el.hostname.replace(/^www\./, '') !== location.hostname.replace(/^www\./, '')) {
        track('outbound', el.hostname.replace(/^www\./, ''));
      }
    }, true);

    // what dishes people search for on the menu
    $$('.msearch').forEach(function (inp) {
      var t, lastQ = '';
      inp.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(function () { var q = inp.value.trim(); if (q.length >= 3 && q.toLowerCase() !== lastQ) { lastQ = q.toLowerCase(); track('menu_search', q); } }, 1500);
      });
    });
  })();

  // When the site is opened straight from a folder (file://), folder links like
  // "contact/" or "contact/?service=catering" must point at contact/index.html.
  // On the live site (http/https) links are left as clean URLs.
  if (location.protocol === 'file:') {
    $$('a[href]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (/^(https?:|mailto:|tel:|#|javascript:|data:)/.test(h)) return;
      var m = h.match(/^([^?#]*)([?#].*)?$/), path = m[1], rest = m[2] || '';
      if (path === '' || path === '.' ) path = './';
      if (/\/$/.test(path)) a.setAttribute('href', path + 'index.html' + rest);
    });
  }

  // Broken image → show the dark-gold placeholder behind it instead
  $$('img').forEach(function (img) {
    var hide = function () { img.style.opacity = 0; };
    if (img.complete && !img.naturalWidth) hide();
    img.addEventListener('error', hide);
  });

  // Background video: fade in only when a real file plays (skipped for reduced motion)
  $$('video[data-bg]').forEach(function (v) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { v.remove(); return; }
    v.addEventListener('playing', function () { v.classList.add('ready'); });
    v.addEventListener('error', function () { v.remove(); }, true);
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  });

  // Header: solid on scroll
  var hdr = $('.site-header');
  var onScroll = function () {
    if (hdr) hdr.classList.toggle('solid', window.scrollY > 40);
    var tt = $('.to-top'); if (tt) tt.classList.toggle('show', window.scrollY > 700);
  };
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
  // keep sticky bars (menu toolbar) exactly below the header, whatever its height
  if (hdr) {
    var setH = function () { document.documentElement.style.setProperty('--hdr', Math.round(hdr.getBoundingClientRect().height) + 'px'); };
    setH(); window.addEventListener('resize', setH);
    if ('ResizeObserver' in window) new ResizeObserver(setH).observe(hdr); else hdr.addEventListener('transitionend', setH);
  }

  // Mobile menu
  var burger = $('.burger'), menu = $('#menu');
  function setMenu(open) {
    if (!burger) return;
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('open', open);
    hdr.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    document.body.classList.toggle('menu-open', open);
  }
  if (burger) {
    burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1080) setMenu(false); });
  }

  // Back to top
  var tt = $('.to-top');
  if (tt) tt.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  // Reveal on scroll
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    $$('.rv').forEach(function (el) { io.observe(el); });

    // Counters
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, end = +el.dataset.n, suf = el.dataset.s || '+', t0;
        var step = function (t) {
          t0 = t0 || t;
          var p = Math.min((t - t0) / 1600, 1);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString('en-IN') + (p === 1 ? suf : '');
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step); co.unobserve(el);
      });
    }, { threshold: 0.6 });
    $$('[data-n]').forEach(function (el) { el.textContent = '0'; co.observe(el); });
  } else {
    $$('.rv').forEach(function (el) { el.classList.add('in'); });
  }

  // Testimonials
  $$('.testi').forEach(function (box) {
    var slides = $$('.t-slide', box), i = 0, timer;
    if (slides.length < 2) return;
    var go = function (d) { slides[i].classList.remove('on'); i = (i + d + slides.length) % slides.length; slides[i].classList.add('on'); };
    var restart = function () { clearInterval(timer); timer = setInterval(function () { go(1); }, 7000); };
    var n = $('[data-t="next"]', box), p = $('[data-t="prev"]', box);
    if (n) n.addEventListener('click', function () { go(1); restart(); });
    if (p) p.addEventListener('click', function () { go(-1); restart(); });
    restart();
  });

  // Tabs (menu page)
  $$('[role="tablist"]').forEach(function (list) {
    var tabs = $$('[role="tab"]', list);
    var select = function (tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
    };
    tabs.forEach(function (t, idx) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (k) { var nt = tabs[(idx + k + tabs.length) % tabs.length]; select(nt); nt.focus(); }
      });
    });
    if (location.hash) { var tgt = tabs.filter(function (t) { return '#' + t.dataset.hash === location.hash; })[0]; if (tgt) select(tgt); }
  });

  // Gallery filters
  var filters = $('.filters');
  if (filters) {
    var items = $$('.g-item');
    var apply = function (cat) {
      $$('button', filters).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.f === cat); });
      items.forEach(function (it) { it.classList.toggle('hide', cat !== 'all' && it.dataset.cat.split(' ').indexOf(cat) < 0); });
    };
    $$('button', filters).forEach(function (b) { b.addEventListener('click', function () { apply(b.dataset.f); }); });
    var q = new URLSearchParams(location.search).get('category');
    if (q && $('[data-f="' + q + '"]', filters)) apply(q);
  }

  // Lightbox
  var lb = $('.lightbox');
  if (lb) {
    var lbImg = $('img', lb), lbCap = $('figcaption', lb), lbCur = 0, lbList = [], lbLast;
    var lbVisible = function () { return $$('.g-item').filter(function (x) { return !x.classList.contains('hide'); }); };
    var lbShow = function (k) {
      lbCur = (k + lbList.length) % lbList.length;
      var it = lbList[lbCur], im = $('img', it);
      lbImg.src = it.dataset.full || im.src; lbImg.alt = im.alt; lbCap.textContent = im.alt;
    };
    var lbOpen = function (it) { lbLast = it; lbList = lbVisible(); lbShow(lbList.indexOf(it)); lb.classList.add('open'); document.body.style.overflow = 'hidden'; $('.lb-close', lb).focus(); };
    var lbClose = function () { lb.classList.remove('open'); document.body.style.overflow = ''; if (lbLast) lbLast.focus(); };
    $$('.g-item').forEach(function (it) { it.addEventListener('click', function () { lbOpen(it); }); });
    $('.lb-close', lb).addEventListener('click', lbClose);
    $('.lb-prev', lb).addEventListener('click', function () { lbShow(lbCur - 1); });
    $('.lb-next', lb).addEventListener('click', function () { lbShow(lbCur + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lbClose(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') lbClose();
      if (e.key === 'ArrowRight') lbShow(lbCur + 1);
      if (e.key === 'ArrowLeft') lbShow(lbCur - 1);
    });
  }

  // Video modal
  var vm = $('.vmodal');
  if (vm) {
    var vmVid = $('video', vm);
    var closeV = function () { vm.classList.remove('open'); vmVid.pause(); document.body.style.overflow = ''; };
    $$('[data-video]').forEach(function (b) {
      b.addEventListener('click', function () {
        vm.classList.remove('missing');
        vmVid.src = b.dataset.video;
        if (b.dataset.poster) vmVid.poster = b.dataset.poster;
        vm.classList.add('open'); document.body.style.overflow = 'hidden';
        var p = vmVid.play(); if (p && p.catch) p.catch(function () {});
        $('.lb-close', vm).focus();
      });
    });
    vmVid.addEventListener('error', function () { vm.classList.add('missing'); });
    $('.lb-close', vm).addEventListener('click', closeV);
    vm.addEventListener('click', function (e) { if (e.target === vm) closeV(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && vm.classList.contains('open')) closeV(); });
  }

  // Reels: silent previews play while on screen; tap opens a full-screen viewer with sound
  var reels = $$('video[data-reel]');
  if (reels.length) {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var tryPlay = function (v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    var viewerOpen = false;
    var visible = [];
    if ('IntersectionObserver' in window && !reduce) {
      var ro = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var v = e.target, on = e.isIntersecting && e.intersectionRatio >= 0.35;
          if (on) { if (visible.indexOf(v) < 0) visible.push(v); if (!viewerOpen) { v.preload = 'auto'; tryPlay(v); } }
          else { visible = visible.filter(function (x) { return x !== v; }); v.pause(); }
        });
      }, { threshold: [0, 0.35] });
      reels.forEach(function (v) { ro.observe(v); });
    }

    // keep floating WhatsApp / back-to-top buttons off the reels on phones
    var rsec = $$('.reels');
    if ('IntersectionObserver' in window && rsec.length) {
      var so = new IntersectionObserver(function (es) {
        es.forEach(function (e) { document.body.classList.toggle('reels-in-view', e.isIntersecting); });
      }, { rootMargin: '-15% 0px -15% 0px' });
      rsec.forEach(function (x) { so.observe(x); });
    }

    var vw = $('.reel-viewer');
    if (vw) {
      var vid = $('video', vw), cur = 0, lastFocus = null, sx = 0, sy = 0;
      var muteBtn = $('.rv-mute', vw), bar = $('.rv-bar i', vw);
      var rvWa = $('.rv-wa', vw), rvQ = $('.rv-q', vw);
      var list = reels.map(function (v) { return { src: v.dataset.src, poster: v.getAttribute('poster'), cap: v.dataset.cap }; });
      $('.rv-count', vw).innerHTML = '<b>1</b> / ' + list.length;
      var setMuted = function (m) { vid.muted = m; muteBtn.setAttribute('aria-pressed', String(!m)); muteBtn.setAttribute('aria-label', m ? 'Turn sound on' : 'Turn sound off'); };
      var load = function (k) {
        cur = (k + list.length) % list.length;
        var it = list[cur];
        vid.poster = it.poster; vid.src = it.src; vid.currentTime = 0;
        $('.rv-cap', vw).textContent = it.cap;
        if (rvWa) rvWa.href = 'https://wa.me/' + rvWa.getAttribute('data-num') + '?text=' + encodeURIComponent('Hi, I just watched "' + it.cap + '" on your website and would like a quote for something similar. My event date and guests: ');
        $('.rv-count b', vw).textContent = cur + 1;
        bar.style.width = '0';
        vw.classList.remove('is-paused');
        var p = vid.play();
        if (p && p.catch) p.catch(function () { setMuted(true); var q = vid.play(); if (q && q.catch) q.catch(function () { vw.classList.add('is-paused'); }); });
      };
      var open = function (k, opener) {
        lastFocus = opener; viewerOpen = true;
        reels.forEach(function (v) { v.pause(); });
        vw.hidden = false; document.body.classList.add('viewer-open');
        setMuted(false); load(k);
        $('.rv-close', vw).focus();
      };
      var close = function () {
        vid.pause(); vid.removeAttribute('src'); vid.load();
        vw.hidden = true; viewerOpen = false; document.body.classList.remove('viewer-open');
        visible.forEach(tryPlay);
        if (lastFocus) lastFocus.focus();
      };
      $$('.reel-open').forEach(function (b) { b.addEventListener('click', function () { open(+b.dataset.index, b); }); });
      $('.rv-close', vw).addEventListener('click', close);
      if (rvQ) rvQ.addEventListener('click', close);
      if (rvWa) rvWa.addEventListener('click', function () { vid.pause(); vw.classList.add('is-paused'); });
      $('.rv-next', vw).addEventListener('click', function () { load(cur + 1); });
      $('.rv-prev', vw).addEventListener('click', function () { load(cur - 1); });
      muteBtn.addEventListener('click', function () { setMuted(!vid.muted); if (vid.paused) tryPlay(vid); });
      $('.rv-tap', vw).addEventListener('click', function () {
        if (vid.paused) { tryPlay(vid); vw.classList.remove('is-paused'); } else { vid.pause(); vw.classList.add('is-paused'); }
      });
      vid.addEventListener('timeupdate', function () { if (vid.duration) bar.style.width = (vid.currentTime / vid.duration * 100) + '%'; });
      vid.addEventListener('ended', function () { load(cur + 1); });
      vw.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      vw.addEventListener('touchend', function (e) {
        var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) load(cur + (dx < 0 ? 1 : -1));
        else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close();
        else if (dy < -60 && Math.abs(dy) > Math.abs(dx)) load(cur + 1);
      }, { passive: true });
      document.addEventListener('keydown', function (e) {
        if (vw.hidden) return;
        if (e.key === 'Escape') close();
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') load(cur + 1);
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') load(cur - 1);
      });
    }
  }


  // Quick quote pop-up: any [data-quote] link opens it (falls back to the contact form without JS)
  var qm = $('#quote');
  if (qm) {
    var qf = $('form', qm), lastFocus = null;
    var pageEvent = (function (p) {
      return /birthday/.test(p) ? 'Birthday' : /corporate/.test(p) ? 'Corporate Event' : /jagran/.test(p) ? 'Religious Function / Jagran' : '';
    })(location.pathname);
    var openQ = function (trigger) {
      lastFocus = trigger || document.activeElement;
      if (!qf.classList.contains('sent')) {
        qf.message.value = (trigger && trigger.getAttribute('data-msg')) || '';
        if (pageEvent && qf.event) qf.event.value = pageEvent;
      }
      if (typeof setMenu === 'function') setMenu(false);
      qm.hidden = false; document.body.classList.add('quote-open');
      requestAnimationFrame(function () { qm.classList.add('open'); });
      setTimeout(function () { var n = $('input[name="name"]', qf); if (n && !qf.classList.contains('sent')) n.focus(); }, 60);
    };
    var closeQ = function () {
      qm.classList.remove('open'); document.body.classList.remove('quote-open');
      setTimeout(function () { qm.hidden = true; }, 250);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    };
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-quote]');
      if (t) { e.preventDefault(); openQ(t); return; }
      if (e.target.closest('[data-qclose]')) closeQ();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !qm.hidden) closeQ(); });
  }

  // Enquiry form → saved to the backend; WhatsApp is optional (and the fallback)
  var forms = $$('form.enq-form');
  if (forms.length && CAN_SAVE) {
    // wake the server early (free hosting sleeps when idle) so submitting is quick
    // light keep-alive so the free database never pauses while people visit the site
    try { fetch(SUPABASE_URL + '/rest/v1/rpc/ping', { method: 'POST', headers: sbHeaders, body: '{}' }).catch(function () {}); } catch (e) {}
  }
  forms.forEach(function (form) {
    var params = new URLSearchParams(location.search);
    var ev = params.get('event'), sv = params.get('service');
    if (ev && form.event) { $$('option', form.event).forEach(function (o) { if (o.value.toLowerCase().indexOf(ev.toLowerCase()) === 0) form.event.value = o.value; }); }
    if (sv) $$('input[name="services"]', form).forEach(function (c) { if (c.value.toLowerCase().indexOf(sv.toLowerCase()) === 0) c.checked = true; });
    if (form.date) form.date.min = new Date().toISOString().slice(0, 10);
    var brand = /shree-shyam/.test(location.pathname) ? 'Shree Shyam' : "The Chef's";

    var g = function (n) { return form[n] ? form[n].value.trim() : ''; };
    var check = function () {
      var ok = true;
      [['name', function (v) { return v.trim().length > 1; }],
       ['phone', function (v) { return v.replace(/\D/g, '').length >= 10; }]].forEach(function (r) {
        var el = form[r[0]]; if (!el) return;
        var good = r[1](el.value); el.closest('.f').classList.toggle('invalid', !good);
        el.setAttribute('aria-invalid', !good);
        if (!good && ok) el.focus();
        ok = ok && good;
      });
      return ok;
    };
    var services = function () { return $$('input[name="services"]:checked', form).map(function (c) { return c.value; }); };
    var payload = function (channel) {
      return { name: g('name'), phone: g('phone'), email: g('email'), event: g('event'), date: g('date'), guests: g('guests'),
        venue: g('venue'), services: services(), message: g('message'), website: g('website'), page: location.pathname, brand: brand, channel: channel };
    };
    var waText = function () {
      var sv = services().join(', ');
      return ['Hello ' + (brand === 'Shree Shyam' ? 'Shree Shyam Caterers' : 'The Chef\'s Fine Food Caterers') + ', I would like to enquire about an event.', '',
        'Name: ' + g('name'), 'Phone: ' + g('phone'), g('email') && 'Email: ' + g('email'), 'Event: ' + g('event'),
        g('date') && 'Date: ' + g('date'), g('guests') && 'Guests: ' + g('guests'), g('venue') && 'Venue/Area: ' + g('venue'),
        sv && 'Services: ' + sv, g('message') && 'Details: ' + g('message')].filter(Boolean).join('\n');
    };
    var waUrl = function () { return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(waText()); };
    var save = function (channel) {
      if (!CAN_SAVE) return Promise.reject(new Error('no api'));
      var ctrl = 'AbortController' in window ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
      return fetch(SUPABASE_URL + '/rest/v1/rpc/submit_enquiry', {
        method: 'POST', headers: sbHeaders, body: JSON.stringify({ p: payload(channel) }),
        keepalive: channel === 'whatsapp', signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) { clearTimeout(timer); return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || 'failed'); return j; }); });
    };
    var ok = $('.form-ok', form), submitBtn = $('button[type="submit"]', form);
    var showResult = function (kind) {
      var first = g('name').split(' ')[0];
      $('[data-ok-title]', ok).textContent = kind === 'fail' ? 'Almost there' : 'Thank you' + (first ? ', ' + first : '') + '!';
      $('[data-ok-text]', ok).textContent = kind === 'fail'
        ? 'We could not send your enquiry online just now. Please tap below to send it on WhatsApp — it only takes a second.'
        : kind === 'whatsapp' ? (CAN_SAVE ? 'Your enquiry is saved and WhatsApp has opened with your details. Our team will get back to you within 24 hours.'
                                          : 'WhatsApp has opened with your enquiry ready — just tap Send. Our team will get back to you within 24 hours.')
        : 'Your enquiry has been received. Our team will call you within 24 hours.';
      var wa = $('[data-ok-wa]', ok); wa.href = waUrl();
      $('span', wa).textContent = kind === 'fail' ? 'Send on WhatsApp' : kind === 'whatsapp' ? 'WhatsApp didn\u2019t open? Tap here' : 'Chat on WhatsApp now';
      wa.hidden = kind === 'whatsapp' && CAN_SAVE;
      form.classList.add('sent');
      ok.setAttribute('tabindex', '-1'); ok.focus({ preventScroll: true });
      form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.website && form.website.value) return;
      if (!check()) return;
      if (!CAN_SAVE) { window.open(waUrl(), '_blank', 'noopener'); showResult('whatsapp'); return; }  // no database yet: WhatsApp directly
      submitBtn.disabled = true; var lbl = $('[data-label]', submitBtn), was = lbl.textContent; lbl.textContent = 'Sending…';
      save('form').then(function () { showResult('ok'); track('form_sent', g('event') || 'Enquiry form'); }, function () { showResult('fail'); track('form_fail', g('event') || 'Enquiry form'); })
        .then(function () { submitBtn.disabled = false; lbl.textContent = was; });
    });
    var waBtn = $('[data-wa]', form);
    if (waBtn) waBtn.addEventListener('click', function () {
      if (!check()) return;
      window.open(waUrl(), '_blank', 'noopener');
      track('form_whatsapp', g('event') || 'Enquiry form');
      save('whatsapp').catch(function () {});
      showResult('whatsapp');
    });
    var again = $('[data-again]', form);
    if (again) again.addEventListener('click', function () { form.reset(); form.classList.remove('sent'); });
  });

  // Full menu: veg / non-veg filter + search
  $$('[data-menu]').forEach(function (box) {
    var diet = 'all', q = '';
    var items = $$('.mlist li', box), count = $('.mcount', box), none = $('.mnone', box), input = $('.msearch', box);
    var norm = function (t) { return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
    items.forEach(function (li) { li._t = norm(li.textContent); });
    var apply = function () {
      var shown = 0;
      items.forEach(function (li) {
        var k = li.getAttribute('data-k');
        var ok = (diet === 'all' || k === diet || k === 'both') && (!q || li._t.indexOf(q) > -1);
        li.classList.toggle('hide', !ok); if (ok) shown++;
      });
      $$('.msec', box).forEach(function (s) { s.classList.toggle('hide', !$('li:not(.hide)', s)); });
      $$('.mgroup', box).forEach(function (g) { g.classList.toggle('hide', !$('.msec:not(.hide)', g)); });
      none.hidden = shown > 0;
      count.textContent = (diet === 'all' && !q) ? '' : shown + ' dish' + (shown === 1 ? '' : 'es') + ' shown';
    };
    $$('[data-diet]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        diet = b.getAttribute('data-diet');
        $$('[data-diet]', box).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        apply();
      });
    });
    var t; input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { q = norm(input.value.trim()); apply(); }, 120); });
  });

  // WhatsApp links: pre-fill a friendly message naming the page, so visitors only tap Send
  (function () {
    var page = (document.title.split('|')[0] || '').replace(/\s+[–-]\s+.*$/, '').trim();
    var ss = /shree-shyam/.test(location.pathname);
    var hi = 'Hi ' + (ss ? 'Shree Shyam Caterers' : 'The Chef\'s Fine Food Caterers') + ', I found you on your website' + (page ? ' (' + page + ')' : '') + '. I would like a quote for my event.';
    $$('a[href^="https://wa.me/"]').forEach(function (a) {
      if (a.href.indexOf('?') < 0 && !a.classList.contains('rv-wa')) a.href += '?text=' + encodeURIComponent(hi);
    });
  })();

  // "Open now" next to the phone number during working hours (Mon–Sun 9 AM – 9 PM, India time)
  (function () {
    var now = new Date(), h = (now.getUTCHours() + now.getUTCMinutes() / 60 + 5.5) % 24;
    if (h < 9 || h >= 21) return;
    $$('.tb-acts a[href^="tel:"], .actbar a[href^="tel:"]').forEach(function (a) {
      var s = document.createElement('span'); s.className = 'open-now'; s.textContent = 'Open now';
      a.appendChild(s);
    });
  })();

  // Menu: tap dishes to build a shortlist, then send it on WhatsApp
  var mlist = $$('.menu-full .mlist li');
  if (mlist.length) {
    var picked = [];
    var pickBar = document.createElement('div');
    pickBar.className = 'pick-bar'; pickBar.hidden = true; pickBar.setAttribute('role', 'region'); pickBar.setAttribute('aria-label', 'Your dish shortlist');
    pickBar.innerHTML = '<p><b>0</b> dishes picked</p><a class="btn btn-gold pb-wa" target="_blank" rel="noopener" href="#">Send on WhatsApp</a><button type="button" class="pb-clear">Clear</button>';
    document.body.appendChild(pickBar);
    var pickWa = $('.pb-wa', pickBar);
    var pickRender = function () {
      $('b', pickBar).textContent = picked.length;
      $('p', pickBar).lastChild.textContent = picked.length === 1 ? ' dish picked' : ' dishes picked';
      pickBar.hidden = !picked.length; document.body.classList.toggle('picking', !!picked.length);
      pickWa.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent('Hi The Chef\'s Fine Food Caterers, I would like a per-plate quote for these dishes from your menu:\n' +
        picked.map(function (d) { return '- ' + d; }).join('\n') + '\n\nEvent date, guests and venue: ');
    };
    mlist.forEach(function (li) {
      li.setAttribute('role', 'button'); li.tabIndex = 0; li.setAttribute('aria-pressed', 'false');
      var toggle = function () {
        var name = li.textContent.replace(/^(Vegetarian|Non-vegetarian|Veg or non-veg)\s*:\s*/i, '').trim();
        var i = picked.indexOf(name), on = i < 0;
        if (on) picked.push(name); else picked.splice(i, 1);
        li.classList.toggle('picked', on); li.setAttribute('aria-pressed', String(on));
        pickRender();
      };
      li.addEventListener('click', toggle);
      li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    });
    $('.pb-clear', pickBar).addEventListener('click', function () {
      picked = []; mlist.forEach(function (li) { li.classList.remove('picked'); li.setAttribute('aria-pressed', 'false'); }); pickRender();
    });
  }

  // Footer year
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
