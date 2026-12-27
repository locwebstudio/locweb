/* Work rows: floating cursor/focus preview on desktop, accordion on phone/touch */
(function () {
  'use strict';

  var rows = document.querySelectorAll('.work-row');
  if (!rows.length) return;

  // Accordion toggle (mobile/touch layout only)
  rows.forEach(function (row) {
    var trigger = row.querySelector('.work-row-trigger');
    if (!trigger) return;
    trigger.addEventListener('click', function () {
      if (window.matchMedia('(min-width: 900px)').matches) return;
      var willOpen = !row.classList.contains('is-open');
      row.classList.toggle('is-open', willOpen);
      trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
  });

  // Desktop floating hover/focus preview
  var floatEl = document.getElementById('work-preview-float');
  if (!floatEl || typeof window.gsap === 'undefined') return;

  var canHover = window.matchMedia('(min-width: 900px) and (hover: hover) and (prefers-reduced-motion: no-preference)');
  if (!canHover.matches) return;

  var gsap = window.gsap;
  var previewItems = floatEl.querySelectorAll('.work-preview-item');
  var xTo = gsap.quickTo(floatEl, 'x', { duration: 0.45, ease: 'power3.out' });
  var yTo = gsap.quickTo(floatEl, 'y', { duration: 0.45, ease: 'power3.out' });
  var isVisible = false;

  function getClampedPos(clientX, clientY) {
    var w = floatEl.classList.contains('is-portrait') ? 236 : 360;
    var h = floatEl.classList.contains('is-portrait') ? 410 : 240;
    return {
      x: Math.min(window.innerWidth - (w + 24), Math.max(24, clientX + 28)),
      y: Math.min(window.innerHeight - (h + 24), Math.max(92, clientY - Math.round(h / 2))),
    };
  }

  function setPreview(key) {
    floatEl.classList.toggle('is-portrait', key === 'deposit' || key === 'lifeline');
    previewItems.forEach(function (item) {
      item.classList.toggle('is-active', item.getAttribute('data-preview') === key);
    });
  }

  function showPreview(key, clientX, clientY) {
    setPreview(key);
    var pos = getClampedPos(clientX, clientY);
    if (!isVisible) {
      gsap.set(floatEl, { x: pos.x, y: pos.y, visibility: 'visible' });
      isVisible = true;
    } else {
      xTo(pos.x);
      yTo(pos.y);
    }
    gsap.to(floatEl, {
      opacity: 1,
      scale: 1,
      clipPath: 'inset(0% 0% 0% 0% round 14px)',
      duration: 0.35,
      ease: 'expo.out',
      overwrite: 'auto',
    });
  }

  function hidePreview() {
    isVisible = false;
    gsap.to(floatEl, {
      opacity: 0,
      scale: 0.9,
      clipPath: 'inset(8% 8% 8% 8% round 14px)',
      duration: 0.2,
      ease: 'power2.in',
      overwrite: 'auto',
      onComplete: function () {
        if (!isVisible) gsap.set(floatEl, { visibility: 'hidden' });
      },
    });
  }

  rows.forEach(function (row) {
    var key = row.getAttribute('data-work-item');
    row.addEventListener('mouseenter', function (e) {
      if (!canHover.matches) return;
      showPreview(key, e.clientX, e.clientY);
    });
    row.addEventListener('mousemove', function (e) {
      if (!canHover.matches || !isVisible) return;
      var pos = getClampedPos(e.clientX, e.clientY);
      xTo(pos.x);
      yTo(pos.y);
    });
    row.addEventListener('mouseleave', hidePreview);
    row.addEventListener('focusin', function () {
      if (!canHover.matches) return;
      var rect = row.getBoundingClientRect();
      showPreview(key, rect.left + rect.width * 0.45, rect.top + rect.height * 0.5);
    });
    row.addEventListener('focusout', function (e) {
      if (!row.contains(e.relatedTarget)) hidePreview();
    });
  });
})();
