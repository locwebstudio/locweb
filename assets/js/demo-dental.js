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
  googleReviewsUrl: 'https://www.google.com/maps/search/?api=1&query=Your+chamber+address+reviews',
  /* Closure / holiday notice bar under header.
   * Real chambers use this for Eid, holidays, and doctor absence.
   * Set enabled: false to hide the notice bar completely. */
  notice: {
    enabled: true,
    textEn: 'Sample notice: the chamber will be closed on ___ for the holiday. Back on ___.',
    textBn: 'নমুনা বিজ্ঞপ্তি: ছুটির কারণে ___ তারিখে চেম্বার বন্ধ থাকবে। ___ তারিখে পুনরায় খোলা হবে।',
  },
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
        var labelEl = badge.querySelector('[data-open-label]');
        if (labelEl) {
          labelEl.textContent = st.label;
        } else {
          badge.textContent = st.label;
        }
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
    if (kind === 'google') link.setAttribute('href', CHAMBER_CONFIG.googleReviewsUrl);
  });

  /* Apply closure notice bar configuration (hidden if enabled === false) */
  var noticeBar = document.querySelector('[data-chamber-notice]');
  if (noticeBar) {
    if (CHAMBER_CONFIG.notice && CHAMBER_CONFIG.notice.enabled) {
      var noticeText = noticeBar.querySelector('[data-chamber-notice-text]');
      var msg = isBn ? CHAMBER_CONFIG.notice.textBn : CHAMBER_CONFIG.notice.textEn;
      if (noticeText && msg) noticeText.textContent = msg;
      noticeBar.removeAttribute('hidden');
    } else {
      noticeBar.setAttribute('hidden', '');
    }
  }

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

  var prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

  /* 4. Accessible mobile hamburger menu (< 820px) with slide/fade transition */
  var menuBtn = document.querySelector('[data-menu-toggle]');
  var menuPanel = document.getElementById('mobile-menu');
  var menuCloseTimer = 0;
  var menuOpenRaf = 0;

  function clearMenuTimers() {
    if (menuCloseTimer) {
      window.clearTimeout(menuCloseTimer);
      menuCloseTimer = 0;
    }
    if (menuOpenRaf) {
      window.cancelAnimationFrame(menuOpenRaf);
      menuOpenRaf = 0;
    }
  }

  function finishMenuClose() {
    clearMenuTimers();
    if (!menuPanel || !menuBtn) return;
    if (menuBtn.getAttribute('aria-expanded') === 'false') {
      menuPanel.setAttribute('hidden', '');
    }
  }

  function updateMenuButtonUi(open) {
    if (!menuBtn) return;
    var labelOpen = menuBtn.getAttribute('data-label-open') || (isBn ? 'মেনু খুলুন' : 'Open menu');
    var labelClose = menuBtn.getAttribute('data-label-close') || (isBn ? 'মেনু বন্ধ করুন' : 'Close menu');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? labelClose : labelOpen);
    var iconOpen = menuBtn.querySelector('[data-icon-open]');
    var iconClose = menuBtn.querySelector('[data-icon-close]');
    if (iconOpen) iconOpen.toggleAttribute('hidden', open);
    if (iconClose) iconClose.toggleAttribute('hidden', !open);
  }

  function setMenuOpen(open, returnFocus) {
    if (!menuBtn || !menuPanel) return;
    clearMenuTimers();
    updateMenuButtonUi(open);

    if (open) {
      menuPanel.removeAttribute('hidden');
      if (prefersReduced) {
        menuPanel.classList.add('is-open');
      } else {
        menuPanel.classList.remove('is-open');
        void menuPanel.offsetWidth;
        menuOpenRaf = window.requestAnimationFrame(function () {
          menuOpenRaf = 0;
          if (menuBtn.getAttribute('aria-expanded') === 'true') {
            menuPanel.classList.add('is-open');
          }
        });
      }
    } else {
      menuPanel.classList.remove('is-open');
      if (prefersReduced || menuPanel.hasAttribute('hidden')) {
        menuPanel.setAttribute('hidden', '');
      } else {
        menuCloseTimer = window.setTimeout(finishMenuClose, 300);
      }
      if (returnFocus && typeof menuBtn.focus === 'function') {
        menuBtn.focus();
      }
    }
  }

  if (menuBtn && menuPanel) {
    menuPanel.addEventListener('transitionend', function (e) {
      if (e.target === menuPanel && e.propertyName === 'opacity') {
        finishMenuClose();
      }
    });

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

  /* 5. Native <details>/<summary> FAQ accordion (WAAPI height, rapid-click safe) */
  var faqItems = document.querySelectorAll('.d-faq-item');
  if (faqItems.length && !prefersReduced && typeof Element.prototype.animate === 'function') {
    faqItems.forEach(function (details) {
      var summary = details.querySelector('summary');
      var answer = details.querySelector('.d-faq-answer');
      if (!summary || !answer) return;

      var activeAnim = null;
      var targetOpen = details.open;

      function cleanupInline() {
        details.style.height = '';
        details.style.overflow = '';
        details.classList.remove('is-closing');
      }

      function animateTo(openState) {
        targetOpen = openState;
        var currentHeight = details.getBoundingClientRect().height;

        if (activeAnim) {
          activeAnim.cancel();
          activeAnim = null;
        }

        var borderHeight = details.offsetHeight - details.clientHeight;
        details.style.overflow = 'hidden';

        if (openState) {
          details.classList.remove('is-closing');
          details.open = true;
          details.style.height = '';
          var expandedHeight = details.offsetHeight;
          details.style.height = currentHeight + 'px';

          var openAnim = details.animate(
            { height: [currentHeight + 'px', expandedHeight + 'px'] },
            { duration: 300, easing: EASE }
          );
          activeAnim = openAnim;

          openAnim.onfinish = function () {
            if (activeAnim !== openAnim) return;
            activeAnim = null;
            details.open = true;
            cleanupInline();
          };
          openAnim.oncancel = function () {
            if (activeAnim === openAnim) activeAnim = null;
          };
        } else {
          details.open = true;
          details.classList.add('is-closing');
          var collapsedHeight = summary.offsetHeight + borderHeight;
          details.style.height = currentHeight + 'px';

          var closeAnim = details.animate(
            { height: [currentHeight + 'px', collapsedHeight + 'px'] },
            { duration: 300, easing: EASE }
          );
          activeAnim = closeAnim;

          closeAnim.onfinish = function () {
            if (activeAnim !== closeAnim) return;
            activeAnim = null;
            details.open = false;
            cleanupInline();
          };
          closeAnim.oncancel = function () {
            if (activeAnim === closeAnim) activeAnim = null;
          };
        }
      }

      summary.addEventListener('click', function (e) {
        e.preventDefault();
        animateTo(!targetOpen);
      });
    });
  }

  /* 6. Reusable number count-up helper ([data-count-to], EN/BN digits) */
  var BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  function formatCountValue(num, suffix) {
    var str = String(num);
    if (isBn) {
      str = str.replace(/\d/g, function (d) {
        return BN_DIGITS[Number(d)];
      });
    }
    return str + (suffix || '');
  }

  function runCountUp(el) {
    if (el.getAttribute('data-counted') === 'true') return;
    el.setAttribute('data-counted', 'true');
    var target = parseInt(el.getAttribute('data-count-to'), 10);
    if (isNaN(target) || target < 0) return;
    var suffix = el.getAttribute('data-count-suffix') || '';

    if (prefersReduced || typeof window.requestAnimationFrame !== 'function') {
      el.textContent = formatCountValue(target, suffix);
      return;
    }

    var duration = 900;
    var startTime = 0;

    function tick(now) {
      if (!startTime) startTime = now;
      var elapsed = now - startTime;
      var progress = Math.min(elapsed / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      var current = Math.round(target * eased);
      el.textContent = formatCountValue(current, suffix);
      if (progress < 1) {
        window.requestAnimationFrame(tick);
      } else {
        el.textContent = formatCountValue(target, suffix);
      }
    }

    el.textContent = formatCountValue(0, suffix);
    window.requestAnimationFrame(tick);
  }

  var counters = document.querySelectorAll('[data-count-to]');
  if (counters.length) {
    if (prefersReduced || !('IntersectionObserver' in window)) {
      counters.forEach(runCountUp);
    } else {
      var countObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              runCountUp(entry.target);
              countObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.2 }
      );
      counters.forEach(function (el) {
        countObserver.observe(el);
      });
    }
  }

  /* 7. Subtle IntersectionObserver reveal (skipped with reduced motion) */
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
