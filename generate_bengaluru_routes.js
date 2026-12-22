const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const ROUTES_DIR = path.join(ROOT, 'bengaluru-metro/routes');
const STATIONS_DIR = path.join(ROOT, 'bengaluru-metro/stations');
const kb = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/namma-metro-kb.json'), 'utf8'));
const baseline = JSON.parse(fs.readFileSync(path.join(ROOT, 'seo-baseline/bengaluru/baseline.json'), 'utf8'));

const LINES = Object.fromEntries(kb.operational_lines.map(l => [l.lineId, l]));
const HUBS = Object.fromEntries(kb.interchangeHubs.map(h => [h.stationId, h]));
const STATIONS = Object.fromEntries(kb.stations.map(s => [s.id, s]));
const ALIASES = kb.stationMappings;

const EXISTING_STATION_PAGES = new Set(
  fs.existsSync(STATIONS_DIR)
    ? fs.readdirSync(STATIONS_DIR).filter(f => f.endsWith('.html') && f !== 'index.html')
    : []
);

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveStationId(slug) {
  const id = ALIASES[slug] || slug;
  if (!STATIONS[id]) throw new Error(`Unknown station slug "${slug}" -> "${id}"`);
  return id;
}

function stationPageHref(stId, slugHint) {
  const candidates = [
    slugHint ? `${slugHint}.html` : '',
    `${stId}.html`,
    `${stId.replace(/-station.*$/, '')}.html`,
    `${stId.replace(/^city-railway-station-ksr-bengaluru$/, 'city-railway-station')}.html`
  ].filter(Boolean);
  for (const c of candidates) {
    if (EXISTING_STATION_PAGES.has(c)) return `/bengaluru-metro/stations/${c}`;
  }
  return null;
}

// Build undirected graph from KB interstationDistances
const GRAPH = {};
for (const [lineId, edges] of Object.entries(kb.interstationDistances)) {
  for (const e of edges) {
    const a = e.fromStationId, b = e.toStationId;
    const km = Number(e.distanceKm);
    if (!GRAPH[a]) GRAPH[a] = [];
    if (!GRAPH[b]) GRAPH[b] = [];
    GRAPH[a].push({ to: b, line: lineId, km });
    GRAPH[b].push({ to: a, line: lineId, km });
  }
}

// Symmetric shortest path (minimum interchanges first, then minimum distance)
function computeRouteSegments(startId, endId) {
  if (startId === endId) return [];
  const best = new Map();
  const queue = [{ changes: 0, km: 0, id: startId, prevLine: '', path: [] }];
  while (queue.length) {
    queue.sort((x, y) => (x.changes - y.changes) || (x.km - y.km) || x.id.localeCompare(y.id));
    const cur = queue.shift();
    const k = `${cur.id}::${cur.prevLine}`;
    const prevBest = best.get(k);
    if (prevBest && (prevBest.changes < cur.changes || (prevBest.changes === cur.changes && prevBest.km <= cur.km + 1e-9))) {
      continue;
    }
    best.set(k, { changes: cur.changes, km: cur.km });
    if (cur.id === endId) {
      const segs = [];
      for (const step of cur.path) {
        if (!segs.length || segs[segs.length - 1].line !== step.line) {
          segs.push({ line: step.line, ids: [step.from, step.to] });
        } else {
          segs[segs.length - 1].ids.push(step.to);
        }
      }
      return segs;
    }
    for (const e of (GRAPH[cur.id] || [])) {
      const nc = cur.changes + (cur.prevLine && cur.prevLine !== e.line ? 1 : 0);
      const nk = Number((cur.km + e.km).toFixed(6));
      queue.push({ changes: nc, km: nk, id: e.to, prevLine: e.line, path: [...cur.path, { from: cur.id, to: e.to, line: e.line }] });
    }
  }
  throw new Error(`No route found between ${startId} and ${endId}`);
}

function getSegmentDistance(segs) {
  let total = 0;
  for (const seg of segs) {
    const edgeMap = new Map();
    for (const e of kb.interstationDistances[seg.line]) {
      edgeMap.set([e.fromStationId, e.toStationId].sort().join('__'), Number(e.distanceKm));
    }
    for (let i = 0; i < seg.ids.length - 1; i++) {
      const key = [seg.ids[i], seg.ids[i + 1]].sort().join('__');
      total += edgeMap.get(key) || 0;
    }
  }
  return Number(total.toFixed(2));
}

function getOfficialFare(distanceKm) {
  const slab = kb.fares.distanceSlabs.find(s => s.maxDistanceKm === null || distanceKm <= s.maxDistanceKm);
  if (!slab) throw new Error(`No fare slab for ${distanceKm} km`);
  return {
    token: slab.tokenFare,
    peakCard: slab.smartCardPeakFare,
    offPeakCard: slab.smartCardOffPeakFare,
    qr: slab.qrTicketFare
  };
}

function getPlatformText(st, lineId, ids, isArrival = false) {
  const order = LINES[lineId].stationsOrder;
  const forward = order.indexOf(ids[ids.length - 1]) > order.indexOf(ids[0]);
  const terminalName = STATIONS[order[forward ? order.length - 1 : 0]].name;
  const choices = (st.directionalPlatforms || []).filter(p => p.line === lineId);
  if (isArrival && st.id === order[forward ? order.length - 1 : 0]) {
    const termPlat = choices.find(p => /termin|reversal|arrivals/i.test(p.direction || ''));
    if (termPlat) return `Platform ${termPlat.platformNumber}`;
  }
  const match = choices.find(p => (p.direction || '').toLowerCase().includes(terminalName.toLowerCase()));
  return match ? `Platform ${match.platformNumber}` : 'Follow station platform signs';
}

function getDirectionTerminal(lineId, ids) {
  const order = LINES[lineId].stationsOrder;
  const forward = order.indexOf(ids[ids.length - 1]) > order.indexOf(ids[0]);
  return STATIONS[order[forward ? order.length - 1 : 0]].name;
}

function getTransferInstruction(prevLine, nextLine, hubIds) {
  const hub = HUBS[hubIds[0]];
  const nextPlat = getPlatformText(STATIONS[hubIds[0]], nextLine, hubIds);
  const nextDir = getDirectionTerminal(nextLine, hubIds);
  let levelNote = `${LINES[prevLine].lineName} to ${LINES[nextLine].lineName} via concourse`;
  if (hub && hub.id === 'majestic') {
    const lvl = { PURPLE: 'Underground Level 2', GREEN: 'Underground Level 1' };
    levelNote = `${lvl[prevLine] || LINES[prevLine].lineName} (${LINES[prevLine].lineName}) to ${lvl[nextLine] || LINES[nextLine].lineName} (${LINES[nextLine].lineName})`;
  } else if (hub && hub.id === 'rv-road') {
    levelNote = `${LINES[prevLine].lineName} to ${LINES[nextLine].lineName} via cross-platform concourse`;
  }
  const walkMin = hub ? hub.transferTimeMinutes : 4;
  return `Allow about ${walkMin} minutes. Follow signs from ${levelNote}; board ${nextPlat} towards ${nextDir}.`;
}

function getLineOperatingHours(segs) {
  const lineIds = segs.length ? [...new Set(segs.map(s => s.line))] : ['PURPLE'];
  if (lineIds.length === 1 && lineIds[0] === 'YELLOW') {
    const t = LINES.YELLOW.timings;
    return { monSat: t.monSatDisplay, sunday: `${t.sundayFirst} – 10:42 PM / 11:55 PM`, monSatShort: '05:05/06:00 AM – 11:55 PM' };
  }
  if (lineIds.length === 1 && lineIds[0] === 'PURPLE') {
    const t = LINES.PURPLE.timings;
    return { monSat: `${t.monSatFirst} – ${t.lastTrain} (Mon early ${t.monEarlyStart})`, sunday: `${t.sundayFirst} – ${t.lastTrain}`, monSatShort: '05:00 AM – 11:05 PM' };
  }
  return {
    monSat: `${kb.serviceTimings.mondayToSaturday.firstTrain} – ${kb.serviceTimings.mondayToSaturday.lastTrain}`,
    sunday: `${kb.serviceTimings.sundayAndHolidays.firstTrain} – ${kb.serviceTimings.sundayAndHolidays.lastTrain}`,
    monSatShort: '05:00 AM – 11:00 PM'
  };
}

function lineSlugClass(lineId) {
  return lineId.toLowerCase();
}

function formatInr(n) {
  return '₹' + Number(n).toLocaleString('en-IN');
}

function buildGateCard(st, roleBadge, roleCls, stationSlug) {
  const href = stationPageHref(st.id, stationSlug);
  const titleHtml = href ? `<a href="${esc(href)}">${esc(st.name)}</a>` : esc(st.name);
  const gatesHtml = (st.gates || []).map(g =>
    `<div class="mgi-gate-row"><strong>${esc(g.gate)}</strong><span>${esc(g.direction)}</span></div>`
  ).join('\n              ');
  const p = st.parking || {};
  const parkingText = p.available
    ? `Parking capacity: ${p.twoWheelerCapacity || 0} two-wheelers, ${p.fourWheelerCapacity || 0} cars and ${p.bicycleCapacity || 0} bicycles`
    : `Parking capacity: No vehicle parking listed; bicycle capacity ${p.bicycleCapacity || 0}`;
  const feederText = st.feederBusAvailable
    ? 'Feeder bus connection available; check the gate directions and current BMTC services.'
    : 'Check BMTC for current feeder connections.';
  const nearby = (st.landmarks || []).join(', ');
  const footerLink = href ? `<p class="mgi-gate-meta"><a href="${esc(href)}">View full ${esc(st.name)} station guide</a></p>` : '';

  return `<div class="mgi-card mgi-gate-station-card">
            <div>
              <div class="mgi-gate-header">
                <h3>${titleHtml}</h3>
                <span class="mgi-badge ${roleCls}">${esc(roleBadge)}</span>
              </div>
              <div class="mgi-gate-list">
                ${gatesHtml}
              </div>
            </div>
            <div>
              <p class="mgi-gate-meta"><strong>Nearby:</strong> ${esc(nearby)}.</p>
              <p class="mgi-gate-meta"><strong>Feeder &amp; Parking:</strong> ${esc(feederText)} ${esc(parkingText)}.</p>
              ${footerLink}
            </div>
          </div>`;
}

