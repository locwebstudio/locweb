/* Text reveals, section sheet boundaries, parallax lift, and Process connecting line */
(function () {
  'use strict';

  if (
    typeof window.gsap === 'undefined' ||
    typeof window.ScrollTrigger === 'undefined' ||
    !document.documentElement.classList.contains('motion-ready')
  ) {
    document.querySelectorAll('.process-step').forEach(function (step) {
      step.classList.add('is-active');
    });
    return;
  }

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  var mm = gsap.matchMedia();

  function setupRules() {
    document.querySelectorAll('.sheet-rule').forEach(function (rule) {
      gsap.to(rule, {
        scaleX: 1,
        duration: 0.9,
        ease: 'power2.inOut',
        scrollTrigger: {
          trigger: rule.parentElement,
          start: 'top 90%',
          once: true,
        },
      });
    });
  }

  function setupFadeReveals() {
    document.querySelectorAll('[data-reveal="fade"]').forEach(function (el) {
      gsap.to(el, {
        opacity: 1,
        y: 0,
        duration: 0.6,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          once: true,
        },
      });
    });
  }

  function splitAboutWords(el) {
    if (el.dataset.wordsSplit === '1') {
      return Array.prototype.slice.call(el.querySelectorAll('.about-word'));
    }
    var raw = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!raw) return [];
    el.dataset.wordsSplit = '1';
    el.textContent = '';
    var parts = raw.split(' ');
    var spans = [];
    parts.forEach(function (word, idx) {
      var span = document.createElement('span');
      span.className = 'about-word';
      span.textContent = word;
      el.appendChild(span);
      spans.push(span);
      if (idx < parts.length - 1) {
        el.appendChild(document.createTextNode(' '));
      }
    });
    return spans;
  }

  function setupAboutTagline(isDesktop) {
    var stmt = document.querySelector('.about-statement');
    if (!stmt) return function () {};
    var words = splitAboutWords(stmt);
    if (!words.length) return function () {};

    gsap.set(words, { opacity: 0.3 });
    var tween = gsap.to(words, {
      opacity: 1,
      ease: 'none',
      stagger: 0.14,
      scrollTrigger: {
        trigger: stmt,
        start: isDesktop ? 'top 82%' : 'top 85%',
        end: isDesktop ? 'bottom 42%' : 'bottom 48%',
        scrub: 0.4,
      },
    });

    return function () {
      tween.kill();
      gsap.set(words, { opacity: 1 });
    };
  }

  function setupProcessLine(isDesktop) {
    var track = document.getElementById('process-track');
    var fill = document.getElementById('process-line-fill');
    var steps = Array.prototype.slice.call(document.querySelectorAll('.process-step'));
    if (!track || !fill || !steps.length) return;

    var thresholds = steps.map(function (_, idx) {
      return idx / Math.max(1, steps.length - 1);
    });

    var bgLine = track.querySelector('.process-line-bg') || fill;

    function measureStepThresholds() {
      var bgRect = bgLine.getBoundingClientRect();
      var span = isDesktop ? bgRect.width : bgRect.height;
      if (span <= 0) return;
      thresholds = steps.map(function (step, idx) {
        if (idx === 0) return 0;
        var dot = step.querySelector('.step-dot');
        if (!dot) return idx / Math.max(1, steps.length - 1);
        var dr = dot.getBoundingClientRect();
        var center = isDesktop ? dr.left + dr.width / 2 : dr.top + dr.height / 2;
        var start = isDesktop ? bgRect.left : bgRect.top;
        return Math.max(0, Math.min(1, (center - start) / span));
      });
    }

    measureStepThresholds();

    var fromVars = isDesktop ? { scaleX: 0 } : { scaleY: 0 };
    var toVars = isDesktop ? { scaleX: 1 } : { scaleY: 1 };
    gsap.fromTo(
      fill,
      fromVars,
      Object.assign({}, toVars, {
        ease: 'none',
        force3D: true,
        scrollTrigger: {
          trigger: track,
          start: isDesktop ? 'top 78%' : 'top 72%',
          end: isDesktop ? 'bottom 60%' : 'bottom 58%',
          scrub: 0.45,
          onRefresh: measureStepThresholds,
        },
        onUpdate: function () {
          var p = this.progress();
          steps.forEach(function (step, idx) {
            if (idx === 0 || p >= thresholds[idx] - 0.015) {
              step.classList.add('is-active');
            } else {
              step.classList.remove('is-active');
            }
          });
        },
      })
    );
  }

  // DESKTOP (>= 900px)
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', function () {
    setupRules();
    setupFadeReveals();
    setupProcessLine(true);
    var cleanupAboutDesktop = setupAboutTagline(true);

    // Per-word reveals (max 12 words per element)
    document.querySelectorAll('[data-reveal="words"]').forEach(function (heading) {
      var words = Array.prototype.slice.call(heading.querySelectorAll('.word-inner'), 0, 12);
      if (!words.length) return;
      gsap.to(words, {
        y: '0%',
        duration: 0.7,
        stagger: 0.05,
        ease: 'expo.out',
        force3D: true,
        scrollTrigger: {
          trigger: heading,
          start: 'top 85%',
          once: true,
        },
      });
    });

    // Subtle smoothed parallax lift on hero content as Work sheet rises over it
    var heroInner = document.querySelector('.hero-inner');
    var workSection = document.getElementById('work');
    if (heroInner && workSection) {
      gsap.to(heroInner, {
        y: -40,
        ease: 'none',
        force3D: true,
        scrollTrigger: {
          trigger: workSection,
          start: 'top bottom',
          end: 'top 35%',
          scrub: 0.45,
        },
      });
    }
    return cleanupAboutDesktop;
  });

  // PHONE (< 900px) — whole-block fade + 16px rise, no per-word stagger, no parallax
  mm.add('(max-width: 899px) and (prefers-reduced-motion: no-preference)', function () {
    setupRules();
    setupFadeReveals();
    setupProcessLine(false);
    var cleanupAboutMobile = setupAboutTagline(false);

    document.querySelectorAll('[data-reveal="words"]').forEach(function (heading) {
      var words = heading.querySelectorAll('.word-inner');
      gsap.set(words, { y: '0%' });
      gsap.fromTo(
        heading,
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: heading,
            start: 'top 88%',
            once: true,
          },
        }
      );
    });
    return cleanupAboutMobile;
  });

  // REDUCED MOTION — ensure all steps active and About statement at full opacity
  mm.add('(prefers-reduced-motion: reduce)', function () {
    document.querySelectorAll('.process-step').forEach(function (step) {
      step.classList.add('is-active');
    });
    document.querySelectorAll('.about-statement .about-word').forEach(function (w) {
      gsap.set(w, { opacity: 1 });
    });
  });
})();
