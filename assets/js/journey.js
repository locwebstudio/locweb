/* Signature motion: smooth GPU-composited Dot's Journey from hero bowl 2 through Benefits stations 1-3 */
(function () {
  'use strict';

  var stations = document.querySelectorAll('.station');
  var waShell = document.getElementById('benefits-wa-shell') || document.getElementById('benefits-wa-btn');

  if (
    typeof window.gsap === 'undefined' ||
    typeof window.ScrollTrigger === 'undefined' ||
    !document.documentElement.classList.contains('motion-ready')
  ) {
    stations.forEach(function (s) {
      s.classList.add('is-active');
    });
    return;
  }

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  var mm = gsap.matchMedia();

  function prepareStationStrokes(station) {
    var strokes = station.querySelectorAll('.station-stroke');
    strokes.forEach(function (el) {
      if (el.getTotalLength && !el.dataset.prepared) {
        el.dataset.prepared = '1';
        var ghost = el.cloneNode(false);
        ghost.removeAttribute('class');
        ghost.setAttribute('stroke-opacity', '0.26');
        el.parentNode.insertBefore(ghost, el);

        var len = el.getTotalLength();
        el.dataset.strokeLen = String(len);
        el.style.strokeDasharray = String(len);
        el.style.strokeDashoffset = station.classList.contains('is-active') ? '0' : String(len);
      }
    });
  }

  function animateStationStrokes(station, active) {
    var strokes = station.querySelectorAll('.station-stroke');
    strokes.forEach(function (el) {
      var len = parseFloat(el.dataset.strokeLen || '0');
      if (!len) return;
      gsap.to(el, {
        strokeDashoffset: active ? 0 : len,
        duration: active ? 0.6 : 0.25,
        ease: active ? 'power2.out' : 'power2.in',
        overwrite: 'auto',
      });
    });
  }

  function setStationActive(station, active) {
    var wasActive = station.classList.contains('is-active');
    if (wasActive === active) return;
    station.classList.toggle('is-active', active);
    animateStationStrokes(station, active);
  }

  // DESKTOP (>= 900px) — pre-sampled LUT + GPU translate3d dot + live solid coral trail
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', function () {
    var main = document.getElementById('main');
    var overlay = document.getElementById('journey-overlay');
    var railPath = document.getElementById('journey-rail-path');
    var travelDot = document.getElementById('journey-dot-el');
    var heroDot = document.getElementById('logo-dot');
    var heroGhost = document.getElementById('hero-dot-ghost');
    var heroInner = document.querySelector('.hero-inner');
    var heroSection = document.querySelector('.hero');
    var heroSvg = document.getElementById('hero-icon-svg');
    var workEl = document.getElementById('work');
    var benefitsEl = document.getElementById('benefits');
    var railWrapDesktop = document.getElementById('benefits-rail-wrap');
    var railLineDesktop = railWrapDesktop ? railWrapDesktop.querySelector('.benefits-rail-line') : null;
    var m1 = stations[0] ? stations[0].querySelector('.station-marker') : null;
    var m2 = stations[1] ? stations[1].querySelector('.station-marker') : null;
    var m3 = stations[2] ? stations[2].querySelector('.station-marker') : null;

    if (
      !main ||
      !overlay ||
      !railPath ||
      !travelDot ||
      !heroDot ||
      !heroSection ||
      !heroSvg ||
      !workEl ||
      !benefitsEl ||
      !m1 ||
      !m2 ||
      !m3
    ) {
      return;
    }

    stations.forEach(prepareStationStrokes);

    var SAMPLES = 300;
    var lut = [];
    var totalLen = 0;
    var startY = 0;
    var endY = 0;
    var startScale = 1.0;
    var endScale = 0.75; // 24px * 0.75 = 18px diameter
    var stationTriggers = [0.7, 0.85, 0.99];
    var pulsedOnce = false;
    var pulseScale = 1;
    var pulseTween = null;
    var dotVisible = false;
    var scrubTween = null;
    var proxy = { p: 0 };
    var trail = null;

    function measurePath() {
      var mainRect = main.getBoundingClientRect();
      var svgRect = heroSvg.getBoundingClientRect();
      var s1Rect = m1.getBoundingClientRect();
      var s2Rect = m2.getBoundingClientRect();
      var s3Rect = m3.getBoundingClientRect();

      var mainW = Math.round(mainRect.width);
      var mainH = Math.round(mainRect.height);
      overlay.setAttribute('viewBox', '0 0 ' + mainW + ' ' + mainH);

      // Subtract active hero parallax transform so resizing while scrolled stays locked to resting bowl 2
      var heroShiftY = heroInner ? Number(gsap.getProperty(heroInner, 'y')) || 0 : 0;

      // Compute exact resting dot center from viewBox="56 56 208 208" (cx=200, cy=200, r=16)
      var dotFrac = (200 - 56) / 208;
      var sx = svgRect.left + svgRect.width * dotFrac - mainRect.left;
      var sy = svgRect.top - heroShiftY + svgRect.height * dotFrac - mainRect.top;
      var renderedDiameter = (svgRect.width * 32) / 208;
      startScale = Math.max(0.75, renderedDiameter / 24);

      var railX = s1Rect.left + s1Rect.width / 2 - mainRect.left;
      var s1y = s1Rect.top + s1Rect.height / 2 - mainRect.top;
      var s2y = s2Rect.top + s2Rect.height / 2 - mainRect.top;
      var s3y = s3Rect.top + s3Rect.height / 2 - mainRect.top;

      if (railLineDesktop) {
        railLineDesktop.style.bottom = 'auto';
        railLineDesktop.style.height = Math.max(0, Math.round(s3y - s1y + 2)) + 'px';
      }

      startY = sy;
      endY = s3y;

      var taglineEl = heroSection.querySelector('.hero-tagline');
      var contentLeft = taglineEl
        ? taglineEl.getBoundingClientRect().left - mainRect.left
        : (mainRect.width > 1280 ? (mainRect.width - 1200) / 2 : 32);
      var marginX = Math.max(12, contentLeft - 24);
      var workTop = workEl.getBoundingClientRect().top - mainRect.top + 30;
      var benefitsTop = benefitsEl.getBoundingClientRect().top - mainRect.top + 28;
      var curveStartY = Math.max(benefitsTop - 40, workTop + 120);
      var c1Y = curveStartY + (s1y - curveStartY) * 0.55;
      var c2Y = curveStartY + (s1y - curveStartY) * 0.45;

      var exitY = sy + 14;
      var c1X = marginX + (sx - marginX) * 0.45;
      var d =
        'M ' + sx.toFixed(1) + ' ' + sy.toFixed(1) +
        ' C ' + c1X.toFixed(1) + ' ' + (sy + 2).toFixed(1) +
        ', ' + marginX.toFixed(1) + ' ' + (sy + 4).toFixed(1) +
        ', ' + marginX.toFixed(1) + ' ' + exitY.toFixed(1) +
        ' L ' +
        marginX.toFixed(1) +
        ' ' +
        curveStartY.toFixed(1) +
        ' C ' +
        marginX.toFixed(1) +
        ' ' +
        c1Y.toFixed(1) +
        ', ' +
        railX.toFixed(1) +
        ' ' +
        c2Y.toFixed(1) +
        ', ' +
        railX.toFixed(1) +
        ' ' +
        s1y.toFixed(1) +
        ' L ' +
        railX.toFixed(1) +
        ' ' +
        s2y.toFixed(1) +
        ' L ' +
        railX.toFixed(1) +
        ' ' +
        s3y.toFixed(1);

      railPath.setAttribute('d', d);
      if (!trail) {
        trail = railPath.cloneNode(false);
        trail.removeAttribute('id');
        trail.removeAttribute('stroke-dasharray');
        trail.setAttribute('stroke', 'rgba(255, 107, 74, 0.8)');
        overlay.appendChild(trail);
      }
      trail.setAttribute('d', d);
      totalLen = railPath.getTotalLength();

      // Pre-sample monotonic-Y lookup table once (zero getPointAtLength calls during scroll)
      lut = new Array(SAMPLES + 1);
      var prevY = -Infinity;
      for (var i = 0; i <= SAMPLES; i++) {
        var frac = i / SAMPLES;
        var pt = railPath.getPointAtLength(frac * totalLen);
        var monoY = Math.max(prevY, pt.y);
        prevY = monoY;
        lut[i] = { x: pt.x, y: monoY };
      }

      var ySpan = Math.max(1, s3y - sy);
      stationTriggers = [
        Math.max(0, Math.min(1, (s1y - sy) / ySpan)),
        Math.max(0, Math.min(1, (s2y - sy) / ySpan)),
        1,
      ];
    }

    // Map scroll progress monotonically to document Y so dot never moves backward in viewport
    function sampleByProgress(p) {
      var clamped = Math.max(0, Math.min(1, p));
      var targetY = startY + (endY - startY) * clamped;

      var lo = 0;
      var hi = SAMPLES;
      while (hi - lo > 1) {
        var mid = (lo + hi) >> 1;
        if (lut[mid].y < targetY) lo = mid;
        else hi = mid;
      }

      var a = lut[lo];
      var b = lut[hi];
      var dy = b.y - a.y;
      var t = dy > 0.0001 ? Math.max(0, Math.min(1, (targetY - a.y) / dy)) : 0;
      return {
        len: ((lo + t) / SAMPLES) * totalLen,
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      };
    }

    var pulseTweenObj = { s: 1 };

    function triggerLandingPulse() {
      if (pulsedOnce) return;
      pulsedOnce = true;
      if (pulseTween) pulseTween.kill();
      pulseTween = gsap.fromTo(
        pulseTweenObj,
        { s: 1 },
        {
          s: 1.58,
          duration: 0.28,
          yoyo: true,
          repeat: 1,
          ease: 'power2.out',
          onUpdate: function () {
            pulseScale = pulseTweenObj.s;
            renderAt(proxy.p);
          },
          onComplete: function () {
            pulseScale = 1;
            renderAt(proxy.p);
          },
        }
      );
      if (waShell) {
        waShell.classList.remove('is-pulsing');
        requestAnimationFrame(function () {
          waShell.classList.add('is-pulsing');
        });
      }
    }

    function renderAt(p) {
      if (!lut.length || !totalLen) return;
      if (p <= 0.006) {
        if (dotVisible) {
          dotVisible = false;
          delete heroDot.dataset.journeyActive;
          travelDot.style.opacity = '0';
          railPath.style.opacity = '0';
          if (trail) trail.style.opacity = '0';
          heroDot.style.opacity = '';
          if (heroGhost) heroGhost.classList.remove('is-visible');
        }
        return;
      }

      if (!dotVisible) {
        dotVisible = true;
        heroDot.dataset.journeyActive = '1';
        heroDot.style.opacity = '0';
        if (heroGhost) heroGhost.classList.add('is-visible');
        travelDot.style.opacity = '1';
      }

      var railOp = Math.min(1, (p - 0.006) * 6);
      railPath.style.opacity = railOp.toFixed(3);

      var pt = sampleByProgress(p);
      trail.style.opacity = '1';
      trail.style.strokeDasharray = totalLen + ' ' + totalLen;
      trail.style.strokeDashoffset = String(totalLen - pt.len);
      var shrinkT = Math.max(0, Math.min(1, (pt.y - startY) / 220));
      var baseScale = startScale + (endScale - startScale) * shrinkT;
      var finalScale = baseScale * pulseScale;

      travelDot.style.transform =
        'translate3d(' +
        pt.x.toFixed(2) +
        'px, ' +
        pt.y.toFixed(2) +
        'px, 0) scale(' +
        finalScale.toFixed(3) +
        ')';

      stations.forEach(function (station, idx) {
        if (idx === 0) {
          setStationActive(station, true);
        } else {
          setStationActive(station, p >= stationTriggers[idx] - 0.018);
        }
      });

      if (p >= 0.982) {
        triggerLandingPulse();
      } else if (p < 0.72) {
        pulsedOnce = false;
      }
    }

    function setupScrub() {
      measurePath();
      if (scrubTween) scrubTween.kill();

      scrubTween = gsap.to(proxy, {
        p: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: heroSection,
          start: 'top top',
          endTrigger: m3,
          end: 'center 52%',
          scrub: 0.45,
          onRefresh: function (self) {
            measurePath();
            proxy.p = self.progress;
            renderAt(proxy.p);
          },
        },
        onUpdate: function () {
          renderAt(proxy.p);
        },
      });

      if (scrubTween.scrollTrigger) {
        proxy.p = scrubTween.scrollTrigger.progress;
      }
      renderAt(proxy.p);
    }

    setupScrub();

    var resizeTimer = null;
    function onResize() {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        if (!window.matchMedia('(min-width: 900px)').matches) return;
        measurePath();
        ScrollTrigger.refresh();
        renderAt(proxy.p);
      }, 150);
    }
    window.addEventListener('resize', onResize, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        if (!window.matchMedia('(min-width: 900px)').matches) return;
        measurePath();
        renderAt(proxy.p);
      });
    }

    return function () {
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      if (scrubTween) scrubTween.kill();
      if (pulseTween) pulseTween.kill();
      delete heroDot.dataset.journeyActive;
      heroDot.style.opacity = '';
      if (heroGhost) heroGhost.classList.remove('is-visible');
      travelDot.style.opacity = '0';
      railPath.style.opacity = '0';
      if (trail) trail.remove();
      trail = null;
      if (railLineDesktop) {
        railLineDesktop.style.bottom = '';
        railLineDesktop.style.height = '';
      }
    };
  });

  // PHONE (< 900px) — exact marker-to-marker rail length and responsive scrubbed GPU tween
  mm.add('(max-width: 899px) and (prefers-reduced-motion: no-preference)', function () {
    var railWrap = document.getElementById('benefits-rail-wrap');
    var railLine = railWrap ? railWrap.querySelector('.benefits-rail-line') : null;
    var mobileDot = document.getElementById('benefits-dot-mobile');
    var m1 = stations[0] ? stations[0].querySelector('.station-marker') : null;
    var m2 = stations[1] ? stations[1].querySelector('.station-marker') : null;
    var m3 = stations[2] ? stations[2].querySelector('.station-marker') : null;
    if (!railWrap || !mobileDot || !m1 || !m2 || !m3) return;

    stations.forEach(prepareStationStrokes);

    var maxTravel = 0;
    var m2Trigger = 0.5;
    var pulsedOnce = false;
    var pulseTween = null;
    var proxy = { p: 0 };

    function measureMobile() {
      var wrapRect = railWrap.getBoundingClientRect();
      var m1Rect = m1.getBoundingClientRect();
      var m2Rect = m2.getBoundingClientRect();
      var m3Rect = m3.getBoundingClientRect();

      var m1CenterY = m1Rect.top + m1Rect.height / 2 - wrapRect.top;
      var m2CenterY = m2Rect.top + m2Rect.height / 2 - wrapRect.top;
      var m3CenterY = m3Rect.top + m3Rect.height / 2 - wrapRect.top;
      var m1CenterX = m1Rect.left + m1Rect.width / 2 - wrapRect.left;

      maxTravel = Math.max(0, m3CenterY - m1CenterY);
      m2Trigger = maxTravel > 0 ? Math.max(0, Math.min(1, (m2CenterY - m1CenterY) / maxTravel)) : 0.5;
      if (railLine) {
        railLine.style.left = (m1CenterX - 1).toFixed(2) + 'px';
        railLine.style.top = m1CenterY.toFixed(2) + 'px';
        railLine.style.bottom = 'auto';
        railLine.style.height = maxTravel.toFixed(2) + 'px';
      }
      mobileDot.style.left = (m1CenterX - 9).toFixed(2) + 'px';
      mobileDot.style.top = (m1CenterY - 9).toFixed(2) + 'px';
    }

    function updateMobileDot() {
      var p = proxy.p;
      gsap.set(mobileDot, { y: p * maxTravel, force3D: true });

      stations.forEach(function (station, idx) {
        if (idx === 0) setStationActive(station, true);
        else if (idx === 1) setStationActive(station, p >= m2Trigger - 0.025);
        else setStationActive(station, p >= 0.96);
      });

      if (p >= 0.97 && !pulsedOnce) {
        pulsedOnce = true;
        if (pulseTween) pulseTween.kill();
        pulseTween = gsap.fromTo(
          mobileDot,
          { scale: 1 },
          { scale: 1.5, duration: 0.28, yoyo: true, repeat: 1, ease: 'power2.out' }
        );
        if (waShell) {
          waShell.classList.remove('is-pulsing');
          requestAnimationFrame(function () {
            waShell.classList.add('is-pulsing');
          });
        }
      } else if (p < 0.7) {
        pulsedOnce = false;
      }
    }

    measureMobile();

    var stTween = gsap.to(proxy, {
      p: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: m1,
        start: 'center 68%',
        endTrigger: m3,
        end: 'center 68%',
        scrub: 0.45,
        onRefresh: function (self) {
          measureMobile();
          proxy.p = self.progress;
          updateMobileDot();
        },
      },
      onUpdate: updateMobileDot,
    });

    if (stTween.scrollTrigger) {
      proxy.p = stTween.scrollTrigger.progress;
    }
    updateMobileDot();

    return function () {
      stTween.kill();
      if (pulseTween) pulseTween.kill();
      gsap.set(mobileDot, { clearProps: 'transform,left,top' });
      if (railLine) {
        railLine.style.left = '';
        railLine.style.top = '';
        railLine.style.bottom = '';
        railLine.style.height = '';
      }
    };
  });

  // REDUCED MOTION
  mm.add('(prefers-reduced-motion: reduce)', function () {
    stations.forEach(function (s) {
      s.classList.add('is-active');
    });
  });
})();
