/* Hero intro: snappy entrance for photo hero headline, glass card, and stats bar */
(function () {
  'use strict';

  var root = document.documentElement;
  if (typeof window.gsap === 'undefined' || !root.classList.contains('motion-ready')) {
    root.classList.add('hero-intro-done');
    window.__locwebIntroDone = true;
    return;
  }

  var gsap = window.gsap;
  var heroTagline = document.querySelector('.hero-tagline');
  var heroLines = document.querySelectorAll('.hero-hl-line');
  var heroSub = document.querySelector('.hero-sub');
  var demoCard = document.querySelector('.hero-demo-card');
  var statsBar = document.querySelector('.hero-stats-bar');

  function finishClean() {
    root.classList.add('hero-intro-done');
    [heroTagline, heroSub, demoCard, statsBar].forEach(function (el) {
      if (el) gsap.set(el, { clearProps: 'transform,opacity' });
    });
    if (heroLines.length) {
      gsap.set(heroLines, { clearProps: 'transform,opacity' });
    }
    window.__locwebIntroDone = true;
  }

  var mm = gsap.matchMedia();

  // DESKTOP (>= 900px, motion allowed)
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', function () {
    if (root.classList.contains('hero-intro-done')) {
      finishClean();
      return function () {};
    }
    var tl = gsap.timeline({ onComplete: finishClean });

    if (heroTagline) {
      tl.fromTo(heroTagline, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, 0.08);
    }
    if (heroLines.length) {
      tl.fromTo(heroLines, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.72, stagger: 0.1, ease: 'expo.out' }, 0.14);
    }
    if (heroSub) {
      tl.fromTo(heroSub, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, 0.34);
    }
    if (demoCard) {
      tl.fromTo(demoCard, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.65, ease: 'expo.out' }, 0.28);
    }
    if (statsBar) {
      tl.fromTo(statsBar, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' }, 0.42);
    }

    return function () {
      tl.kill();
      finishClean();
    };
  });

  // PHONE (< 900px, motion allowed)
  mm.add('(max-width: 899px) and (prefers-reduced-motion: no-preference)', function () {
    if (root.classList.contains('hero-intro-done')) {
      finishClean();
      return function () {};
    }
    var tl = gsap.timeline({ onComplete: finishClean });

    if (heroTagline) {
      tl.fromTo(heroTagline, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.38, ease: 'power3.out' }, 0.04);
    }
    if (heroLines.length) {
      tl.fromTo(heroLines, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.54, stagger: 0.08, ease: 'power3.out' }, 0.1);
    }
    if (heroSub) {
      tl.fromTo(heroSub, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'power3.out' }, 0.26);
    }
    if (statsBar) {
      tl.fromTo(statsBar, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.42, ease: 'power3.out' }, 0.34);
    }

    return function () {
      tl.kill();
      finishClean();
    };
  });

  // REDUCED MOTION
  mm.add('(prefers-reduced-motion: reduce)', function () {
    finishClean();
  });
})();
