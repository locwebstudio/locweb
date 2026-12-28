/* Signature motion: travelling coral dot from the full stop after "call" through Benefits stations 1-3 */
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

  // DESKTOP (>= 900px) — detach from full stop after "call", route strictly in empty right gutter & gap above Benefits
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', function () {
    var main = document.getElementById('main');
    var overlay = document.getElementById('journey-overlay');
    var railPath = document.getElementById('journey-rail-path');
    var travelDot = document.getElementById('journey-dot-el');
    var heroDot = document.getElementById('hero-end-dot');
    var heroSection = document.querySelector('.hero');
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
      !workEl ||
      !benefitsEl ||
      !m1 ||
      !m2 ||
      !m3
    ) {
      return;
    }

    stations.forEach(prepareStationStrokes);

    var SAMPLES = 360;
    var lut = [];
    var totalLen = 0;
    var startY = 0;
    var endY = 0;
    var startScale = 0.8;
    var endScale = 0.75; // 24px * 0.75 = 18px diameter
    var stationTriggers = [0.7, 0.85, 0.99];
    var pulsedOnce = false;
    var pulseScale = 1;
    var pulseTween = null;
    var dotVisible = false;
    var scrubTween = null;
    var proxy = { p: 0 };
    var trail = null;
    var restDotDoc = null;

    function measureHeroDotRest(mainRect) {
      // Because .hero can be sticky, measure its un-scrolled resting position once at top or subtract scrollY offset
      var heroRect = heroSection.getBoundingClientRect();
      var dotRect = heroDot.getBoundingClientRect();
      var heroIsStickyTop = heroRect.top <= 1 && heroRect.top >= -1;
      var syInHero = dotRect.top + dotRect.height * 0.72 - heroRect.top;
      var sxInMain = dotRect.left + dotRect.width / 2 - mainRect.left;
      if (heroIsStickyTop && window.scrollY <= 4) {
        restDotDoc = { x: sxInMain, y: syInHero };
      } else if (!restDotDoc) {
        restDotDoc = { x: sxInMain, y: syInHero };
      }
      var periodPx = Math.max(12, Math.min(24, dotRect.width * 0.85));
      startScale = Math.max(0.65, Math.min(0.95, periodPx / 24));
      return restDotDoc;
    }

    function measurePath() {
      var mainRect = main.getBoundingClientRect();
      var workRect = workEl.getBoundingClientRect();
      var workContainer = workEl.querySelector('.container');
      var benefitsRect = benefitsEl.getBoundingClientRect();
      var s1Rect = m1.getBoundingClientRect();
      var s2Rect = m2.getBoundingClientRect();
      var s3Rect = m3.getBoundingClientRect();

      var mainW = Math.round(mainRect.width);
      var mainH = Math.round(mainRect.height);
      overlay.setAttribute('viewBox', '0 0 ' + mainW + ' ' + mainH);

      var dotOrigin = measureHeroDotRest(mainRect);
      var sx = dotOrigin.x;
      var sy = dotOrigin.y;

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

      // Right outer gutter strictly outside Work content (zero text hits!)
      var contentRight = workContainer
        ? workContainer.getBoundingClientRect().right - mainRect.left - 32
        : mainW - 48;
      var rightGutterX = Math.min(mainW - 18, contentRight + 26);

      // Find open vertical channel to the right of hero sub/actions/stats and left of the dental demo card
      var heroSub = heroSection.querySelector('.hero-sub');
      var heroActions = heroSection.querySelector('.hero-actions');
      var heroStats = heroSection.querySelector('.hero-stats-bar');
      var demoCard = heroSection.querySelector('.hero-demo-card');

      var leftObstructionRight = sx;
      [heroSub, heroActions, heroStats].forEach(function (el) {
        if (!el) return;
        var br = el.getBoundingClientRect();
        // Only count elements below sy that the vertical drop passes beside
        if (br.bottom - mainRect.top > sy) {
          leftObstructionRight = Math.max(leftObstructionRight, br.right - mainRect.left);
        }
      });

      var cardLeft = demoCard ? demoCard.getBoundingClientRect().left - mainRect.left : Infinity;
      var channelX = Math.max(sx, leftObstructionRight + 22);
      // Stay cleanly left of the dental demo card when there is room between subheading and card
      if (cardLeft - 24 > leftObstructionRight + 16) {
        channelX = Math.min(channelX, cardLeft - 24);
      }
      channelX = Math.min(channelX, rightGutterX);

      // Turn right strictly inside the empty opaque sand top padding of #work (covers sticky hero & demo card!)
      var workTop = workRect.top - mainRect.top;
      var workEyebrow = workEl.querySelector('.eyebrow');
      var workEyebrowTop = workEyebrow ? workEyebrow.getBoundingClientRect().top - mainRect.top : workTop + 96;
      var workTurnY = Math.max(workTop + 34, Math.min(workEyebrowTop - 32, (workTop + workEyebrowTop) / 2));

      // Sweep across to Benefits station rail strictly inside the empty navy band above Benefits content
      // (Never measure sticky .benefits-intro — use non-sticky .benefits-grid / station 1 top!)
      var benefitsTop = benefitsRect.top - mainRect.top;
      var benefitsGrid = benefitsEl.querySelector('.benefits-grid');
      var gridTop = benefitsGrid ? benefitsGrid.getBoundingClientRect().top - mainRect.top : s1y;
      var station1Top = stations[0] ? stations[0].getBoundingClientRect().top - mainRect.top : s1y;
      var benefitsContentTop = Math.min(gridTop, station1Top, s1y - 24);
      var bandTop = benefitsTop + 26;
      var bandMid = Math.max(bandTop, Math.min(benefitsContentTop - 28, (bandTop + benefitsContentTop) / 2));
      bandMid = Math.min(bandMid, Math.max(bandTop, s1y - 32));
      var rBand = Math.max(0, Math.min(28, s1y - bandMid, (rightGutterX - railX) / 2));

      var d;
      if (channelX < rightGutterX - 36 && Math.abs(channelX - sx) < 480) {
        var r1 = Math.max(0, Math.min(28, (channelX - sx) / 2));
        var r2 = 28;
        d =
          'M ' + sx.toFixed(1) + ' ' + sy.toFixed(1) +
          ' L ' + (channelX - r1).toFixed(1) + ' ' + sy.toFixed(1) +
          ' Q ' + channelX.toFixed(1) + ' ' + sy.toFixed(1) +
          ' ' + channelX.toFixed(1) + ' ' + (sy + r1).toFixed(1) +
          ' L ' + channelX.toFixed(1) + ' ' + (workTurnY - r2).toFixed(1) +
          ' Q ' + channelX.toFixed(1) + ' ' + workTurnY.toFixed(1) +
          ' ' + (channelX + r2).toFixed(1) + ' ' + workTurnY.toFixed(1) +
          ' L ' + (rightGutterX - r2).toFixed(1) + ' ' + workTurnY.toFixed(1) +
          ' Q ' + rightGutterX.toFixed(1) + ' ' + workTurnY.toFixed(1) +
          ' ' + rightGutterX.toFixed(1) + ' ' + (workTurnY + r2).toFixed(1) +
          ' L ' + rightGutterX.toFixed(1) + ' ' + (bandMid - rBand).toFixed(1) +
          ' Q ' + rightGutterX.toFixed(1) + ' ' + bandMid.toFixed(1) +
          ' ' + (rightGutterX - rBand).toFixed(1) + ' ' + bandMid.toFixed(1) +
          ' L ' + (railX + rBand).toFixed(1) + ' ' + bandMid.toFixed(1) +
          ' Q ' + railX.toFixed(1) + ' ' + bandMid.toFixed(1) +
          ' ' + railX.toFixed(1) + ' ' + (bandMid + rBand).toFixed(1) +
          ' L ' + railX.toFixed(1) + ' ' + s1y.toFixed(1) +
          ' L ' + railX.toFixed(1) + ' ' + s2y.toFixed(1) +
          ' L ' + railX.toFixed(1) + ' ' + s3y.toFixed(1);
      } else {
        d =
          'M ' + sx.toFixed(1) + ' ' + sy.toFixed(1) +
          ' L ' + sx.toFixed(1) + ' ' + (workTurnY - 28).toFixed(1) +
          ' Q ' + sx.toFixed(1) + ' ' + workTurnY.toFixed(1) +
          ' ' + (sx + 28).toFixed(1) + ' ' + workTurnY.toFixed(1) +
          ' L ' + (rightGutterX - 28).toFixed(1) + ' ' + workTurnY.toFixed(1) +
          ' Q ' + rightGutterX.toFixed(1) + ' ' + workTurnY.toFixed(1) +
          ' ' + rightGutterX.toFixed(1) + ' ' + (workTurnY + 28).toFixed(1) +
          ' L ' + rightGutterX.toFixed(1) + ' ' + (bandMid - rBand).toFixed(1) +
          ' Q ' + rightGutterX.toFixed(1) + ' ' + bandMid.toFixed(1) +
          ' ' + (rightGutterX - rBand).toFixed(1) + ' ' + bandMid.toFixed(1) +
          ' L ' + (railX + rBand).toFixed(1) + ' ' + bandMid.toFixed(1) +
          ' Q ' + railX.toFixed(1) + ' ' + bandMid.toFixed(1) +
          ' ' + railX.toFixed(1) + ' ' + (bandMid + rBand).toFixed(1) +
          ' L ' + railX.toFixed(1) + ' ' + s1y.toFixed(1) +
          ' L ' + railX.toFixed(1) + ' ' + s2y.toFixed(1) +
          ' L ' + railX.toFixed(1) + ' ' + s3y.toFixed(1);
      }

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

      lut = new Array(SAMPLES + 1);
      var prevY = -Infinity;
      for (var i = 0; i <= SAMPLES; i++) {
        var frac = i / SAMPLES;
        var pt = railPath.getPointAtLength(frac * totalLen);
        var monoY = Math.max(prevY, pt.y);
        prevY = monoY;
        lut[i] = { x: pt.x, y: monoY, len: frac * totalLen };
      }

      var ySpan = Math.max(1, s3y - sy);
      stationTriggers = [
        Math.max(0, Math.min(1, (s1y - sy) / ySpan)),
        Math.max(0, Math.min(1, (s2y - sy) / ySpan)),
        1,
      ];
    }

    function sampleByProgress(p) {
      var clamped = Math.max(0, Math.min(1, p));
      // Use path-length progress for smooth travel across both horizontal sweeps and vertical drops
      var targetLen = clamped * totalLen;
      var lo = 0;
      var hi = SAMPLES;
      while (hi - lo > 1) {
        var mid = (lo + hi) >> 1;
        if (lut[mid].len < targetLen) lo = mid;
        else hi = mid;
      }
      var a = lut[lo];
      var b = lut[hi];
      var dl = b.len - a.len;
      var t = dl > 0.0001 ? Math.max(0, Math.min(1, (targetLen - a.len) / dl)) : 0;
      return {
        len: targetLen,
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
          heroDot.style.opacity = '';
          travelDot.style.opacity = '0';
          railPath.style.opacity = '0';
          if (trail) trail.style.opacity = '0';
        }
        return;
      }

      if (!dotVisible) {
        dotVisible = true;
        heroDot.style.opacity = '0.28';
        travelDot.style.opacity = '1';
      }

      var railOp = Math.min(1, (p - 0.006) * 8);
      railPath.style.opacity = railOp.toFixed(3);

      var pt = sampleByProgress(p);
      trail.style.opacity = '1';
      trail.style.strokeDasharray = totalLen + ' ' + totalLen;
      trail.style.strokeDashoffset = String(totalLen - pt.len);

      var yFrac = Math.max(0, Math.min(1, (pt.y - startY) / Math.max(1, endY - startY)));
      var shrinkT = Math.max(0, Math.min(1, p * 4));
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
          setStationActive(station, yFrac >= stationTriggers[idx] - 0.018);
        }
      });

      if (p >= 0.985) {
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
          trigger: workEl,
          start: 'top bottom',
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
        restDotDoc = null;
        measurePath();
        ScrollTrigger.refresh();
        renderAt(proxy.p);
      }, 150);
    }
    window.addEventListener('resize', onResize, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        if (!window.matchMedia('(min-width: 900px)').matches) return;
        restDotDoc = null;
        measurePath();
        renderAt(proxy.p);
      });
    }

    return function () {
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      if (scrubTween) scrubTween.kill();
      if (pulseTween) pulseTween.kill();
      heroDot.style.opacity = '';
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
