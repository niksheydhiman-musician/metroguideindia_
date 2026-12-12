(function () {
  'use strict';

  const CITY_PATH_MAP = [
    { key: 'delhi', regex: /\/delhi-metro(?:\/|$)/i },
    { key: 'bengaluru', regex: /\/bengaluru-metro(?:\/|$)/i },
    { key: 'rrts', regex: /\/namo-bharat(?:\/|$)/i }
  ];

  function detectCityKey() {
    const path = window.location.pathname || '';
    const matched = CITY_PATH_MAP.find((c) => c.regex.test(path));
    return matched ? matched.key : 'rrts';
  }

  function normalizeName(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  const AUTOCOMPLETE_BLUR_DELAY = 180;

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function stationNameToSlug(stationName) {
    return String(stationName || '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  const RRTS_ROUTE_SLUG_ALIASES = {
    'bhaisali-bus-adda': 'bhaisali',
    'modi-nagar-north': 'modinagar-north',
    'modi-nagar-south': 'modinagar-south',
    'murad-nagar': 'muradnagar',
    'brahampuri': 'brahmpuri'
  };

  function stationToSlug(station, cityKey) {
    const isStationObject = station && typeof station === 'object';
    const nameSlug = stationNameToSlug(isStationObject ? station.station_name : '');
    let slug = nameSlug;
    if (!slug) {
      const stationId = isStationObject ? station.station_id : station;
      slug = String(stationId || '')
        .replace(/_rrts$/, '')
        .replace(/_meerut_metro$/, '')
        .replace(/_/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase();
    }
    if (cityKey === 'rrts' && RRTS_ROUTE_SLUG_ALIASES[slug]) {
      return RRTS_ROUTE_SLUG_ALIASES[slug];
    }
    return slug;
  }

  function normalizePath(path) {
    return ('/' + String(path || '').replace(/^\/+/, '')).replace(/\/{2,}/g, '/');
  }

  function getCityRouteDirectory(cityKey) {
    if (cityKey === 'delhi') return '/delhi-metro/routes';
    if (cityKey === 'bengaluru') return '/bengaluru-metro/routes';
    return '/routes';
  }

  function getBasePathPrefix() {
    const path = window.location.pathname || '';
    const match = path.match(/^(.*?)(?:\/(?:delhi-metro|bengaluru-metro|namo-bharat)(?:\/|$))/i);
    return match ? match[1] : '';
  }

  function withBasePath(path) {
    const base = getBasePathPrefix();
    return normalizePath((base ? base.replace(/\/+$/, '') : '') + '/' + String(path || '').replace(/^\/+/, ''));
  }

  function buildStaticRouteURL(cityKey, routeSlug) {
    const routeDir = getCityRouteDirectory(cityKey);
    return withBasePath(routeDir + '/' + routeSlug + '.html');
  }

  async function routeFileExists(url) {
    try {
      const headResponse = await fetch(url, { method: 'HEAD', cache: 'no-store' });
      if (headResponse.ok) return true;
      if (headResponse.status !== 405 && headResponse.status !== 501) return false;
    } catch (err) {
      return false;
    }
    try {
      const getResponse = await fetch(url, { method: 'GET', cache: 'no-store', headers: { Range: 'bytes=0-0' } });
      return getResponse.ok;
    } catch (err) {
      return false;
    }
  }

  function loadScriptOnce(src) {
    const url = withBasePath(src);
    const normalizedUrl = url.replace(/\/+$/, '');
    const existing = Array.from(document.querySelectorAll('script[src]')).find((scriptTag) => {
      const scriptSrc = new URL(scriptTag.getAttribute('src') || '', window.location.origin).pathname.replace(/\/+$/, '');
      return scriptSrc === normalizedUrl;
    });
    if (existing) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url;
      script.async = false;
      script.onload = () => {
        script.dataset.loaded = 'true';
        resolve();
      };
      script.onerror = () => reject(new Error('Failed to load ' + url));
      document.head.appendChild(script);
    });
  }

  function ensureInlineResultContainer(anchorEl) {
    const main = anchorEl.closest('main') || document.querySelector('main') || document.body;
    let result = main.querySelector('#route-result');
    if (!result) {
      result = document.createElement('section');
      result.id = 'route-result';
      result.className = 'st-planner-result';
      result.setAttribute('aria-live', 'polite');
      result.hidden = true;
      anchorEl.insertAdjacentElement('afterend', result);
    }
    return result;
  }

  function showPlannerError(container, message) {
    let errEl = container.querySelector('.station-planner-error');
    if (!errEl) {
      errEl = document.createElement('div');
      errEl.className = 'mgi-alert mgi-alert--danger station-planner-error st-planner-error';
      errEl.setAttribute('role', 'alert');
      container.appendChild(errEl);
    }
    errEl.textContent = message;
    errEl.hidden = false;
  }

  function clearPlannerError(container) {
    const errEl = container.querySelector('.station-planner-error');
    if (errEl) {
      errEl.textContent = '';
      errEl.hidden = true;
    }
  }

  function lineBadgeClass(lineId) {
    const id = String(lineId || '').toLowerCase();
    if (id.includes('meerut')) return 'line--meerut-green';
    if (id.includes('rrts')) return 'line--rrts';
    if (id.includes('blue')) return 'line--delhi-blue';
    if (id.includes('yellow')) return 'line--delhi-yellow';
    if (id.includes('red')) return 'line--delhi-red';
    if (id.includes('green')) return 'line--delhi-green';
    if (id.includes('violet')) return 'line--delhi-violet';
    if (id.includes('pink')) return 'line--delhi-pink';
    if (id.includes('magenta')) return 'line--delhi-magenta';
    if (id.includes('grey') || id.includes('gray')) return 'line--delhi-grey';
    if (id.includes('airport')) return 'line--delhi-orange';
    return 'line--delhi-blue';
  }

  function buildCompactSummaryCard(path, payload, distance, fare, time, interchanges) {
    const linesById = new Map((payload.lines || []).map((l) => [l.line_id, l]));
    const usedLineIds = [];
    path.forEach((step) => {
      if (step.line_id && step.line_id !== 'interchange' && !usedLineIds.includes(step.line_id)) {
        usedLineIds.push(step.line_id);
      }
    });
    const badgesHtml = usedLineIds.map((lid) => {
      const line = linesById.get(lid);
      const label = line ? line.line_name : lid;
      return `<span class="mgi-line-badge ${lineBadgeClass(lid)}">${escapeHtml(label)}</span>`;
    }).join('');
    const stopsCount = path.filter((s) => s.line_id !== 'interchange').length;
    const isOpenAttr = (typeof window !== 'undefined' && window.innerWidth <= 640) ? '' : ' open';
    const ixLabel = interchanges === 0 ? 'Direct (no interchange)' : `${interchanges} interchange${interchanges > 1 ? 's' : ''}`;
    const smartCard = Math.round(fare * 0.9);
    const fareText = payload.cityKey === 'delhi' ? `₹${fare} / ₹${smartCard} Smart Card` : `₹${fare}`;

    return [
      `<div class="mgi-card st-planner-summary">`,
      `  <details class="st-planner-details"${isOpenAttr}>`,
      `    <summary><span>Route Summary (${stopsCount} Stops · ${fareText} · ~${time} min)</span><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#chevron-down"></use></svg></summary>`,
      `    <div class="mgi-pill-list">${badgesHtml}</div>`,
      `    <div class="mgi-metric-grid">`,
      `      <div class="mgi-metric-card"><div class="mgi-metric-lbl">Fare</div><div class="mgi-metric-val">${escapeHtml(fareText)}</div></div>`,
      `      <div class="mgi-metric-card"><div class="mgi-metric-lbl">Est. Time &amp; Distance</div><div class="mgi-metric-val">~${time} min · ${distance} km</div></div>`,
      `      <div class="mgi-metric-card"><div class="mgi-metric-lbl">Stops</div><div class="mgi-metric-val">${stopsCount} Stops</div></div>`,
      `      <div class="mgi-metric-card"><div class="mgi-metric-lbl">Interchange</div><div class="mgi-metric-val">${escapeHtml(ixLabel)}</div></div>`,
      `    </div>`,
      `  </details>`,
      `</div>`
    ].join('');
  }

  async function renderInlineFallback(anchorEl, context, fromStation, toStation) {
    const payload = await loadData();
    if (!payload) return false;

    await loadScriptOnce('/js/graphBuilder.js');
    await loadScriptOnce('/js/routeFinder.js');
    await loadScriptOnce('/js/routeUI.js');

    const graphBuilder = (typeof GraphBuilder !== 'undefined') ? GraphBuilder : window.GraphBuilder;
    const routeFinder = (typeof RouteFinder !== 'undefined') ? RouteFinder : window.RouteFinder;
    const routeUI = (typeof RouteUI !== 'undefined') ? RouteUI : window.RouteUI;
    if (!graphBuilder || !routeFinder || !routeUI) return false;

    const graph = graphBuilder.build(payload.connections || []);
    const path = routeFinder.findRoute(graph, fromStation.station_id, toStation.station_id);
    if (!path || !path.length) return false;

    const exactDistance = routeFinder.calcDistance(path, graph, context.cityKey === 'bengaluru' ? 2 : 1);
    const distance = context.cityKey === 'bengaluru' ? Math.round(exactDistance * 10) / 10 : exactDistance;
    const fare = routeFinder.calcFare(path, { cityKey: context.cityKey, distance: exactDistance, fareRules: payload.fareRules });
    const interchanges = path.filter((step) => step.line_id === 'interchange').length;
    const time = routeFinder.calcTime(distance, interchanges);
    const resultEl = ensureInlineResultContainer(anchorEl);

    routeUI.renderRoute('route-result', path, payload.stations || [], payload.interchanges || [], distance, fare, time, payload.lines || [], context.cityKey);
    resultEl.insertAdjacentHTML('afterbegin', buildCompactSummaryCard(path, payload, distance, fare, time, interchanges));
    resultEl.hidden = false;
    setTimeout(() => resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    return true;
  }

  function trackInteraction(action, meta) {
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', 'station_planner_interaction', {
      event_category: 'station_pages',
      event_label: action,
      planner_action: action,
      station_name: meta.stationName,
      planner_placement: meta.placement,
      city_key: meta.cityKey
    });
  }

  function plannerTemplate() {
    return [
      '<div class="sc">',
      '  <div class="fd">',
      '    <label class="fl" for="station-planner-from">From</label>',
      '    <div class="ac-wrap">',
      '      <input id="station-planner-from" type="text" class="ac-input station-planner-from" list="station-planner-options" placeholder="Search origin station…" autocomplete="off" spellcheck="false" aria-label="Origin station">',
      '      <ul class="ac-list station-planner-from-list" hidden></ul>',
      '    </div>',
      '  </div>',
      '  <div class="swap-row">',
      '    <button class="swap station-planner-swap" type="button" title="Swap stations" aria-label="Swap origin and destination stations">',
      '      <svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#swap"></use></svg>',
      '    </button>',
      '  </div>',
      '  <div class="fd">',
      '    <label class="fl" for="station-planner-to">To</label>',
      '    <div class="ac-wrap">',
      '      <input id="station-planner-to" type="text" class="ac-input station-planner-to" list="station-planner-options" placeholder="Search destination station…" autocomplete="off" spellcheck="false" aria-label="Destination station">',
      '      <ul class="ac-list station-planner-list" hidden></ul>',
      '    </div>',
      '  </div>',
      '  <button class="btn-find station-planner-btn" type="button"><span class="btn-label">Find Route</span></button>',
      '</div>',
      '<div class="mgi-alert mgi-alert--danger station-planner-error st-planner-error" role="alert" hidden></div>'
    ].join('');
  }

  function ensureDatalist(doc) {
    let datalist = doc.getElementById('station-planner-options');
    if (!datalist) {
      datalist = doc.createElement('datalist');
      datalist.id = 'station-planner-options';
      doc.body.appendChild(datalist);
    }
    return datalist;
  }

  async function loadData() {
    if (window.DataLoader && typeof window.DataLoader.loadAll === 'function') {
      return window.DataLoader.loadAll();
    }
    return null;
  }

  function resolveStationByName(map, value) {
    const key = normalizeName(value);
    return map.get(key) || null;
  }

  function bindAutocompleteInput(inputEl, listEl, context, onPick) {
    if (!inputEl) return;
    let activeIdx = -1;
    let blurTimer = null;

    const hideList = () => {
      if (!listEl) return;
      listEl.hidden = true;
      listEl.innerHTML = '';
      activeIdx = -1;
    };

    const pickStation = (station) => {
      if (!station) return;
      inputEl.value = station.station_name;
      inputEl.dataset.stationId = station.station_id;
      hideList();
      if (typeof onPick === 'function') onPick(station);
    };

    const renderList = (query) => {
      if (!listEl) return;
      const text = normalizeName(query);
      const filtered = text
        ? context.stationList.filter((station) => normalizeName(station.station_name).includes(text))
        : context.stationList;
      const limited = filtered.slice(0, 20);
      if (!limited.length) {
        hideList();
        return;
      }
      listEl.innerHTML = limited
        .map((station) => `<li data-id="${escapeHtml(station.station_id)}"><span class="ac-name">${escapeHtml(station.station_name)}</span><span class="ac-city">${escapeHtml(station.city || station.system_id || '')}</span></li>`)
        .join('');
      listEl.hidden = false;
      activeIdx = -1;
    };

    inputEl.addEventListener('input', () => {
      if (blurTimer) { clearTimeout(blurTimer); blurTimer = null; }
      inputEl.dataset.stationId = '';
      renderList(inputEl.value);
    });
    inputEl.addEventListener('focus', () => {
      if (blurTimer) { clearTimeout(blurTimer); blurTimer = null; }
      renderList(inputEl.value);
    });
    inputEl.addEventListener('blur', () => {
      if (blurTimer) clearTimeout(blurTimer);
      blurTimer = setTimeout(hideList, AUTOCOMPLETE_BLUR_DELAY);
    });

    if (listEl) {
      listEl.addEventListener('mousedown', (event) => {
        const item = event.target.closest('li[data-id]');
        if (!item) return;
        const station = context.stationById.get(item.getAttribute('data-id'));
        pickStation(station || null);
      });
    }

    inputEl.addEventListener('keydown', (event) => {
      if (!listEl || listEl.hidden) return;
      const items = Array.from(listEl.querySelectorAll('li[data-id]'));
      if (!items.length) return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        activeIdx = Math.min(activeIdx + 1, items.length - 1);
        items.forEach((el, idx) => el.classList.toggle('ac-active', idx === activeIdx));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        activeIdx = activeIdx < 0 ? -1 : Math.max(activeIdx - 1, 0);
        items.forEach((el, idx) => el.classList.toggle('ac-active', idx === activeIdx));
        return;
      }
      if (event.key === 'Enter' && activeIdx >= 0) {
        event.preventDefault();
        inputEl.dataset.justPicked = '1';
        const station = context.stationById.get(items[activeIdx].getAttribute('data-id'));
        pickStation(station || null);
      } else if (event.key === 'Escape') {
        hideList();
      }
    });
  }

  function bindPlanner(container, context) {
    const fromInput = container.querySelector('.station-planner-from');
    const fromList = container.querySelector('.station-planner-from-list');
    const toInput = container.querySelector('.station-planner-to');
    const listEl = container.querySelector('.station-planner-list');
    const swapBtn = container.querySelector('.station-planner-swap');
    const btn = container.querySelector('.station-planner-btn');
    const placement = container.getAttribute('data-planner-placement') || 'unknown';

    if (!fromInput || !toInput || !btn) return;

    fromInput.value = context.currentStationName;
    if (context.currentStation) {
      fromInput.dataset.stationId = context.currentStation.station_id;
      fromInput.value = context.currentStation.station_name;
    }

    let touched = false;
    const markTouched = () => {
      clearPlannerError(container);
      if (touched) return;
      touched = true;
      trackInteraction('focus_destination', {
        stationName: context.currentStationName,
        placement,
        cityKey: context.cityKey
      });
    };

    fromInput.addEventListener('input', () => clearPlannerError(container), { passive: true });
    toInput.addEventListener('focus', markTouched, { passive: true });
    toInput.addEventListener('input', markTouched, { passive: true });

    bindAutocompleteInput(fromInput, fromList, context, () => clearPlannerError(container));
    bindAutocompleteInput(toInput, listEl, context, () => clearPlannerError(container));

    if (swapBtn) {
      swapBtn.addEventListener('click', () => {
        clearPlannerError(container);
        const prevFromVal = fromInput.value;
        const prevFromId = fromInput.dataset.stationId || '';
        fromInput.value = toInput.value;
        fromInput.dataset.stationId = toInput.dataset.stationId || '';
        toInput.value = prevFromVal;
        toInput.dataset.stationId = prevFromId;
        trackInteraction('swap_stations', {
          stationName: context.currentStationName,
          placement,
          cityKey: context.cityKey
        });
      });
    }

    const handleSubmit = async (event) => {
      if (event && typeof event.preventDefault === 'function') {
        event.preventDefault();
      }
      clearPlannerError(container);

      const selectedFrom = context.stationById.get(fromInput.dataset.stationId || '');
      const fromStation = selectedFrom || resolveStationByName(context.stationMap, fromInput.value);
      const selectedTo = context.stationById.get(toInput.dataset.stationId || '');
      const toStation = selectedTo || resolveStationByName(context.stationMap, toInput.value);

      if (!fromStation) {
        showPlannerError(container, 'Please select a valid origin station from the suggestions.');
        return;
      }
      if (!toStation) {
        showPlannerError(container, 'Please select a valid destination station from the suggestions.');
        return;
      }
      if (fromStation.station_id === toStation.station_id || normalizeName(fromStation.station_name) === normalizeName(toStation.station_name)) {
        showPlannerError(container, 'Origin and destination cannot be the same station.');
        return;
      }

      trackInteraction('plan_journey', {
        stationName: fromStation.station_name,
        placement,
        cityKey: context.cityKey
      });

      const routeSlug = stationToSlug(fromStation, context.cityKey) + '-to-' + stationToSlug(toStation, context.cityKey);
      const targetURL = buildStaticRouteURL(context.cityKey, routeSlug);

      btn.disabled = true;
      try {
        const canRedirect = await routeFileExists(targetURL);
        if (canRedirect) {
          window.location.assign(targetURL);
          return;
        }
        const renderedInline = await renderInlineFallback(container, context, fromStation, toStation);
        if (!renderedInline) {
          showPlannerError(container, 'No route found between these stations. Please try another pair.');
        }
      } finally {
        btn.disabled = false;
      }
    };

    btn.addEventListener('click', handleSubmit);
    const parentForm = btn.closest('form');
    if (parentForm) {
      parentForm.addEventListener('submit', handleSubmit);
    }
    toInput.addEventListener('keydown', (event) => {
      if (toInput.dataset.justPicked === '1') {
        delete toInput.dataset.justPicked;
        return;
      }
      if (event.key === 'Enter' && !event.defaultPrevented && (!listEl || listEl.hidden)) {
        handleSubmit(event);
      }
    });
    fromInput.addEventListener('keydown', (event) => {
      if (fromInput.dataset.justPicked === '1') {
        delete fromInput.dataset.justPicked;
        return;
      }
      if (event.key === 'Enter' && !event.defaultPrevented && (!fromList || fromList.hidden)) {
        handleSubmit(event);
      }
    });
  }

  async function initStationPlanner() {
    const plannerRoots = Array.from(document.querySelectorAll('[data-station-planner]'));
    if (!plannerRoots.length) return;

    plannerRoots.forEach((root) => {
      if (!root.querySelector('.station-planner-btn')) {
        root.innerHTML = plannerTemplate();
      }
    });

    const helper = window.MetroGuidePlanner || {};
    const explicitStationName = (plannerRoots[0].getAttribute('data-station-name') || '').trim();
    const rawH1 = ((document.querySelector('h1.rp-title, h1') || {}).textContent || '').trim();
    const fallbackH1 = rawH1.replace(/\s+Metro\s+Station$/i, '').trim();
    const currentStationName = explicitStationName || (typeof helper.resolveCurrentOrigin === 'function'
      ? helper.resolveCurrentOrigin(document)
      : fallbackH1);
    if (!currentStationName) return;

    if (typeof helper.ensureCurrentOrigin === 'function') {
      helper.ensureCurrentOrigin(document, currentStationName);
    }

    const payload = await loadData();
    const stations = Array.isArray(payload && payload.stations) ? payload.stations : [];
    const stationMap = new Map();
    const stationById = new Map();

    stations.forEach((station) => {
      if (!station || !station.station_id || !station.station_name) return;
      stationById.set(station.station_id, station);
      const key = normalizeName(station.station_name);
      if (!key || stationMap.has(key)) return;
      stationMap.set(key, station);
    });

    const cityKey = detectCityKey();
    const dedupedList = cityKey === 'rrts'
      ? Array.from(stationMap.values())
      : Array.from(stationById.values());
    const stationList = dedupedList.sort((a, b) => a.station_name.localeCompare(b.station_name));

    const datalist = ensureDatalist(document);
    datalist.innerHTML = stationList
      .map((station) => '<option value="' + station.station_name.replace(/"/g, '&quot;') + '"></option>')
      .join('');
    const currentStation = resolveStationByName(stationMap, currentStationName) || resolveStationByName(stationMap, fallbackH1);

    const context = {
      cityKey,
      currentStationName,
      currentStation,
      stationMap,
      stationById,
      stationList
    };

    plannerRoots.forEach((root) => bindPlanner(root, context));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStationPlanner);
  } else {
    initStationPlanner();
  }
})();
