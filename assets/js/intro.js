/* Hero intro: SVG mask mark reveal + falling coral dot into bowl 2 + word reveal */
(function () {
  'use strict';

  if (typeof window.gsap === 'undefined' || !document.documentElement.classList.contains('motion-ready')) {
    window.__locwebIntroDone = true;
    return;
  }

  var gsap = window.gsap;
  var svg = document.getElementById('hero-icon-svg');
  var defs = document.getElementById('hero-icon-defs');
  var mark = document.getElementById('logo-mark');
  var dot = document.getElementById('logo-dot');
  var ripple = document.getElementById('hero-ripple-ring');
  var heroTitleWords = document.querySelectorAll('.hero-title .word-inner');
  var heroTitle = document.querySelector('.hero-title');
  var heroTagline = document.querySelector('.hero-tagline');
  var heroSub = document.querySelector('.hero-sub');
  var heroBn = document.querySelector('.hero-bn');
  var deviceWrap = document.getElementById('hero-device-wrap');
  var miniParts = document.querySelectorAll('[data-mini-part]');

  if (!svg || !defs || !mark || !dot) {
    window.__locwebIntroDone = true;
    return;
  }

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var maskEl = null;

  function createMask() {
    removeMask();
    maskEl = document.createElementNS(SVG_NS, 'mask');
    maskEl.setAttribute('id', 'hero-mark-mask');
    maskEl.setAttribute('maskUnits', 'userSpaceOnUse');
    maskEl.setAttribute('x', '0');
    maskEl.setAttribute('y', '0');
    maskEl.setAttribute('width', '320');
    maskEl.setAttribute('height', '320');

    var pA = document.createElementNS(SVG_NS, 'path');
    pA.setAttribute('d', 'M80 56 V200 A40 40 0 0 0 160 200 V120');
    pA.setAttribute('fill', 'none');
    pA.setAttribute('stroke', '#FFFFFF');
    pA.setAttribute('stroke-width', '44');
    pA.setAttribute('stroke-linecap', 'butt');
    pA.setAttribute('pathLength', '1');
    pA.setAttribute('stroke-dasharray', '1');
    pA.setAttribute('stroke-dashoffset', '1');

    var pB = document.createElementNS(SVG_NS, 'path');
    pB.setAttribute('d', 'M240 120 V200 A40 40 0 0 1 160 200');
    pB.setAttribute('fill', 'none');
    pB.setAttribute('stroke', '#FFFFFF');
    pB.setAttribute('stroke-width', '44');
    pB.setAttribute('stroke-linecap', 'butt');
    pB.setAttribute('pathLength', '1');
    pB.setAttribute('stroke-dasharray', '1');
    pB.setAttribute('stroke-dashoffset', '1');

    maskEl.appendChild(pA);
    maskEl.appendChild(pB);
    defs.appendChild(maskEl);
    mark.setAttribute('mask', 'url(#hero-mark-mask)');
    return { pathA: pA, pathB: pB };
  }

  function removeMask() {
    mark.removeAttribute('mask');
    var existing = document.getElementById('hero-mark-mask');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    maskEl = null;
  }

  function finishClean() {
    removeMask();
    if (dot.dataset.journeyActive === '1') {
      gsap.set(dot, { clearProps: 'transform,transformBox,transformOrigin' });
      dot.style.opacity = '0';
    } else {
      gsap.set(dot, { clearProps: 'transform,opacity,transformBox,transformOrigin' });
    }
    if (ripple) gsap.set(ripple, { opacity: 0, clearProps: 'transform' });
    window.__locwebIntroDone = true;
  }

  var mm = gsap.matchMedia();

  // DESKTOP (>= 900px, motion allowed) — total <= 2.2s
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', function () {
    var paths = createMask();
    gsap.set(dot, {
      y: -320,
      opacity: 0,
      transformBox: 'fill-box',
      transformOrigin: '50% 100%',
      scaleX: 1,
      scaleY: 1,
    });
    if (ripple) {
      gsap.set(ripple, {
        opacity: 0,
        scale: 1,
        transformBox: 'fill-box',
        transformOrigin: '50% 50%',
      });
    }

    var tl = gsap.timeline({
      onComplete: finishClean,
    });

    tl.to(paths.pathA, { attr: { 'stroke-dashoffset': 0 }, duration: 0.7, ease: 'power2.inOut' }, 0.1)
      .to(paths.pathB, { attr: { 'stroke-dashoffset': 0 }, duration: 0.7, ease: 'power2.inOut' }, 0.45)
      .to(
        heroTitleWords,
        { y: '0%', duration: 0.8, stagger: 0.06, ease: 'expo.out' },
        0.45
      )
      .to(dot, { opacity: 1, duration: 0.1, ease: 'none' }, 0.85)
      .to(dot, { y: 8, duration: 0.43, ease: 'power3.in' }, 0.95)
      .to(dot, { scaleX: 1.2, scaleY: 0.8, duration: 0.08, ease: 'power2.out' }, 1.38)
      .to(
        dot,
        { y: 0, scaleX: 1, scaleY: 1, duration: 0.54, ease: 'elastic.out(1, 0.45)' },
        1.46
      );

    if (ripple) {
      tl.fromTo(
        ripple,
        { scale: 1, opacity: 0.5 },
        { scale: 2.1, opacity: 0, duration: 0.72, ease: 'power2.out' },
        1.38
      );
    }

    if (deviceWrap) {
      tl.to(deviceWrap, { y: 0, opacity: 1, duration: 0.8, ease: 'expo.out' }, 0.7);
    }
    if (miniParts.length) {
      tl.from(
        miniParts,
        { y: 12, opacity: 0, duration: 0.45, stagger: 0.05, ease: 'power3.out' },
        0.85
      );
    }
    if (heroTagline) {
      tl.to(heroTagline, { y: 0, opacity: 1, duration: 0.4, ease: 'power3.out' }, 0.95);
    }
    if (heroSub) {
      tl.to(heroSub, { y: 0, opacity: 1, duration: 0.4, ease: 'power3.out' }, 1.0);
    }
    if (heroBn) {
      tl.to(heroBn, { y: 0, opacity: 1, duration: 0.4, ease: 'power3.out' }, 1.06);
    }

    return function () {
      tl.kill();
      finishClean();
    };
  });

  // PHONE (< 900px, motion allowed) — shorter <= 1.4s, no ripple, no word/inner stagger
  mm.add('(max-width: 899px) and (prefers-reduced-motion: no-preference)', function () {
    var paths = createMask();
    gsap.set(dot, {
      y: -240,
      opacity: 0,
      transformBox: 'fill-box',
      transformOrigin: '50% 100%',
      scaleX: 1,
      scaleY: 1,
    });
    gsap.set(heroTitleWords, { y: '0%' });
    if (heroTitle) gsap.set(heroTitle, { y: 16, opacity: 0 });

    var tl = gsap.timeline({
      onComplete: finishClean,
    });

    tl.to(paths.pathA, { attr: { 'stroke-dashoffset': 0 }, duration: 0.5, ease: 'power2.inOut' }, 0.1)
      .to(paths.pathB, { attr: { 'stroke-dashoffset': 0 }, duration: 0.4, ease: 'power2.inOut' }, 0.4)
      .to(dot, { opacity: 1, duration: 0.08 }, 0.56)
      .to(dot, { y: 6, duration: 0.35, ease: 'power3.in' }, 0.6)
      .to(dot, { scaleX: 1.15, scaleY: 0.85, duration: 0.07, ease: 'power2.out' }, 0.95)
      .to(
        dot,
        { y: 0, scaleX: 1, scaleY: 1, duration: 0.32, ease: 'elastic.out(1, 0.5)' },
        1.02
      );

    if (heroTitle) {
      tl.to(heroTitle, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, 0.3);
    }
    if (heroTagline) {
      tl.to(heroTagline, { y: 0, opacity: 1, duration: 0.4, ease: 'power3.out' }, 0.42);
    }
    if (heroSub) {
      tl.to(heroSub, { y: 0, opacity: 1, duration: 0.4, ease: 'power3.out' }, 0.5);
    }
    if (heroBn) {
      tl.to(heroBn, { y: 0, opacity: 1, duration: 0.4, ease: 'power3.out' }, 0.56);
    }
    if (deviceWrap) {
      tl.to(deviceWrap, { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' }, 0.62);
    }

    return function () {
      tl.kill();
      if (heroTitle) gsap.set(heroTitle, { clearProps: 'transform,opacity' });
      finishClean();
    };
  });

  // REDUCED MOTION
  mm.add('(prefers-reduced-motion: reduce)', function () {
    finishClean();
  });
})();
