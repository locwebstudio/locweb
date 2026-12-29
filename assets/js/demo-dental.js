/*
 * Sample Dental Chamber — single config, Asia/Dhaka open/closed badge,
 * mobile menu, DEMO_MODE link guard, accessible sample dialog, light reveal.
 *
 * LIVE HANDOFF:
 *   1. Replace every placeholder inside CHAMBER_CONFIG below.
 *   2. Change DEMO_MODE from true to false.
 *   Every tel:, wa.me, Google Maps, and Facebook link then works natively
 *   with no other code changes.
 */
var CHAMBER_CONFIG = {
  DEMO_MODE: true,
  phone: '+8801XXXXXXXXX',
  phoneDisplay: '01XXXXXXXXX',
  whatsapp: '8801XXXXXXXXX',
  whatsappMessageEn: 'Hello, I would like to request a serial at the dental chamber.',
  whatsappMessageBn: 'আসসালামু আলাইকুম, আমি ডেন্টাল চেম্বারে সিরিয়াল নিতে চাই।',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Your+chamber+address',
  facebookUrl: 'https://www.facebook.com/your-chamber-page',
  hours: {
    timezone: 'Asia/Dhaka',
    closedDays: ['Fri'],
    openMinutes: 16 * 60, // 4:00 PM
    closeMinutes: 21 * 60, // 9:00 PM
  },
};

(function () {
  'use strict';

  var isBn = (document.documentElement.lang || '').toLowerCase().indexOf('bn') === 0;

  /* 1. Compute live Open / Closed status in Asia/Dhaka timezone */
  function computeChamberStatus(dateInput, bn) {
    var now = dateInput instanceof Date ? dateInput : new Date();
    var fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: CHAMBER_CONFIG.hours.timezone,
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
    var isClosedDay = CHAMBER_CONFIG.hours.closedDays.indexOf(weekday) !== -1;
    var isOpen =
      !isClosedDay &&
      totalMins >= CHAMBER_CONFIG.hours.openMinutes &&
      totalMins < CHAMBER_CONFIG.hours.closeMinutes;

    if (isOpen) {
      return {
        isOpen: true,
        label: bn ? 'এখন খোলা' : 'Open now',
        detail: bn ? 'রাত ৯:০০ পর্যন্ত · শনি–বৃহস্পতি' : 'Until 9:00 PM · Sat–Thu',
      };
    }

    var nextMsg = '';
    if (isClosedDay || (weekday === 'Thu' && totalMins >= CHAMBER_CONFIG.hours.closeMinutes)) {
      nextMsg = bn ? 'শনিবার বিকেল ৪:০০টায় খুলবে' : 'Opens Saturday at 4:00 PM';
    } else if (totalMins < CHAMBER_CONFIG.hours.openMinutes) {
      nextMsg = bn ? 'আজ বিকেল ৪:০০টায় খুলবে' : 'Opens today at 4:00 PM';
    } else {
      nextMsg = bn ? 'আগামীকাল বিকেল ৪:০০টায় খুলবে' : 'Opens tomorrow at 4:00 PM';
    }

    return {
      isOpen: false,
      label: bn ? 'এখন বন্ধ' : 'Closed now',
      detail: nextMsg,
    };
  }

  /* Exposed purely for boundary verification in automated tests */
  window.__computeChamberStatus = computeChamberStatus;

  function updateOpenStatus() {
    var badges = document.querySelectorAll('[data-open-badge]');
    if (!badges.length || typeof Intl === 'undefined' || !Intl.DateTimeFormat) return;
    try {
      var st = computeChamberStatus(new Date(), isBn);
      badges.forEach(function (badge) {
        badge.textContent = st.label;
        badge.classList.toggle('is-open', st.isOpen);
        badge.classList.toggle('is-closed', !st.isOpen);
      });
      document.querySelectorAll('[data-open-detail]').forEach(function (el) {
        el.textContent = st.detail;
      });
    } catch (_err) {
      /* Leave static neutral "Visiting hours" text if timezone formatting fails */
    }
  }

  updateOpenStatus();
  window.setInterval(updateOpenStatus, 60000);

  /* 2. Apply single config object URLs to real anchors */
  var waMsg = isBn ? CHAMBER_CONFIG.whatsappMessageBn : CHAMBER_CONFIG.whatsappMessageEn;
  var waHref =
    'https://wa.me/' + CHAMBER_CONFIG.whatsapp + '?text=' + encodeURIComponent(waMsg);

  document.querySelectorAll('[data-demo-link]').forEach(function (link) {
    var kind = link.getAttribute('data-demo-link');
    if (kind === 'tel') link.setAttribute('href', 'tel:' + CHAMBER_CONFIG.phone);
    if (kind === 'whatsapp') link.setAttribute('href', waHref);
    if (kind === 'maps') link.setAttribute('href', CHAMBER_CONFIG.mapsUrl);
    if (kind === 'facebook') link.setAttribute('href', CHAMBER_CONFIG.facebookUrl);
  });

  /* 3. Accessible sample dialog (active ONLY while CHAMBER_CONFIG.DEMO_MODE === true) */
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

  if (CHAMBER_CONFIG.DEMO_MODE) {
    document.querySelectorAll('[data-demo-link]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        openSampleDialog(link);
      });
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', closeSampleDialog);
  }

  if (dialog) {
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) closeSampleDialog();
    });
    dialog.addEventListener('close', function () {
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    });
  }

  /* 4. Accessible mobile hamburger menu (< 820px) */
  var menuBtn = document.querySelector('[data-menu-toggle]');
  var menuPanel = document.getElementById('mobile-menu');

  function setMenuOpen(open, returnFocus) {
    if (!menuBtn || !menuPanel) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      menuPanel.removeAttribute('hidden');
    } else {
      menuPanel.setAttribute('hidden', '');
      if (returnFocus && typeof menuBtn.focus === 'function') {
        menuBtn.focus();
      }
    }
  }

  if (menuBtn && menuPanel) {
    menuBtn.addEventListener('click', function () {
      var expanded = menuBtn.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!expanded, false);
    });

    menuPanel.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setMenuOpen(false, false);
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false, true);
      }
    });

    document.addEventListener('click', function (e) {
      if (menuBtn.getAttribute('aria-expanded') !== 'true') return;
      if (!menuPanel.contains(e.target) && !menuBtn.contains(e.target)) {
        setMenuOpen(false, false);
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth >= 820 && menuBtn.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false, false);
      }
    });
  }

  /* 5. Subtle IntersectionObserver reveal (skipped with reduced motion) */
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
