/* سلاسة ١٢٠ فريم — عدستي + أكلتي 2026-12-23
   Transform/opacity only. No per-card backdrop blur, no fixed background,
   no box-shadow animation. View Transitions slide by nav direction,
   sliding bottom-nav indicator, prefetch on touch intent + idle,
   lazy/async images, content-visibility for off-screen sections.
   Frame rate is capped by the phone screen (60/90/120Hz) — this keeps
   every frame cheap enough to hit that cap. Respects reduced-motion. */
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isAklaty = /aklaty/.test(location.hostname) || !!document.querySelector('link[href*="theme.css"]') && /أكلتي/.test(document.title);
  var root = document.documentElement;
  root.classList.add(isAklaty ? 'smooth-aklaty' : 'smooth-adasti');

  /* direction of travel, set by previous page click */
  var dir = null;
  try { dir = sessionStorage.getItem('smooth-dir'); sessionStorage.removeItem('smooth-dir'); } catch (e) {}
  if (dir === 'fwd' || dir === 'back') root.classList.add('smooth-dir-' + dir);

  var css = [
    'html{scroll-behavior:auto!important;overscroll-behavior-y:contain;-webkit-text-size-adjust:100%}',
    'body{overscroll-behavior-y:contain;touch-action:manipulation;background-attachment:scroll!important}',
    '*{-webkit-tap-highlight-color:transparent}',
    'section,footer{scroll-margin-top:92px}',
    /* kill the two biggest scroll-jank sources: per-card blur + heavy shadows */
    '.card,.feat-card,.sec-card,.path-card,.folder-card,.type-card,.home-card,.soon-card,.post,.recipe,.feat,.stat,.step3,.intro,.community,.faq details,.meal,.dish-chip,.filters,.origin,.hero,.publish,.authbar,.composer,.note,.sim,.tool-card,.searchbar,.price-card,.quiz-result,.g-item,.quiz-q{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
    '.smooth-aklaty .card,.smooth-aklaty .recipe,.smooth-aklaty .feat,.smooth-aklaty .stat,.smooth-aklaty .step3,.smooth-aklaty .intro,.smooth-aklaty .faq details,.smooth-aklaty .publish{background:linear-gradient(150deg,rgba(52,34,19,.96),rgba(30,19,11,.98))!important;box-shadow:inset 0 1px 0 rgba(255,246,234,.12),0 6px 18px rgba(0,0,0,.38)!important}',
    '.smooth-aklaty header{background:linear-gradient(150deg,rgba(46,29,16,.97),rgba(30,19,11,.97))!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:0 8px 22px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,246,234,.14)!important;transform:translateZ(0)}',
    '.smooth-aklaty nav.bottom{background:linear-gradient(150deg,rgba(52,33,18,.98),rgba(28,18,10,.98))!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:0 12px 30px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,246,234,.18)!important}',
    '.smooth-adasti .bottom-nav{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background:linear-gradient(105deg,rgba(5,16,40,.99),rgba(10,30,70,.99),rgba(5,16,40,.99))!important;transform:translateZ(0)}',
    '.smooth-adasti .topnav{transform:translateZ(0)}',
    /* off-screen work deferred */
    'main>section,.faq,.community{content-visibility:auto;contain-intrinsic-size:auto 700px}',
    '.recipe,.post{content-visibility:auto;contain-intrinsic-size:auto 340px}',
    '.feat-row,.stories,#country,.filters{overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none}',
    'img{content-visibility:auto}',
    /* cross-page View Transitions: directional slide + fade, bars stay put */
    '@view-transition{navigation:auto}',
    '::view-transition-old(root){animation:smooth-vt-out .22s cubic-bezier(.4,0,1,1) both}',
    '::view-transition-new(root){animation:smooth-vt-in .34s cubic-bezier(.22,1,.36,1) both}',
    '@keyframes smooth-vt-out{to{opacity:0;transform:translateY(-8px)}}',
    '@keyframes smooth-vt-in{from{opacity:0;transform:translateY(16px)}}',
    /* RTL: forward (later nav item) enters from the left, back from the right */
    'html.smooth-dir-fwd::view-transition-old(root){animation:smooth-vt-out-f .24s cubic-bezier(.4,0,1,1) both}',
    'html.smooth-dir-fwd::view-transition-new(root){animation:smooth-vt-in-f .36s cubic-bezier(.22,1,.36,1) both}',
    'html.smooth-dir-back::view-transition-old(root){animation:smooth-vt-out-b .24s cubic-bezier(.4,0,1,1) both}',
    'html.smooth-dir-back::view-transition-new(root){animation:smooth-vt-in-b .36s cubic-bezier(.22,1,.36,1) both}',
    '@keyframes smooth-vt-out-f{to{opacity:0;transform:translateX(34px)}}',
    '@keyframes smooth-vt-in-f{from{opacity:0;transform:translateX(-34px)}}',
    '@keyframes smooth-vt-out-b{to{opacity:0;transform:translateX(-34px)}}',
    '@keyframes smooth-vt-in-b{from{opacity:0;transform:translateX(34px)}}',
    '.bottom-nav,.bottom{view-transition-name:smooth-bottom-nav}',
    'header,.topnav{view-transition-name:smooth-top-bar}',
    '::view-transition-old(smooth-bottom-nav),::view-transition-new(smooth-bottom-nav),::view-transition-old(smooth-top-bar),::view-transition-new(smooth-top-bar){animation:none;mix-blend-mode:normal}',
    /* page enter + in-page screen switch */
    '@keyframes smooth-page-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}',
    '.smooth-enter{animation:smooth-page-in .38s cubic-bezier(.22,1,.36,1) both}',
    '.smooth-leaving main{opacity:0;transform:translateY(-8px);transition:opacity .18s ease,transform .18s ease}',
    /* scroll reveal: transform/opacity only, short */
    '.smooth-reveal{opacity:0;transform:translateY(16px);transition:opacity .38s ease,transform .38s cubic-bezier(.22,1,.36,1)}',
    '.smooth-reveal.smooth-in{opacity:1;transform:none}',
    /* press feedback: transform only, no shadow animation */
    'button,.btn,.gold-btn,.ghost-btn,.chip,.chip-btn,.cat,.follow-btn,.menu-btn,.search-btn,.bell,.bottom-nav a,.bottom-nav button,.bottom a,.recipe,.dish-chip,.origin button,#country button{transition:transform .14s cubic-bezier(.22,1,.36,1),opacity .14s ease!important}',
    'button:active,.btn:active,.gold-btn:active,.chip:active,.chip-btn:active,.cat:active,.bell:active{transform:scale(.96)}',
    '.bottom-nav a:active,.bottom-nav button:active,.bottom a:active{transform:scale(.92)}',
    '.bottom-nav a .ic,.bottom-nav button .ic,.bottom a .e{display:inline-block;transition:transform .22s cubic-bezier(.34,1.56,.64,1)}',
    '.bottom-nav a:active .ic,.bottom-nav button:active .ic,.bottom a:active .e{transform:translateY(-3px) scale(1.18)}',
    '.recipe:active{transform:scale(.975)}',
    '.recipe img{transition:transform .5s cubic-bezier(.22,1,.36,1)!important}',
    /* card shine via transform, not inset (layout) */
    '.feat-card::after,.sec-card::after{inset-inline-start:0!important;transform:translateX(160%) skewX(-18deg);transition:transform .55s ease!important}',
    '.feat-card:active::after,.sec-card:active::after{transform:translateX(-160%) skewX(-18deg)}',
    '@media (hover:hover){.feat-card:hover::after,.sec-card:hover::after{transform:translateX(-160%) skewX(-18deg)}',
    ' .card:hover,.feat-card:hover,.sec-card:hover,.path-card:hover,.folder-card:hover,.type-card:hover,.home-card:hover,.recipe:hover{transform:translateY(-3px)}}',
    /* sliding bottom-nav indicator: transform only (translateX + scaleX) */
    '.smooth-nav-ind{position:absolute;top:6px;bottom:calc(6px + env(safe-area-inset-bottom,0px));left:0;width:100px;border-radius:14px;pointer-events:none;z-index:0;opacity:0;transform-origin:0 50%;transition:transform .34s cubic-bezier(.22,1,.36,1),opacity .2s ease;will-change:transform}',
    '.smooth-adasti .smooth-nav-ind{background:linear-gradient(145deg,#f0e0b8,#d9b877 45%,#c9a45c 75%,#a87c2a);box-shadow:0 4px 14px rgba(217,184,119,.4),inset 0 1px 0 rgba(255,255,255,.7)}',
    '.smooth-aklaty .smooth-nav-ind{top:8px;bottom:8px;border-radius:20px;background:linear-gradient(140deg,#ff7a1a,#ffc24d);box-shadow:0 4px 14px rgba(255,122,26,.4),inset 0 1px 0 rgba(255,255,255,.55)}',
    '.smooth-nav-ready>a,.smooth-nav-ready>button{position:relative;z-index:1}',
    '.smooth-adasti .smooth-nav-ready>a.active,.smooth-adasti .smooth-nav-ready>button.active,.smooth-adasti .smooth-nav-ready>a.on{background:transparent!important;box-shadow:none!important;color:#111722!important}',
    '.smooth-adasti .smooth-nav-ready>a.active small,.smooth-adasti .smooth-nav-ready>a.on small{color:#111722!important}',
    '.smooth-aklaty .smooth-nav-ready>a.on{background:transparent!important;box-shadow:none!important;color:#2a1602!important}',
    /* ripple */
    '.smooth-ripple-host{position:relative;overflow:hidden}',
    '.smooth-ripple{position:absolute;border-radius:50%;pointer-events:none;transform:scale(0);animation:smooth-ripple .45s ease-out forwards}',
    '.smooth-adasti .smooth-ripple{background:radial-gradient(circle,rgba(236,217,168,.5) 0%,rgba(236,217,168,0) 70%)}',
    '.smooth-aklaty .smooth-ripple{background:radial-gradient(circle,rgba(255,194,77,.5) 0%,rgba(255,194,77,0) 70%)}',
    '@keyframes smooth-ripple{to{transform:scale(1);opacity:0}}',
    /* modal sheet: transform only */
    '.modal .sheet{transition:transform .34s cubic-bezier(.22,1,.36,1),opacity .25s ease}',
    '@media (prefers-reduced-motion: reduce){',
    ' .smooth-enter,.smooth-ripple{animation:none!important}',
    ' ::view-transition-old(root),::view-transition-new(root){animation:none!important}',
    ' .smooth-reveal{opacity:1;transform:none;transition:none}',
    ' button,.btn,.chip,.bottom-nav a,.bottom a,.recipe,.smooth-nav-ind{transition:none!important}',
    ' button:active,.btn:active,.bottom-nav a:active,.bottom a:active,.recipe:active{transform:none}',
    '}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'smooth-120';
  style.textContent = css;
  (document.head || root).appendChild(style);

  var crossDocVT = !reduced && ('startViewTransition' in document);

  function internalLink(a) {
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return null;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(href)) return null;
    var url;
    try { url = new URL(a.href, location.href); } catch (e) { return null; }
    if (url.origin !== location.origin) return null;
    if (url.pathname === location.pathname && url.search === location.search) return null;
    return url;
  }
  var prefetched = {};
  function prefetch(url) {
    var key = url.pathname + url.search;
    if (prefetched[key]) return;
    prefetched[key] = 1;
    var l = document.createElement('link');
    l.rel = 'prefetch'; l.href = url.href; l.as = 'document';
    document.head.appendChild(l);
  }
  try {
    var sr = document.createElement('script');
    sr.type = 'speculationrules';
    sr.textContent = JSON.stringify({ prefetch: [{ where: { href_matches: '/*.html' }, eagerness: 'moderate' }] });
    document.head.appendChild(sr);
  } catch (e) {}

  function navEl() { return document.querySelector('.bottom-nav') || document.querySelector('.bottom'); }
  function navItems(nav) { return Array.prototype.slice.call(nav.querySelectorAll(':scope > a, :scope > button')); }
  function navIndexFor(url) {
    var nav = navEl(); if (!nav) return -1;
    var items = navItems(nav);
    for (var i = 0; i < items.length; i++) {
      var h = items[i].getAttribute('href');
      if (!h) continue;
      try { if (new URL(h, location.href).pathname === url.pathname) return i; } catch (e) {}
    }
    return -1;
  }
  function currentNavIndex() {
    var nav = navEl(); if (!nav) return -1;
    var items = navItems(nav);
    for (var i = 0; i < items.length; i++) {
      if (items[i].classList.contains('active') || items[i].classList.contains('on')) return i;
    }
    return -1;
  }

  /* prefetch at first touch intent, before the click lands */
  ['pointerdown', 'touchstart', 'pointerover', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      var u = internalLink(a); if (u) prefetch(u);
    }, { passive: true });
  });

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    /* in-page anchor: smooth scroll ourselves (global smooth is off for scroll perf) */
    var href = a.getAttribute('href');
    if (href && href.charAt(0) === '#' && href.length > 1) {
      var t = document.getElementById(href.slice(1));
      if (t) { e.preventDefault(); t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); }
      return;
    }
    var url = internalLink(a);
    if (!url) return;
    var from = currentNavIndex(), to = navIndexFor(url);
    var d = (from > -1 && to > -1 && to !== from) ? (to > from ? 'fwd' : 'back') : null;
    if (d) {
      root.classList.remove('smooth-dir-fwd', 'smooth-dir-back');
      root.classList.add('smooth-dir-' + d);
      try { sessionStorage.setItem('smooth-dir', d); } catch (err) {}
    }
    if (!reduced && !crossDocVT) {
      e.preventDefault();
      root.classList.add('smooth-leaving');
      setTimeout(function () { location.href = url.href; }, 180);
    }
  });

  window.addEventListener('pageshow', function (e) {
    if (e.persisted) root.classList.remove('smooth-leaving');
  });

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    var main = document.querySelector('main') || document.body;
    if (!reduced && !crossDocVT && main && main !== document.body) main.classList.add('smooth-enter');

    /* images: hero eager/high, everything else lazy + async decode */
    var seenImg = 0;
    function tuneImg(img) {
      if (img.dataset.smoothTuned) return;
      img.dataset.smoothTuned = '1';
      img.decoding = 'async';
      if (seenImg === 0 && img.closest('.hero,.boda-hero')) {
        img.loading = 'eager'; try { img.fetchPriority = 'high'; } catch (e) {}
      } else if (!img.getAttribute('loading')) img.loading = 'lazy';
      seenImg++;
    }
    document.querySelectorAll('img').forEach(tuneImg);

    /* idle-prefetch bottom-nav destinations */
    var idle = window.requestIdleCallback || function (fn) { setTimeout(fn, 1000); };
    idle(function () {
      var nav = navEl(); if (!nav) return;
      navItems(nav).forEach(function (el) {
        var u = internalLink(el); if (u) prefetch(u);
      });
    });

    /* scroll reveal */
    var revealSel = '.card,.feat-card,.sec-card,.path-card,.folder-card,.type-card,.home-card,.soon-card,.post,.recipe,.feat,.step3,.intro,.composer,.authbar,.note';
    var io = null;
    function reveal(el, i) {
      if (el.classList.contains('smooth-reveal') || el.classList.contains('smooth-in')) return;
      el.classList.add('smooth-reveal');
      el.style.transitionDelay = (Math.min(i % 4, 3) * 35) + 'ms';
      io.observe(el);
    }
    if (!reduced && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('smooth-in');
            io.unobserve(en.target);
            setTimeout(function () { en.target.style.transitionDelay = ''; }, 550);
          }
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -3% 0px' });
      document.querySelectorAll(revealSel).forEach(reveal);
      setTimeout(function () {
        document.querySelectorAll('.smooth-reveal:not(.smooth-in)').forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('smooth-in');
        });
      }, 1500);
    }

    /* late content (community posts, recipe grids): reveal + tune images, rAF-batched */
    if ('MutationObserver' in window) {
      var queued = [], scheduled = false;
      var mo = new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          Array.prototype.forEach.call(m.addedNodes, function (n) {
            if (n.nodeType === 1) queued.push(n);
          });
        });
        if (scheduled || !queued.length) return;
        scheduled = true;
        requestAnimationFrame(function () {
          scheduled = false;
          var nodes = queued; queued = [];
          nodes.forEach(function (n) {
            if (n.tagName === 'IMG') tuneImg(n);
            if (n.querySelectorAll) n.querySelectorAll('img').forEach(tuneImg);
            if (io) {
              if (n.matches && n.matches(revealSel)) reveal(n, 0);
              if (n.querySelectorAll) n.querySelectorAll(revealSel).forEach(reveal);
            }
          });
        });
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }

    /* ripple */
    if (!reduced) {
      document.addEventListener('pointerdown', function (e) {
        var host = e.target.closest && e.target.closest('button,.btn,.gold-btn,.ghost-btn,.chip,.chip-btn,.cat,.follow-btn,.menu-btn,.search-btn,.bell,.bottom-nav a,.bottom a,.origin button');
        if (!host || host.disabled) return;
        host.classList.add('smooth-ripple-host');
        var r = host.getBoundingClientRect();
        var d = Math.max(r.width, r.height) * 2;
        var s = document.createElement('span');
        s.className = 'smooth-ripple';
        s.style.width = s.style.height = d + 'px';
        s.style.left = (e.clientX - r.left - d / 2) + 'px';
        s.style.top = (e.clientY - r.top - d / 2) + 'px';
        host.appendChild(s);
        setTimeout(function () { s.remove(); }, 500);
      }, { passive: true });
    }

    /* sliding bottom-nav indicator */
    var nav = navEl();
    if (nav) {
      if (getComputedStyle(nav).position === 'static') nav.style.position = 'relative';
      var ind = document.createElement('span');
      ind.className = 'smooth-nav-ind';
      ind.setAttribute('aria-hidden', 'true');
      nav.insertBefore(ind, nav.firstChild);
      var current = function () {
        return nav.querySelector(':scope > a.active, :scope > button.active, :scope > a.on, :scope > button.on');
      };
      var moveTo = function (el, instant) {
        if (!el) { ind.style.opacity = '0'; return; }
        var nr = nav.getBoundingClientRect(), r = el.getBoundingClientRect();
        if (instant) ind.style.transition = 'none';
        ind.style.transform = 'translateX(' + (r.left - nr.left) + 'px) scaleX(' + (r.width / 100) + ')';
        ind.style.opacity = '1';
        if (instant) requestAnimationFrame(function () { ind.style.transition = ''; });
      };
      nav.classList.add('smooth-nav-ready');
      moveTo(current(), true);
      var resizeT;
      window.addEventListener('resize', function () {
        clearTimeout(resizeT);
        resizeT = setTimeout(function () { moveTo(current(), true); }, 80);
      }, { passive: true });
      navItems(nav).forEach(function (el) {
        el.addEventListener('pointerdown', function () { moveTo(el, false); }, { passive: true });
      });
      if ('MutationObserver' in window) {
        new MutationObserver(function () { moveTo(current(), false); })
          .observe(nav, { attributes: true, attributeFilter: ['class'], subtree: true });
      }
      /* in-page screen switch (عدستي index router) */
      if (!reduced && main && main !== document.body) {
        nav.addEventListener('click', function (e) {
          var b = e.target.closest && e.target.closest('button[data-screen]');
          if (!b) return;
          main.classList.remove('smooth-enter');
          void main.offsetWidth;
          main.classList.add('smooth-enter');
        });
      }
    }
  });
})();
