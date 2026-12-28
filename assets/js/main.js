/* Core boot: header scroll state, mobile bottom bar, footer year, and motion safety gate */
(function () {
  'use strict';

  var prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Footer year
  var yearEl = document.getElementById('footer-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Header solid navy after 40px scroll
  var header = document.getElementById('site-header');
  function updateHeader() {
    if (!header) return;
    if (window.scrollY > 40) {
      header.classList.add('is-scrolled');
    } else {
      header.classList.remove('is-scrolled');
    }
  }
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  // Mobile sticky bottom bar: show after hero leaves, hide when #contact is in view
  var bottomBar = document.getElementById('mobile-bottom-bar');
  var hero = document.querySelector('.hero');
  var contact = document.getElementById('contact');
  if (bottomBar && hero && contact && 'IntersectionObserver' in window) {
    var heroOut = false;
    var contactIn = false;

    function syncBottomBar() {
      if (heroOut && !contactIn) {
        bottomBar.classList.add('is-visible');
      } else {
        bottomBar.classList.remove('is-visible');
      }
    }

    var heroObs = new IntersectionObserver(
      function (entries) {
        heroOut = !entries[0].isIntersecting;
        syncBottomBar();
      },
      { threshold: 0.08 }
    );

    var contactObs = new IntersectionObserver(
      function (entries) {
        contactIn = entries[0].isIntersecting;
        syncBottomBar();
      },
      { threshold: 0.12 }
    );

    heroObs.observe(hero);
    contactObs.observe(contact);
  }

  // Motion-ready gate + 3-second failsafe
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  window.__locwebIntroDone = false;

  if (hasGsap) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.ScrollTrigger.config({ ignoreMobileResize: true });

    if (!prefersReduced) {
      document.documentElement.classList.add('motion-ready');

      window.setTimeout(function () {
        if (!window.__locwebIntroDone) {
          document.documentElement.classList.remove('motion-ready', 'intro-pending', 'intro-revealing');
          document.documentElement.classList.add('hero-intro-done');
          var ov = document.getElementById('intro-overlay');
          if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
          window.__locwebIntroDone = true;
        }
      }, 3000);
    } else {
      window.__locwebIntroDone = true;
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        window.ScrollTrigger.refresh();
      });
    }
  } else {
    window.__locwebIntroDone = true;
  }
})();