function buildStationSliderSection(segs, origin, destination, originSlug, destSlug, reverseUrl, reverseLabel, baselineHeadings, reverseRel = '') {
  if (!segs.length) return '';
  const lineNames = segs.map(s => LINES[s.line].lineName).join(' + ');
  const totalStops = segs.reduce((sum, s, i) => sum + s.ids.length - (i > 0 ? 1 : 0), 0);
  const firstSeg = segs[0], lastSeg = segs[segs.length - 1];
  const origPlat = getPlatformText(origin, firstSeg.line, firstSeg.ids, false);
  const origDir = getDirectionTerminal(firstSeg.line, firstSeg.ids);
  const destPlat = getPlatformText(destination, lastSeg.line, lastSeg.ids, true);

  // Build full stop list in HTML (with middle collapse only when >= 12 intermediate stations to stay compact while still keeping every stop in HTML)
  const rows = [];
  let globalIdx = 0;
  for (let sIdx = 0; sIdx < segs.length; sIdx++) {
    const seg = segs[sIdx];
    const lName = LINES[seg.line].lineName;
    const lCls = lineSlugClass(seg.line);
    const lDir = getDirectionTerminal(seg.line, seg.ids);
    const isLastSeg = sIdx === segs.length - 1;

    for (let j = 0; j < seg.ids.length; j++) {
      if (sIdx > 0 && j === 0) continue; // Transfer station rendered at end of incoming segment
      const stId = seg.ids[j];
      const st = STATIONS[stId];
      const isOrigin = sIdx === 0 && j === 0;
      const isDest = isLastSeg && j === seg.ids.length - 1;
      const isXchange = !isLastSeg && j === seg.ids.length - 1;
      const nextSeg = isXchange ? segs[sIdx + 1] : null;
      const nextLineAttr = nextSeg ? ` data-next-line="${esc(LINES[nextSeg.line].lineName)}"` : '';
      const activeCls = isOrigin ? ' is-active' : '';

      let actionBadge = `<span class="station-stop-num">Stop ${globalIdx + 1}</span>`;
      let extraMeta = `<span class="city-tag">Towards ${esc(lDir)}</span>`;
      let ixCallout = '';
      if (isOrigin) {
        actionBadge = '<span class="badge-endpoint badge-endpoint--origin">Origin · Board</span>';
        extraMeta = `<span class="platform-pill">${esc(origPlat)}</span><span class="city-tag">Towards ${esc(origDir)}</span>`;
      } else if (isDest) {
        actionBadge = '<span class="badge-endpoint badge-endpoint--dest">Destination · Alight</span>';
        extraMeta = `<span class="platform-pill">Alight ${esc(destPlat)}</span><span class="city-tag">${esc((st.gates || []).map(g => g.gate).join(', '))}</span>`;
      } else if (isXchange && nextSeg) {
        const nextLineName = LINES[nextSeg.line].lineName;
        const txText = getTransferInstruction(seg.line, nextSeg.line, nextSeg.ids);
        actionBadge = '<span class="badge-endpoint badge-endpoint--xchange">Change Here</span>';
        extraMeta = `<span class="station-line-badge station-line-badge--next"><span class="station-line-dot" aria-hidden="true"></span>${esc(nextLineName)}</span>`;
        ixCallout = `<div class="station-ix-callout"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#interchange"></use></svg><span>${esc(txText)}</span></div>`;
      }

      const stHref = stationPageHref(st.id);
      const stNameHtml = stHref ? `<a href="${esc(stHref)}">${esc(st.name)}</a>` : esc(st.name);

      rows.push({
        isEdgeOrXchange: isOrigin || isDest || isXchange,
        segIdx: sIdx,
        html: `<div class="station-row${activeCls}" data-line="${esc(lName)}"${nextLineAttr} tabindex="0">
              <span class="station-node-dot" aria-hidden="true"></span>
              <div class="station-row-inner">
                <div class="station-meta-left">
                  <span class="station-name-text">${stNameHtml}</span>
                  <div class="station-badges-row">
                    <span class="blr-line-pill blr-line-pill--${lCls}">${esc(lName)}</span>
                    ${extraMeta}
                  </div>
                  ${ixCallout}
                </div>
                ${actionBadge}
              </div>
            </div>`
      });
      globalIdx++;
    }
  }

  // Build visible vs collapsible intermediate rows so all stops remain in static HTML
  const rowsHtml = [];
  if (rows.length <= 12) {
    rowsHtml.push(...rows.map(r => r.html));
  } else {
    // Keep Origin, Transfer(s), Destination and nearby stops visible, intermediate runs in open/toggleable <details>
    let segBuffer = [];
    const flushBuffer = () => {
      if (segBuffer.length <= 4) {
        rowsHtml.push(...segBuffer.map(r => r.html));
      } else {
        rowsHtml.push(segBuffer[0].html);
        const mid = segBuffer.slice(1, -1);
        rowsHtml.push(`<details class="blr-stops-collapse">
              <summary><span>Show ${mid.length} intermediate stations</span><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#chevron-down"></use></svg></summary>
              ${mid.map(r => r.html).join('\n              ')}
            </details>`);
        rowsHtml.push(segBuffer[segBuffer.length - 1].html);
      }
      segBuffer = [];
    };
    for (const r of rows) {
      if (r.isEdgeOrXchange) {
        flushBuffer();
        rowsHtml.push(r.html);
      } else {
        segBuffer.push(r);
      }
    }
    flushBuffer();
  }

  // Compact semantic step summary preserving baseline headings cleanly (Board at / Change at / Arrive at)
  const stepHeadingsHtml = [];
  stepHeadingsHtml.push(`<div class="rc-step-summary-item"><h2>Board at ${esc(origin.name)}</h2><p>${esc(LINES[firstSeg.line].lineName)} · <strong>${esc(origPlat)}</strong> towards ${esc(origDir)}</p></div>`);
  const middleTotal = totalStops - 2;
  const hadIntermediateHeading = (baselineHeadings || []).some(h => h.text === 'Intermediate stops');
  if (middleTotal > 0 && (middleTotal <= 6 || hadIntermediateHeading)) {
    const shownMid = (segs.length > 1 && firstSeg.ids.length - 2 > 0) ? (firstSeg.ids.length - 2) : middleTotal;
    stepHeadingsHtml.push(`<div class="rc-step-summary-item"><h2>Intermediate stops</h2><p>${shownMid} intermediate stop${shownMid === 1 ? '' : 's'}${segs.length > 1 ? ` before ${STATIONS[segs[1].ids[0]].name} interchange` : ' along the route sequence below'}</p></div>`);
  }
  for (let i = 1; i < segs.length; i++) {
    const hubSt = STATIONS[segs[i].ids[0]];
    stepHeadingsHtml.push(`<div class="rc-step-summary-item"><h2>Change at ${esc(hubSt.name)}</h2><p>${esc(getTransferInstruction(segs[i - 1].line, segs[i].line, segs[i].ids))}</p></div>`);
  }
  stepHeadingsHtml.push(`<div class="rc-step-summary-item"><h2>Arrive at ${esc(destination.name)}</h2><p>${esc(LINES[lastSeg.line].lineName)} · <strong>${esc(destPlat)}</strong></p></div>`);

  return `<section id="interactive-route-section" class="mgi-card dr-card dr-card-gap" aria-label="Full station sequence">
        <div class="dr-seq-header">
          <h2 class="dr-seq-title">Full ${esc(lineNames)} Station Sequence</h2>
          <span id="metro-mode-badge" class="dr-mode-badge">
            <span class="dr-mode-dot" aria-hidden="true"></span>
            <span id="metro-mode-label">Station Route Sequence</span>
          </span>
        </div>
        <p class="dr-seq-sub">${totalStops} stations total from ${esc(origin.name)} to ${esc(destination.name)} (${esc(lineNames)}).</p>
        <div class="blr-step-bar">
          ${stepHeadingsHtml.join('\n          ')}
        </div>
        <div id="metro-track-container" class="metro-track-container">
          <div id="metro-track-rail" class="metro-track-rail" aria-hidden="true">
            <div id="metro-track-progress" class="metro-track-progress"></div>
          </div>
          <div id="metro-train-runner" class="metro-train-runner" aria-hidden="true">
            <div class="metro-train-pill">
              <svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#train"></use></svg>
            </div>
          </div>
          ${rowsHtml.join('\n          ')}
        </div>
        <div class="track-footer-actions">
          <a class="reverse-pill-btn" href="/bengaluru-metro/">Plan Another Route</a>
          <a class="mgi-btn-primary" href="${esc(reverseUrl)}"${reverseRel}>
            <svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#swap"></use></svg>
            <span>${esc(reverseLabel)}</span>
          </a>
        </div>
      </section>`;
}

function buildHorizontalRouteMap(segs) {
  if (!segs.length) return '';
  const items = [];
  const usedLines = new Set();
  for (let sIdx = 0; sIdx < segs.length; sIdx++) {
    const seg = segs[sIdx];
    const lCls = lineSlugClass(seg.line);
    usedLines.add(seg.line);
    for (let j = 0; j < seg.ids.length; j++) {
      if (sIdx > 0 && j === 0) continue;
      const st = STATIONS[seg.ids[j]];
      const isOrig = sIdx === 0 && j === 0;
      const isDest = sIdx === segs.length - 1 && j === seg.ids.length - 1;
      const isX = !isDest && sIdx < segs.length - 1 && j === seg.ids.length - 1;
      const cls = [
        'mgi-stn',
        `mgi-stn--${lCls}`,
        isOrig ? 'origin' : '',
        isDest ? 'current' : '',
        isX ? 'xchange mgi-stn--xchange' : ''
      ].filter(Boolean).join(' ');
      const tag = isOrig ? '<span class="mgi-you start">ORIGIN</span>' : (isDest ? '<span class="mgi-you">DEST</span>' : '');
      items.push(`<div class="${cls}" role="listitem">${tag}<div class="dot" aria-hidden="true"></div><span class="sname">${esc(st.name)}</span></div>`);
      if (!isDest) {
        const nextSegLine = (isX && segs[sIdx + 1]) ? lineSlugClass(segs[sIdx + 1].line) : lCls;
        items.push(`<div class="mgi-conn mgi-conn--${nextSegLine}" aria-hidden="true"></div>`);
      }
    }
  }
  const legendItems = [...usedLines].map(l =>
    `<span><i class="mgi-dot-${lineSlugClass(l)}" aria-hidden="true"></i> Namma Metro ${esc(LINES[l].lineName)}</span>`
  );
  legendItems.push('<span><i class="mgi-dot-brand" aria-hidden="true"></i> Destination Station</span>');

  return `<section id="schematic" aria-label="Route Map">
          <div class="mgi-sec-head">
            <div class="mgi-sec-line"></div>
            <h2 class="mgi-sec-title">Route Map: Namma Metro Track</h2>
            <div class="mgi-sec-line"></div>
          </div>
          <div class="mgi-card mgi-map-outer">
            <div class="mgi-map-scroll">
              <div class="mgi-map-track" role="list" aria-label="Namma Metro route track">
                ${items.join('\n                ')}
              </div>
            </div>
            <div class="mgi-map-legend">
              ${legendItems.join('\n              ')}
            </div>
          </div>
        </section>`;
}

