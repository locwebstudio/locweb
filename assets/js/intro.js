/* Session-once ~1.8s page-load intro: dot drop, circle photo reveal, hero line masks, CTA fade */
(function () {
  'use strict';

  var root = document.documentElement;
  var overlay = document.getElementById('intro-overlay');
  var maskSvg = document.getElementById('intro-mask-svg');
  var maskRect = document.getElementById('intro-mask-rect');
  var maskFill = document.getElementById('intro-mask-fill');
  var holeCircle = document.getElementById('intro-hole-circle');
  var logoWrap = document.getElementById('intro-logo-wrap');
  var logoDot = document.getElementById('intro-logo-dot');

  var heroPhoto = document.querySelector('.hero-photo');
  var heroHlInners = document.querySelectorAll('.hero-hl-inner');
  var heroTagline = document.querySelector('.hero-tagline');
  var heroSub = document.querySelector('.hero-sub');
  var heroActions = document.querySelector('.hero-actions');
  var demoCard = document.querySelector('.hero-demo-card');
  var statsBar = document.querySelector('.hero-stats-bar');

  var finished = false;
  var activeTl = null;
  var dropTl = null;
  var safetyTimer = null;

  function markSeen() {
    try {
      window.sessionStorage.setItem('locweb_intro_seen', '1');
    } catch (e) {}
  }

  function removeOverlay() {
    if (overlay && overlay.parentNode) {
      overlay.parentNode.removeChild(overlay);
    }
    overlay = null;
  }

  var startScrollY = window.scrollY;
  function onScrollSkip() {
    if (Math.abs(window.scrollY - startScrollY) > 4) {
      finishClean();
    }
  }

  function detachSkipListeners() {
    window.removeEventListener('pointerdown', skipIntro, true);
    window.removeEventListener('keydown', skipIntro, true);
    window.removeEventListener('wheel', skipIntro, true);
    window.removeEventListener('touchstart', skipIntro, true);
    window.removeEventListener('scroll', onScrollSkip, true);
  }

  function finishClean() {
    if (finished) return;
    finished = true;
    markSeen();
    detachSkipListeners();
    if (safetyTimer) {
      window.clearTimeout(safetyTimer);
      safetyTimer = null;
    }
    if (dropTl) {
      dropTl.kill();
      dropTl = null;
    }
    if (activeTl) {
      activeTl.kill();
      activeTl = null;
    }
    root.classList.remove('intro-pending', 'intro-revealing');
    root.classList.add('hero-intro-done');
    removeOverlay();
    if (typeof window.gsap !== 'undefined') {
      var gsap = window.gsap;
      [heroPhoto, heroTagline, heroSub, heroActions, demoCard, statsBar].forEach(function (el) {
        if (el) gsap.set(el, { clearProps: 'transform,opacity' });
      });
      if (heroHlInners.length) {
        gsap.set(heroHlInners, { clearProps: 'transform,opacity' });
      }
    }
    window.__locwebIntroDone = true;
  }

  function skipIntro() {
    finishClean();
  }

  // If intro should not play (reduced motion, no GSAP, repeat visit, #section hash), finish immediately
  if (
    !root.classList.contains('intro-pending') ||
    !root.classList.contains('motion-ready') ||
    typeof window.gsap === 'undefined' ||
    !overlay ||
    !maskSvg ||
    !maskRect ||
    !maskFill ||
    !holeCircle ||
    !logoWrap ||
    !logoDot
  ) {
    finishClean();
    return;
  }

  var gsap = window.gsap;
  markSeen();

  // Hard 2.75s internal safety net (under the 3s ceiling)
  safetyTimer = window.setTimeout(finishClean, 2750);

  // Tap, key press, wheel, touch, or scroll skips immediately
  window.addEventListener('pointerdown', skipIntro, { capture: true, passive: true });
  window.addEventListener('keydown', skipIntro, { capture: true, passive: true });
  window.addEventListener('wheel', skipIntro, { capture: true, passive: true });
  window.addEventListener('touchstart', skipIntro, { capture: true, passive: true });
  window.addEventListener('scroll', onScrollSkip, { capture: true, passive: true });

  // Size the full-viewport SVG mask in exact CSS pixels so the expanding circle is perfectly round
  var vw = Math.max(1, window.innerWidth);
  var vh = Math.max(1, window.innerHeight);
  maskSvg.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
  maskRect.setAttribute('width', String(vw));
  maskRect.setAttribute('height', String(vh));
  maskFill.setAttribute('width', String(vw));
  maskFill.setAttribute('height', String(vh));

  // Measure the coral dot's RESTING center inside the logo mark before moving it upward
  var dotRect = logoDot.getBoundingClientRect();
  var dotCx = dotRect.left + dotRect.width / 2;
  var dotCy = dotRect.top + dotRect.height / 2;
  if (!dotCx || !dotCy) {
    dotCx = vw / 2;
    dotCy = vh / 2;
  }
  var maxRadius = Math.ceil(
    Math.hypot(Math.max(dotCx, vw - dotCx), Math.max(dotCy, vh - dotCy)) + 24
  );
  holeCircle.setAttribute('cx', dotCx.toFixed(1));
  holeCircle.setAttribute('cy', dotCy.toFixed(1));
  holeCircle.setAttribute('r', '0');

  // Preload active hero photo (wait at most 1s before revealing)
  var photoReady = false;
  var step1Done = false;
  var step2Started = false;

  var heroSrc = window.matchMedia('(min-width: 900px)').matches
    ? '/assets/img/hero.webp'
    : '/assets/img/hero-mobile.webp';

  function onPhotoGateOpen() {
    if (photoReady) return;
    photoReady = true;
    maybeStartReveal();
  }

  var photoTimer = window.setTimeout(onPhotoGateOpen, 1000);
  var probeImg = new Image();
  probeImg.onload = function () {
    window.clearTimeout(photoTimer);
    onPhotoGateOpen();
  };
  probeImg.onerror = function () {
    window.clearTimeout(photoTimer);
    onPhotoGateOpen();
  };
  probeImg.src = heroSrc;
  if (probeImg.complete) {
    window.clearTimeout(photoTimer);
    photoReady = true;
  }

  // Step 2–4: Circle reveal from dot + hero photo 1.08->1 + line mask rises + button/card/bar fade up
  function maybeStartReveal() {
    if (finished || step2Started || !step1Done || !photoReady) return;
    step2Started = true;

    var circleProxy = { r: 0 };
    var isDesktop = window.matchMedia('(min-width: 900px)').matches;
    var tl = gsap.timeline({ onComplete: finishClean });
    activeTl = tl;

    // Logo mark fades cleanly as the circle expands out of the dot
    tl.to(logoWrap, { opacity: 0, scale: 0.94, duration: 0.24, ease: 'power2.in' }, 0);

    // Expanding circular reveal from the coral dot center
    tl.to(
      circleProxy,
      {
        r: maxRadius,
        duration: 0.68,
        ease: 'expo.inOut',
        onUpdate: function () {
          holeCircle.setAttribute('r', circleProxy.r.toFixed(1));
          if (circleProxy.r > maxRadius * 0.48) {
            root.classList.add('intro-revealing');
          }
        },
      },
      0.04
    );

    // Hero photo eases from scale 1.08 to 1 behind the expanding circle
    if (heroPhoto) {
      tl.fromTo(
        heroPhoto,
        { scale: 1.08 },
        { scale: 1, duration: 0.95, ease: 'power3.out', force3D: true },
        0.04
      );
    }

    // Step 3: "Be easy to find." then "Be easy to call." rise from behind mask, line by line
    if (heroHlInners.length) {
      tl.fromTo(
        heroHlInners,
        { y: '112%' },
        { y: '0%', duration: 0.54, stagger: 0.14, ease: 'expo.out', force3D: true },
        0.48
      );
    }

    // Step 4: Tagline, subheading, WhatsApp button row, demo card, and bottom bar fade up last
    var tailTargets = [heroTagline, heroSub, heroActions, isDesktop ? demoCard : null, statsBar].filter(Boolean);
    if (tailTargets.length) {
      tl.fromTo(
        tailTargets,
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.46, stagger: 0.055, ease: 'power3.out', force3D: true },
        0.74
      );
    }
  }

  // Step 1 (t = 0 -> ~0.42s): Coral dot drops cleanly into place in the logo mark
  dropTl = gsap.timeline({
    onComplete: function () {
      step1Done = true;
      maybeStartReveal();
    },
  });

  dropTl.fromTo(
    logoDot,
    { y: -96, opacity: 0, transformOrigin: 'center center' },
    { y: 0, opacity: 1, duration: 0.28, ease: 'power3.in' },
    0
  );
  dropTl.to(
    logoDot,
    { y: -10, duration: 0.075, ease: 'power2.out' },
    0.28
  );
  dropTl.to(
    logoDot,
    { y: 0, duration: 0.09, ease: 'power2.in' },
    0.355
  );
})();
