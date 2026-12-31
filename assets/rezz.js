// RezzCraft website: menu, copy buttons, live server status, dated blocks, vote list, search.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Menu (small screens)
  var btn = $('.menu-btn'), nav = $('#nav');
  if (btn && nav) {
    var setMenu = function (open) { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Close' : 'Menu'; };
    btn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); btn.focus(); } });
  }

  // Copy buttons
  $$('[data-copy]').forEach(function (b) {
    var label = b.textContent, t;
    b.addEventListener('click', function () {
      var text = b.getAttribute('data-copy');
      var say = function (msg, ok) {
        b.textContent = msg; if (ok) b.setAttribute('data-done', '');
        clearTimeout(t); t = setTimeout(function () { b.textContent = label; b.removeAttribute('data-done'); }, 2200);
      };
      var byHand = function () {
        // older browsers: copy through a hidden field; if that fails too, show the address to type
        var f = document.createElement('textarea'); f.value = text; f.style.position = 'fixed'; f.style.opacity = '0'; document.body.appendChild(f); f.select();
        var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        f.remove(); say(ok ? 'Copied' : text, ok);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { say('Copied', true); }, byHand);
      else byHand();
    });
  });

  // Live status from the free public status service. If it can't be reached, the address still shows.
  var els = $$('.status');
  if (els.length) {
    var show = function (state, text) { els.forEach(function (el) { el.dataset.state = state; $('.label', el).textContent = text; }); };
    var ctl = 'AbortController' in window ? new AbortController() : null;
    if (ctl) setTimeout(function () { ctl.abort(); }, 7000);
    fetch('https://api.mcsrvstat.us/3/mc.rezzcraft.us', { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.online) {
          var n = d.players && typeof d.players.online === 'number' ? d.players.online : 0;
          show('online', n >= 5 ? n + ' playing now' : 'Online now');
        } else show('offline', 'Restarting, back soon');
      })
      .catch(function () { show('quiet', 'Open day and night'); });
  }

  // Dated blocks: data-until="YYYY-MM-DD" hides after that day, data-from shows from that day (Central time).
  var now = new Date();
  $$('[data-until]').forEach(function (el) { if (now > new Date(el.getAttribute('data-until') + 'T23:59:59-06:00')) el.hidden = true; });
  $$('[data-from]').forEach(function (el) { el.hidden = now < new Date(el.getAttribute('data-from') + 'T00:00:00-06:00'); });

  // Home, on a phone: the picture of the hub is wider than the screen, so it starts at the middle door (Survival)
  var pano = $('#pano');
  if (pano && pano.scrollWidth > pano.clientWidth) pano.scrollLeft = pano.scrollWidth * 0.315 - pano.clientWidth / 2;

  // Phone bar with the address: after the first screen, never while a server entry or the footer is in view
  var bar = $('.playbar');
  if (bar && 'IntersectionObserver' in window) {
    var seen = new Set();
    var update = function () { bar.hidden = !(window.scrollY > window.innerHeight * 0.7 && seen.size === 0); };
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }); update(); });
    $$('.entry, .foot').forEach(function (p) { io.observe(p); });
    window.addEventListener('scroll', update, { passive: true });
  }

  // Vote page: remembers, on this device only, which sites were opened today
  var votes = $('.votes');
  if (votes) {
    var d = new Date(), today = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(), key = 'rezz-votes';
    var read = function () { try { var v = JSON.parse(localStorage.getItem(key)); return v && v.day === today ? v.open : []; } catch (e) { return []; } };
    var next = $('#vote-next'), count = $('#vote-count'), links = $$('a', votes);
    var paint = function () {
      var open = read(), left = links.filter(function (a) { return open.indexOf(a.href) < 0; });
      links.forEach(function (a) { var on = open.indexOf(a.href) >= 0; if (on) a.parentNode.setAttribute('data-opened', ''); else a.parentNode.removeAttribute('data-opened'); $('span', a).textContent = on ? 'Opened today' : 'Vote'; });
      if (count) count.textContent = open.length ? (left.length ? open.length + ' of ' + links.length + ' opened today.' : 'All ' + links.length + ' opened today. Thank you!') : '';
      if (next) { next.hidden = !left.length; if (left.length) { next.href = left[0].href; next.textContent = open.length ? 'Open the next one' : 'Open the first one'; } }
    };
    var mark = function (href) {
      var open = read(); if (open.indexOf(href) < 0) open.push(href);
      try { localStorage.setItem(key, JSON.stringify({ day: today, open: open })); } catch (e) { /* private window: the list still works, it just doesn't remember */ }
      setTimeout(paint, 50);
    };
    links.forEach(function (a) { a.addEventListener('click', function () { mark(a.href); }); });
    if (next) next.addEventListener('click', function () { mark(next.href); });
    paint();
  }

  // Search on the guide and What's new: type a word or a command, see only the matching lines
  var find = $('.find input');
  if (find) {
    var none = $('.find-none'), box = $(find.getAttribute('data-find'));
    find.addEventListener('input', function () {
      var words = find.value.toLowerCase().trim().split(/\s+/).filter(Boolean), hits = 0;
      $$('section', box).forEach(function (s) {
        var any = 0;
        $$('li', s).forEach(function (li) { var t = li.textContent.toLowerCase(), on = words.every(function (w) { return t.indexOf(w) >= 0; }); li.hidden = !on; if (on) any++; });
        $$('.cat', s).forEach(function (c) { c.hidden = !$('li:not([hidden])', c); });
        $$('details', s).forEach(function (d) { if (d.dataset.was === undefined) d.dataset.was = d.open ? '1' : ''; d.open = words.length ? any > 0 : d.dataset.was === '1'; });
        s.hidden = !any; hits += any;
      });
      if (none) none.hidden = hits > 0;
    });
  }
})();
