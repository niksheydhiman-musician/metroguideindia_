/* ==========================================================================
   MetroGuideIndia — Delhi Metro Route Pages Interactive Script
   Includes: Mobile Menu, FAQ Accordion, Dual-Mode Metro Train Tracker,
             Commuter Fare Savings Calculator, and 1-Tap Trip Copy.
   ========================================================================== */
(function () {
  'use strict';

  if (document.body.classList.contains('blr-page')) {
    document.documentElement.dataset.system = 'bengaluru-metro';
    var loadBlrScripts = function () {
      if (!document.querySelector('script[src*="/assets/js/scripts.js"]')) {
        var s = document.createElement('script');
        s.src = '/assets/js/scripts.js';
        s.defer = true;
        document.body.appendChild(s);
      }
    };
    if (document.readyState === 'complete') loadBlrScripts();
    else window.addEventListener('load', loadBlrScripts, { once: true });
  }

  // 1. Mobile Navigation Drawer
  var menuBtn = document.querySelector('.mgi-menu-btn');
  var mobileDrawer = document.getElementById('mgi-mobile-nav');
  if (menuBtn && mobileDrawer) {
    menuBtn.addEventListener('click', function () {
      var isOpen = mobileDrawer.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // 2. FAQ Accordion (Keyboard & Screen-Reader Accessible)
  document.querySelectorAll('.mgi-faq-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var expanded = this.getAttribute('aria-expanded') === 'true';
      this.setAttribute('aria-expanded', String(!expanded));
      var item = this.closest('.mgi-faq-item');
      var ans = item ? item.querySelector('.mgi-faq-answer') : null;
      if (ans) ans.hidden = expanded;
      var icon = this.querySelector('.mgi-faq-icon');
      if (icon && !icon.querySelector('svg')) {
        icon.textContent = expanded ? '+' : '−';
      }
    });
  });

  // 3. Commuter Fare Savings Calculator (100% KB-Driven Data Attributes)
  var savingsSection = document.getElementById('commuter-savings-companion');
  if (savingsSection) {
    var freqButtons = savingsSection.querySelectorAll('.freq-pill-btn');
    var smartFareEl = document.getElementById('calc-smart-fare');
    var tokenCompareEl = document.getElementById('calc-token-compare');
    var offpeakFareEl = document.getElementById('calc-offpeak-fare');
    var sundayFareEl = document.getElementById('calc-sunday-fare');

    var fareMode = savingsSection.getAttribute('data-fare-mode') || 'standard';
    var baseToken = parseInt(savingsSection.getAttribute('data-token-fare') || '0', 10);
    var baseSmart = parseInt(savingsSection.getAttribute('data-smart-fare') || '0', 10);
    var baseOffpeak = parseInt(savingsSection.getAttribute('data-offpeak-fare') || '0', 10);
    var baseSunday = parseInt(savingsSection.getAttribute('data-sunday-fare') || '0', 10);

    var blrTokenEl = document.getElementById('calc-token-fare');
    var blrPeakEl = document.getElementById('calc-peak-fare');
    var blrPeakSaveEl = document.getElementById('calc-peak-save');
    var blrOffpeakEl = document.getElementById('calc-offpeak-fare');
    var blrOffpeakSaveEl = document.getElementById('calc-offpeak-save');

    function updateSavingsDisplay(trips) {
      if (fareMode === 'bengaluru' && baseToken > 0) {
        var bToken = baseToken * trips;
        var bPeak = baseSmart * trips;
        var bOff = baseOffpeak * trips;
        if (blrTokenEl) blrTokenEl.textContent = '₹' + bToken.toLocaleString('en-IN');
        if (blrPeakEl) blrPeakEl.textContent = '₹' + bPeak.toLocaleString('en-IN');
        if (blrPeakSaveEl) blrPeakSaveEl.textContent = 'You save ₹' + (bToken - bPeak).toLocaleString('en-IN') + ' vs token';
        if (blrOffpeakEl) blrOffpeakEl.textContent = '₹' + bOff.toLocaleString('en-IN');
        if (blrOffpeakSaveEl) blrOffpeakSaveEl.textContent = 'You save ₹' + (bToken - bOff).toLocaleString('en-IN') + ' vs token';
        return;
      }
      if (fareMode !== 'standard' || baseToken <= 0 || baseSmart <= 0) return;
      var totalSmart = baseSmart * trips;
      var totalToken = baseToken * trips;
      var totalSaved = totalToken - totalSmart;
      var totalOffpeak = baseOffpeak * trips;
      var totalSunday = baseSunday * trips;

      if (smartFareEl) smartFareEl.textContent = '₹' + totalSmart.toLocaleString('en-IN');
      if (tokenCompareEl) {
        tokenCompareEl.textContent = 'Save ₹' + totalSaved.toLocaleString('en-IN') + ' vs Token (₹' + totalToken.toLocaleString('en-IN') + ')';
      }
      if (offpeakFareEl && baseOffpeak > 0) {
        offpeakFareEl.textContent = '₹' + totalOffpeak.toLocaleString('en-IN');
      }
      if (sundayFareEl && baseSunday > 0) {
        sundayFareEl.textContent = '₹' + totalSunday.toLocaleString('en-IN');
      }
    }

    freqButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        freqButtons.forEach(function (b) { b.classList.remove('active'); });
        this.classList.add('active');
        var trips = parseInt(this.getAttribute('data-trips') || '1', 10);
        updateSavingsDisplay(trips);
      });
    });

    // 1-Tap Copy Trip Summary
    var copyBtn = document.getElementById('copy-trip-summary-btn');
    var copyBtnLabel = document.getElementById('copy-trip-btn-label');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var rawSummary = copyBtn.getAttribute('data-copy-summary') || document.title;
        var summaryText = rawSummary + '\n' + window.location.href;
        var doneLabel = function () {
          if (copyBtnLabel) {
            copyBtnLabel.textContent = 'Copied Summary!';
            setTimeout(function () {
              copyBtnLabel.textContent = 'Copy Trip Summary';
            }, 2200);
          }
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(summaryText).then(doneLabel).catch(function () {
            fallbackCopy(summaryText, doneLabel);
          });
        } else {
          fallbackCopy(summaryText, doneLabel);
        }
      });
    }
  }

  function fallbackCopy(text, onDone) {
    var tempArea = document.createElement('textarea');
    tempArea.value = text;
    tempArea.setAttribute('readonly', '');
    tempArea.style.position = 'fixed';
    tempArea.style.opacity = '0';
    document.body.appendChild(tempArea);
    tempArea.select();
    try {
      document.execCommand('copy');
      onDone();
    } catch (e) {
      // Ignore if clipboard blocked
    }
    document.body.removeChild(tempArea);
  }

  // 4. Interactive Dual-Mode Metro Train Tracker (Single Clean Implementation)
  var trackContainer = document.getElementById('metro-track-container');
  var trackRail = document.getElementById('metro-track-rail');
  var trackProgress = document.getElementById('metro-track-progress');
  var trainRunner = document.getElementById('metro-train-runner');
  var stationRows = Array.prototype.slice.call(document.querySelectorAll('.station-row'));
  var modeLabel = document.getElementById('metro-mode-label');

  if (!trackContainer || !trackRail || !trackProgress || !trainRunner || stationRows.length === 0) {
    return;
  }

  var LINE_THEMES = {
    'red line': {
      accent: '#dc2626', titleColor: '#991b1b', bg: '#fef2f2', activeBg: '#fee2e2',
      border: '#fecaca', shadow: 'rgba(220, 38, 38, 0.22)',
      pill: 'linear-gradient(145deg, #b91c1c 0%, #dc2626 100%)', contrast: '#ffffff',
      ring: 'rgba(220, 38, 38, 0.32)'
    },
    'yellow line': {
      accent: '#eab308', titleColor: '#92400e', bg: '#fefce8', activeBg: '#fef9c3',
      border: '#fde047', shadow: 'rgba(234, 179, 8, 0.25)',
      pill: 'linear-gradient(145deg, #ca8a04 0%, #eab308 100%)', contrast: '#0f172a',
      ring: 'rgba(234, 179, 8, 0.38)'
    },
    'blue line': {
      accent: '#2563eb', titleColor: '#1e3a8a', bg: '#eff6ff', activeBg: '#dbeafe',
      border: '#bfdbfe', shadow: 'rgba(37, 99, 235, 0.22)',
      pill: 'linear-gradient(145deg, #1d4ed8 0%, #2563eb 100%)', contrast: '#ffffff',
      ring: 'rgba(37, 99, 235, 0.32)'
    },
    'green line': {
      accent: '#16a34a', titleColor: '#166534', bg: '#f0fdf4', activeBg: '#dcfce7',
      border: '#bbf7d0', shadow: 'rgba(22, 163, 74, 0.22)',
      pill: 'linear-gradient(145deg, #15803d 0%, #16a34a 100%)', contrast: '#ffffff',
      ring: 'rgba(22, 163, 74, 0.32)'
    },
    'violet line': {
      accent: '#7c3aed', titleColor: '#5b21b6', bg: '#f5f3ff', activeBg: '#ede9fe',
      border: '#ddd6fe', shadow: 'rgba(124, 58, 237, 0.22)',
      pill: 'linear-gradient(145deg, #6d28d9 0%, #7c3aed 100%)', contrast: '#ffffff',
      ring: 'rgba(124, 58, 237, 0.32)'
    },
    'pink line': {
      accent: '#db2777', titleColor: '#9d174d', bg: '#fdf2f8', activeBg: '#fce7f3',
      border: '#fbcfe8', shadow: 'rgba(219, 39, 119, 0.22)',
      pill: 'linear-gradient(145deg, #be185d 0%, #db2777 100%)', contrast: '#ffffff',
      ring: 'rgba(219, 39, 119, 0.32)'
    },
    'magenta line': {
      accent: '#9333ea', titleColor: '#6b21a8', bg: '#faf5ff', activeBg: '#f3e8ff',
      border: '#e9d5ff', shadow: 'rgba(147, 51, 234, 0.22)',
      pill: 'linear-gradient(145deg, #7e22ce 0%, #9333ea 100%)', contrast: '#ffffff',
      ring: 'rgba(147, 51, 234, 0.32)'
    },
    'magenta north': {
      accent: '#9333ea', titleColor: '#6b21a8', bg: '#faf5ff', activeBg: '#f3e8ff',
      border: '#e9d5ff', shadow: 'rgba(147, 51, 234, 0.22)',
      pill: 'linear-gradient(145deg, #7e22ce 0%, #9333ea 100%)', contrast: '#ffffff',
      ring: 'rgba(147, 51, 234, 0.32)'
    },
    'orange line': {
      accent: '#ea5808', titleColor: '#9a3412', bg: '#fff7ed', activeBg: '#ffedd5',
      border: '#fed7aa', shadow: 'rgba(234, 88, 8, 0.22)',
      pill: 'linear-gradient(145deg, #c2410c 0%, #ea5808 100%)', contrast: '#ffffff',
      ring: 'rgba(234, 88, 8, 0.32)'
    },
    'airport express': {
      accent: '#ea5808', titleColor: '#9a3412', bg: '#fff7ed', activeBg: '#ffedd5',
      border: '#fed7aa', shadow: 'rgba(234, 88, 8, 0.22)',
      pill: 'linear-gradient(145deg, #c2410c 0%, #ea5808 100%)', contrast: '#ffffff',
      ring: 'rgba(234, 88, 8, 0.32)'
    },
    'grey line': {
      accent: '#4b5563', titleColor: '#1f2937', bg: '#f8fafc', activeBg: '#f1f5f9',
      border: '#cbd5e1', shadow: 'rgba(75, 85, 99, 0.20)',
      pill: 'linear-gradient(145deg, #374151 0%, #4b5563 100%)', contrast: '#ffffff',
      ring: 'rgba(75, 85, 99, 0.30)'
    },
    'aqua line': {
      accent: '#0891b2', titleColor: '#155e75', bg: '#ecfeff', activeBg: '#cffafe',
      border: '#a5f3fc', shadow: 'rgba(8, 145, 178, 0.22)',
      pill: 'linear-gradient(145deg, #0e7490 0%, #0891b2 100%)', contrast: '#ffffff',
      ring: 'rgba(8, 145, 178, 0.32)'
    },
    'rapid metro': {
      accent: '#0284c7', titleColor: '#075985', bg: '#f0f9ff', activeBg: '#e0f2fe',
      border: '#bae6fd', shadow: 'rgba(2, 132, 199, 0.22)',
      pill: 'linear-gradient(145deg, #0369a1 0%, #0284c7 100%)', contrast: '#ffffff',
      ring: 'rgba(2, 132, 199, 0.32)'
    },
    'purple line': {
      accent: '#7B1FA2', titleColor: '#5E147D', bg: '#FAF5FC', activeBg: '#F3E5F5',
      border: '#CE93D8', shadow: 'rgba(123, 31, 162, 0.22)',
      pill: 'linear-gradient(145deg, #5E147D 0%, #7B1FA2 100%)', contrast: '#ffffff',
      ring: 'rgba(123, 31, 162, 0.34)'
    }
  };

  if (document.body.classList.contains('blr-page')) {
    LINE_THEMES['green line'] = {
      accent: '#2E7D32', titleColor: '#1F5B22', bg: '#F6FBF7', activeBg: '#E8F5E9',
      border: '#A5D6A7', shadow: 'rgba(46, 125, 50, 0.22)',
      pill: 'linear-gradient(145deg, #1F5B22 0%, #2E7D32 100%)', contrast: '#ffffff',
      ring: 'rgba(46, 125, 50, 0.34)'
    };
    LINE_THEMES['yellow line'] = {
      accent: '#F57F17', titleColor: '#6E4800', bg: '#FFFDF5', activeBg: '#FFFDE7',
      border: '#FBC02D', shadow: 'rgba(245, 127, 23, 0.22)',
      pill: 'linear-gradient(145deg, #C65F00 0%, #F57F17 100%)', contrast: '#ffffff',
      ring: 'rgba(245, 127, 23, 0.34)'
    };
  }

  function getLineTheme(lineName) {
    var key = (lineName || 'yellow line').toLowerCase().trim();
    for (var k in LINE_THEMES) {
      if (Object.prototype.hasOwnProperty.call(LINE_THEMES, k) && key.indexOf(k) !== -1) {
        return LINE_THEMES[k];
      }
    }
    return LINE_THEMES['yellow line'];
  }

  var stationThemes = stationRows.map(function (row) {
    var lineAttr = row.getAttribute('data-line') || 'Yellow Line';
    var theme = getLineTheme(lineAttr);
    var nextLine = row.getAttribute('data-next-line');
    if (nextLine) {
      var nextTheme = getLineTheme(nextLine);
      row.style.setProperty('--station-next-accent', nextTheme.accent);
      row.style.setProperty('--station-next-color', nextTheme.titleColor);
    }
    return { row: row, theme: theme, activeTheme: nextLine ? getLineTheme(nextLine) : theme };
  });

  var lastAppliedTheme = null;
  function applyActiveTrackTheme(theme) {
    if (!theme || theme === lastAppliedTheme) return;
    lastAppliedTheme = theme;
    trackContainer.style.setProperty('--active-line-color', theme.accent);
    trackContainer.style.setProperty('--active-line-pill', theme.pill);
    trackContainer.style.setProperty('--active-line-contrast', theme.contrast);
    trackContainer.style.setProperty('--active-line-ring', theme.ring);
  }

  applyActiveTrackTheme(stationThemes[0].activeTheme);

  var prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var currentProgress = 0;
  var targetScrollProgress = 0;
  var isScrollDriven = false;
  var lastScrollTime = 0;
  var autoFlowPhase = 0;
  var lastFrameTime = performance.now();
  var cachedRailHeight = 100;
  var lastActiveIndex = -1;
  var lastRenderedScale = '';
  var lastRenderedY = '';
  var isVisible = !('IntersectionObserver' in window);
  var rafId = null;

  function evaluateScrollMode() {
    cachedRailHeight = Math.max(10, trackContainer.offsetHeight - 44);
    var rect = trackContainer.getBoundingClientRect();
    var viewportH = window.innerHeight || document.documentElement.clientHeight;
    var docScrollable = document.documentElement.scrollHeight - viewportH;

    isScrollDriven = (window.innerWidth < 768 && docScrollable > 120) || (rect.height > viewportH * 0.45 && docScrollable > 120);

    if (modeLabel) {
      modeLabel.textContent = prefersReducedMotion
        ? 'Station Route Sequence'
        : (isScrollDriven ? 'Scroll-Synced Metro' : 'Continuous Metro Flow');
    }
  }

  function updateScrollTarget() {
    var rect = trackContainer.getBoundingClientRect();
    var viewportH = window.innerHeight || document.documentElement.clientHeight;
    var startTrigger = viewportH * 0.62;
    var endTrigger = viewportH * 0.28;
    var travelDistance = rect.height + (startTrigger - endTrigger);

    if (travelDistance <= 0) {
      targetScrollProgress = 0;
      return;
    }
    var raw = (startTrigger - rect.top) / travelDistance;
    targetScrollProgress = Math.max(0, Math.min(1, raw));
  }

  trackProgress.style.height = '100%';
  trackProgress.style.transformOrigin = 'top center';

  function renderMetroPosition(progress) {
    var clamped = Math.max(0, Math.min(1, progress));
    var offsetY = (clamped * cachedRailHeight).toFixed(1) + 'px';
    var scaleStr = 'scaleY(' + clamped.toFixed(4) + ')';

    if (offsetY !== lastRenderedY) {
      trainRunner.style.transform = 'translate3d(-50%, calc(-50% + ' + offsetY + '), 0)';
      lastRenderedY = offsetY;
    }
    if (scaleStr !== lastRenderedScale) {
      trackProgress.style.transform = scaleStr;
      lastRenderedScale = scaleStr;
    }

    var activeIndex = Math.round(clamped * (stationRows.length - 1));
    if (activeIndex !== lastActiveIndex && stationThemes[activeIndex]) {
      if (lastActiveIndex >= 0 && stationThemes[lastActiveIndex]) {
        stationThemes[lastActiveIndex].row.classList.remove('is-active');
      }
      stationThemes[activeIndex].row.classList.add('is-active');
      applyActiveTrackTheme(stationThemes[activeIndex].activeTheme);
      lastActiveIndex = activeIndex;
    }
  }

  function animateMetro(now) {
    rafId = null;
    if (!isVisible) return;

    var dt = Math.min(0.1, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (prefersReducedMotion) {
      renderMetroPosition(targetScrollProgress);
      return;
    }

    var recentlyScrolled = (now - lastScrollTime) < 1800;

    if (isScrollDriven) {
      var delta = targetScrollProgress - currentProgress;
      if (Math.abs(delta) < 0.001) {
        currentProgress = targetScrollProgress;
        renderMetroPosition(currentProgress);
        return;
      }
      currentProgress += delta * Math.min(1, dt * 10);
    } else {
      autoFlowPhase += dt * 0.20;
      if (autoFlowPhase > 1.18) autoFlowPhase = 0;
      var clampedPhase = Math.min(1, autoFlowPhase);
      var eased = clampedPhase < 0.5
        ? 2 * clampedPhase * clampedPhase
        : 1 - Math.pow(-2 * clampedPhase + 2, 2) / 2;

      if (recentlyScrolled && targetScrollProgress > 0.05) {
        currentProgress += (targetScrollProgress - currentProgress) * Math.min(1, dt * 8);
      } else {
        currentProgress = eased;
      }
    }

    renderMetroPosition(currentProgress);
    rafId = requestAnimationFrame(animateMetro);
  }

  function ensureRunning() {
    if (prefersReducedMotion) {
      renderMetroPosition(targetScrollProgress);
      return;
    }
    if (isVisible && rafId === null) {
      lastFrameTime = performance.now();
      rafId = requestAnimationFrame(animateMetro);
    }
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        isVisible = entry.isIntersecting;
        if (isVisible) {
          evaluateScrollMode();
          updateScrollTarget();
          ensureRunning();
        } else if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      });
    }, { rootMargin: '120px 0px' });
    io.observe(trackContainer);
  }

  window.addEventListener('scroll', function () {
    lastScrollTime = performance.now();
    updateScrollTarget();
    if (prefersReducedMotion) renderMetroPosition(targetScrollProgress);
    else ensureRunning();
  }, { passive: true });

  window.addEventListener('resize', function () {
    evaluateScrollMode();
    updateScrollTarget();
    if (prefersReducedMotion) renderMetroPosition(targetScrollProgress);
    else ensureRunning();
  }, { passive: true });

  requestAnimationFrame(function () {
    evaluateScrollMode();
    updateScrollTarget();
    renderMetroPosition(0);
    if (isVisible) ensureRunning();
  });

  // Keyboard navigation & details collapse recalibration
  stationRows.forEach(function (row, idx) {
    row.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown' && idx + 1 < stationRows.length) {
        ev.preventDefault();
        stationRows[idx + 1].focus();
      } else if (ev.key === 'ArrowUp' && idx > 0) {
        ev.preventDefault();
        stationRows[idx - 1].focus();
      } else if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        var p = stationRows.length > 1 ? idx / (stationRows.length - 1) : 0;
        currentProgress = p;
        renderMetroPosition(p);
      }
    });
  });

  var collapseDetails = trackContainer.querySelectorAll('.blr-stops-collapse');
  collapseDetails.forEach(function (dtl) {
    dtl.addEventListener('toggle', function () {
      evaluateScrollMode();
      updateScrollTarget();
      renderMetroPosition(currentProgress);
    });
  });
})();
