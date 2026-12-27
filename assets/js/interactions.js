/* Desktop magnetic pull on primary buttons (hover: hover + pointer: fine only) */
(function () {
  'use strict';

  if (typeof window.gsap === 'undefined') return;
  if (!window.matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
    return;
  }

  var gsap = window.gsap;
  var buttons = document.querySelectorAll('[data-magnetic]');
  var MAX_PULL = 8;

  buttons.forEach(function (btn) {
    var xTo = gsap.quickTo(btn, 'x', { duration: 0.4, ease: 'power3.out' });
    var yTo = gsap.quickTo(btn, 'y', { duration: 0.4, ease: 'power3.out' });

    btn.addEventListener('mousemove', function (e) {
      var rect = btn.getBoundingClientRect();
      var relX = e.clientX - (rect.left + rect.width / 2);
      var relY = e.clientY - (rect.top + rect.height / 2);
      var pullX = Math.max(-MAX_PULL, Math.min(MAX_PULL, (relX / (rect.width / 2)) * MAX_PULL));
      var pullY = Math.max(-MAX_PULL, Math.min(MAX_PULL, (relY / (rect.height / 2)) * MAX_PULL));
      xTo(pullX);
      yTo(pullY);
    });

    btn.addEventListener('mouseleave', function () {
      xTo(0);
      yTo(0);
    });
  });
})();