function generatePage(file, logs) {
  const b = baseline[file];
  if (!b) throw new Error(`Missing baseline entry for ${file}`);

  const stem = file.replace(/\.html$/, '');
  const [originSlug, destSlug] = stem.split('-to-');
  const originId = resolveStationId(originSlug);
  const airport = destSlug === 'airport';
  const destId = airport ? (originSlug === 'kr-puram' ? 'krishnarajapura-kr-puram' : 'central-silk-board') : resolveStationId(destSlug);
  const origin = STATIONS[originId];
  const destination = STATIONS[destId];
  const same = origin.id === destination.id;
  const segs = same ? [] : computeRouteSegments(origin.id, destination.id);
  const distExact = segs.length ? getSegmentDistance(segs) : 0;
  const distDisp = distExact.toFixed(1);
  const fares = segs.length ? getOfficialFare(distExact) : null;

  let minutes = null;
  if (segs.length) {
    minutes = segs.reduce((acc, s) => acc + (s.ids.length - 1) * 2, 0)
      + segs.slice(1).reduce((acc, s) => acc + (HUBS[s.ids[0]]?.transferTimeMinutes || 4), 0);
    if (!airport && new Set([origin.id, destination.id]).has('whitefield-kadugodi') && new Set([origin.id, destination.id]).has('challaghatta')) {
      minutes = 75;
    }
  }

  const originName = originSlug === 'orion-mall' ? 'Orion Mall' : origin.name;
  const destName = airport ? 'Kempegowda International Airport' : (destSlug === 'orion-mall' ? 'Orion Mall' : destination.name);
  const routeTitleName = `${originName} to ${destName}`;
  const canonical = b.canonical || `https://metroguideindia.com/bengaluru-metro/routes/${file}`;

  const transferCount = Math.max(0, segs.length - 1);
  const transferLabel = transferCount === 0 ? 'Direct' : `${transferCount} Interchange${transferCount > 1 ? 's' : ''}`;
  const lineLabel = segs.map(s => LINES[s.line].lineName).join(' / ');
  const lineClasses = segs.map(s => lineSlugClass(s.line));
  const hours = getLineOperatingHours(segs);

  // CTR Title & Meta Description (Phase 3 approved formula, only claiming Gates when verified)
  const oldTokenFare = (b.facts && b.facts.tokenFare) || '';
  const hasVerifiedGates = Boolean((origin.gates && origin.gates.length) || (destination.gates && destination.gates.length));
  let newTitle = b.title;
  let newDesc = b.metaDescription;
  if (segs.length && fares) {
    newTitle = airport
      ? `${routeTitleName}: Metro to ${destination.name} & Airport Bus (2026)`
      : `${originName} to ${destName} Metro Route: ${formatInr(fares.token)} Fare, ${minutes} Min, First/Last Train${hasVerifiedGates ? ' & Gates' : ''} (2026)`;
    newDesc = airport
      ? `${routeTitleName}: metro to ${destination.name} is ${distDisp} km, ~${minutes} min, ${formatInr(fares.token)} token fare (Smart Card ${formatInr(fares.peakCard)} peak / ${formatInr(fares.offPeakCard)} off-peak); connect to BMTC Vayu Vajra airport bus.`
      : `${originName} to ${destName} Namma Metro (${lineLabel}): ${formatInr(fares.token)} token (Smart Card ${formatInr(fares.peakCard)} peak / ${formatInr(fares.offPeakCard)} off-peak), ${distDisp} km, ~${minutes} min, ${transferLabel}. ${hours.monSatShort}${hasVerifiedGates ? ', entry/exit gates' : ''}.`;
  } else {
    newTitle = `${originName} to ${destName} Metro Station Guide${hasVerifiedGates ? ' & Gates' : ''} (2026)`;
  }

  if (newTitle !== b.title || newDesc !== b.metaDescription) {
    logs.titleMetaChanges.push({ file, oldTitle: b.title, newTitle, oldDesc: b.metaDescription, newDesc });
  }
  if (oldTokenFare && fares && formatInr(fares.token) !== oldTokenFare) {
    logs.valueChanges.push({ file, field: 'Token Fare', oldVal: oldTokenFare, newVal: formatInr(fares.token), source: 'https://www.bmrc.co.in/ (active Feb 2025 FFC ₹10–₹90 slabs)' });
  }
  if (b.facts.cardQrNote && fares) {
    const newCardNote = `Smart Card: ${formatInr(fares.peakCard)} peak / ${formatInr(fares.offPeakCard)} off-peak`;
    if (!b.facts.cardQrNote.includes(formatInr(fares.peakCard)) || b.facts.cardQrNote.includes('.')) {
      logs.valueChanges.push({ file, field: 'Smart Card & QR Policy', oldVal: b.facts.cardQrNote, newVal: newCardNote, source: 'https://www.bmrc.co.in/ (nearest-rupee rounding; QR at token fare)' });
    }
  }

  // Reverse URL check
  const revFile = `${destSlug}-to-${originSlug}.html`;
  const hasRevFile = fs.existsSync(path.join(ROUTES_DIR, revFile));
  const reverseUrl = hasRevFile
    ? `/bengaluru-metro/routes/${revFile}`
    : ((!airport && !same) ? `/route.html?city=bengaluru&from=${encodeURIComponent(destination.id)}&to=${encodeURIComponent(origin.id)}` : '/bengaluru-metro/');
  const reverseRel = !hasRevFile && reverseUrl.startsWith('/route.html') ? ' rel="nofollow"' : '';
  const reverseLabel = `Reverse Route (${destName} to ${originName})`;

  // Alerts for Airport / Orion Mall
  let alertHtml = '';
  if (airport) {
    alertHtml = `<div class="blr-official-note"><p class="blr-official-copy"><strong>Airport connection:</strong> The Blue Line airport corridor is under construction. Connect via KR Puram or Central Silk Board to BMTC Vayu Vajra airport feeder buses; this page covers only the metro portion to ${esc(destination.name)}. Confirm bus times and fares with BMTC.</p></div>`;
  } else if (originSlug === 'orion-mall' || destSlug === 'orion-mall') {
    alertHtml = `<div class="blr-official-note"><p class="blr-official-copy"><strong>Skybridge access:</strong> Orion Mall connects to Sandal Soap Factory station via the Brigade Gateway skybridge; follow local signs.</p></div>`;
  }

  // Hero & Summary Metrics
  const pillsHtml = segs.length
    ? [...new Set(segs.map(s => s.line))].map(l =>
        `<span class="corridor-pill corridor-pill--${lineSlugClass(l)}"><span class="corridor-pill-dot" aria-hidden="true"></span> ${esc(LINES[l].lineName)} (BMRCL)</span>`
      ).join('')
    : `<span class="corridor-pill corridor-pill--green"><span class="corridor-pill-dot" aria-hidden="true"></span> Namma Metro Hub Connection</span>`;
  const transferPill = segs.length
    ? `<span class="corridor-pill corridor-pill--direct">${transferCount === 0 ? 'Direct Train · No Interchange' : esc(transferLabel)}</span>`
    : `<span class="corridor-pill corridor-pill--direct">Local Station Connection</span>`;

  const subLine = segs.length
    ? `Namma Metro (BMRCL) · ${lineLabel} · ${distDisp} km · ~${minutes} min · ${formatInr(fares.token)} Token Fare · ${transferLabel}`
    : `Namma Metro (BMRCL) · No metro ride required`;

  let heroSummaryHtml = '';
  if (segs.length && fares) {
    const firstSeg = segs[0], lastSeg = segs[segs.length - 1];
    const totalStops = segs.reduce((acc, s, i) => acc + s.ids.length - (i > 0 ? 1 : 0), 0);
    const freqText = [...new Set(segs.map(s => `${LINES[s.line].lineName}: ${LINES[s.line].timings.frequencyPeak}`))].join(' / ');
    const origPlat = getPlatformText(origin, firstSeg.line, firstSeg.ids, false);
    const origDir = getDirectionTerminal(firstSeg.line, firstSeg.ids);

    heroSummaryHtml = `<div class="dr-card dr-card-gap">
        <div class="mgi-metric-grid">
          <div class="mgi-metric-card">
            <div class="mgi-metric-lbl"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#map-pin"></use></svg> Distance</div>
            <div class="mgi-metric-val">${distDisp} km</div>
            <div class="mgi-metric-sub">${totalStops} Stations Total${airport ? ' · Metro portion' : ''}</div>
          </div>
          <div class="mgi-metric-card">
            <div class="mgi-metric-lbl"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#ticket"></use></svg> Token Fare</div>
            <div class="mgi-metric-val">${formatInr(fares.token)}</div>
            <div class="mgi-metric-sub">Smart Card: ${formatInr(fares.peakCard)} peak / ${formatInr(fares.offPeakCard)} off-peak · QR: ${formatInr(fares.qr)}</div>
          </div>
          <div class="mgi-metric-card">
            <div class="mgi-metric-lbl"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#clock"></use></svg> Est. Time</div>
            <div class="mgi-metric-val">~${minutes} min</div>
            <div class="mgi-metric-sub">${transferCount === 0 ? `Direct ${esc(LINES[firstSeg.line].lineName)}` : esc(transferLabel)}</div>
          </div>
          <div class="mgi-metric-card">
            <div class="mgi-metric-lbl"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#train"></use></svg> Peak Frequency</div>
            <div class="mgi-metric-val">${esc(freqText)}</div>
            <div class="mgi-metric-sub">Towards ${esc(origDir)}</div>
          </div>
        </div>
        <div class="ops-strip">
          <div class="ops-box">
            <svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#stairs"></use></svg>
            <div><strong>Boarding Platform</strong><span>${esc(origPlat)} · Towards ${esc(origDir)}</span></div>
          </div>
          <div class="ops-box">
            <svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#clock"></use></svg>
            <div><strong>Mon–Sat Operating Hours</strong><span>${esc(hours.monSatShort)}</span></div>
          </div>
          <div class="ops-box">
            <svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#calendar"></use></svg>
            <div><strong>Sunday &amp; Holiday Hours</strong><span>${esc(hours.sunday)}</span></div>
          </div>
        </div>
      </div>`;
  } else {
    heroSummaryHtml = `<div class="dr-card dr-card-gap">
        <div class="rc-step-summary-item"><h2>${esc(origin.name)}</h2><p>No metro ride is needed for this connection. ${esc((origin.gates || []).map(g => `${g.gate}: ${g.direction}`).join('; '))}.</p></div>
      </div>`;
  }

  const sliderSectionHtml = buildStationSliderSection(segs, origin, destination, originSlug, destSlug, reverseUrl, reverseLabel, b.headings, reverseRel);

  // Calculator section
  let calcSectionHtml = '';
  if (segs.length && fares) {
    const peakSave = fares.token - fares.peakCard;
    const offSave = fares.token - fares.offPeakCard;
    const firstSeg = segs[0];
    const origPlat = getPlatformText(origin, firstSeg.line, firstSeg.ids, false);
    const origDir = getDirectionTerminal(firstSeg.line, firstSeg.ids);
    const destGatesStr = (destination.gates || []).map(g => `${g.gate} (${g.direction})`).join(' · ');
    const copyText = `Namma Metro (${lineLabel}): ${originName} → ${destName} | Distance & Time: ${distDisp} km (~${minutes} min, ${transferLabel}) | Boarding: ${origin.name} ${origPlat} (towards ${origDir}) | Fare: ${formatInr(fares.token)} Token/QR, ${formatInr(fares.peakCard)} Peak Card, ${formatInr(fares.offPeakCard)} Off-Peak Card | Exit Gates: ${destGatesStr}`;

    calcSectionHtml = `<section id="commuter-savings-companion" class="mgi-card dr-card dr-card-gap" data-fare-mode="bengaluru" data-token-fare="${fares.token}" data-smart-fare="${fares.peakCard}" data-offpeak-fare="${fares.offPeakCard}" aria-label="Namma Metro Fare and Smart Card Savings Calculator">
        <div class="dr-calc-top">
          <div class="blr-calc-head-left">
            <div class="mgi-icon-wrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#ticket"></use></svg></div>
            <div>
              <h3 class="blr-calc-head-title">Namma Metro Fare &amp; Smart Card Savings Calculator</h3>
              <p class="blr-calc-head-sub">Compare ${formatInr(fares.token)} Token/QR vs 5% Peak (${formatInr(fares.peakCard)}) &amp; 10% Off-Peak (${formatInr(fares.offPeakCard)}) Smart Card / NCMC</p>
            </div>
          </div>
          <span class="mgi-badge mgi-b-green">Off-Peak: Start–08h, 12–16h, 21h–Close &amp; Sun</span>
        </div>
        <div class="blr-calc-label">Select Travel Frequency</div>
        <div class="blr-freq-row" id="commute-freq-selector">
          <button type="button" class="freq-pill-btn active" data-trips="1"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#ticket"></use></svg><span>Single Trip (1x)</span></button>
          <button type="button" class="freq-pill-btn" data-trips="2"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#swap"></use></svg><span>Daily Round Trip (2x)</span></button>
          <button type="button" class="freq-pill-btn" data-trips="12"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#calendar"></use></svg><span>Weekly 6 Days (12 trips)</span></button>
          <button type="button" class="freq-pill-btn" data-trips="48"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#fare"></use></svg><span>Monthly 24 Workdays (48 trips)</span></button>
        </div>
        <div class="blr-calc-results">
          <div class="blr-calc-card">
            <div class="blr-calc-card-lbl">Single Token / QR Total</div>
            <div id="calc-token-fare" class="blr-calc-card-val">${formatInr(fares.token)}</div>
            <div class="blr-calc-card-sub">Base BMRCL token &amp; WhatsApp QR rate</div>
          </div>
          <div class="blr-calc-card blr-calc-card--peak">
            <div class="blr-calc-card-lbl">Smart Card / NCMC (Peak 5% Off)</div>
            <div id="calc-peak-fare" class="blr-calc-card-val">${formatInr(fares.peakCard)}</div>
            <div id="calc-peak-save" class="blr-calc-card-sub">You save ${formatInr(peakSave)} vs token</div>
          </div>
          <div class="blr-calc-card blr-calc-card--offpeak">
            <div class="blr-calc-card-lbl">Smart Card / NCMC (Off-Peak 10%)</div>
            <div id="calc-offpeak-fare" class="blr-calc-card-val">${formatInr(fares.offPeakCard)}</div>
            <div id="calc-offpeak-save" class="blr-calc-card-sub">You save ${formatInr(offSave)} vs token</div>
          </div>
        </div>
        <div class="dr-calc-footer">
          <span>Share ${esc(originName)} → ${esc(destName)} route, platform &amp; gate details:</span>
          <button type="button" id="copy-trip-summary-btn" class="dr-btn-primary" data-copy-summary="${esc(copyText)}">
            <svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#external-link"></use></svg>
            <span id="copy-trip-btn-label">Copy Trip Summary</span>
          </button>
        </div>
      </section>`;
  }

  // Gate & Landmark Blueprint
  const origLineCls = segs.length ? `mgi-b-${lineClasses[0]}` : 'mgi-b-green';
  const origLineLbl = segs.length ? LINES[segs[0].line].lineName : 'Namma Metro';
  const gateCards = [buildGateCard(origin, `Origin · ${origLineLbl}`, origLineCls, originSlug)];
  if (!same) {
    const destLineCls = segs.length ? `mgi-b-${lineClasses[lineClasses.length - 1]}` : 'mgi-b-green';
    const destLineLbl = segs.length ? LINES[segs[segs.length - 1].line].lineName : 'Namma Metro';
    gateCards.push(buildGateCard(destination, `Destination · ${destLineLbl}`, 'mgi-b-red', destSlug));
  }
  const gatesSection = `<section id="gates" aria-label="Gate and Landmark Blueprint">
          <div class="mgi-sec-head"><div class="mgi-sec-line"></div><h2 class="mgi-sec-title">Gate &amp; Landmark Blueprint</h2><div class="mgi-sec-line"></div></div>
          <div class="mgi-gates-grid">${gateCards.join('\n          ')}</div>
        </section>`;

  // Peak Traveling Hours (Baseline cadence + official BMRCL off-peak windows)
  const peakSlots = [
    { t: 'Early morning · 5:00–8:00 AM', l: 'Generally lighter; check the first departure.', w: '25', fc: 'green', b: 'Off-peak · Low crowd', bc: 'mgi-b-green' },
    { t: 'Morning rush · 8:00–11:00 AM', l: 'Allow extra time for crowds.', w: '95', fc: '', b: 'Peak · High crowd', bc: 'mgi-b-red' },
    { t: 'Off-peak midday · 11:00 AM–4:30 PM', l: 'Often less crowded. 10% Smart Card off-peak applies 12:00–4:00 PM.', w: '40', fc: 'green', b: 'Off-peak · Comfortable', bc: 'mgi-b-green' },
    { t: 'Evening rush · 4:30–8:00 PM', l: 'Allow extra time for crowds.', w: '100', fc: '', b: 'Peak · Very crowded', bc: 'mgi-b-red' },
    { t: 'Post-rush taper · 8:00–10:00 PM', l: 'Crowds usually ease. 10% Smart Card off-peak applies from 9:00 PM.', w: '50', fc: 'amber', b: 'Evening taper', bc: 'mgi-b-amber' },
    { t: 'Late night · 10:00–11:00 PM', l: 'Check the last train from your station.', w: '20', fc: 'green', b: 'Off-peak · Sparse', bc: 'mgi-b-green' }
  ];
  const peakSection = `<section id="peak" aria-label="Peak Traveling Hours">
          <div class="mgi-sec-head"><div class="mgi-sec-line"></div><h2 class="mgi-sec-title">Peak Traveling Hours</h2><div class="mgi-sec-line"></div></div>
          <div class="mgi-peak-grid">
            ${peakSlots.map(s => `<div class="mgi-card mgi-peak-card">
              <span class="mgi-peak-time">${s.t}</span>
              <span class="mgi-peak-lbl">${s.l}</span>
              <div class="mgi-peak-bar"><div class="mgi-peak-fill ${s.fc} mgi-peak-fill--${s.w}"></div></div>
              <span class="mgi-badge ${s.bc} mgi-peak-badge">${s.b}</span>
            </div>`).join('\n            ')}
          </div>
        </section>`;

  // Multimodal Comparison & Monthly Pass Savings
  let compareSection = '';
  let savingsSection = '';
  if (segs.length && fares) {
    compareSection = `<section id="compare" aria-label="Multimodal Commute Cost and Time Comparison">
          <div class="mgi-sec-head"><div class="mgi-sec-line"></div><h2 class="mgi-sec-title">Multimodal Commute Cost &amp; Time Comparison</h2><div class="mgi-sec-line"></div></div>
          <div class="mgi-card mgi-table-card">
            <div class="mgi-scroll">
              <table class="mgi-tbl">
                <thead><tr><th>Mode</th><th>One-Way Cost</th><th>Time</th><th>Commuter Notes</th></tr></thead>
                <tbody>
                  <tr class="hl"><td>Namma Metro Smart Card / NCMC</td><td>${formatInr(fares.peakCard)} peak / ${formatInr(fares.offPeakCard)} off-peak</td><td>~${minutes} min</td><td>Rail time; allow for access and waiting (5% peak / 10% off-peak &amp; Sunday discount)</td></tr>
                  <tr><td>Namma Metro Token / WhatsApp QR</td><td>${formatInr(fares.token)}</td><td>~${minutes} min</td><td>Allow time to buy a token; WhatsApp QR skips the counter queue</td></tr>
                  <tr><td>App Cab</td><td>Check app quote</td><td>Check live traffic</td><td>ORR, Old Madras Road, Hosur Road and Mysore Road may be congested</td></tr>
                  <tr><td>Auto Rickshaw</td><td>Check meter or quote</td><td>Check live traffic</td><td>Road traffic varies</td></tr>
                  <tr><td>Two-Wheeler</td><td>Check fuel and parking cost</td><td>Check live traffic</td><td>Road traffic and parking vary</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>`;

    const passRows = [
      { label: 'Per trip', n: 1 },
      { label: 'Daily round trip', n: 2 },
      { label: 'Weekly 6 days', n: 12 },
      { label: 'Monthly 24 workdays', n: 48, hl: true }
    ];
    savingsSection = `<section id="savings" aria-label="Commuter Pass and Monthly Budget Savings">
          <div class="mgi-sec-head"><div class="mgi-sec-line"></div><h2 class="mgi-sec-title">Commuter Pass &amp; Monthly Budget Savings</h2><div class="mgi-sec-line"></div></div>
          <div class="mgi-card mgi-table-card">
            <div class="mgi-scroll">
              <table class="mgi-tbl">
                <thead><tr><th>Period</th><th>Single Token / QR</th><th>Smart Card (Peak 5%)</th><th>Smart Card (Off-Peak 10%)</th><th>Savings vs Token</th></tr></thead>
                <tbody>
                  ${passRows.map(r => {
                    const t = fares.token * r.n, pk = fares.peakCard * r.n, op = fares.offPeakCard * r.n;
                    return `<tr${r.hl ? ' class="hl"' : ''}><td>${r.label}</td><td>${formatInr(t)}</td><td>${formatInr(pk)}</td><td>${formatInr(op)}</td><td>Peak ${formatInr(t - pk)} / Off-peak ${formatInr(t - op)}</td></tr>`;
                  }).join('\n                  ')}
                </tbody>
              </table>
            </div>
          </div>
          <p class="mgi-note">Estimates assume the same fare both ways and that every trip uses the indicated rate (integer-rounded BMRCL slabs; see monthly row for totals). Official off-peak hours (10% Smart Card discount): Start–08:00 AM, 12:00 PM–04:00 PM, 09:00 PM–Close (Mon–Sat), plus all day Sunday &amp; National Holidays (26 Jan, 15 Aug, 2 Oct). Other times use the peak rate.</p>
        </section>`;
  }

  const mapSection = buildHorizontalRouteMap(segs);

  // Station Amenities & Safety Tips
  const origP = origin.parking || {};
  const destP = destination.parking || {};
  const cycleText = same
    ? `Cycle bay: ${origP.bicycleCapacity || 0}`
    : `${origP.bicycleCapacity || 0} cycle slots (${origin.name}) · ${destP.bicycleCapacity || 0} (${destination.name})`;
  const amenitiesSection = `<section id="amenities" aria-label="Station Amenities">
          <div class="mgi-sec-head"><div class="mgi-sec-line"></div><h2 class="mgi-sec-title">Station Amenities</h2><div class="mgi-sec-line"></div></div>
          <div class="mgi-fac-grid">
            <div class="mgi-card mgi-fac-card"><div class="mgi-icon-wrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#restroom"></use></svg></div><span class="mgi-fac-label">Washrooms</span><span class="mgi-fac-sub">Ask station staff for locations</span></div>
            <div class="mgi-card mgi-fac-card"><div class="mgi-icon-wrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#droplet"></use></svg></div><span class="mgi-fac-label">Drinking Water</span><span class="mgi-fac-sub">Check availability at the station</span></div>
            <div class="mgi-card mgi-fac-card"><div class="mgi-icon-wrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#heart-pulse"></use></svg></div><span class="mgi-fac-label">First Aid</span><span class="mgi-fac-sub">Contact the station controller</span></div>
            <div class="mgi-card mgi-fac-card"><div class="mgi-icon-wrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#utensils"></use></svg></div><span class="mgi-fac-label">Food Stalls</span><span class="mgi-fac-sub">Availability varies by station</span></div>
            <div class="mgi-card mgi-fac-card"><div class="mgi-icon-wrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#accessibility"></use></svg></div><span class="mgi-fac-label">Divyangjan Lifts</span><span class="mgi-fac-sub">Lifts &amp; Braille; ask station staff for accessible routes</span></div>
            <div class="mgi-card mgi-fac-card"><div class="mgi-icon-wrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#parking"></use></svg></div><span class="mgi-fac-label">Parking</span><span class="mgi-fac-sub">${esc(cycleText)}; see the station capacities above</span></div>
          </div>
        </section>`;

  const safetyCards = [
    { ic: 'warning', wc: 'red', h: 'Platform gap', p: 'Mind the gap when boarding and alighting.' },
    { ic: 'info', wc: 'amber', h: 'Yellow tactile strip', p: 'Wait behind the yellow safety line.' },
    { ic: 'accessibility', wc: 'purple', h: 'Women priority coach', p: 'Observe the signs for the reserved coach.' },
    { ic: 'luggage', wc: 'blue', h: 'Luggage limit', p: `The stated luggage limit is ${kb.luggage_limit_kg} kg per passenger; confirm current BMRCL rules before travelling.` },
    { ic: 'warning', wc: 'red', h: 'Emergency plunger', p: 'Use the platform emergency stop only in a real emergency.' },
    { ic: 'phone', wc: 'green', h: 'BMRCL helpline', p: `24x7 customer care: ${kb.helpline}.` }
  ];
  const safetySection = `<section id="safety" aria-label="Commuter Safety Tips">
          <div class="mgi-sec-head"><div class="mgi-sec-line"></div><h2 class="mgi-sec-title">Commuter Safety Tips</h2><div class="mgi-sec-line"></div></div>
          <div class="mgi-safety-grid">
            ${safetyCards.map(c => `<div class="mgi-card mgi-safety-card">
              <div class="mgi-icon-wrap mgi-icon-wrap--${c.wc}" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#${c.ic}"></use></svg></div>
              <div class="mgi-safety-text"><h3>${esc(c.h)}</h3><p>${esc(c.p)}</p></div>
            </div>`).join('\n            ')}
          </div>
        </section>`;

  let ecoSection = '';
  if (segs.length) {
    const co2 = Math.max(0.2, distExact * 0.15).toFixed(1);
    const fuel = Math.max(0.1, distExact * 0.07).toFixed(2);
    const roadEst = Math.max(minutes + 10, Math.round(distExact * 4));
    const savedMin = Math.max(5, roadEst - minutes);
    ecoSection = `<section id="eco" aria-label="Environmental Impact">
          <div class="mgi-sec-head"><div class="mgi-sec-line"></div><h2 class="mgi-sec-title">Taking This Namma Metro Ride Means</h2><div class="mgi-sec-line"></div></div>
          <div class="mgi-eco-grid">
            <div class="mgi-card mgi-eco-card"><div class="mgi-eco-iwrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#leaf"></use></svg></div><span class="mgi-eco-num">${co2}</span><span class="mgi-eco-unit">kg CO₂ saved</span><span class="mgi-eco-desc">vs. driving ${distDisp} km in Bengaluru traffic</span></div>
            <div class="mgi-card mgi-eco-card"><div class="mgi-eco-iwrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#fare"></use></svg></div><span class="mgi-eco-num">${fuel}</span><span class="mgi-eco-unit">litres fuel saved</span><span class="mgi-eco-desc">avoiding signal idling along the corridor</span></div>
            <div class="mgi-card mgi-eco-card"><div class="mgi-eco-iwrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#clock"></use></svg></div><span class="mgi-eco-num">~${savedMin}</span><span class="mgi-eco-unit">minutes saved</span><span class="mgi-eco-desc">reliable ~${minutes}-minute metro rail transit</span></div>
            <div class="mgi-card mgi-eco-card"><div class="mgi-eco-iwrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#train"></use></svg></div><span class="mgi-eco-num">100%</span><span class="mgi-eco-unit">electric traction</span><span class="mgi-eco-desc">zero tailpipe emissions along ${esc(lineLabel)}</span></div>
          </div>
        </section>`;
  }

  // Related Commuter Guides (retain 100% baseline links + add station/hub/reverse links)
  const guideLinks = [
    { href: '/bengaluru-metro/stations/nadaprabhu-kempegowda-station-majestic.html', label: 'Majestic Metro Station: Purple and Green Interchange' },
    { href: '/blog/bengaluru-metro-fare-chart-2026-slabs-smart-card-discounts-price-calculator.html', label: 'Namma Metro Fare, Smart Card & QR Guide' },
    { href: '/bengaluru-metro/stations/banashankari.html', label: 'Banashankari Station & Feeder Connections' },
    { href: '/bengaluru-metro/stations/', label: 'Namma Metro Station Facilities & Parking' }
  ];
  const existingSet = new Set(guideLinks.map(g => g.href));
  const origHref = stationPageHref(origin.id, originSlug);
  const destHref = stationPageHref(destination.id, destSlug);
  if (origHref && !existingSet.has(origHref)) {
    guideLinks.unshift({ href: origHref, label: `${origin.name} Metro Station Guide` });
    existingSet.add(origHref);
  }
  if (!same && destHref && !existingSet.has(destHref)) {
    guideLinks.splice(1, 0, { href: destHref, label: `${destination.name} Metro Station Guide` });
    existingSet.add(destHref);
  }
  const guidesSection = `<section id="guides" aria-label="Related Commuter Guides">
          <div class="mgi-sec-head"><div class="mgi-sec-line"></div><h2 class="mgi-sec-title">Related Commuter Guides</h2><div class="mgi-sec-line"></div></div>
          <div class="related-guides-grid">
            ${guideLinks.map(g => `<a class="mgi-card related-guide-link" href="${esc(g.href)}"><span>${esc(g.label)}</span><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#external-link"></use></svg></a>`).join('\n            ')}
          </div>
        </section>`;

  // FAQs (preserve all baseline FAQ questions, update answers to match verified KB facts & official BMRCL slabs)
  let faqs = [];
  if (segs.length && fares) {
    const estExplain = (origin.id === 'whitefield-kadugodi' || destination.id === 'whitefield-kadugodi') && (origin.id === 'challaghatta' || destination.id === 'challaghatta')
      ? 'as given in the network data'
      : 'estimated at two minutes per stop plus interchange walks';
    const transferAns = segs.slice(1).map((s, i) => getTransferInstruction(segs[i].line, s.line, s.ids)).join(' ') || `Direct ${lineLabel} journey; stay on the train.`;
    const fareAns = `The token and WhatsApp QR fare for the metro portion is ${formatInr(fares.token)}; Smart Card / NCMC fare is ${formatInr(fares.peakCard)} during peak hours (5% off) and ${formatInr(fares.offPeakCard)} during off-peak hours (10% off), rounded to the nearest rupee. Official off-peak hours are start–08:00 AM, 12:00 PM–04:00 PM, and 09:00 PM–close (Mon–Sat), plus all day Sundays and National Holidays.` + (airport ? ' The airport bus fare is additional.' : '');
    const durAns = `The metro portion covers ${distDisp} km in about ${minutes} minutes, ${estExplain}. Allow extra time for waiting.` + (airport ? ' The airport bus is additional; check BMTC for its journey time.' : '');
    const timAns = `Service on this corridor runs ${hours.monSat} (Monday to Saturday) and ${hours.sunday} on Sundays and holidays. Confirm first and last departures at your boarding station.`;
    const gatesList = (destination.gates || []).map(g => `${g.gate}: ${g.direction}`).join('; ');

    faqs = [
      { q: `How long does the journey from ${originName} to ${destName} take?`, a: durAns },
      { q: `What is the token and Smart Card fare from ${originName} to ${destName}?`, a: fareAns },
      { q: 'Where do I change platforms?', a: transferAns },
      { q: 'What are the first and last train timings?', a: timAns },
      { q: `Which exit gates serve ${destination.name}?`, a: gatesList + '.' }
    ];
  } else {
    const gatesList = (destination.gates || []).map(g => `${g.gate}: ${g.direction}`).join('; ');
    faqs = [
      { q: `How long does the journey from ${originName} to ${destName} take?`, a: `No metro journey is required. Allow extra time for the onward connection.${airport ? ' The airport bus is additional; check BMTC for its journey time.' : ''}` },
      { q: `What is the token and Smart Card fare from ${originName} to ${destName}?`, a: `No metro token is required for this connection.${airport ? ' The airport bus fare is additional.' : ''}` },
      { q: 'Where do I change platforms?', a: 'No train transfer is required for this connection.' },
      { q: 'What are the first and last train timings?', a: `Network service runs ${hours.monSat} Monday to Saturday, and ${hours.sunday} on Sundays and holidays. Confirm first and last departures at your station.` },
      { q: `Which exit gates serve ${destination.name}?`, a: gatesList + '.' }
    ];
  }
  // Union guarantee: ensure no baseline FAQ question was dropped
  const seenFaqQ = new Set(faqs.map(x => x.q.toLowerCase()));
  for (const bf of (b.visibleFaqs || [])) {
    if (!seenFaqQ.has(bf.q.toLowerCase())) {
      faqs.push({ q: bf.q, a: bf.a });
      seenFaqQ.add(bf.q.toLowerCase());
    }
  }

  const faqSection = `<section id="faq" class="mgi-faq-wrap mgi-card" aria-label="Frequently Asked Questions">
          <div class="mgi-sec-head"><div class="mgi-sec-line"></div><h2 class="mgi-sec-title">Frequently Asked Questions</h2><div class="mgi-sec-line"></div></div>
          ${faqs.map(f => `<details class="mgi-faq-item">
            <summary class="mgi-faq-q"><span>${esc(f.q)}</span><svg class="mgi-icon mgi-icon--sm mgi-chev" aria-hidden="true"><use href="/assets/icons/sprite.svg#chevron-down"></use></svg></summary>
            <div class="mgi-faq-a">${esc(f.a)}</div>
          </details>`).join('\n          ')}
        </section>`;

  // Structured Data: BreadcrumbList + TrainTrip + FAQPage (strictly valid Schema.org matching visible text)
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://metroguideindia.com/' },
      { '@type': 'ListItem', position: 2, name: 'Bengaluru Metro', item: 'https://metroguideindia.com/bengaluru-metro/' },
      { '@type': 'ListItem', position: 3, name: 'Routes', item: 'https://metroguideindia.com/bengaluru-metro/routes/' },
      { '@type': 'ListItem', position: 4, name: routeTitleName, item: canonical }
    ]
  };
  const trainTripLd = {
    '@context': 'https://schema.org',
    '@type': 'TrainTrip',
    name: `${routeTitleName} Namma Metro trip`,
    departureStation: {
      '@type': 'TrainStation',
      name: origin.name,
      ...(origin.location?.lat ? { geo: { '@type': 'GeoCoordinates', latitude: origin.location.lat, longitude: origin.location.lng } } : {})
    },
    arrivalStation: {
      '@type': 'TrainStation',
      name: destination.name,
      ...(destination.location?.lat ? { geo: { '@type': 'GeoCoordinates', latitude: destination.location.lat, longitude: destination.location.lng } } : {})
    },
    provider: {
      '@type': 'Organization',
      name: 'Bangalore Metro Rail Corporation Limited (BMRCL)',
      url: 'https://www.bmrc.co.in/'
    },
    ...(fares ? { offers: { '@type': 'Offer', price: String(fares.token), priceCurrency: 'INR' } } : {})
  };
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(f => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a }
    }))
  };

  const ldJson = obj => JSON.stringify(obj).replace(/</g, '\\u003c');

  const htmlOut = `<!DOCTYPE html>
<html lang="en-IN">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>${esc(newTitle)}</title>
  <meta name="description" content="${esc(newDesc)}"/>
  <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large"/>
  <link rel="canonical" href="${esc(canonical)}"/>
  <meta property="og:title" content="${esc(newTitle)}"/>
  <meta property="og:description" content="${esc(newDesc)}"/>
  <meta property="og:type" content="website"/>
  <meta property="og:url" content="${esc(canonical)}"/>
  <meta property="og:site_name" content="MetroGuideIndia"/>
  <meta name="twitter:card" content="summary"/>
  <meta name="twitter:title" content="${esc(newTitle)}"/>
  <meta name="twitter:description" content="${esc(newDesc)}"/>
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon/favicon-32x32.png"/>
  <link rel="icon" type="image/png" sizes="16x16" href="/assets/favicon/favicon-16x16.png"/>
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/favicon/apple-touch-icon.png"/>
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5420399473611868" crossorigin="anonymous"></script>
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-SV6378N2ZW"></script>
  <link rel="preload" href="/assets/fonts/inter-var.woff2" as="font" type="font/woff2" crossorigin/>
  <link rel="preload" href="/assets/fonts/poppins-700-latin.woff2" as="font" type="font/woff2" crossorigin/>
  <link rel="stylesheet" href="/assets/css/main.css" fetchpriority="high"/>
  <link rel="stylesheet" href="/assets/css/bengaluru-route.css" fetchpriority="high"/>
  <script type="application/ld+json">
${ldJson(breadcrumbLd)}
  </script>
  <script type="application/ld+json">
${ldJson(trainTripLd)}
  </script>
  <script type="application/ld+json">
${ldJson(faqLd)}
  </script>
</head>
<body class="dr-page blr-page">
  <header class="mgi-header">
    <div class="mgi-header-inner">
      <a href="/" class="logo" aria-label="MetroGuideIndia Home">
        <picture class="brand-emblem-wrap" aria-hidden="true"><source type="image/webp" srcset="/assets/brand/emblem-light-40.webp 1x, /assets/brand/emblem-light-80.webp 2x, /assets/brand/emblem-light-120.webp 3x"/><img class="brand-emblem" src="/assets/brand/emblem-light-40.png" srcset="/assets/brand/emblem-light-40.png 1x, /assets/brand/emblem-light-80.png 2x, /assets/brand/emblem-light-120.png 3x" width="38" height="38" alt="" decoding="async"/></picture>
        <span class="brand-wordmark"><span class="brand-wordmark-navy">metroguide</span><span class="brand-wordmark-orange">india</span></span>
      </a>
      <nav class="mgi-nav-links" aria-label="Primary navigation">
        <a class="mgi-nav-link" href="/namo-bharat/">Namo Bharat</a>
        <a class="mgi-nav-link" href="/delhi-metro/">Delhi Metro</a>
        <a class="mgi-nav-link" href="/bengaluru-metro/" aria-current="page">Bengaluru Metro</a>
        <a class="mgi-nav-link" href="/stations">Stations</a>
        <a class="mgi-nav-link" href="/blog">Blog</a>
      </nav>
      <button class="mgi-menu-btn" type="button" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="mgi-mobile-nav">
        <svg class="mgi-icon" aria-hidden="true"><use href="/assets/icons/sprite.svg#menu"></use></svg>
      </button>
    </div>
    <nav class="mgi-mobile-drawer" id="mgi-mobile-nav" aria-label="Mobile navigation">
      <a href="/">Home</a>
      <a href="/namo-bharat/">Namo Bharat RRTS</a>
      <a href="/delhi-metro/">Delhi Metro (DMRC)</a>
      <a href="/bengaluru-metro/" aria-current="page">Bengaluru Metro (BMRCL)</a>
      <a href="/stations">All Stations</a>
      <a href="/blog">Transit Blog</a>
    </nav>
  </header>

  <main>
    <div class="wrap">
      <nav class="mgi-breadcrumb" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
        <a href="/bengaluru-metro/">Bengaluru Metro</a>
        <span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
        <a href="/bengaluru-metro/routes/">Routes</a>
        <span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
        <span class="mgi-breadcrumb-current" aria-current="page">${esc(routeTitleName)}</span>
      </nav>

      <div class="blr-hero-top">
        <div class="blr-hero-badges">
          ${pillsHtml}
          ${transferPill}
          <span class="blr-updated-badge">Last updated: ${esc(kb.as_of)}</span>
        </div>
        <a class="reverse-pill-btn" href="${esc(reverseUrl)}"${reverseRel}>
          <svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#swap"></use></svg>
          <span>Reverse Route</span>
        </a>
      </div>

      <h1 class="rp-title">${esc(originName)} → ${esc(destName)}</h1>
      <p class="rp-sub">${esc(subLine)}</p>
      ${alertHtml}

      ${heroSummaryHtml}

      <div class="mgi-sections">
        ${gatesSection}
      </div>

      ${sliderSectionHtml}

      ${calcSectionHtml}

      <div class="mgi-sections">
        ${peakSection}
        ${compareSection}
        ${savingsSection}
        ${mapSection}
        ${amenitiesSection}
        ${guidesSection}
        ${faqSection}
        ${safetySection}
        ${ecoSection}
      </div>

      <section id="global-search-section" aria-label="Plan a Route">
        <div class="sec-eye">Route Planner</div>
        <h2 class="sec-head">Plan a Route</h2>
        <p class="blr-lead-copy">Search any two Namma Metro stations to view fares, timings, and platform transfers.</p>
        <div class="sc">
          <div class="fd">
            <label class="fl" for="global-src-search">From</label>
            <div class="ac-wrap">
              <input type="text" id="global-src-search" class="ac-input" value="${esc(origin.name)}" placeholder="Search station…" autocomplete="off" spellcheck="false" aria-label="Source station"/>
              <input type="hidden" id="global-src" value="${esc(origin.id)}"/>
              <ul class="ac-list" id="global-src-list" hidden></ul>
            </div>
          </div>
          <div class="swap-row">
            <button class="swap" id="global-swap-btn" title="Swap stations" aria-label="Swap stations" type="button">
              <svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#swap"></use></svg>
            </button>
          </div>
          <div class="fd">
            <label class="fl" for="global-dst-search">To</label>
            <div class="ac-wrap">
              <input type="text" id="global-dst-search" class="ac-input" value="${esc(destination.name)}" placeholder="Search station…" autocomplete="off" spellcheck="false" aria-label="Destination station"/>
              <input type="hidden" id="global-dst" value="${esc(destination.id)}"/>
              <ul class="ac-list" id="global-dst-list" hidden></ul>
            </div>
          </div>
          <button class="btn-find" id="global-find-btn" type="button"><span class="btn-label">Find Route</span></button>
        </div>
      </section>

      <section class="blr-official-note" aria-label="Official BMRCL Note">
        <div class="blr-official-top">
          <span class="blr-official-tag">Official Note</span>
          <span class="blr-official-sub">BMRCL Namma Metro Service</span>
        </div>
        <p class="blr-official-copy">MetroGuideIndia is independent and not affiliated with BMRCL. Fares, timings, platforms and facilities can change; confirm with the official <a href="https://www.bmrc.co.in/" rel="noopener noreferrer" target="_blank">BMRCL website</a> or call <strong>1800-425-12345</strong>. Book QR tickets directly via <a href="https://wa.me/918105556677?text=Hi" rel="noopener noreferrer" target="_blank">BMRCL WhatsApp ticketing</a>.</p>
      </section>
    </div>
  </main>

  <footer class="mgi-footer">
    <div class="wrap">
      <div class="foot-logo"><a href="/" class="logo" aria-label="MetroGuideIndia Home"><picture class="brand-emblem-wrap" aria-hidden="true"><source type="image/webp" srcset="/assets/brand/emblem-light-40.webp 1x, /assets/brand/emblem-light-80.webp 2x, /assets/brand/emblem-light-120.webp 3x"/><img class="brand-emblem" src="/assets/brand/emblem-light-40.png" srcset="/assets/brand/emblem-light-40.png 1x, /assets/brand/emblem-light-80.png 2x, /assets/brand/emblem-light-120.png 3x" width="32" height="32" alt="" decoding="async"/></picture><span class="brand-wordmark"><span class="brand-wordmark-navy">metroguide</span><span class="brand-wordmark-orange">india</span></span></a></div>
      <p class="foot-desc">Independent transit resource, not affiliated with BMRCL.</p>
      <div class="foot-links">
        <a href="/">Home</a><span>·</span>
        <a href="/bengaluru-metro/">Bengaluru Metro</a><span>·</span>
        <a href="/blog.html">Blog</a><span>·</span>
        <a href="/contact.html">Contact</a><span>·</span>
        <a href="/disclaimer.html">Disclaimer</a>
      </div>
      <div class="foot-copy">© 2026 MetroGuideIndia. Independent transit resource, not affiliated with BMRCL.</div>
    </div>
  </footer>

  <script>window.addEventListener('load',function(){['/js/globalSearchBar.js?v=20260410','/assets/js/bengaluru-route-tracker.js'].forEach(function(u){var s=document.createElement('script');s.src=u;document.body.appendChild(s);});},{once:true});</script>
</body>
</html>
`;
  return htmlOut.replace(/^[ \t]+/gm, '');
}

const args = process.argv.slice(2);
const canaryFiles = [
  'chickpet-to-south-end-circle.html',       // Blueprint, direct Green
  'indiranagar-to-majestic.html',            // Direct Purple
  'silk-board-to-electronic-city.html',      // Direct Yellow
  'baiyappanahalli-to-banashankari.html',    // Majestic Purple <-> Green interchange
  'chickpet-to-electronic-city.html',        // RV Road Green <-> Yellow interchange
  'whitefield-to-challaghatta.html'          // Long 37-station route
];

const TIER1_HUBS = new Set([
  'nadaprabhu-kempegowda-station-majestic',
  'mahatma-gandhi-road-mg-road',
  'indiranagar',
  'whitefield-kadugodi',
  'krishnarajapura-kr-puram',
  'baiyappanahalli',
  'yeshwanthpur',
  'central-silk-board',
  'electronic-city',
  'jayanagar',
  'banashankari',
  'rashtreeya-vidyalaya-road-rv-road',
  'city-railway-station-ksr-bengaluru'
]);

const LINE_ORDER = {
  NO_METRO: 0,
  YELLOW: 1,
  'GREEN+YELLOW': 2,
  'YELLOW+GREEN': 2,
  'PURPLE+GREEN+YELLOW': 3,
  'YELLOW+GREEN+PURPLE': 3,
  GREEN: 4,
  'GREEN+PURPLE': 5,
  'PURPLE+GREEN': 5,
  PURPLE: 6
};

function buildBatchManifest() {
  const canarySet = new Set(canaryFiles);
  const remaining = Object.keys(baseline).filter(f => !canarySet.has(f)).sort();
  const scored = remaining.map(f => {
    const stem = f.replace(/\.html$/, '');
    const [os, ds] = stem.split('-to-');
    const oid = resolveStationId(os);
    const airport = ds === 'airport';
    const did = airport ? (os === 'kr-puram' ? 'krishnarajapura-kr-puram' : 'central-silk-board') : resolveStationId(ds);
    const segs = oid === did ? [] : computeRouteSegments(oid, did);
    const lg = segs.length ? segs.map(s => s.line).join('+') : 'NO_METRO';
    const isTier1 = segs.length > 0 && ((TIER1_HUBS.has(oid) && TIER1_HUBS.has(did)) || airport);
    return { f, lg, lineRank: LINE_ORDER[lg] ?? 9, isTier1 };
  });

  const nonTier1 = scored
    .filter(x => !x.isTier1)
    .sort((a, b) => (a.lineRank - b.lineRank) || a.lg.localeCompare(b.lg) || a.f.localeCompare(b.f));
  const tier1 = scored
    .filter(x => x.isTier1)
    .sort((a, b) => (a.lineRank - b.lineRank) || a.f.localeCompare(b.f));

  // Split nonTier1 into 6 balanced line-ordered batches (~96 each) and put Tier 1 into final batch(es)
  const batches = [];
  const nonTierBatchCount = 6;
  const baseSize = Math.floor(nonTier1.length / nonTierBatchCount);
  const extra = nonTier1.length % nonTierBatchCount;
  let offset = 0;
  for (let i = 0; i < nonTierBatchCount; i++) {
    const sz = baseSize + (i < extra ? 1 : 0);
    const slice = nonTier1.slice(offset, offset + sz);
    offset += sz;
    batches.push({
      batch: i + 1,
      tier: 'non-tier-1',
      count: slice.length,
      lineBreakdown: slice.reduce((m, x) => { m[x.lg] = (m[x.lg] || 0) + 1; return m; }, {}),
      files: slice.map(x => x.f)
    });
  }
  batches.push({
    batch: nonTierBatchCount + 1,
    tier: 'tier-1-last',
    count: tier1.length,
    lineBreakdown: tier1.reduce((m, x) => { m[x.lg] = (m[x.lg] || 0) + 1; return m; }, {}),
    files: tier1.map(x => x.f)
  });

  const manifest = {
    generated: '2026-12-13',
    totalRoutes: Object.keys(baseline).length,
    stageACanaries: canaryFiles,
    stageBTotal: remaining.length,
    tier1Rule: 'No /seo-baseline/gsc-pages.csv present; top interchange/CBD/IT-corridor/airport hub pairs reserved for final Tier 1 batch',
    batches
  };
  fs.writeFileSync(path.join(ROOT, 'seo-baseline/bengaluru/stageB-batches.json'), JSON.stringify(manifest, null, 2), 'utf8');
  return manifest;
}

function buildRoutesHub() {
  const allFiles = Object.keys(baseline).sort();
  const buckets = {
    purple: [],
    green: [],
    yellow: [],
    purpleGreen: [],
    greenYellow: [],
    allThree: [],
    other: []
  };

  function routeLabel(file) {
    const base = file.replace(/\.html$/, '');
    const parts = base.split('-to-');
    if (parts.length !== 2) return base;
    const fmt = (slug) => {
      if (slug === 'airport') return 'Kempegowda International Airport (KIAB)';
      if (slug === 'orion-mall') return 'Orion Mall';
      const id = ALIASES[slug] || slug;
      if (STATIONS[id] && STATIONS[id].name) return STATIONS[id].name;
      return slug.split('-').map(w => w ? w[0].toUpperCase() + w.slice(1) : '').join(' ');
    };
    return `${fmt(parts[0])} to ${fmt(parts[1])}`;
  }

  for (const file of allFiles) {
    const [rawA, rawB] = file.replace(/\.html$/, '').split('-to-');
    const aIsKnown = !!(STATIONS[ALIASES[rawA] || rawA]);
    const bIsKnown = !!(STATIONS[ALIASES[rawB] || rawB]);
    if (!aIsKnown || !bIsKnown || rawB === 'orion-mall') {
      buckets.other.push({ file, label: routeLabel(file) });
      continue;
    }
    const segs = computeRouteSegments(ALIASES[rawA] || rawA, ALIASES[rawB] || rawB);
    const lineSet = [...new Set(segs.map(s => s.line))].sort().join('+');
    const entry = { file, label: routeLabel(file) };
    if (lineSet === 'PURPLE') buckets.purple.push(entry);
    else if (lineSet === 'GREEN') buckets.green.push(entry);
    else if (lineSet === 'YELLOW') buckets.yellow.push(entry);
    else if (lineSet === 'GREEN+PURPLE') buckets.purpleGreen.push(entry);
    else if (lineSet === 'GREEN+YELLOW') buckets.greenYellow.push(entry);
    else if (lineSet === 'GREEN+PURPLE+YELLOW') buckets.allThree.push(entry);
    else buckets.other.push(entry);
  }

  const totalCount = allFiles.length;
  const pLine = LINES.PURPLE;
  const gLine = LINES.GREEN;
  const yLine = LINES.YELLOW;
  const canonical = 'https://metroguideindia.com/bengaluru-metro/routes/';
  const title = `Bengaluru Metro Routes: ${totalCount} Purple, Green & Yellow Line Guides`;
  const description = `Browse all ${totalCount} Namma Metro route guides across Purple (${pLine.operationalStations} stations), Green (${gLine.operationalStations}) and Yellow (${yLine.operationalStations}) Lines with ₹10–₹90 fares, interchanges and timings.`;

  const renderSection = (id, heading, sub, items, pillClass, pillText) => {
    if (!items.length) return '';
    const linksHtml = items
      .map(it => `<li><a href="/bengaluru-metro/routes/${esc(it.file)}">${esc(it.label)}</a></li>`)
      .join('\n');
    return `<section class="hub-section" id="${esc(id)}" aria-labelledby="${esc(id)}-h">
<div class="hub-sec-head">
<div>
<span class="corridor-pill ${esc(pillClass)}"><span class="corridor-pill-dot" aria-hidden="true"></span> ${esc(pillText)}</span>
<h2 id="${esc(id)}-h">${esc(heading)} (${items.length})</h2>
<p class="hub-sec-sub">${esc(sub)}</p>
</div>
</div>
<ul class="hub-route-list">
${linksHtml}
</ul>
</section>`;
  };

  const bcSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://metroguideindia.com/' },
      { '@type': 'ListItem', position: 2, name: 'Bengaluru Metro', item: 'https://metroguideindia.com/bengaluru-metro/' },
      { '@type': 'ListItem', position: 3, name: 'Routes', item: canonical }
    ]
  };

  const html = `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}"/>
