/* عدستي — professional visual transitions v2 2026-12-22 — smooth cross-page navigation
   Lightweight: transform/opacity only, no extra blur (mobile perf).
   Page enter, scroll reveal, button press + ripple, sliding bottom-nav
   indicator, card lift/shine. Respects prefers-reduced-motion. */
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = [
    'html{scroll-behavior:smooth;background:#050a18;color-scheme:dark}',
    /* cross-page View Transitions (Chrome/Android): old page fades/slides out, new in; bottom nav stays put */
    '@view-transition{navigation:auto}',
    '::view-transition-old(root){animation:adasti-vt-out .26s cubic-bezier(.4,0,1,1) both}',
    '::view-transition-new(root){animation:adasti-vt-in .38s cubic-bezier(.22,1,.36,1) both}',
    '@keyframes adasti-vt-out{to{opacity:0;transform:translateY(-10px) scale(.995)}}',
    '@keyframes adasti-vt-in{from{opacity:0;transform:translateY(14px) scale(.995)}}',
    '.bottom-nav{view-transition-name:adasti-bottom-nav;z-index:90}',
    '::view-transition-old(adasti-bottom-nav),::view-transition-new(adasti-bottom-nav){animation:none;mix-blend-mode:normal}',
    /* fallback veil: matching royal-blue bg (no white flash) + gold progress line */
    '#adasti-veil{position:fixed;inset:0;z-index:85;pointer-events:none;opacity:0;transition:opacity .24s ease;background:radial-gradient(120% 90% at 50% 0%,#0d2a5e 0%,#050a18 55%)}',
    '#adasti-veil.show{opacity:1}',
    '#adasti-veil::before{content:"";position:absolute;top:0;inset-inline-start:0;height:3px;width:100%;transform-origin:right;transform:scaleX(0);background:linear-gradient(90deg,transparent,#e8c98a,#d9b877);box-shadow:0 0 12px rgba(232,201,138,.8)}',
    '#adasti-veil.show::before{animation:adasti-load .9s cubic-bezier(.22,1,.36,1) forwards}',
    '@keyframes adasti-load{0%{transform:scaleX(0)}55%{transform:scaleX(.72)}100%{transform:scaleX(.92)}}',
    'html.adasti-arriving body{opacity:0}',
    'html.adasti-arrived body{opacity:1;transition:opacity .34s ease}',
    '@keyframes adasti-page-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}',
    '.adasti-enter{animation:adasti-page-in .5s cubic-bezier(.22,1,.36,1) both}',
    '.adasti-screen-in{animation:adasti-page-in .42s cubic-bezier(.22,1,.36,1) both}',
    /* scroll reveal */
    '.adasti-reveal{opacity:0;transform:translateY(18px) scale(.985);transition:opacity .55s ease,transform .55s cubic-bezier(.22,1,.36,1)}',
    '.adasti-reveal.adasti-in{opacity:1;transform:none}',
    /* buttons: press feedback + glow */
    'button,.btn,.gold-btn,.ghost-btn,.chip-btn,.cat,.follow-btn,.menu-btn,.search-btn,.drawer nav a,.bottom-nav a,.bottom-nav button{-webkit-tap-highlight-color:transparent;transition:transform .16s ease,box-shadow .25s ease,background-color .25s ease,color .25s ease}',
    'button:active,.btn:active,.gold-btn:active,.ghost-btn:active,.chip-btn:active,.cat:active,.follow-btn:active,.menu-btn:active,.search-btn:active{transform:scale(.96)}',
    '.btn:active,.gold-btn:active{box-shadow:0 0 0 3px rgba(236,217,168,.35),0 6px 18px rgba(217,184,119,.35)!important}',
    '.bottom-nav a:active,.bottom-nav button:active{transform:scale(.93)}',
    '.bottom-nav a .ic,.bottom-nav button .ic{transition:transform .25s cubic-bezier(.34,1.56,.64,1)}',
    '.bottom-nav a:active .ic,.bottom-nav button:active .ic{transform:translateY(-2px) scale(1.15)}',
    /* ripple */
    '.adasti-ripple-host{position:relative;overflow:hidden}',
    '.adasti-ripple{position:absolute;border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(236,217,168,.55) 0%,rgba(236,217,168,0) 70%);transform:scale(0);animation:adasti-ripple .55s ease-out forwards}',
    '@keyframes adasti-ripple{to{transform:scale(1);opacity:0}}',
    /* cards: lift + shine */
    '.card,.feat-card,.sec-card,.path-card,.folder-card,.type-card,.home-card,.soon-card,.post{transition:transform .3s cubic-bezier(.22,1,.36,1),box-shadow .3s ease,opacity .55s ease}',
    '.feat-card,.sec-card,.home-card{overflow:hidden}',
    '.feat-card::after,.sec-card::after{content:"";position:absolute;top:0;bottom:0;width:55%;inset-inline-start:-70%;z-index:3;pointer-events:none;background:linear-gradient(105deg,transparent,rgba(255,255,255,.22),transparent);transform:skewX(-18deg);transition:inset-inline-start .65s ease}',
    '.feat-card:active::after,.sec-card:active::after{inset-inline-start:120%}',
    '@media (hover:hover){',
    ' .card:hover,.feat-card:hover,.sec-card:hover,.path-card:hover,.folder-card:hover,.type-card:hover,.home-card:hover{transform:translateY(-4px);box-shadow:0 16px 34px rgba(0,0,0,.5),0 0 0 1px rgba(236,217,168,.45),0 0 22px rgba(217,184,119,.22)!important}',
    ' .feat-card:hover::after,.sec-card:hover::after{inset-inline-start:120%}',
    ' .btn:hover,.gold-btn:hover{transform:translateY(-2px)}',
    '}',
    '.sec-card:active,.feat-card:active,.home-card:active,.path-card:active,.folder-card:active{transform:scale(.98)}',
    /* sliding bottom-nav indicator */
    '.bottom-nav .adasti-nav-ind{position:absolute;top:6px;bottom:calc(6px + env(safe-area-inset-bottom));left:0;width:0;border-radius:14px;background:linear-gradient(145deg,#f0e0b8,#d9b877 45%,#c9a45c 75%,#a87c2a);box-shadow:0 4px 14px rgba(217,184,119,.45),inset 0 1px 0 rgba(255,255,255,.7);transition:transform .38s cubic-bezier(.22,1,.36,1),width .38s cubic-bezier(.22,1,.36,1),opacity .25s ease;z-index:0;pointer-events:none;opacity:0}',
    '.bottom-nav.adasti-nav-ready>a,.bottom-nav.adasti-nav-ready>button{position:relative;z-index:1}',
    '.bottom-nav.adasti-nav-ready>a.active,.bottom-nav.adasti-nav-ready>button.active,.bottom-nav.adasti-nav-ready>a.on{background:transparent!important;box-shadow:none!important;color:#111722!important}',
    '.bottom-nav.adasti-nav-ready>a.active small,.bottom-nav.adasti-nav-ready>a.on small{color:#111722!important}',
    /* drawer / dialog softness where present */
    '.drawer{transition:transform .38s cubic-bezier(.22,1,.36,1)!important}',
    '@media (prefers-reduced-motion: reduce){',
    ' html{scroll-behavior:auto}',
    ' .adasti-enter,.adasti-screen-in,.adasti-ripple{animation:none!important}',
    ' ::view-transition-old(root),::view-transition-new(root){animation:none!important}',
    ' #adasti-veil,#adasti-veil::before{transition:none!important;animation:none!important}',
    ' html.adasti-arriving body{opacity:1}',
    ' .adasti-reveal{opacity:1;transform:none;transition:none}',
    ' button,.btn,.gold-btn,.ghost-btn,.chip-btn,.cat,.follow-btn,.menu-btn,.search-btn,.drawer nav a,.bottom-nav a,.bottom-nav button,.card,.feat-card,.sec-card,.path-card,.folder-card,.type-card,.home-card,.soon-card,.post,.bottom-nav .adasti-nav-ind,.drawer{transition:none!important}',
    ' button:active,.btn:active,.gold-btn:active,.ghost-btn:active,.chip-btn:active,.bottom-nav a:active,.bottom-nav button:active,.sec-card:active,.feat-card:active,.home-card:active,.path-card:active,.folder-card:active{transform:none}',
    '}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'adasti-transitions';
  style.textContent = css;
  document.head.appendChild(style);

  /* ---- smooth cross-page navigation ---- */
  var crossDocVT = !reduced && ('startViewTransition' in document);
  var arriving = false;
  try {
    arriving = sessionStorage.getItem('adasti-nav') === '1';
    if (arriving) sessionStorage.removeItem('adasti-nav');
  } catch (e) {}
  if (arriving && !reduced && !crossDocVT) document.documentElement.classList.add('adasti-arriving');

  function veil(show) {
    var v = document.getElementById('adasti-veil');
    if (!v) {
      v = document.createElement('div');
      v.id = 'adasti-veil';
      v.setAttribute('aria-hidden', 'true');
      document.body.appendChild(v);
    }
    if (show) { void v.offsetWidth; v.classList.add('show'); }
    else v.classList.remove('show');
    return v;
  }
  function internalLink(a) {
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return null;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(href)) return null;
    var url;
    try { url = new URL(a.href, location.href); } catch (e) { return null; }
    if (url.origin !== location.origin) return null;
    if (url.pathname === location.pathname && url.search === location.search) return null; /* same page / hash */
    return url;
  }
  var prefetched = {};
  function prefetch(url) {
    var key = url.pathname + url.search;
    if (prefetched[key]) return;
    prefetched[key] = 1;
    var l = document.createElement('link');
    l.rel = 'prefetch';
    l.href = url.href;
    l.as = 'document';
    document.head.appendChild(l);
  }
  /* speculation rules: browser prefetches internal pages on hover/touch intent */
  try {
    var sr = document.createElement('script');
    sr.type = 'speculationrules';
    sr.textContent = JSON.stringify({ prefetch: [{ where: { href_matches: '/*.html' }, eagerness: 'moderate' }] });
    document.head.appendChild(sr);
  } catch (e) {}

  document.addEventListener('pointerover', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    var u = internalLink(a); if (u) prefetch(u);
  }, { passive: true });
  document.addEventListener('touchstart', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    var u = internalLink(a); if (u) prefetch(u);
  }, { passive: true });
  document.addEventListener('focusin', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    var u = internalLink(a); if (u) prefetch(u);
  });

  if (!reduced && !crossDocVT) {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      var url = internalLink(a);
      if (!url) return;
      e.preventDefault();
      try { sessionStorage.setItem('adasti-nav', '1'); } catch (err) {}
      veil(true);
      setTimeout(function () { location.href = url.href; }, 230);
    });
  }
  /* bfcache restore: never come back covered */
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) {
      document.documentElement.classList.remove('adasti-arriving');
      var v = document.getElementById('adasti-veil');
      if (v) v.classList.remove('show');
    }
  });

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    if (arriving && !reduced && !crossDocVT) {
      veil(true);
      requestAnimationFrame(function () {
        document.documentElement.classList.add('adasti-arrived');
        document.documentElement.classList.remove('adasti-arriving');
        veil(false);
      });
      setTimeout(function () { /* safety: never stay hidden */
        document.documentElement.classList.remove('adasti-arriving');
        veil(false);
      }, 900);
    }
    /* idle-prefetch bottom-nav destinations so taps feel instant */
    var idle = window.requestIdleCallback || function (fn) { setTimeout(fn, 1200); };
    idle(function () {
      document.querySelectorAll('.bottom-nav a[href]').forEach(function (a) {
        var u = internalLink(a); if (u) prefetch(u);
      });
    });
    /* ---- page enter ---- */
    var main = document.querySelector('main') || document.querySelector('body > section') || document.body;
    if (!reduced && main && main !== document.body) main.classList.add('adasti-enter');

    /* ---- scroll reveal (staggered lightly) ---- */
    var revealSel = '.card,.feat-card,.sec-card,.path-card,.folder-card,.type-card,.home-card,.soon-card,.post,.composer,.authbar,.note';
    var items = Array.prototype.slice.call(document.querySelectorAll(revealSel));
    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('adasti-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('adasti-in');
            io.unobserve(en.target);
            setTimeout(function(){ en.target.style.transitionDelay=''; }, 700);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
      items.forEach(function (el, i) {
        el.classList.add('adasti-reveal');
        el.style.transitionDelay = (Math.min(i % 4, 3) * 45) + 'ms';
        io.observe(el);
      });
      /* safety: never leave anything hidden */
      setTimeout(function () {
        items.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('adasti-in');
        });
      }, 1600);
      /* community posts arrive later: reveal them too */
      if ('MutationObserver' in window) {
        var mo = new MutationObserver(function (muts) {
          muts.forEach(function (m) {
            Array.prototype.forEach.call(m.addedNodes, function (n) {
              if (n.nodeType !== 1) return;
              var found = [];
              if (n.matches && n.matches('.post')) found.push(n);
              if (n.querySelectorAll) found = found.concat(Array.prototype.slice.call(n.querySelectorAll('.post')));
              found.forEach(function (el) {
                if (!el.classList.contains('adasti-reveal')) { el.classList.add('adasti-reveal'); io.observe(el); }
              });
            });
          });
        });
        mo.observe(document.body, { childList: true, subtree: true });
      }
    }

    /* ---- ripple on press ---- */
    if (!reduced) {
      document.addEventListener('pointerdown', function (e) {
        var host = e.target.closest && e.target.closest('button,.btn,.gold-btn,.ghost-btn,.chip-btn,.cat,.follow-btn,.menu-btn,.search-btn,.drawer nav a,.bottom-nav a');
        if (!host || host.disabled) return;
        host.classList.add('adasti-ripple-host');
        var r = host.getBoundingClientRect();
        var d = Math.max(r.width, r.height) * 2;
        var s = document.createElement('span');
        s.className = 'adasti-ripple';
        s.style.width = s.style.height = d + 'px';
        s.style.left = (e.clientX - r.left - d / 2) + 'px';
        s.style.top = (e.clientY - r.top - d / 2) + 'px';
        host.appendChild(s);
        setTimeout(function () { s.remove(); }, 600);
      }, { passive: true });
    }

    /* ---- sliding bottom-nav indicator + screen transition ---- */
    var nav = document.querySelector('.bottom-nav');
    if (nav) {
      var ind = document.createElement('span');
      ind.className = 'adasti-nav-ind';
      ind.setAttribute('aria-hidden', 'true');
      nav.insertBefore(ind, nav.firstChild);
      var navItems = function () {
        return Array.prototype.slice.call(nav.querySelectorAll(':scope > a, :scope > button'));
      };
      var moveTo = function (el, instant) {
        if (!el) { ind.style.opacity = '0'; return; }
        var nr = nav.getBoundingClientRect(), r = el.getBoundingClientRect();
        if (instant) ind.style.transition = 'none';
        ind.style.width = r.width + 'px';
        ind.style.transform = 'translateX(' + (r.left - nr.left) + 'px)';
        ind.style.opacity = '1';
        if (instant) requestAnimationFrame(function () { ind.style.transition = ''; });
      };
      var current = function () {
        return nav.querySelector(':scope > a.active, :scope > button.active, :scope > a.on');
      };
      nav.classList.add('adasti-nav-ready');
      moveTo(current(), true);
      window.addEventListener('resize', function () { moveTo(current(), true); });
      window.addEventListener('orientationchange', function () {
        setTimeout(function () { moveTo(current(), true); }, 250);
      });
      navItems().forEach(function (el) {
        el.addEventListener('click', function () { moveTo(el, false); });
      });
      /* index screen router toggles .active — follow it */
      if ('MutationObserver' in window) {
        new MutationObserver(function () { moveTo(current(), false); })
          .observe(nav, { attributes: true, attributeFilter: ['class'], subtree: true });
      }
      /* animate content when switching screens inside index */
      if (!reduced && main && main !== document.body) {
        nav.addEventListener('click', function (e) {
          var b = e.target.closest && e.target.closest('button[data-screen]');
          if (!b) return;
          main.classList.remove('adasti-screen-in');
          void main.offsetWidth; /* restart animation */
          main.classList.add('adasti-screen-in');
        });
      }
    }
  });
})();
