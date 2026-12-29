/* Sample Dental Chamber — Dhaka open/closed badge, accessible sample dialog, light reveal */
(function () {
  'use strict';

  /* 1. Open / Closed status calculated in Asia/Dhaka time (Sat–Thu 4:00–9:00 PM, Friday closed) */
  function updateOpenStatus() {
    var badges = document.querySelectorAll('[data-open-badge]');
    if (!badges.length || typeof Intl === 'undefined' || !Intl.DateTimeFormat) return;

    try {
      var now = new Date();
      var fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Dhaka',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      var parts = fmt.formatToParts(now);
      var weekday = '';
      var hour = 0;
      var minute = 0;
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === 'weekday') weekday = parts[i].value;
        if (parts[i].type === 'hour') hour = parseInt(parts[i].value, 10) % 24;
        if (parts[i].type === 'minute') minute = parseInt(parts[i].value, 10);
      }

      var totalMins = hour * 60 + minute;
      var isFriday = weekday === 'Fri';
      var isOpen = !isFriday && totalMins >= 16 * 60 && totalMins < 21 * 60;

      badges.forEach(function (badge) {
        badge.textContent = isOpen ? 'Open now' : 'Closed now';
        badge.classList.toggle('is-open', isOpen);
      });
    } catch (_err) {
      /* Leave static fallback copy untouched if timezone formatting fails */
    }
  }

  updateOpenStatus();
  window.setInterval(updateOpenStatus, 60000);

  /* 2. Accessible sample dialog for Call and WhatsApp demo buttons */
  var dialog = document.getElementById('sample-dialog');
  var closeBtn = document.getElementById('sample-dialog-close');
  var lastTrigger = null;

  function openSampleDialog(trigger) {
    if (!dialog) return;
    lastTrigger = trigger || null;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function closeSampleDialog() {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  }

  document.querySelectorAll('[data-sample-action]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      openSampleDialog(el);
    });
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', closeSampleDialog);
  }

  if (dialog) {
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) {
        closeSampleDialog();
      }
    });
    dialog.addEventListener('close', function () {
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    });
  }

  /* 3. Subtle IntersectionObserver reveal (skipped with reduced motion) */
  var prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items = document.querySelectorAll('[data-d-reveal]');

  if (prefersReduced || !('IntersectionObserver' in window) || !items.length) {
    return;
  }

  function revealItem(el) {
    el.classList.add('is-in');
  }

  function sweepVisible() {
    var vh = window.innerHeight || document.documentElement.clientHeight;
    items.forEach(function (el) {
      if (el.classList.contains('is-in')) return;
      if (el.getBoundingClientRect().top <= vh + 80) {
        revealItem(el);
      }
    });
  }

  document.documentElement.classList.add('d-reveal-ready');
  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight) {
          revealItem(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0, rootMargin: '0px 0px 80px 0px' }
  );

  items.forEach(function (el) {
    observer.observe(el);
  });

  sweepVisible();
  window.addEventListener('scroll', sweepVisible, { passive: true });
})();
