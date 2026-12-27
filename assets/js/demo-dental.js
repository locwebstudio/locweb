/* Sample Dental Chamber demo interactions: inert sample button toast + light reveals */
(function () {
  'use strict';

  var toast = document.getElementById('demo-toast');
  var toastTimer = null;

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 3200);
  }

  document.querySelectorAll('[data-sample-btn]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      showToast('Sample button. A real chamber gets its own number here.');
    });
  });

  if (
    typeof window.gsap === 'undefined' ||
    typeof window.ScrollTrigger === 'undefined' ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  ) {
    return;
  }

  var gsap = window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);
  document.querySelectorAll('[data-demo-reveal]').forEach(function (el) {
    gsap.from(el, {
      y: 16,
      duration: 0.48,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 95%',
        once: true,
      },
    });
  });
})();
