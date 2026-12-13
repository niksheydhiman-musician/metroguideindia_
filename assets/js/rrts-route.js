/* ==========================================================================
   MetroGuideIndia — Shared RRTS / Meerut Route Interactions (Deferred)
   Dual-mode color-morphing slider, non-stop ticker touch pause,
   commuter calculator, 1-tap share, and swap fallback.
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Mobile Navigation Drawer
  var menuBtn = document.querySelector('.mgi-menu-btn');
  var drawer = document.getElementById('mgi-mobile-nav');
  if (menuBtn && drawer && !menuBtn.dataset.menuBound) {
    menuBtn.dataset.menuBound = '1';
    menuBtn.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }

  // 2. Non-Stop Trains Ticker touch pause support
  var ticker = document.querySelector('.rrts-ticker');
  if (ticker) {
    ticker.addEventListener('touchstart', function () {
      ticker.classList.add('is-paused');
    }, { passive: true });
    ticker.addEventListener('touchend', function () {
      ticker.classList.remove('is-paused');
    }, { passive: true });
  }

  // 3. Dual-Mode Interactive Train Slider (Red RRTS <-> Green Meerut Metro)
  var trackContainer = document.getElementById('metro-track-container');
  var trackProgress = document.getElementById('metro-track-progress');
  var trainRunner = document.getElementById('metro-train-runner');
  var modeLabel = document.getElementById('slider-mode-label');

  if (trackContainer && trackProgress && trainRunner) {
    var allRows = Array.prototype.slice.call(trackContainer.querySelectorAll('.station-row'));
    var collapseDetails = trackContainer.querySelector('.rrts-stops-collapse');

    function getVisibleRows() {
      return allRows.filter(function (row) {
        return row.offsetParent !== null;
      });
    }

    var initialRows = getVisibleRows();
    var currentStnRow = trackContainer.querySelector('.station-row.is-current-station');
    var initialIdx = currentStnRow ? initialRows.indexOf(currentStnRow) : -1;
    var currentProgress = (initialIdx >= 0 && initialRows.length > 1) ? (initialIdx / (initialRows.length - 1)) : 0;
    var targetScrollProgress = currentProgress;
    var isScrollDriven = true;
    var isManualPinned = initialIdx >= 0;
    var autoFlowPhase = 0;
    var lastFrameTime = performance.now();

    function applySliderSystemColor(systemKey) {
      trackContainer.classList.toggle('is-meerut-mode', systemKey === 'meerut');
    }

    function evaluateScrollMode() {
      var rect = trackContainer.getBoundingClientRect();
      var viewportH = window.innerHeight || document.documentElement.clientHeight;
      var docScrollable = document.documentElement.scrollHeight - viewportH;
      isScrollDriven = rect.height > viewportH * 0.45 && docScrollable > 120;
      if (modeLabel) {
        modeLabel.textContent = reduceMotion
          ? 'Static Route Progress'
          : (isScrollDriven ? 'Scroll-Synced Train' : 'Continuous Train Flow');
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

    function renderTrainPosition(progress) {
      var rows = getVisibleRows();
      if (!rows.length) return;
      var railHeight = Math.max(10, trackContainer.offsetHeight - 48);
      var yOffset = progress * railHeight;
      trackContainer.style.setProperty('--runner-y', yOffset.toFixed(1) + 'px');
      trackContainer.style.setProperty('--runner-scale', progress.toFixed(4));

      var activeIndex = Math.round(progress * (rows.length - 1));
      for (var i = 0; i < allRows.length; i++) {
        allRows[i].classList.remove('is-active');
      }
      var activeRow = rows[activeIndex];
      if (activeRow) {
        activeRow.classList.add('is-active');
        var activeSystem = activeRow.getAttribute('data-system') || 'rrts';
        applySliderSystemColor(activeSystem);
      }
    }

    // Keyboard & click accessibility on station rows
    allRows.forEach(function (row) {
      row.addEventListener('keydown', function (ev) {
        var rows = getVisibleRows();
        var i = rows.indexOf(row);
        if (i < 0) return;
        if (ev.key === 'ArrowDown' && i < rows.length - 1) {
          ev.preventDefault();
          rows[i + 1].focus();
        } else if (ev.key === 'ArrowUp' && i > 0) {
          ev.preventDefault();
          rows[i - 1].focus();
        } else if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          isManualPinned = true;
          currentProgress = rows.length > 1 ? i / (rows.length - 1) : 0;
          renderTrainPosition(currentProgress);
        }
      });
      row.addEventListener('focus', function () {
        var rows = getVisibleRows();
        var i = rows.indexOf(row);
        if (i >= 0 && reduceMotion) {
          renderTrainPosition(rows.length > 1 ? i / (rows.length - 1) : 0);
        }
      });
    });

    if (collapseDetails) {
      collapseDetails.addEventListener('toggle', function () {
        evaluateScrollMode();
        updateScrollTarget();
        renderTrainPosition(currentProgress);
      });
    }

    if (reduceMotion) {
      evaluateScrollMode();
      renderTrainPosition(currentProgress);
    } else {
      if (isManualPinned) {
        evaluateScrollMode();
        renderTrainPosition(currentProgress);
      }
      function animateTrain(now) {
        var dt = Math.min(0.1, (now - lastFrameTime) / 1000);
        lastFrameTime = now;

        if (!isManualPinned) {
          if (isScrollDriven) {
            updateScrollTarget();
            currentProgress += (targetScrollProgress - currentProgress) * Math.min(1, dt * 10);
          } else {
            autoFlowPhase += dt * 0.2;
            if (autoFlowPhase > 1.15) autoFlowPhase = 0;
            var clamped = Math.min(1, autoFlowPhase);
            currentProgress = clamped < 0.5
              ? 2 * clamped * clamped
              : 1 - Math.pow(-2 * clamped + 2, 2) / 2;
          }
          renderTrainPosition(currentProgress);
        }
        requestAnimationFrame(animateTrain);
      }

      window.addEventListener('scroll', function () {
        isManualPinned = false;
        updateScrollTarget();
      }, { passive: true });
      window.addEventListener('resize', function () {
        evaluateScrollMode();
        updateScrollTarget();
      }, { passive: true });

      evaluateScrollMode();
      updateScrollTarget();
      requestAnimationFrame(animateTrain);
    }
  }

  // 4. Interactive Commuter Fare & Eco Savings Calculator
  var calcSec = document.getElementById('commuter-savings-calculator');
  if (calcSec) {
    var baseFare = parseFloat(calcSec.getAttribute('data-fare') || '0');
    var baseCo2 = parseFloat(calcSec.getAttribute('data-co2') || '0');
    var baseFuel = parseFloat(calcSec.getAttribute('data-fuel') || '0');
    var baseTime = parseFloat(calcSec.getAttribute('data-time') || '0');
    var freqButtons = calcSec.querySelectorAll('.freq-pill-btn');
    var stdFareEl = document.getElementById('calc-std-fare');
    var ncmcNoteEl = document.getElementById('calc-ncmc-note');
    var co2El = document.getElementById('calc-co2-saved');
    var fuelNoteEl = document.getElementById('calc-fuel-note');
    var timeTotalEl = document.getElementById('calc-time-total');

    freqButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        freqButtons.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        var trips = parseInt(btn.getAttribute('data-trips') || '1', 10);
        if (stdFareEl) stdFareEl.textContent = '₹' + Math.round(baseFare * trips).toLocaleString('en-IN');
        if (ncmcNoteEl) ncmcNoteEl.textContent = '10% NCMC Loyalty Rebate: ₹' + Math.round(baseFare * 0.9 * trips).toLocaleString('en-IN');
        if (co2El) co2El.textContent = (baseCo2 * trips).toFixed(1) + ' kg';
        if (fuelNoteEl) fuelNoteEl.textContent = (baseFuel * trips).toFixed(1) + ' L fuel saved vs NH-58 drive';
        if (timeTotalEl) {
          var mins = Math.round(baseTime * trips);
          timeTotalEl.textContent = mins >= 120 ? (mins / 60).toFixed(1) + ' hrs' : '~' + mins + ' min';
        }
      });
    });

    var copyBtn = document.getElementById('copy-trip-summary-btn');
    var copyLabel = document.getElementById('copy-trip-btn-label');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var text = copyBtn.getAttribute('data-summary') || '';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            if (copyLabel) copyLabel.textContent = 'Copied to Clipboard';
            setTimeout(function () {
              if (copyLabel) copyLabel.textContent = 'Copy Trip Summary';
            }, 2200);
          }).catch(function () {});
        }
      });
    }
  }

  // 5. Swap Button Fallback
  var swapBtn = document.getElementById('global-swap-btn');
  if (swapBtn) {
    swapBtn.addEventListener('click', function () {
      var src = document.getElementById('global-src-search');
      var dst = document.getElementById('global-dst-search');
      if (src && dst) {
        var tmp = src.value;
        src.value = dst.value;
        dst.value = tmp;
      }
    });
  }
})();
