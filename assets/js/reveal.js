/* Scroll animations: 3 text rules, hero scroll parallax, sheet hairlines, and Process line */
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
        duration: 0.85,
        ease: 'power2.inOut',
        scrollTrigger: {
          trigger: rule.parentElement,
          start: 'top 92%',
          once: true,
        },
      });
    });
  }

  // Rule 1: Section headings — each visual line rises from behind a mask (plays once)
  function groupWordInnersByLine(heading) {
    var headlineLines = heading.querySelectorAll('.headline-line');
    if (headlineLines.length) {
      var explicitGroups = [];
      headlineLines.forEach(function (lineEl) {
        var inners = Array.prototype.slice.call(lineEl.querySelectorAll('.word-inner'));
        if (inners.length) explicitGroups.push(inners);
      });
      if (explicitGroups.length) return explicitGroups;
    }

    var masks = Array.prototype.slice.call(heading.querySelectorAll('.word-mask'));
    if (!masks.length) return [];

    var groups = [];
    var currentTop = null;
    var currentGroup = [];

    masks.forEach(function (mask) {
      var inner = mask.querySelector('.word-inner');
      if (!inner) return;
      var top = Math.round(mask.getBoundingClientRect().top);
      if (currentTop === null || Math.abs(top - currentTop) <= 6) {
        currentTop = currentTop === null ? top : currentTop;
        currentGroup.push(inner);
      } else {
        groups.push(currentGroup);
        currentTop = top;
        currentGroup = [inner];
      }
    });
    if (currentGroup.length) groups.push(currentGroup);
    return groups;
  }

  function setupHeadingLineReveals() {
    var headings = Array.prototype.slice.call(document.querySelectorAll('[data-reveal="words"]'));
    var triggers = [];

    headings.forEach(function (heading) {
      var revealed = false;

      function revealNow(instant) {
        if (revealed) return;
        revealed = true;
        var lineGroups = groupWordInnersByLine(heading);
        if (!lineGroups.length) return;

        if (instant) {
          lineGroups.forEach(function (group) {
            gsap.set(group, { y: '0%', clearProps: 'transform' });
          });
          return;
        }

        lineGroups.forEach(function (group, idx) {
          gsap.to(group, {
            y: '0%',
            duration: 0.65,
            delay: idx * 0.11,
            ease: 'expo.out',
            force3D: true,
            overwrite: 'auto',
          });
        });
      }

      // If already scrolled past on load (e.g. #section link), show immediately
      if (heading.getBoundingClientRect().top < window.innerHeight * 0.94) {
        revealNow(false);
        return;
      }

      var st = ScrollTrigger.create({
        trigger: heading,
        start: 'top 90%',
        once: true,
        onEnter: function () {
          revealNow(false);
        },
        onEnterBack: function () {
          revealNow(true);
        },
      });
      triggers.push({ st: st, revealNow: revealNow });
    });

    return function () {
      triggers.forEach(function (item) {
        item.st.kill();
      });
    };
  }

  // Rule 2: Paragraphs and cards — soft fade up, 16px, small stagger (plays once)
  function setupFadeReveals() {
    var elements = Array.prototype.slice.call(document.querySelectorAll('[data-reveal="fade"]'));
    var groups = new Map();

    elements.forEach(function (el) {
      var parent = el.parentElement;
      if (!groups.has(parent)) groups.set(parent, []);
      groups.get(parent).push(el);
    });

    var triggers = [];

    groups.forEach(function (items) {
      var unrevealed = items.slice();

      // If parent already scrolled past or near viewport top, reveal immediately in stagger
      var firstRect = unrevealed[0].getBoundingClientRect();
      if (firstRect.bottom < 0) {
        gsap.set(unrevealed, { opacity: 1, y: 0, clearProps: 'transform,opacity' });
        return;
      }

      var st = ScrollTrigger.batch(unrevealed, {
        start: 'top 92%',
        once: true,
        onEnter: function (batch) {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.56,
            stagger: 0.07,
            ease: 'power2.out',
            force3D: true,
            overwrite: 'auto',
          });
        },
        onEnterBack: function (batch) {
          gsap.set(batch, { opacity: 1, y: 0, overwrite: 'auto' });
        },
      });
      triggers = triggers.concat(st);
    });

    // Guarantee nothing stays hidden or half-faded when user scrolls to bottom
    function onBottomCheck() {
      var doc = document.documentElement;
      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 48) {
        elements.forEach(function (el) {
          gsap.to(el, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
        });
        document.querySelectorAll('[data-reveal="words"] .word-inner').forEach(function (w) {
          gsap.to(w, { y: '0%', duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
        });
      }
    }
    window.addEventListener('scroll', onBottomCheck, { passive: true });

    return function () {
      window.removeEventListener('scroll', onBottomCheck);
      triggers.forEach(function (t) {
        t.kill();
      });
    };
  }

  // Rule 3: About statement — blurred + 20% opacity to sharp + full, tied to scroll (no blur below 900px)
  function splitAboutWords(el) {
    if (el.dataset.wordsSplit === '1') {
      return Array.prototype.slice.call(el.querySelectorAll('.about-word'));
    }

    var spans = [];
    function processNode(node, isAccent) {
      if (node.nodeType === 3) {
        var text = (node.nodeValue || '').replace(/\s+/g, ' ');
        var parts = text.split(' ');
        parts.forEach(function (part, idx) {
          if (part.length > 0) {
            var span = document.createElement('span');
            span.className = isAccent ? 'about-word about-accent' : 'about-word';
            span.textContent = part;
            frag.appendChild(span);
            spans.push(span);
          }
          if (idx < parts.length - 1) {
            frag.appendChild(document.createTextNode(' '));
          }
        });
      } else if (node.nodeType === 1) {
        var accent = isAccent || node.classList.contains('about-accent');
        Array.prototype.slice.call(node.childNodes).forEach(function (child) {
          processNode(child, accent);
        });
      }
    }

    var frag = document.createDocumentFragment();
    Array.prototype.slice.call(el.childNodes).forEach(function (child) {
      processNode(child, false);
    });

    el.dataset.wordsSplit = '1';
    el.textContent = '';
    el.appendChild(frag);
    return spans;
  }

  function setupAboutTagline(isDesktop) {
    var stmt = document.querySelector('.about-statement');
    if (!stmt) return function () {};
    var words = splitAboutWords(stmt);
    if (!words.length) return function () {};

    var fromState = isDesktop
      ? { opacity: 0.2, filter: 'blur(6px)' }
      : { opacity: 0.2, filter: 'none' };
    var toState = isDesktop
      ? { opacity: 1, filter: 'blur(0px)' }
      : { opacity: 1, filter: 'none' };

    gsap.set(words, fromState);

    var tween = gsap.to(
      words,
      Object.assign({}, toState, {
        ease: 'none',
        stagger: 0.14,
        scrollTrigger: {
          trigger: stmt,
          start: 'top 90%',
          end: 'bottom 62%',
          scrub: 0.35,
          onLeave: function () {
            gsap.set(words, { opacity: 1, filter: 'none' });
          },
        },
      })
    );

    return function () {
      tween.kill();
      gsap.set(words, { opacity: 1, filter: 'none' });
    };
  }

  // Hero scroll parallax: two headline lines move up at slightly different speeds & fade slightly
  function setupHeroParallax(isDesktop) {
    var work = document.getElementById('work');
    var line1 = document.querySelector('.hero-hl-white');
    var line2 = document.querySelector('.hero-hl-coral');
    if (!work || !line1 || !line2) return function () {};

    var t1 = gsap.fromTo(
      line1,
      { y: 0, opacity: 1 },
      {
        y: isDesktop ? -44 : -26,
        opacity: 0.52,
        ease: 'none',
        force3D: true,
        scrollTrigger: {
          trigger: work,
          start: 'top bottom',
          end: 'top top',
          scrub: true,
        },
      }
    );

    var t2 = gsap.fromTo(
      line2,
      { y: 0, opacity: 1 },
      {
        y: isDesktop ? -22 : -12,
        opacity: 0.62,
        ease: 'none',
        force3D: true,
        scrollTrigger: {
          trigger: work,
          start: 'top bottom',
          end: 'top top',
          scrub: true,
        },
      }
    );

    return function () {
      t1.kill();
      t2.kill();
      gsap.set([line1, line2], { clearProps: 'transform,opacity' });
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
    setupProcessLine(true);
    var cleanupHeadings = setupHeadingLineReveals();
    var cleanupFades = setupFadeReveals();
    var cleanupAbout = setupAboutTagline(true);
    var cleanupHero = setupHeroParallax(true);

    return function () {
      cleanupHeadings();
      cleanupFades();
      cleanupAbout();
      cleanupHero();
    };
  });

  // PHONE (< 900px) — no blur on About statement, line-by-line mask headings, fade+16px stagger, subtle hero scroll
  mm.add('(max-width: 899px) and (prefers-reduced-motion: no-preference)', function () {
    setupRules();
    setupProcessLine(false);
    var cleanupHeadings = setupHeadingLineReveals();
    var cleanupFades = setupFadeReveals();
    var cleanupAbout = setupAboutTagline(false);
    var cleanupHero = setupHeroParallax(false);

    return function () {
      cleanupHeadings();
      cleanupFades();
      cleanupAbout();
      cleanupHero();
    };
  });

  // REDUCED MOTION
  mm.add('(prefers-reduced-motion: reduce)', function () {
    document.querySelectorAll('.process-step').forEach(function (step) {
      step.classList.add('is-active');
    });
    document.querySelectorAll('.about-statement .about-word').forEach(function (w) {
      gsap.set(w, { opacity: 1, filter: 'none' });
    });
    document.querySelectorAll('[data-reveal="words"] .word-inner').forEach(function (w) {
      gsap.set(w, { y: '0%' });
    });
    document.querySelectorAll('[data-reveal="fade"]').forEach(function (el) {
      gsap.set(el, { opacity: 1, y: 0 });
    });
  });
})();
