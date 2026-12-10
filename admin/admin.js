(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var state = { status: '', q: '', rows: [], stats: {} };
  var STATUS_LABEL = { new: 'New', contacted: 'Contacted', booked: 'Booked', closed: 'Closed' };

  /* ---------- Supabase (public anon key — safe to publish; every action goes through locked database functions) ---------- */
  var SUPABASE_URL = 'https://dqtkbmnhrowyblzvuqmd.supabase.co';
  var SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRxdGtibW5ocm93eWJsenZ1cW1kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMyOTEyODgsImV4cCI6MjEwODg2NzI4OH0.HcwmWP6t3EDXelBBJTXMQIaEUQo7guH7Zsf7N1C3nKw';
  var TOKEN_KEY = 'cff_admin_token';
  var token = null;
  try { token = localStorage.getItem(TOKEN_KEY); } catch (e) {}
  function saveToken(t) { token = t; try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch (e) {} }
  function rpc(fn, args) {
    return fetch(SUPABASE_URL + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY },
      body: JSON.stringify(args || {})
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) {
          var msg = (j && (j.message || j.hint)) || 'Something went wrong';
          if (/log in/i.test(msg)) { saveToken(null); showLogin(); throw new Error('auth'); }
          return { ok: false, error: msg };
        }
        return j;
      });
    });
  }
  function api(path, opts) {
    opts = opts || {};
    var body = opts.body ? JSON.parse(opts.body) : {};
    var m;
    if (path === '/api/admin/login') return rpc('admin_login', { p_password: body.password }).then(function (j) { if (j.ok && j.token) saveToken(j.token); return j; });
    if (path === '/api/admin/logout') return rpc('admin_logout', { p_token: token || '' }).then(function (j) { saveToken(null); return j; }, function () { saveToken(null); return {}; });
    if (path === '/api/admin/me') return token ? rpc('admin_list', { p_token: token, p_status: 'closed', p_q: '__none__' }) : Promise.resolve({ ok: false });
    if (path.indexOf('/api/admin/enquiries?') === 0) {
      var qs = new URLSearchParams(path.split('?')[1]);
      return rpc('admin_list', { p_token: token, p_status: qs.get('status') || null, p_q: qs.get('q') || null });
    }
    if ((m = path.match(/^\/api\/admin\/enquiries\/(\d+)$/))) {
      if (opts.method === 'DELETE') return rpc('admin_delete', { p_token: token, p_id: Number(m[1]) });
      return rpc('admin_update', { p_token: token, p_id: Number(m[1]), p_status: body.status === undefined ? null : body.status, p_notes: body.notes === undefined ? null : body.notes });
    }
    return Promise.resolve({ ok: false, error: 'Unknown action' });
  }
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, 2600);
  }

  /* ---------- login ---------- */
  function showLogin() { $('#app').hidden = true; $('#login').hidden = false; setTimeout(function () { $('#pw').focus(); }, 50); }
  function showApp() {
    $('#login').hidden = true; $('#app').hidden = false;
    try { localStorage.setItem('cff_notrack', '1'); } catch (e) {}   // don't count the owner's own visits to the website
    var v = 'enq'; try { v = localStorage.getItem('cff_admin_view') || 'enq'; } catch (e) {}
    setView(v === 'ana' ? 'ana' : 'enq');
  }
  $('#loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = $('.primary', e.target); btn.disabled = true; $('#loginErr').textContent = '';
    api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password: $('#pw').value }) })
      .then(function (j) { if (j.ok) { $('#pw').value = ''; showApp(); } else $('#loginErr').textContent = j.error || 'Could not log in'; })
      .catch(function (err) { if (err.message !== 'auth') $('#loginErr').textContent = 'Could not reach the database — check your internet and try again.'; })
      .then(function () { btn.disabled = false; });
  });
  $('#logoutBtn').addEventListener('click', function () { api('/api/admin/logout', { method: 'POST' }).then(showLogin); });

  /* ---------- formatting ---------- */
  var IST = 'Asia/Kolkata';
  function fmtWhen(iso) {
    var d = new Date(iso), diff = (Date.now() - d) / 1000, rel;
    if (diff < 60) rel = 'just now';
    else if (diff < 3600) rel = Math.floor(diff / 60) + ' min ago';
    else if (diff < 86400) rel = Math.floor(diff / 3600) + ' hr ago';
    else if (diff < 172800) rel = 'yesterday';
    else rel = Math.floor(diff / 86400) + ' days ago';
    var abs = d.toLocaleString('en-IN', { timeZone: IST, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    return 'Received ' + rel + ' · ' + abs;
  }
  function fmtEventDate(s) {
    if (!s) return null;
    var p = s.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    var today = new Date(new Date().toLocaleDateString('en-CA', { timeZone: IST }) + 'T00:00:00Z');
    var days = Math.round((d - today) / 864e5);
    var label = d.toLocaleDateString('en-IN', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    var rel = days === 0 ? 'today' : days === 1 ? 'tomorrow' : days > 1 ? 'in ' + days + ' days' : Math.abs(days) + ' days ago';
    return { label: label, rel: rel };
  }
  function digits(p) { var d = String(p || '').replace(/\D/g, ''); if (d.length === 10) d = '91' + d; if (d.length === 11 && d[0] === '0') d = '91' + d.slice(1); return d; }

  /* ---------- render ---------- */
  function detail(dl, label, value, extra, wide) {
    if (!value) return;
    var w = document.createElement('div'); if (wide) w.className = 'wide';
    var dt = document.createElement('dt'); dt.textContent = label;
    var dd = document.createElement('dd'); dd.textContent = value;
    if (extra) { var sm = document.createElement('small'); sm.textContent = extra; dd.appendChild(sm); }
    w.appendChild(dt); w.appendChild(dd); dl.appendChild(w);
  }

  function svgUse(id) { var ns = 'http://www.w3.org/2000/svg', sv = document.createElementNS(ns, 'svg'), u = document.createElementNS(ns, 'use'); u.setAttribute('href', '#' + id); sv.appendChild(u); return sv; }
  function fact(ul, icon, text, cls) {
    if (!text) return;
    var li = document.createElement('li'); if (cls) li.className = cls;
    var b = document.createElement('b'); b.textContent = text;
    li.appendChild(svgUse(icon)); li.appendChild(b); ul.appendChild(li);
  }
  function paintStatus(n, s) {
    ['new', 'contacted', 'booked', 'closed'].forEach(function (x) { n.classList.toggle('st-' + x, x === s); });
    $('.c-state .dot', n).className = 'dot ' + s;
    $('.c-state em', n).textContent = STATUS_LABEL[s];
    $$('.c-status button', n).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.s === s)); });
  }

  function card(e) {
    var n = $('#cardTpl').content.firstElementChild.cloneNode(true);
    n.dataset.id = e.id;
    $('.avatar', n).textContent = (e.name || '?').trim().charAt(0).toUpperCase();
    var nm = $('.c-name', n); nm.textContent = e.name;
    if (e.brand === 'Shree Shyam') { var tg = document.createElement('span'); tg.className = 'tag'; tg.textContent = 'Pure Veg'; nm.appendChild(tg); }
    $('.c-when', n).textContent = fmtWhen(e.created_at).replace('Received ', '') + (e.channel === 'whatsapp' ? ' · via WhatsApp' : '');
    paintStatus(n, e.status);

    var ul = $('.c-facts', n), ed = fmtEventDate(e.event_date);
    fact(ul, 'i-star', e.event_type);
    if (ed) fact(ul, 'i-cal', ed.label.replace(/^\w+, /, '') + ' · ' + ed.rel, /^(today|tomorrow|in [1-9] days|in 1[0-4] days)$/.test(ed.rel) ? 'soon' : '');
    fact(ul, 'i-users', e.guests ? e.guests + ' guests' : '');
    fact(ul, 'i-pin', e.venue);

    var tel = String(e.phone).replace(/[^\d+]/g, '');
    $('.call', n).href = 'tel:' + tel;
    $('.call span', n).textContent = (window.innerWidth < 760 || e.email) ? 'Call' : 'Call ' + e.phone;
    var first = e.name.split(' ')[0];
    var msg = 'Namaste ' + first + ', thank you for your enquiry with ' + (e.brand === 'Shree Shyam' ? 'Shree Shyam Caterers' : 'The Chef Fine Food Caterers') +
      (e.event_type ? ' for your ' + e.event_type.toLowerCase() : '') + '. ';
    $('.wa', n).href = 'https://wa.me/' + digits(e.phone) + '?text=' + encodeURIComponent(msg);
    if (e.email) { var m = $('.mail', n); m.hidden = false; m.href = 'mailto:' + e.email + '?subject=' + encodeURIComponent('Your event enquiry'); }

    var dl = $('.c-details', n);
    detail(dl, 'Phone', e.phone);
    detail(dl, 'Email', e.email);
    detail(dl, 'Services wanted', e.services, null, true);
    detail(dl, 'Message', e.message, null, true);
    var last = dl.lastElementChild; if (last && e.message) last.classList.add('msg');

    $$('.c-status button', n).forEach(function (b) { b.addEventListener('click', function () { setStatus(e, b.dataset.s, n); }); });

    var ta = $('textarea', n), saved = $('.saved', n), t;
    ta.value = e.notes || '';
    ta.addEventListener('input', function () {
      saved.hidden = true; clearTimeout(t);
      t = setTimeout(function () {
        api('/api/admin/enquiries/' + e.id, { method: 'PATCH', body: JSON.stringify({ notes: ta.value }) })
          .then(function (j) { if (j.ok) { e.notes = ta.value; saved.hidden = false; } else toast('Could not save note'); });
      }, 700);
    });

    var PAGES = { '/': 'Home page', '/contact/': 'Contact page', '/shree-shyam-caterers/': 'Shree Shyam page', '/catering-menu/': 'Menu page', '/weddings-events/': 'Weddings page', '/about/': 'About page', '/gallery/': 'Gallery' };
    var src = e.source_page ? (PAGES[e.source_page] || e.source_page.replace(/^\/|\/$/g, '').replace(/[-/]/g, ' ')) : '';
    $('.c-src', n).textContent = '#' + e.id + (src ? ' · from ' + src : '');
    $('.del', n).addEventListener('click', function () {
      if (!confirm('Delete the enquiry from ' + e.name + '? This cannot be undone.')) return;
      api('/api/admin/enquiries/' + e.id, { method: 'DELETE' }).then(function (j) {
        if (j.ok) { toast('Enquiry deleted'); load(); } else toast('Could not delete');
      });
    });
    return n;
  }

  function setStatus(e, s, n) {
    if (e.status === s) return;
    api('/api/admin/enquiries/' + e.id, { method: 'PATCH', body: JSON.stringify({ status: s }) }).then(function (j) {
      if (!j.ok) return toast('Could not update');
      e.status = s; paintStatus(n, s);
      toast(e.name + ' → ' + STATUS_LABEL[s]);
      load(true);
    });
  }

  function render() {
    var list = $('#list'); list.textContent = '';
    var brand = $('#brandSel').value;
    var rows = state.rows.filter(function (e) { return !brand || e.brand === brand; });
    rows.forEach(function (e) { list.appendChild(card(e)); });
    var st = state.stats || {};
    $('#stNew').textContent = st.new || 0; $('#stToday').textContent = st.today || 0;
    $('#stWeek').textContent = st.week || 0; $('#stUpcoming').textContent = st.upcoming || 0;
    $('#cAll').textContent = st.total || 0; $('#cNew').textContent = st.new || 0; $('#cContacted').textContent = st.contacted || 0;
    $('#cBooked').textContent = st.booked || 0; $('#cClosed').textContent = st.closed || 0;
    document.title = (st.new ? '(' + st.new + ' new) ' : '') + "Enquiries · The Chef's";
    var empty = $('#empty');
    if (rows.length) { empty.hidden = true; }
    else {
      empty.hidden = false; empty.textContent = '';
      var b = document.createElement('b');
      b.textContent = state.q ? 'No matches' : (state.status || brand ? 'Nothing here yet' : 'No enquiries yet');
      empty.appendChild(b);
      empty.appendChild(document.createTextNode(state.q ? 'Try a different name or number.' : 'New enquiries from the website will appear here automatically.'));
    }
  }
  $('#brandSel').addEventListener('change', render);

  var loading = false;
  function load(quiet) {
    if (loading) return; loading = true;
    var rb = $('#refreshBtn'); if (!quiet) rb.classList.add('spin');
    var qs = new URLSearchParams(); if (state.status) qs.set('status', state.status); if (state.q) qs.set('q', state.q);
    // keep unsaved typing safe: skip silent refresh while a note is being edited
    if (quiet && document.activeElement && document.activeElement.tagName === 'TEXTAREA') { loading = false; rb.classList.remove('spin'); return; }
    api('/api/admin/enquiries?' + qs.toString()).then(function (j) {
      if (!j.ok) return toast(j.error || 'Could not load');
      var before = state.stats.total;
      state.rows = j.enquiries; state.stats = j.stats; render();
      if (quiet && before !== undefined && j.stats.total > before) toast('New enquiry received!');
    }).catch(function (err) { if (err.message !== 'auth') toast('Connection problem — retrying…'); })
      .then(function () { loading = false; rb.classList.remove('spin'); });
  }

  /* ---------- controls ---------- */
  function setTab(s) {
    state.status = s;
    $$('.tabs button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.status === s)); });
    load();
  }
  $$('.tabs button').forEach(function (b) { b.addEventListener('click', function () { setTab(b.dataset.status); }); });
  $('[data-go="new"]').addEventListener('click', function () { setTab('new'); });
  var st;
  $('#search').addEventListener('input', function (e) { clearTimeout(st); st = setTimeout(function () { state.q = e.target.value.trim(); load(); }, 300); });
  $('#refreshBtn').addEventListener('click', function () { if (view === 'ana') loadAna(); else load(); });
  $('#csvBtn').addEventListener('click', function (ev) {
    ev.preventDefault();
    rpc('admin_list', { p_token: token, p_status: null, p_q: null }).then(function (j) {
      if (!j.ok) return toast(j.error || 'Could not export');
      var cols = ['id', 'created_at', 'status', 'brand', 'name', 'phone', 'email', 'event_type', 'event_date', 'guests', 'venue', 'services', 'message', 'notes', 'source_page', 'channel'];
      var esc = function (v) { var x = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(x)) x = "'" + x; return /[",\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
      var rows = j.enquiries.map(function (e) {
        var o = Object.assign({}, e); o.created_at = new Date(e.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
        return cols.map(function (c) { return esc(o[c]); }).join(',');
      });
      var blob = new Blob(['﻿' + [cols.join(',')].concat(rows).join('\r\n')], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = 'enquiries-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    });
  });
  setInterval(function () { if (!$('#app').hidden && !document.hidden) load(true); }, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !$('#app').hidden) { if (view === 'ana') loadAna(true); else load(true); } });

  /* ---------- analytics ---------- */
  var ana = { days: 7, data: null, loading: false };
  var view = 'enq';
  var ACT = {
    click_whatsapp: 'WhatsApp clicks', click_call: 'Call clicks', form_sent: 'Enquiry forms sent', form_whatsapp: 'Forms sent via WhatsApp',
    click_quote: 'Quote form opened', price_list: 'Price list requests', shortlist_send: 'Menu shortlists sent', menu_download: 'Menu downloads',
    reel_play: 'Videos played', menu_search: 'Menu searches', directions: 'Directions opened', click_email: 'Email clicks',
    outbound: 'Links to other sites', form_fail: 'Form errors'
  };
  var CONTACT = ['click_whatsapp', 'click_call', 'form_sent', 'form_whatsapp', 'click_quote', 'price_list', 'shortlist_send', 'click_email'];
  var STEP_ICON = { click_whatsapp: 'WhatsApp', click_call: 'Called', form_sent: 'Sent enquiry form', form_whatsapp: 'Sent form via WhatsApp',
    click_quote: 'Opened quote form', price_list: 'Asked for price list', shortlist_send: 'Sent menu shortlist', menu_download: 'Downloaded menu',
    reel_play: 'Watched video', menu_search: 'Searched menu', directions: 'Opened directions', click_email: 'Email', outbound: 'Left to', form_fail: 'Form error' };
  var PAGE_NAMES = { '/': 'Home', '/contact/': 'Contact', '/about/': 'About', '/gallery/': 'Gallery', '/catering-menu/': 'Menu',
    '/weddings-events/': 'Weddings & Events', '/shree-shyam-caterers/': 'Shree Shyam (pure veg)', '/caterers-in-jammu/': 'Caterers in Jammu',
    '/catering-price-per-plate-jammu/': 'Price per plate', '/kashmiri-wazwan-caterers-jammu/': 'Kashmiri Wazwan', '/services/': 'Services',
    '/services/dj-entertainment/': 'DJ & Entertainment', '/services/decor-floral-design/': 'Décor & Floral', '/services/wedding-planning/': 'Wedding Planning',
    '/services/catering/': 'Catering & Chefs', '/services/bedi-ritual-setup/': 'Bedi & Ritual Setup', '/services/valet-hospitality/': 'Valet & Hospitality',
    '/jagran-catering-jammu/': 'Jagran & Langar', '/corporate-catering-jammu/': 'Corporate catering', '/birthday-party-catering-jammu/': 'Birthday catering',
    '/areas-we-serve/': 'Areas we serve', '/privacy-policy/': 'Privacy policy' };
  function pageName(p) {
    if (!p) return '—';
    if (PAGE_NAMES[p]) return PAGE_NAMES[p];
    var s = p.replace(/^\/|\/$/g, '').split('/').pop().replace(/-/g, ' ');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function fmtSecs(s) { s = Math.round(s || 0); if (!s) return '—'; if (s < 60) return s + 's'; var m = Math.floor(s / 60); return m + 'm ' + (s % 60 ? (s % 60) + 's' : ''); }
  var COUNTRY = { IN: 'India', US: 'United States', GB: 'United Kingdom', AE: 'UAE', CA: 'Canada', AU: 'Australia', SA: 'Saudi Arabia', QA: 'Qatar', KW: 'Kuwait', OM: 'Oman', SG: 'Singapore', DE: 'Germany', NZ: 'New Zealand' };
  function place(k) { return COUNTRY[k] || (k && k.indexOf('/') > 0 ? k.split('/').pop().replace(/_/g, ' ') : k || 'Unknown'); }

  // ranked horizontal bars: one colour, value printed on every row
  function bars(box, rows, opts) {
    opts = opts || {}; box.textContent = '';
    if (!rows.length) { box.appendChild(el('p', 'a-empty', opts.empty || 'No data yet for this period.')); return; }
    var max = Math.max.apply(null, rows.map(function (r) { return r.n; })) || 1;
    var ul = el('ul', 'hbars');
    rows.forEach(function (r) {
      var li = el('li'); var top = el('div', 'hb-top');
      var name = el('span', 'hb-name', r.label); if (r.tag) { var t = el('em', 'hb-tag', r.tag); name.prepend(t); }
      top.appendChild(name); top.appendChild(el('b', 'hb-val', r.n.toLocaleString('en-IN') + (r.extra ? ' ' : '')));
      if (r.extra) top.lastChild.appendChild(el('small', null, r.extra));
      var track = el('div', 'hb-track'); var fill = el('i'); fill.style.width = Math.max(2, 100 * r.n / max) + '%';
      track.appendChild(fill); li.appendChild(top); li.appendChild(track); ul.appendChild(li);
    });
    box.appendChild(ul);
  }

  var tip = $('#aTip');
  function showTip(evt, html) {
    tip.textContent = ''; html.forEach(function (l, i) { tip.appendChild(el(i ? 'span' : 'b', null, l)); });
    tip.hidden = false;
    var x = Math.min(window.innerWidth - tip.offsetWidth - 8, Math.max(8, evt.clientX - tip.offsetWidth / 2));
    tip.style.left = x + 'px'; tip.style.top = (evt.clientY - tip.offsetHeight - 14) + 'px';
  }
  function hideTip() { tip.hidden = true; }

  function daily(box, rows, from, to) {
    box.textContent = '';
    // fill missing days so gaps show as zero
    var map = {}; rows.forEach(function (r) { map[r.d] = r; });
    var days = [], d = new Date(new Date(from).toLocaleDateString('en-CA', { timeZone: IST }) + 'T00:00:00Z');
    var end = new Date(new Date(to).toLocaleDateString('en-CA', { timeZone: IST }) + 'T00:00:00Z');
    while (d <= end && days.length < 400) { var k = d.toISOString().slice(0, 10); days.push(map[k] || { d: k, visitors: 0, pageviews: 0, contacts: 0 }); d = new Date(d.getTime() + 864e5); }
    var max = Math.max(2, Math.ceil(Math.max.apply(null, days.map(function (x) { return x.visitors; })) / 2) * 2);  // even, so the halfway line is exact
    var wrap = el('div', 'db-wrap'); var plot = el('div', 'db-plot');
    var axis = el('div', 'db-axis'); axis.appendChild(el('span', null, String(max))); axis.appendChild(el('span', null, String(max / 2))); axis.appendChild(el('span', null, '0'));
    var showEvery = Math.ceil(days.length / 10);
    days.forEach(function (x, i) {
      var col = el('div', 'db-col'); col.tabIndex = 0;
      var bar = el('i'); bar.style.height = (100 * x.visitors / max) + '%'; if (!x.visitors) bar.className = 'zero'; col.style.setProperty('--h', (100 * x.visitors / max) + '%');
      col.appendChild(bar);
      var dt = new Date(x.d + 'T00:00:00Z');
      var lbl = dt.toLocaleDateString('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short' });
      if (i % showEvery === 0 || i === days.length - 1) col.appendChild(el('small', null, lbl));
      if (days.length <= 14 && x.visitors) col.appendChild(el('em', null, String(x.visitors)));
      var lines = [dt.toLocaleDateString('en-IN', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }),
        x.visitors + ' visitors', x.pageviews + ' page views', x.contacts + ' contact clicks'];
      col.addEventListener('mousemove', function (e) { showTip(e, lines); });
      col.addEventListener('mouseleave', hideTip);
      col.addEventListener('focus', function () { var r = col.getBoundingClientRect(); showTip({ clientX: r.left + r.width / 2, clientY: r.top + 40 }, lines); });
      col.addEventListener('blur', hideTip);
      plot.appendChild(col);
    });
    wrap.appendChild(axis); wrap.appendChild(plot); box.appendChild(wrap);
  }

  function hours(box, rows) {
    box.textContent = '';
    var map = {}; rows.forEach(function (r) { map[r.h] = r.n; });
    var max = Math.max(1, Math.max.apply(null, rows.map(function (r) { return r.n; }).concat([0])));
    if (!rows.length) { box.appendChild(el('p', 'a-empty', 'No data yet for this period.')); return; }
    var plot = el('div', 'hr-plot');
    for (var h = 0; h < 24; h++) {
      var n = map[h] || 0, col = el('div', 'hr-col'), bar = el('i');
      bar.style.height = (100 * n / max) + '%'; if (!n) bar.className = 'zero';
      col.appendChild(bar);
      var lab = (h % 12 || 12) + (h < 12 ? 'am' : 'pm');
      if (h % 3 === 0) col.appendChild(el('small', null, lab));
      (function (lines) {
        col.addEventListener('mousemove', function (e) { showTip(e, lines); });
        col.addEventListener('mouseleave', hideTip);
      })([lab + ' – ' + ((h + 1) % 12 || 12) + ((h + 1) % 24 < 12 ? 'am' : 'pm'), n + ' page views']);
      plot.appendChild(col);
    }
    box.appendChild(plot);
  }

  function kpi(label, value, sub, now, before) {
    var d = el('div', 'stat');
    d.appendChild(el('span', null, label)); d.appendChild(el('b', null, value));
    var s = el('small', null, sub || '');
    if (before != null && now != null && ana.days > 1) {
      var ch = before ? Math.round(100 * (now - before) / before) : (now ? 100 : 0);
      var c = el('em', 'chg ' + (ch > 0 ? 'up' : ch < 0 ? 'down' : ''), (ch > 0 ? '▲ ' : ch < 0 ? '▼ ' : '') + Math.abs(ch) + '% vs previous ' + ana.days + ' days');
      s.textContent = ''; s.appendChild(c);
    }
    d.appendChild(s); return d;
  }

  function renderAna() {
    var j = ana.data; if (!j) return;
    var s = j.summary || {}, p = j.previous || {};
    $('#aLive b').textContent = (j.live && j.live.count) || 0;
    $('#aLive').classList.toggle('on', !!(j.live && j.live.count));
    $('#aLive').title = j.live && j.live.pages && j.live.pages.length ? 'Viewing: ' + j.live.pages.map(pageName).join(', ') : '';
    var k = $('#aKpis'); k.textContent = '';
    k.appendChild(kpi('Visitors', (s.visitors || 0).toLocaleString('en-IN'), (s.new_visitors || 0) + ' new', s.visitors, p.visitors));
    k.appendChild(kpi('Page views', (s.pageviews || 0).toLocaleString('en-IN'), (s.pages_per_visit || 0) + ' pages per visit', s.pageviews, p.pageviews));
    k.appendChild(kpi('Contact clicks', (s.contacts || 0).toLocaleString('en-IN'), 'WhatsApp, call, forms, quote', s.contacts, p.contacts));
    k.appendChild(kpi('Visits that contacted', (s.conversion || 0) + '%', (s.contact_visits || 0) + ' of ' + (s.sessions || 0) + ' visits'));
    k.appendChild(kpi('Avg time on site', fmtSecs(s.avg_secs), 'per visit'));
    k.appendChild(kpi('Left after 1 page', s.bounce == null ? '—' : s.bounce + '%', 'without clicking contact'));

    daily($('#aDaily'), j.daily || [], j.from, j.to);

    var acts = (j.actions || []).filter(function (a) { return ACT[a.type]; })
      .sort(function (a, b) { return (CONTACT.indexOf(a.type) < 0) - (CONTACT.indexOf(b.type) < 0) || b.n - a.n; });
    bars($('#aActions'), acts.map(function (a) { return { label: ACT[a.type], n: a.n, extra: a.visits !== a.n ? '(' + a.visits + ' visits)' : '' }; }),
      { empty: 'No clicks recorded yet. They appear here as soon as visitors use the WhatsApp, Call or Quote buttons.' });
    var labs = (j.action_labels || []).filter(function (a) { return a.type !== 'menu_search' && a.type !== 'reel_play'; }).slice(0, 14);
    bars($('#aLabels'), labs.map(function (a) { return { label: a.label, tag: (STEP_ICON[a.type] || a.type).replace('Opened quote form', 'Quote'), n: a.n }; }));

    var tb = $('#aPages tbody'); tb.textContent = '';
    (j.pages || []).forEach(function (r) {
      var tr = el('tr');
      var td = el('td'); var a = el('a', null, pageName(r.page)); a.href = 'https://chefsfinefood.com' + r.page; a.target = '_blank'; a.rel = 'noopener';
      td.appendChild(a); tr.appendChild(td);
      [r.views, r.visitors, fmtSecs(r.avg_secs), r.scroll == null ? '—' : r.scroll + '%', r.contacts || '—'].forEach(function (v, i) {
        var c = el('td', i === 4 && r.contacts ? 'hot' : null, String(v)); tr.appendChild(c);
      });
      tb.appendChild(tr);
    });
    if (!(j.pages || []).length) { var tr0 = el('tr'); var td0 = el('td', 'a-empty', 'No visits yet for this period.'); td0.colSpan = 6; tr0.appendChild(td0); tb.appendChild(tr0); }

    bars($('#aSources'), (j.sources || []).map(function (r) { return { label: r.src, n: r.visits, extra: r.contacts ? '· ' + r.contacts + ' contacted' : '' }; }));
    bars($('#aLanding'), (j.landing || []).map(function (r) { return { label: pageName(r.page), n: r.n }; }));
    bars($('#aDevices'), (j.devices || []).map(function (r) { return { label: r.k.charAt(0).toUpperCase() + r.k.slice(1), n: r.n }; }));
    bars($('#aBrowsers'), (j.browsers || []).map(function (r) { return { label: r.k, n: r.n }; }));
    bars($('#aPlaces'), (j.places || []).map(function (r) { return { label: place(r.k), n: r.n }; }));
    hours($('#aHours'), j.hours || []);
    bars($('#aVideos'), (j.action_labels || []).filter(function (a) { return a.type === 'reel_play'; }).map(function (a) { return { label: a.label, n: a.n }; }),
      { empty: 'No videos played yet in this period.' });

    var ch = $('#aSearches'); ch.textContent = '';
    (j.searches || []).forEach(function (r) { var c = el('span', 'chip', r.q); c.appendChild(el('b', null, String(r.n))); ch.appendChild(c); });
    if (!(j.searches || []).length) ch.appendChild(el('p', 'a-empty', 'No menu searches yet.'));

    var jb = $('#aJourneys'); jb.textContent = '';
    (j.journeys || []).forEach(function (v) {
      var art = el('article', 'jr' + (v.contacted ? ' did' : ''));
      var head = el('header');
      var when = new Date(v.started).toLocaleString('en-IN', { timeZone: IST, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
      head.appendChild(el('b', null, when));
      [v.src || 'Direct', v.device ? v.device.charAt(0).toUpperCase() + v.device.slice(1) : null, v.place ? place(v.place) : null,
        v.returning ? 'Returning visitor' : 'New visitor', v.secs ? fmtSecs(v.secs) + ' on site' : null].forEach(function (t) { if (t) head.appendChild(el('span', null, t)); });
      if (v.contacted) head.appendChild(el('em', 'did-tag', 'Contacted'));
      art.appendChild(head);
      var ol = el('ol', 'steps');
      (v.steps || []).forEach(function (st) {
        var li;
        if (st.t === 'pageview') li = el('li', 'pg', pageName(st.page));
        else {
          li = el('li', 'ac' + (CONTACT.indexOf(st.t) >= 0 ? ' hot' : ''), (STEP_ICON[st.t] || st.t) + (st.label ? ': ' + st.label : ''));
        }
        ol.appendChild(li);
      });
      art.appendChild(ol); jb.appendChild(art);
    });
    if (!(j.journeys || []).length) jb.appendChild(el('p', 'a-empty', 'No visits recorded yet. Tracking started today — visits will appear here as people open the site.'));
  }

  function loadAna(quiet) {
    if (ana.loading) return; ana.loading = true;
    var rb = $('#refreshBtn'); if (!quiet) rb.classList.add('spin');
    rpc('admin_analytics', { p_token: token, p_days: ana.days }).then(function (j) {
      if (!j || j.ok === false) return toast((j && j.error) || 'Could not load analytics');
      ana.data = j; renderAna();
    }).catch(function (err) { if (err.message !== 'auth') toast('Connection problem — retrying…'); })
      .then(function () { ana.loading = false; rb.classList.remove('spin'); });
  }

  function setView(v) {
    view = v;
    $$('.views button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === v)); });
    $('#viewEnq').hidden = v !== 'enq'; $('#viewAna').hidden = v !== 'ana';
    $('#csvBtn').hidden = v !== 'enq';
    try { localStorage.setItem('cff_admin_view', v); } catch (e) {}
    if (v === 'ana') loadAna(); else load();
  }
  $$('.views button').forEach(function (b) { b.addEventListener('click', function () { setView(b.dataset.view); }); });
  $$('.a-range button').forEach(function (b) {
    b.addEventListener('click', function () {
      ana.days = +b.dataset.days;
      $$('.a-range button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      loadAna();
    });
  });
  setInterval(function () { if (!$('#app').hidden && !document.hidden && view === 'ana') loadAna(true); }, 60000);

  /* ---------- start ---------- */

  api('/api/admin/me').then(function (j) { if (j.ok) showApp(); else showLogin(); }).catch(function (e) { if (e.message !== 'auth') showLogin(); });
})();