<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large"/>
<link rel="canonical" href="${canonical}"/>
<meta property="og:title" content="${esc(title)}"/>
<meta property="og:description" content="${esc(description)}"/>
<meta property="og:type" content="website"/>
<meta property="og:url" content="${canonical}"/>
<meta property="og:site_name" content="MetroGuideIndia"/>
<meta name="twitter:card" content="summary"/>
<meta name="twitter:title" content="${esc(title)}"/>
<meta name="twitter:description" content="${esc(description)}"/>
<link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon/favicon-32x32.png"/>
<link rel="icon" type="image/png" sizes="16x16" href="/assets/favicon/favicon-16x16.png"/>
<link rel="apple-touch-icon" sizes="180x180" href="/assets/favicon/apple-touch-icon.png"/>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5420399473611868" crossorigin="anonymous"></script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-SV6378N2ZW"></script>
<link rel="preload" href="/assets/fonts/inter-var.woff2" as="font" type="font/woff2" crossorigin/>
<link rel="preload" href="/assets/fonts/poppins-700-latin.woff2" as="font" type="font/woff2" crossorigin/>
<link rel="stylesheet" href="/assets/css/main.css" fetchpriority="high"/>
<link rel="stylesheet" href="/assets/css/bengaluru-route.css" fetchpriority="high"/>
<style>
.hub-intro{margin:10px 0 22px;max-width:72ch;color:#334155;font-size:1rem;line-height:1.6}
.hub-jump{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 28px}
.hub-jump a{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;border:1px solid #d5dbe6;background:#fff;color:#0f2744;font-size:.875rem;font-weight:600;text-decoration:none}
.hub-jump a:hover{border-color:#5b21b6;color:#5b21b6}
.hub-section{margin:0 0 34px;padding:20px;border:1px solid #e2e8f0;border-radius:14px;background:#fff}
.hub-sec-head h2{margin:8px 0 4px;font-size:1.35rem;color:#0f2744}
.hub-sec-sub{margin:0 0 14px;color:#475569;font-size:.9rem}
.hub-route-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:8px 16px}
.hub-route-list li a{display:block;padding:8px 10px;border-radius:8px;border:1px solid #edf2f7;background:#f8fafc;color:#1e293b;font-size:.875rem;line-height:1.35;text-decoration:none}
.hub-route-list li a:hover{background:#f3e8ff;border-color:#c4b5fd;color:#4c1d95}
.hub-note{margin:18px 0 0;font-size:.85rem;color:#475569}
@media(max-width:640px){.hub-section{padding:14px}.hub-route-list{grid-template-columns:1fr}}
</style>
<script type="application/ld+json">
${JSON.stringify(bcSchema)}
</script>
</head>
<body class="dr-page blr-page">
<header class="mgi-header">
<div class="mgi-header-inner">
<a href="/" class="logo" aria-label="MetroGuideIndia Home">
<picture class="brand-emblem-wrap" aria-hidden="true"><source type="image/webp" srcset="/assets/brand/emblem-light-40.webp 1x, /assets/brand/emblem-light-80.webp 2x, /assets/brand/emblem-light-120.webp 3x"/><img class="brand-emblem" src="/assets/brand/emblem-light-40.png" srcset="/assets/brand/emblem-light-40.png 1x, /assets/brand/emblem-light-80.png 2x, /assets/brand/emblem-light-120.png 3x" width="38" height="38" alt="" decoding="async"/></picture>
<span class="brand-wordmark"><span class="brand-wordmark-navy">metroguide</span><span class="brand-wordmark-orange">india</span></span>
</a>
<nav class="mgi-nav-links" aria-label="Primary navigation">
<a class="mgi-nav-link" href="/namo-bharat/">Namo Bharat</a>
<a class="mgi-nav-link" href="/delhi-metro/">Delhi Metro</a>
<a class="mgi-nav-link" href="/bengaluru-metro/" aria-current="page">Bengaluru Metro</a>
<a class="mgi-nav-link" href="/stations">Stations</a>
<a class="mgi-nav-link" href="/blog">Blog</a>
</nav>
<button class="mgi-menu-btn" type="button" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="mgi-mobile-nav">
<svg class="mgi-icon" aria-hidden="true"><use href="/assets/icons/sprite.svg#menu"></use></svg>
</button>
</div>
<nav class="mgi-mobile-drawer" id="mgi-mobile-nav" aria-label="Mobile navigation">
<a href="/">Home</a>
<a href="/namo-bharat/">Namo Bharat RRTS</a>
<a href="/delhi-metro/">Delhi Metro (DMRC)</a>
<a href="/bengaluru-metro/" aria-current="page">Bengaluru Metro (BMRCL)</a>
<a href="/stations">All Stations</a>
<a href="/blog">Transit Blog</a>
</nav>
</header>

<main>
<div class="wrap">
<nav class="mgi-breadcrumb" aria-label="Breadcrumb">
<a href="/">Home</a>
<span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
<a href="/bengaluru-metro/">Bengaluru Metro</a>
<span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
<span class="mgi-breadcrumb-current" aria-current="page">Routes</span>
</nav>

<h1>Bengaluru Metro Routes Directory</h1>
<p class="hub-intro">Browse all ${totalCount} Namma Metro (BMRCL) station-to-station route guides grouped by corridor — covering the Purple Line (${pLine.operationalStations} stations, ${pLine.officialLengthKm} km), Green Line (${gLine.operationalStations} stations, ${gLine.officialLengthKm} km), and Yellow Line (${yLine.operationalStations} stations, ${yLine.officialLengthKm} km). Active token fares range from ₹10 to ₹90 (Smart Card 5% peak / 10% off-peak discount). Looking for a specific station? Visit the <a href="/bengaluru-metro/stations/">Bengaluru Metro Stations directory</a> or use the <a href="/bengaluru-metro/">Namma Metro Route Planner</a>.</p>

<nav class="hub-jump" aria-label="Jump to line section">
<a href="#purple-line">Purple Line (${buckets.purple.length})</a>
<a href="#green-line">Green Line (${buckets.green.length})</a>
<a href="#yellow-line">Yellow Line (${buckets.yellow.length})</a>
<a href="#purple-green">Purple &amp; Green (${buckets.purpleGreen.length})</a>
<a href="#green-yellow">Green &amp; Yellow (${buckets.greenYellow.length})</a>
<a href="#three-line">All 3 Lines (${buckets.allThree.length})</a>
<a href="#airport-guides">Airport &amp; Walking (${buckets.other.length})</a>
</nav>

${renderSection('purple-line', 'Purple Line Direct Routes', `${pLine.terminals[0]} ↔ ${pLine.terminals[1]} · ${pLine.operationalStations} stations · ${pLine.officialLengthKm} km`, buckets.purple, 'corridor-pill--purple', 'Purple Line (BMRCL)')}
${renderSection('green-line', 'Green Line Direct Routes', `${gLine.terminals[0]} ↔ ${gLine.terminals[1]} · ${gLine.operationalStations} stations · ${gLine.officialLengthKm} km`, buckets.green, 'corridor-pill--green', 'Green Line (BMRCL)')}
${renderSection('yellow-line', 'Yellow Line Direct Routes', `${yLine.terminals[0]} ↔ ${yLine.terminals[1]} · ${yLine.operationalStations} stations · ${yLine.officialLengthKm} km`, buckets.yellow, 'corridor-pill--yellow', 'Yellow Line (BMRCL)')}
${renderSection('purple-green', 'Purple & Green Line Interchange Routes', 'Transfer via Nadaprabhu Kempegowda Station, Majestic.', buckets.purpleGreen, 'corridor-pill--purple', 'Interchange Routes')}
${renderSection('green-yellow', 'Green & Yellow Line Interchange Routes', 'Transfer via Rashtreeya Vidyalaya Road (RV Road).', buckets.greenYellow, 'corridor-pill--green', 'Interchange Routes')}
${renderSection('three-line', 'Purple, Green & Yellow Line Routes', 'Two-interchange journeys via Majestic and RV Road.', buckets.allThree, 'corridor-pill--yellow', '2 Interchanges')}
${renderSection('airport-guides', 'Airport Connector & Station Walking Guides', 'Kempegowda International Airport (KIAB) feeder and station-walk guides.', buckets.other, 'corridor-pill--direct', 'Connector Guides')}

<section class="blr-official-note" aria-label="Official BMRCL Note">
<div class="blr-official-top">
<span class="blr-official-tag">Official Note</span>
<span class="blr-official-sub">BMRCL Namma Metro Service</span>
</div>
<p class="blr-official-copy">MetroGuideIndia is independent and not affiliated with BMRCL. Fares, timings, platforms and facilities can change; confirm with the official <a href="https://www.bmrc.co.in/" rel="noopener noreferrer" target="_blank">BMRCL website</a> or call <strong>1800-425-12345</strong>.</p>
</section>
</div>
</main>

<footer class="mgi-footer">
<div class="wrap">
<div class="foot-logo"><a href="/" class="logo" aria-label="MetroGuideIndia Home"><picture class="brand-emblem-wrap" aria-hidden="true"><source type="image/webp" srcset="/assets/brand/emblem-light-40.webp 1x, /assets/brand/emblem-light-80.webp 2x, /assets/brand/emblem-light-120.webp 3x"/><img class="brand-emblem" src="/assets/brand/emblem-light-40.png" srcset="/assets/brand/emblem-light-40.png 1x, /assets/brand/emblem-light-80.png 2x, /assets/brand/emblem-light-120.png 3x" width="32" height="32" alt="" decoding="async"/></picture><span class="brand-wordmark"><span class="brand-wordmark-navy">metroguide</span><span class="brand-wordmark-orange">india</span></span></a></div>
<p class="foot-desc">Independent transit resource, not affiliated with BMRCL.</p>
<div class="foot-links">
<a href="/">Home</a><span>·</span>
<a href="/bengaluru-metro/">Bengaluru Metro</a><span>·</span>
<a href="/bengaluru-metro/stations/">Stations</a><span>·</span>
<a href="/blog.html">Blog</a><span>·</span>
<a href="/contact.html">Contact</a><span>·</span>
<a href="/disclaimer.html">Disclaimer</a>
</div>
<div class="foot-copy">© 2026 MetroGuideIndia. Independent transit resource, not affiliated with BMRCL.</div>
</div>
</footer>
<script src="/assets/js/scripts.js" defer></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(ROUTES_DIR, 'index.html'), html, 'utf8');
  console.log(`Generated hub: bengaluru-metro/routes/index.html (${totalCount} routes)`);
}

const BATCH_FILE_PATH = path.join(ROOT, 'seo-baseline/bengaluru/stageB-batches.json');
const batchArg = args.find(a => a.startsWith('--batch='));
let targets = [];
if (args.includes('--hub')) {
  buildRoutesHub();
  process.exit(0);
} else if (args.includes('--plan-batches')) {
  const m = buildBatchManifest();
  console.log(`Planned ${m.batches.length} Stage B batches for ${m.stageBTotal} routes:`);
  for (const b of m.batches) console.log(`  Batch ${b.batch} (${b.tier}): ${b.count} files`, JSON.stringify(b.lineBreakdown));
  process.exit(0);
} else if (args.includes('--canary')) {
  targets = canaryFiles;
} else if (batchArg) {
  const m = fs.existsSync(BATCH_FILE_PATH) ? JSON.parse(fs.readFileSync(BATCH_FILE_PATH, 'utf8')) : buildBatchManifest();
  const n = Number(batchArg.slice('--batch='.length));
  const bObj = m.batches.find(x => x.batch === n);
  if (!bObj) { console.error(`Unknown batch ${n}`); process.exit(1); }
  targets = bObj.files;
} else if (args.includes('--all')) {
  targets = Object.keys(baseline).sort();
} else {
  const fArg = args.find(a => a.startsWith('--files='));
  if (fArg) targets = fArg.slice('--files='.length).split(',').map(s => s.trim()).filter(Boolean);
}
if (!targets.length) {
  console.error('Usage: node generate_bengaluru_routes.js --hub | --plan-batches | --canary | --batch=N | --all | --files=a.html,b.html');
  process.exit(1);
}

const logs = { titleMetaChanges: [], valueChanges: [] };
for (const file of targets) {
  const html = generatePage(file, logs);
  fs.writeFileSync(path.join(ROUTES_DIR, file), html, 'utf8');
  console.log('Generated:', path.join('bengaluru-metro/routes', file));
}
if (args.includes('--all')) buildRoutesHub();

if (args.includes('--write-logs') || args.includes('--canary') || batchArg || args.includes('--all')) {
  const tmPath = path.join(ROOT, 'seo-baseline/bengaluru/title-meta-changes.md');
  const existingTm = new Map();
  if (!args.includes('--all') && fs.existsSync(tmPath)) {
    for (const line of fs.readFileSync(tmPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\|\s*`([^`]+\.html)`\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|$/);
      if (m) existingTm.set(m[1], { file: m[1], oldTitle: m[2], newTitle: m[3], oldDesc: m[4], newDesc: m[5] });
    }
  }
  for (const x of logs.titleMetaChanges) existingTm.set(x.file, x);
  const tmRows = [...existingTm.values()].sort((a, b) => a.file.localeCompare(b.file));
  const tmMd = `# Bengaluru Route Title & Meta Description Changes\n\nGenerated: 2026-12-13 (fixes corrupted token fares from mixed ` +
    '`data/bengaluru.json` slabs to active BMRCL `₹10–₹90` distance slabs verified on `bmrc.co.in`)\n\n' +
    '| Page | Old Title | New Title | Old Description | New Description |\n| :--- | :--- | :--- | :--- | :--- |\n' +
    tmRows.map(x => `| \`${x.file}\` | ${x.oldTitle} | ${x.newTitle} | ${x.oldDesc} | ${x.newDesc} |`).join('\n') + '\n';
  fs.writeFileSync(tmPath, tmMd, 'utf8');

  const vcPath = path.join(ROOT, 'seo-baseline/bengaluru/value-changes.md');
  const existingVc = new Map();
  if (!args.includes('--all') && fs.existsSync(vcPath)) {
    for (const line of fs.readFileSync(vcPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\|\s*`([^`]+\.html)`\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|$/);
      if (m) existingVc.set(`${m[1]}||${m[2]}`, { file: m[1], field: m[2], oldVal: m[3], newVal: m[4], source: m[5] });
    }
  }
  for (const x of logs.valueChanges) existingVc.set(`${x.file}||${x.field}`, x);
  const vcRows = [...existingVc.values()].sort((a, b) => (a.file.localeCompare(b.file) || a.field.localeCompare(b.field)));
  const vcMd = `# Bengaluru Route Value Changes Log\n\nAll fact updates verified against \`https://www.bmrc.co.in/\` (2026-12-13).\n\n` +
    '| Page | Field | Old Value | New Value | Official Source |\n| :--- | :--- | :--- | :--- | :--- |\n' +
    vcRows.map(x => `| \`${x.file}\` | ${x.field} | ${x.oldVal} | ${x.newVal} | ${x.source} |`).join('\n') + '\n';
  fs.writeFileSync(vcPath, vcMd, 'utf8');
}
