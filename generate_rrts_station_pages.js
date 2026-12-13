const fs = require('fs');
const path = require('path');

const kb = JSON.parse(fs.readFileSync('data/rrts-kb.json', 'utf8'));
const rrtsGraph = JSON.parse(fs.readFileSync('data/rrts.json', 'utf8'));
const oldBaseline = JSON.parse(fs.readFileSync('seo-baseline/stations/baseline.json', 'utf8'));
const originMainBaseline = JSON.parse(fs.readFileSync('seo-baseline/origin-main-stations-baseline.json', 'utf8'));
const rfCode = fs.readFileSync('js/routeFinder.js', 'utf8');
const gbCode = fs.readFileSync('js/graphBuilder.js', 'utf8');
const RouteFinder = new Function(`${rfCode}; return RouteFinder;`)();
const GraphBuilder = new Function(`${gbCode}; return GraphBuilder;`)();
const routeGraph = GraphBuilder.build(rrtsGraph.connections);

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function decode(s) {
  return String(s ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'");
}

function norm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/modinagar/g, 'modi nagar')
    .replace(/muradnagar/g, 'murad nagar')
    .replace(/bhaisali bus adda/g, 'bhaisali')
    .replace(/brahampuri/g, 'brahmpuri')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Ordered 22 corridor stations from Sarai Kale Khan (Z00) to Modipuram (A21)
const CORRIDOR_STATIONS = [
  { file: 'sarai-kale-khan.html', name: 'Sarai Kale Khan', routeSlug: 'sarai-kale-khan', system: 'rrts', city: 'Delhi' },
  { file: 'new-ashok-nagar.html', name: 'New Ashok Nagar', routeSlug: 'new-ashok-nagar', system: 'rrts', city: 'Delhi' },
  { file: 'anand-vihar.html', name: 'Anand Vihar', routeSlug: 'anand-vihar', system: 'rrts', city: 'Delhi' },
  { file: 'sahibabad.html', name: 'Sahibabad', routeSlug: 'sahibabad', system: 'rrts', city: 'Ghaziabad' },
  { file: 'ghaziabad.html', name: 'Ghaziabad', routeSlug: 'ghaziabad', system: 'rrts', city: 'Ghaziabad' },
  { file: 'guldhar.html', name: 'Guldhar', routeSlug: 'guldhar', system: 'rrts', city: 'Ghaziabad' },
  { file: 'duhai.html', name: 'Duhai', routeSlug: 'duhai', system: 'rrts', city: 'Ghaziabad' },
  { file: 'murad-nagar.html', name: 'Murad Nagar', routeSlug: 'muradnagar', system: 'rrts', city: 'Ghaziabad' },
  { file: 'modi-nagar-south.html', name: 'Modi Nagar South', routeSlug: 'modinagar-south', system: 'rrts', city: 'Ghaziabad' },
  { file: 'modi-nagar-north.html', name: 'Modi Nagar North', routeSlug: 'modinagar-north', system: 'rrts', city: 'Ghaziabad' },
  { file: 'meerut-south.html', name: 'Meerut South', routeSlug: 'meerut-south', system: 'both', city: 'Meerut' },
  { file: 'partapur.html', name: 'Partapur', routeSlug: 'partapur', system: 'meerut', city: 'Meerut' },
  { file: 'rithani.html', name: 'Rithani', routeSlug: 'rithani', system: 'meerut', city: 'Meerut' },
  { file: 'shatabdi-nagar.html', name: 'Shatabdi Nagar', routeSlug: 'shatabdi-nagar', system: 'both', city: 'Meerut' },
  { file: 'brahampuri.html', name: 'Brahampuri', routeSlug: 'brahmpuri', system: 'meerut', city: 'Meerut' },
  { file: 'meerut-central.html', name: 'Meerut Central', routeSlug: 'meerut-central', system: 'meerut', city: 'Meerut' },
  { file: 'bhaisali-bus-adda.html', name: 'Bhaisali Bus Adda', routeSlug: 'bhaisali', system: 'meerut', city: 'Meerut' },
  { file: 'begumpul.html', name: 'Begumpul', routeSlug: 'begumpul', system: 'both', city: 'Meerut' },
  { file: 'mes-colony.html', name: 'MES Colony', routeSlug: 'mes-colony', system: 'meerut', city: 'Meerut' },
  { file: 'daurli.html', name: 'Daurli', routeSlug: 'daurli', system: 'meerut', city: 'Meerut' },
  { file: 'meerut-north.html', name: 'Meerut North', routeSlug: 'meerut-north', system: 'meerut', city: 'Meerut' },
  { file: 'modipuram.html', name: 'Modipuram', routeSlug: 'modipuram', system: 'both', city: 'Meerut' }
];

const corridorByFile = new Map(CORRIDOR_STATIONS.map((c, idx) => [c.file, { ...c, index: idx }]));
const corridorByNorm = new Map(CORRIDOR_STATIONS.map((c, idx) => [norm(c.name), { ...c, index: idx }]));
const kbRrtsByNorm = new Map(kb.stations.map(s => [norm(s.names.en), s]));
const kbMeerutByNorm = new Map((kb.meerut_metro_stations || []).map(s => [norm(s.name), s]));
const sfStopsNorm = new Set((kb.timings?.superfast_trains?.stops || []).map(norm));

const RRTS_SOUTH_OF_MS = new Set([
  'sarai kale khan', 'new ashok nagar', 'anand vihar', 'sahibabad', 'ghaziabad',
  'guldhar', 'duhai', 'murad nagar', 'modi nagar south', 'modi nagar north'
]);
const MEERUT_ONLY_NAMES = new Set([
  'partapur', 'rithani', 'brahmpuri', 'meerut central',
  'bhaisali', 'mes colony', 'daurli', 'meerut north'
]);
const SMALL_REDIRECT_ROUTES = new Set([
  '/routes/anand-vihar-to-brahampuri.html',
  '/routes/ghaziabad-to-murad-nagar.html',
  '/routes/modi-nagar-north-to-meerut-south.html',
  '/routes/new-ashok-nagar-to-bhaisali-bus-adda.html'
]);

const SLUG_TO_GRAPH_NODES = {
  'sarai-kale-khan': ['sarai_kale_khan'],
  'new-ashok-nagar': ['new_ashok_nagar'],
  'anand-vihar': ['anand_vihar'],
  'sahibabad': ['sahibabad'],
  'ghaziabad': ['ghaziabad'],
  'guldhar': ['guldhar'],
  'duhai': ['duhai'],
  'muradnagar': ['murad_nagar'],
  'modinagar-south': ['modi_nagar_south'],
  'modinagar-north': ['modi_nagar_north'],
  'meerut-south': ['meerut_south_rrts', 'meerut_south_meerut_metro'],
  'partapur': ['partapur_meerut_metro'],
  'rithani': ['rithani_meerut_metro'],
  'shatabdi-nagar': ['shatabdi_nagar_rrts', 'shatabdi_nagar_meerut_metro'],
  'brahmpuri': ['brahampuri_meerut_metro'],
  'meerut-central': ['meerut_central_meerut_metro'],
  'bhaisali': ['bhaisali_bus_adda_meerut_metro'],
  'begumpul': ['begumpul_rrts', 'begumpul_meerut_metro'],
  'mes-colony': ['mes_colony_meerut_metro'],
  'daurli': ['daurli_meerut_metro'],
  'meerut-north': ['meerut_north_meerut_metro'],
  'modipuram': ['modipuram_rrts', 'modipuram_meerut_metro']
};
const GRAPH_ID_TO_NAME = Object.fromEntries(rrtsGraph.stations.map(s => [s.station_id, s.station_name]));

function calcSymmetricDistance(p, decimalPlaces = 1) {
  let total = 0;
  for (let i = 0; i < p.length - 1; i++) {
    const from = p[i].station_id, to = p[i + 1].station_id;
    const fromCandidates = [from, from.replace(/_rrts$/, '_meerut_metro'), from.replace(/_[a-z0-9]+_metro$/, '_rrts')];
    const toCandidates = new Set([to, to.replace(/_rrts$/, '_meerut_metro'), to.replace(/_[a-z0-9]+_metro$/, '_rrts')]);
    let found = null;
    for (const fc of fromCandidates) {
      const edge = (routeGraph[fc] || []).find(e => toCandidates.has(e.neighbor) && e.line_id !== 'interchange');
      if (edge) { found = edge; break; }
    }
    if (found) total += found.distance_km;
  }
  const scale = 10 ** decimalPlaces;
  return Math.round(total * scale) / scale;
}

function solveSymmetricRoute(aSlug, bSlug) {
  const [canonA, canonB] = aSlug <= bSlug ? [aSlug, bSlug] : [bSlug, aSlug];
  const aNodes = SLUG_TO_GRAPH_NODES[canonA];
  const bNodes = SLUG_TO_GRAPH_NODES[canonB];
  if (!aNodes || !bNodes) return null;
  let best = null;
  for (const s of aNodes) {
    for (const d of bNodes) {
      const p = RouteFinder.findRoute(routeGraph, s, d);
      if (!p) continue;
      const nIx = p.filter(x => x.line_id === 'interchange').length;
      const dist = calcSymmetricDistance(p, 1);
      const score = nIx * 1000 + dist;
      if (!best || score < best.score) {
        const fare = RouteFinder.calcFare(p);
        const time = RouteFinder.calcTime(dist, nIx);
        const ixStep = p.find(x => x.line_id === 'interchange');
        best = {
          score,
          nIx,
          ixStation: ixStep ? GRAPH_ID_TO_NAME[ixStep.station_id] : null,
          dist,
          fare,
          time,
          stopsCount: p.length,
          sys: nIx > 0 ? 'mixed' : (p[0].station_id.endsWith('_metro') ? 'meerut' : 'rrts')
        };
      }
    }
  }
  return best;
}

// Index canonical /routes/*.html symmetrically with verified NCRTC fares & real transfer data
function loadRouteDataIndex() {
  const raw = new Map();
  const routeFiles = fs.readdirSync('routes').filter(f => f.endsWith('.html') && f.includes('-to-')).sort();
  for (const file of routeFiles) {
    const livePath = path.join('routes', file);
    if (fs.statSync(livePath).size < 2000) continue;
    const html = fs.readFileSync(livePath, 'utf8');
    const h1 = decode((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() || '');
    const [fromName, toName] = h1.split('→').map(s => s.trim());
    if (!fromName || !toName) continue;
    const m = file.match(/^(.+)-to-(.+)\.html$/);
    const desc = decode((html.match(/<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i) || [])[1] || '');
    const fare = Number((desc.match(/₹\s*(\d+)/) || [])[1] || 0);
    const time = Number((desc.match(/(\d+)\s*min/i) || [])[1] || 0);
    const dist = Number((desc.match(/([\d.]+)\s*km/i) || [])[1] || 0);
    const transferM = desc.match(/platform transfer at ([^,]+)/i);
    const stopsCount = (html.match(/<div class=["']station-row/g) || []).length;
    raw.set(file, {
      file,
      fromSlug: m[1],
      toSlug: m[2],
      fromName,
      toName,
      fromNorm: norm(fromName),
      toNorm: norm(toName),
      fare,
      time,
      dist,
      stopsCount,
      transferAt: transferM ? transferM[1].trim() : null
    });
  }

  const index = new Map();
  for (const [file, a] of raw.entries()) {
    const revFile = `${a.toSlug}-to-${a.fromSlug}.html`;
    const b = raw.get(revFile);
    const fromSouth = RRTS_SOUTH_OF_MS.has(a.fromNorm);
    const toSouth = RRTS_SOUTH_OF_MS.has(a.toNorm);
    const fromMmOnly = MEERUT_ONLY_NAMES.has(a.fromNorm);
    const toMmOnly = MEERUT_ONLY_NAMES.has(a.toNorm);
    const isMixed = (fromSouth && toMmOnly) || (fromMmOnly && toSouth);
    const rf = solveSymmetricRoute(a.fromSlug, a.toSlug);

    const isSymHtml = b && a.fare === b.fare && Math.abs(a.dist - b.dist) < 0.05 && a.time === b.time && a.transferAt === b.transferAt;
    const isFalseTx = !isMixed && (Boolean(a.transferAt) || Boolean(b?.transferAt));
    const isFareMismatch = rf && (a.fare !== rf.fare || (b && b.fare !== rf.fare));
    const useSymmetricVerified = !isSymHtml || isFalseTx || isFareMismatch;

    const finalFare = useSymmetricVerified && rf ? rf.fare : a.fare;
    const finalTime = useSymmetricVerified && rf ? rf.time : a.time;
    const finalDist = useSymmetricVerified && rf ? rf.dist : a.dist;
    const finalStops = useSymmetricVerified && rf ? rf.stopsCount : a.stopsCount;
    const sys = isMixed ? 'mixed' : ((fromMmOnly || toMmOnly) ? 'meerut' : 'rrts');

    let transferNote = 'Direct (no interchange)';
    if (isMixed) {
      const agreedTx = (b && a.transferAt && a.transferAt === b.transferAt) ? a.transferAt : null;
      const hub = agreedTx || rf?.ixStation || 'Meerut South';
      transferNote = `Transfer at ${hub}`;
    }

    index.set(file, {
      file,
      fromName: a.fromName,
      toName: a.toName,
      fromNorm: a.fromNorm,
      toNorm: a.toNorm,
      distance: `${finalDist} km`,
      fare: `₹${finalFare}`,
      time: `~${finalTime} min`,
      stopsCount: finalStops,
      systems: sys,
      isMixed,
      transferNote
    });
  }
  return index;
}

const routeIndex = loadRouteDataIndex();

function formatTime12(hhmm) {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return hhmm || '';
  const [hStr, mStr] = hhmm.split(':');
  let h = parseInt(hStr, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${String(h).padStart(2, '0')}:${mStr} ${ampm}`;
}

function getStationKbRecord(file) {
  const corr = corridorByFile.get(file);
  if (!corr) throw new Error(`Unknown station file: ${file}`);
  const k = norm(corr.name);
  const rrts = kbRrtsByNorm.get(k) || null;
  const meerut = kbMeerutByNorm.get(k) || null;
  const isRrts = !!rrts;
  const isMeerut = corr.system === 'meerut' || corr.system === 'both';
  const code = rrts?.code || meerut?.code || '';
  const structureRaw = rrts?.structure?.type || meerut?.structure_type || '';
  const structureLabel = structureRaw ? structureRaw.charAt(0).toUpperCase() + structureRaw.slice(1) : '';
  const lat = rrts?.location?.lat ?? meerut?.lat ?? null;
  const lng = rrts?.location?.lng ?? meerut?.lng ?? null;
  const address = rrts?.location?.address || meerut?.address || '';
  const pincode = rrts?.location?.pincode || meerut?.pincode || '';
  const district = rrts?.location?.district || (corr.city === 'Delhi' ? 'Delhi' : corr.city);
  const isDelhi = district.toLowerCase().includes('delhi') || corr.city === 'Delhi';
  const tariffZone = isDelhi ? 'delhi' : 'standard_up';
  const isSuperfast = sfStopsNorm.has(k);
  const isInterchange = Boolean(rrts?.interchange?.is_interchange && rrts.interchange.connections?.length);

  return {
    file,
    corr,
    rrts,
    meerut,
    isRrts,
    isMeerut,
    code,
    structureRaw,
    structureLabel,
    lat,
    lng,
    address,
    pincode,
    district,
    isDelhi,
    tariffZone,
    isSuperfast,
    isInterchange
  };
}

function buildTickerHtml(rec) {
  const sf = kb.timings?.superfast_trains;
  const sfVer = kb.field_verification?.['timings.superfast_trains'];
  if (!sf || !sfVer?.verified || !Array.isArray(sf.stops) || !sf.stops.length) return '';

  const deps = (sf.departures_from_both_termini || []).join(', ');
  const stopsStr = sf.stops.join(', ');
  const name = rec.corr.name;
  let lead = '';
  if (rec.isSuperfast) {
    lead = `Superfast Namo Bharat stops at ${name}: `;
  } else if (rec.isRrts) {
    lead = `Superfast Namo Bharat passes ${name} non-stop (board at Ghaziabad, Anand Vihar, Begumpul, or Modipuram): `;
  } else {
    lead = `Namo Bharat Superfast halts at Begumpul &amp; Modipuram (connect via Meerut Metro from ${name}): `;
  }
  const msg = `${lead}${sf.services_per_day} daily trips (${deps} from Sarai Kale Khan &amp; Modipuram) · Halts: ${stopsStr} · ${sf.end_to_end_duration_min} min end-to-end · Updated ${kb.as_of}`;

  return `<aside class="rrts-ticker" aria-label="Namo Bharat non-stop and limited-stop superfast trains">
  <div class="rrts-ticker-inner">
    <span class="rrts-ticker-label"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#train"></use></svg> Non-stop trains</span>
    <div class="rrts-ticker-viewport">
      <div class="rrts-ticker-track">
        <span class="rrts-ticker-item">${msg}</span>
        <span class="rrts-ticker-item rrts-ticker-item--dup" aria-hidden="true">${msg}</span>
      </div>
    </div>
  </div>
</aside>`;
}

function buildHero(rec, base) {
  const h1 = base.headings.find(h => h.tag === 'h1')?.text || rec.corr.name;
  const systemBadge = rec.corr.system === 'meerut'
    ? `<span class="corridor-pill corridor-pill--meerut"><span class="corridor-pill-dot" aria-hidden="true"></span> Meerut Metro</span>`
    : rec.corr.system === 'both'
      ? `<span class="corridor-pill corridor-pill--rrts"><span class="corridor-pill-dot" aria-hidden="true"></span> Namo Bharat RRTS</span><span class="corridor-pill corridor-pill--meerut"><span class="corridor-pill-dot" aria-hidden="true"></span> Meerut Metro</span>`
      : `<span class="corridor-pill corridor-pill--rrts"><span class="corridor-pill-dot" aria-hidden="true"></span> Namo Bharat RRTS</span>`;

  const hubBadge = rec.isInterchange
    ? `<span class="mgi-badge mgi-b-blue"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#interchange"></use></svg> Interchange Hub</span>`
    : '';
  const codeBadge = rec.code ? `<span class="st-code-badge">Station ${esc(rec.code)}</span>` : '';
  const sfBadge = rec.isSuperfast ? `<span class="st-sf-badge">Superfast Halt</span>` : '';
  const sysText = rec.corr.system === 'meerut'
    ? 'Meerut Metro'
    : (rec.corr.system === 'both' ? 'Namo Bharat RRTS &amp; Meerut Metro' : 'Namo Bharat RRTS');
  const subParts = [sysText, 'Station Guide'];
  if (rec.structureLabel) subParts.push(esc(rec.structureLabel));
  if (rec.district) subParts.push(esc(rec.district));

  const heroCls = rec.corr.system === 'meerut' ? 'st-hero st-hero--rrts st-hero--meerut' : 'st-hero st-hero--rrts';

  return `<section class="${heroCls}" aria-label="Station overview and route planner">
      <div class="st-hero-top">
        <div class="st-hero-badges">
          ${systemBadge}
          ${hubBadge}
          ${codeBadge}
          ${sfBadge}
        </div>
        <span class="rrts-updated-badge">Last updated: ${esc(kb.as_of)}</span>
      </div>
      <h1 class="rp-title">${esc(h1)}</h1>
      <p class="rp-sub">${subParts.join(' · ')}</p>
      <div class="st-planner-wrap" aria-label="Plan a route from ${esc(rec.corr.name)}">
        <h2 class="st-planner-heading">Plan a Route</h2>
        <p class="rrts-planner-sub">Search any two stations to open the route planner with the correct city dataset.</p>
        <div class="station-route-planner" data-station-planner data-planner-placement="hero" data-station-name="${esc(rec.corr.name)}">
          <div class="sc">
            <div class="fd">
              <label class="fl" for="station-planner-from">From</label>
              <div class="ac-wrap">
                <input id="station-planner-from" type="text" class="ac-input station-planner-from" list="station-planner-options" value="${esc(rec.corr.name)}" placeholder="Search origin station…" autocomplete="off" spellcheck="false" aria-label="Origin station"/>
                <ul class="ac-list station-planner-from-list" hidden></ul>
              </div>
            </div>
            <div class="swap-row">
              <button class="swap station-planner-swap" type="button" title="Swap stations" aria-label="Swap origin and destination stations">
                <svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#swap"></use></svg>
              </button>
            </div>
            <div class="fd">
              <label class="fl" for="station-planner-to">To</label>
              <div class="ac-wrap">
                <input id="station-planner-to" type="text" class="ac-input station-planner-to" list="station-planner-options" placeholder="Search destination station…" autocomplete="off" spellcheck="false" aria-label="Destination station"/>
                <ul class="ac-list station-planner-list" hidden></ul>
              </div>
            </div>
            <button class="btn-find station-planner-btn" type="button"><span class="btn-label">Find Route</span></button>
          </div>
          <div class="mgi-alert mgi-alert--danger station-planner-error st-planner-error" role="alert" hidden></div>
        </div>
        <div id="route-result" class="st-planner-result" aria-live="polite" hidden></div>
      </div>
    </section>`;
}

function buildAboutSection(rec, mainBase) {
  const name = rec.corr.name;
  const sysText = rec.corr.system === 'meerut'
    ? 'Meerut Metro'
    : (rec.corr.system === 'both' ? 'Namo Bharat RRTS & Meerut Metro' : 'Namo Bharat RRTS');
  const platsCount = rec.rrts?.structure?.total_platforms ?? (rec.corr.system === 'meerut' ? 2 : null);
  const openedOn = rec.rrts?.structure?.opened_on || '2026-02-22';
  const addrFull = rec.address ? `${rec.address}${rec.pincode ? ` (PIN ${rec.pincode})` : ''}` : '';
  const helplineVer = kb.field_verification?.['helpline.ncrtc']?.verified ? kb.helpline.ncrtc : null;
  const ctrlPhone = rec.rrts?.facilities?.station_control_room_phone || null;

  const metrics = [];
  if (rec.code) metrics.push({ lbl: 'Station Code', val: rec.code });
  if (rec.structureLabel) {
    metrics.push({ lbl: 'Structure', val: platsCount ? `${rec.structureLabel} · ${platsCount} Platforms` : rec.structureLabel });
  }
  if (rec.file === 'anand-vihar.html' && /11\s*km\s+from\s+Sarai\s+Kale\s+Khan/i.test(mainBase?.visibleText || '')) {
    metrics.push({ lbl: 'Corridor Distance', val: '11 km from Sarai Kale Khan' });
    metrics.push({ lbl: 'DMRC & ISBT Link', val: 'Direct FOB via Gate 3' });
  }
  if (openedOn) metrics.push({ lbl: 'Operational Since', val: openedOn });
  if (addrFull) metrics.push({ lbl: 'Location', val: addrFull });
  if (rec.rrts?.facilities?.parking?.available) {
    const p2 = rec.rrts.facilities.parking.two_wheeler_capacity;
    const p4 = rec.rrts.facilities.parking.four_wheeler_capacity;
    if (p2 != null || p4 != null) {
      metrics.push({ lbl: 'Parking Slots', val: `2W: ${p2 ?? 0} · 4W: ${p4 ?? 0}` });
    }
  } else if (rec.file === 'mes-colony.html') {
    metrics.push({ lbl: 'Parking', val: 'Not available (Uttar Pradesh)' });
  }
  if (ctrlPhone || helplineVer) {
    const parts = [];
    if (helplineVer) parts.push(`NCRTC: ${helplineVer}`);
    if (ctrlPhone) parts.push(`Control Room: ${ctrlPhone}`);
    metrics.push({ lbl: 'Helpline', val: parts.join(' · ') });
  }

  // Previous / next stations along corridor (RRTS or Meerut)
  const idx = rec.corr.index;
  const prevCorr = idx > 0 ? CORRIDOR_STATIONS[idx - 1] : null;
  const nextCorr = idx < CORRIDOR_STATIONS.length - 1 ? CORRIDOR_STATIONS[idx + 1] : null;
  const barCls = rec.corr.system === 'meerut' ? 'line--meerut-green' : 'line--rrts';

  const prevHtml = prevCorr
    ? `<a href="/namo-bharat/stations/${prevCorr.file}" class="st-neighbor-box"><span class="st-neighbor-dir">Towards Sarai Kale Khan</span><span class="st-neighbor-name">${esc(prevCorr.name)}</span></a>`
    : `<div class="st-neighbor-box is-terminus"><span class="st-neighbor-dir">Southern Terminus</span><span class="st-neighbor-name">${rec.rrts?.lines?.[0]?.previous_station ? esc(rec.rrts.lines[0].previous_station) : 'Terminus'}</span></div>`;

  const nextHtml = nextCorr
    ? `<a href="/namo-bharat/stations/${nextCorr.file}" class="st-neighbor-box"><span class="st-neighbor-dir">Towards Modipuram</span><span class="st-neighbor-name">${esc(nextCorr.name)}</span></a>`
    : `<div class="st-neighbor-box is-terminus"><span class="st-neighbor-dir">Northern Terminus</span><span class="st-neighbor-name">Modipuram Depot End</span></div>`;

  // If RRTS station has a different direct RRTS previous/next (e.g. Meerut South -> Shatabdi Nagar), also link those explicitly
  let rrtsNeighborNote = '';
  if (rec.isRrts && rec.rrts?.lines?.[0]) {
    const rPrev = rec.rrts.lines[0].previous_station;
    const rNext = rec.rrts.lines[0].next_station;
    const prevLink = rPrev ? corridorByNorm.get(norm(rPrev)) : null;
    const nextLink = rNext ? corridorByNorm.get(norm(rNext)) : null;
    if ((prevLink && prevLink.name !== prevCorr?.name) || (nextLink && nextLink.name !== nextCorr?.name)) {
      const pStr = prevLink ? `<a href="/namo-bharat/stations/${prevLink.file}">${esc(prevLink.name)}</a>` : esc(rPrev || 'Terminus');
      const nStr = nextLink ? `<a href="/namo-bharat/stations/${nextLink.file}">${esc(nextLink.name)}</a>` : esc(rNext || 'Terminus');
      rrtsNeighborNote = `<p class="mgi-note">Namo Bharat RRTS express stops adjacent to ${esc(name)}: ${pStr} (towards Delhi) and ${nStr} (towards Modipuram).</p>`;
    } else if (rec.corr.file === 'duhai.html') {
      rrtsNeighborNote = `<p class="mgi-note">Duhai also connects to the Duhai Depot spur (AS2).</p>`;
    }
  }

  return `<section class="mgi-card" aria-label="About ${esc(name)} Station">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">About ${esc(name)} Station</h2>
          <div class="mgi-sec-line"></div>
        </div>
        <p class="st-lead">${esc(name)} is part of the Namo Bharat RRTS / Meerut Metro corridor. Use this page to discover direct route pages and quickly plan your trip.</p>
        <div class="route-seo-lines">
          <div><strong>System:</strong> ${esc(sysText)}.</div>
          <div><strong>Station:</strong> ${esc(name)}${rec.code ? ` (${esc(rec.code)})` : ''}.</div>
          <div><strong>Route Planner:</strong> Use the <a href="/namo-bharat/">Namo Bharat Route Planner</a> to plan your journey.</div>
        </div>
        <div class="mgi-metric-grid">
          ${metrics.map(m => `<div class="mgi-metric-card"><div class="mgi-metric-lbl">${esc(m.lbl)}</div><div class="mgi-metric-val">${esc(m.val)}</div></div>`).join('\n          ')}
        </div>
        <div class="st-corridors">
          <div class="st-corridor-bar ${barCls}" aria-label="Adjacent corridor stations">
            ${prevHtml}
            <div class="st-hub-pill">${esc(name)}${rec.code ? ` (${esc(rec.code)})` : ''}</div>
            ${nextHtml}
          </div>
        </div>
        ${rrtsNeighborNote}
      </section>`;
}

function extractFaqTiming(base, regex) {
  for (const f of [...(base.visibleFaqs || []), ...(base.ldFaqs || [])]) {
    if (regex.test(f.q)) return f.a;
  }
  return '';
}

function buildTimingsSection(rec, legacyBase, mainBase) {
  const name = rec.corr.name;
  const reg = kb.timings?.regular_trains;
  const sf = kb.timings?.superfast_trains;
  const sunOver = rec.rrts?.timings_override?.find(t => /sunday/i.test(t.day || ''));
  let liveFirst = legacyBase?.facts?.firstTrainText;
  let liveLast = legacyBase?.facts?.lastTrainText;
  if (!liveFirst || /not listed/i.test(liveFirst)) {
    const faqFirst = extractFaqTiming(legacyBase, /first train/i);
    const m = faqFirst.match(/departs at:\s*([^.]+)/i);
    if (m) liveFirst = m[1].trim();
  }
  if (!liveLast || /not listed/i.test(liveLast)) {
    const faqLast = extractFaqTiming(legacyBase, /last train/i);
    const m = faqLast.match(/departs at:\s*([^.]+)/i);
    if (m) liveLast = m[1].trim();
  }

  let liveMonSatFirst = '';
  let liveSunFirst = '';
  let liveFirstUp = '';
  let liveFirstDown = '';
  if (liveFirst && !/not listed/i.test(liveFirst)) {
    const wdM = liveFirst.match(/Weekday(?:\s+Delhi)?:\s*([^|]+)/i);
    const suM = liveFirst.match(/Sunday(?:\s+Delhi)?:\s*([^|]+)/i);
    const upM = liveFirst.match(/Towards Meerut:\s*([^|]+)/i);
    const dnM = liveFirst.match(/Towards Delhi:\s*([^|]+)/i);
    liveFirstUp = upM ? upM[1].trim() : '';
    liveFirstDown = dnM ? dnM[1].trim() : '';
    liveMonSatFirst = wdM ? wdM[1].trim() : (!liveFirstUp && !liveFirstDown ? liveFirst : '');
    liveSunFirst = suM ? suM[1].trim() : '';
  }
  let liveLastUp = '';
  let liveLastDown = '';
  let liveLastGen = '';
  if (liveLast && !/not listed/i.test(liveLast)) {
    const upM = liveLast.match(/Towards Meerut:\s*([^|]+)/i);
    const dnM = liveLast.match(/Towards Delhi:\s*([^|]+)/i);
    liveLastUp = upM ? upM[1].trim() : '';
    liveLastDown = dnM ? dnM[1].trim() : '';
    if (!liveLastUp && !liveLastDown) liveLastGen = liveLast;
  }

  let rows = [];
  if (rec.file === 'anand-vihar.html') {
    // Preserve origin/main live per-platform timings (intermediate timestamps not verified on ncrtc.in)
    rows = [
      {
        plat: 'Platform 1',
        towards: 'Towards Modipuram (Meerut)',
        monSatFirst: '06:11 AM',
        sunFirst: '08:11 AM',
        lastT: '10:11 PM',
        coachNote: 'Standard &amp; Premium Class (1st coach)'
      },
      {
        plat: 'Platform 2',
        towards: 'Towards Sarai Kale Khan (Delhi)',
        monSatFirst: '06:13 AM',
        sunFirst: '08:23 AM',
        lastT: '10:54 PM',
        coachNote: 'Standard &amp; Premium Class (last coach)'
      }
    ];
  } else if (rec.isRrts && rec.rrts?.lines?.[0]?.platforms?.length) {
    for (const p of rec.rrts.lines[0].platforms) {
      const isUp = /Modipuram/i.test(p.towards || '') || p.direction === 'up';
      const isDown = /Sarai Kale Khan|Delhi/i.test(p.towards || '') || p.direction === 'down';
      const fallbackFirst = (isUp && liveFirstUp) ? liveFirstUp : ((isDown && liveFirstDown) ? liveFirstDown : (liveMonSatFirst || `${formatTime12(reg.mon_sat.first_train)} (Corridor)`));
      const fallbackLast = (isUp && liveLastUp) ? liveLastUp : ((isDown && liveLastDown) ? liveLastDown : (liveLastGen || `${formatTime12(reg.mon_sat.last_train)} (Corridor)`));
      const monSatFirst = p.first_train ? formatTime12(p.first_train) : fallbackFirst;
      const sunFirst = sunOver?.first_train ? formatTime12(sunOver.first_train) : (liveSunFirst || `${formatTime12(reg.sunday.first_train)} (Corridor)`);
      const lastT = p.last_train ? formatTime12(p.last_train) : fallbackLast;
      let coachNote = 'Standard &amp; Premium Class';
      if (/Modipuram/i.test(p.towards || '')) {
        coachNote = 'Standard &amp; Premium Class (1st coach)';
      } else if (/Sarai Kale Khan|Delhi/i.test(p.towards || '')) {
        coachNote = 'Standard &amp; Premium Class (last coach)';
      }
      rows.push({
        plat: `Platform ${p.platform_no}`,
        towards: p.towards || 'Corridor Service',
        coachNote,
        monSatFirst,
        sunFirst,
        lastT
      });
    }
  } else {
    // Meerut Metro-only station: use verified corridor schedule + preserved live published times
    const fTxt = liveFirst && !/not listed/i.test(liveFirst) ? liveFirst : `${formatTime12(reg.mon_sat.first_train)} (Corridor)`;
    const sTxt = `${formatTime12(reg.sunday.first_train)} (Corridor)`;
    const lTxt = liveLast && !/not listed/i.test(liveLast) ? liveLast : `${formatTime12(reg.mon_sat.last_train)} (Corridor)`;
    rows.push(
      { plat: 'Platform 1', towards: 'Modipuram (Northbound)', coachNote: 'Meerut Metro (3-coach AC trainset)', monSatFirst: fTxt, sunFirst: sTxt, lastT: lTxt },
      { plat: 'Platform 2', towards: 'Meerut South (Southbound)', coachNote: 'Meerut Metro (3-coach AC trainset)', monSatFirst: fTxt, sunFirst: sTxt, lastT: lTxt }
    );
  }

  let sfHtml = '';
  if (sf && kb.field_verification?.['timings.superfast_trains']?.verified) {
    const deps = sf.departures_from_both_termini.join(', ');
    if (rec.isSuperfast) {
      sfHtml = `<div class="st-superfast-card">
          <div class="st-superfast-hd">
            <h3 class="st-superfast-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#train"></use></svg> Superfast / Non-Stop Trains</h3>
            <span class="mgi-badge mgi-b-green">Halts at ${esc(name)}</span>
          </div>
          <p class="st-superfast-copy">Limited-stop Namo Bharat Superfast trains <strong>stop at ${esc(name)}</strong>. ${sf.services_per_day} daily services depart Sarai Kale Khan and Modipuram at ${esc(deps)}, halting only at ${esc(sf.stops.join(', '))} (${sf.end_to_end_duration_min} min end-to-end).</p>
        </div>`;
    } else {
      sfHtml = `<div class="st-superfast-card st-superfast-card--skip">
          <div class="st-superfast-hd">
            <h3 class="st-superfast-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#train"></use></svg> Superfast / Non-Stop Trains</h3>
            <span class="mgi-badge mgi-b-gray">Does Not Stop Here</span>
          </div>
          <p class="st-superfast-copy">Limited-stop Namo Bharat Superfast trains <strong>do not stop at ${esc(name)}</strong>. These ${sf.services_per_day} daily services (${esc(deps)} from Sarai Kale Khan &amp; Modipuram) halt only at ${esc(sf.stops.join(', '))}. Use regular ${rec.isRrts ? 'Namo Bharat RRTS (~10 min headway)' : 'Meerut Metro'} services at ${esc(name)}.</p>
        </div>`;
    }
  }

  const noteBits = [`Regular corridor headway: ~${reg.frequency_min} min.`];
  if (rec.isRrts && rec.rrts?.facilities?.premium_coach_info) {
    noteBits.push('Premium Lounge available on platform.');
  }
  if (rec.file !== 'anand-vihar.html' && liveFirst && !/not listed/i.test(liveFirst)) {
    noteBits.push(`Published schedule reference: First ${liveFirst}, Last ${liveLast || '10:00 PM'}.`);
  }

  return `<section class="mgi-card" aria-label="First and last train timings and platforms">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">First &amp; Last Train Timings &amp; Platforms</h2>
          <div class="mgi-sec-line"></div>
        </div>
        <div class="st-table-wrap">
          <table class="st-table" aria-label="Platform and train timings at ${esc(name)}">
            <thead>
              <tr>
                <th>Platform</th>
                <th>Direction</th>
                <th>Mon–Sat First</th>
                <th>Sunday First</th>
                <th>Last Train</th>
                <th>Coach &amp; Lounge Note</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => `<tr>
                <td><span class="st-plat-badge">${esc(r.plat)}</span></td>
                <td>${esc(r.towards)}</td>
                <td>${esc(r.monSatFirst)}</td>
                <td>${esc(r.sunFirst)}</td>
                <td>${esc(r.lastT)}</td>
                <td>${r.coachNote}</td>
              </tr>`).join('\n              ')}
            </tbody>
          </table>
        </div>
        ${sfHtml}
        <p class="mgi-note st-table-note">${esc(noteBits.join(' '))}</p>
      </section>`;
}

function buildPopularRoutesSection(rec, mainBase) {
  const name = rec.corr.name;
  const myNorm = norm(name);

  // Collect outgoing & incoming canonical route pages matching /routes/*.html
  const outgoing = [];
  const incoming = [];
  for (const r of routeIndex.values()) {
    if (r.fromNorm === myNorm) outgoing.push(r);
    else if (r.toNorm === myNorm) incoming.push(r);
  }
  outgoing.sort((a, b) => a.toName.localeCompare(b.toName));
  incoming.sort((a, b) => a.fromName.localeCompare(b.fromName));

  const rrtsCount = outgoing.filter(r => r.systems === 'rrts').length;
  const meerutOrMixedCount = outgoing.filter(r => r.systems !== 'rrts').length;
  const directCount = outgoing.filter(r => !r.isMixed).length;
  const xchangeCount = outgoing.filter(r => r.isMixed).length;

  const cardsHtml = outgoing.map(r => {
    const lineCls = r.systems === 'meerut' ? 'line--meerut-green' : 'line--rrts';
    const lineBadge = r.systems === 'meerut'
      ? '<span class="mgi-line-badge line--meerut-green">Meerut Metro</span>'
      : (r.isMixed
        ? '<span class="mgi-line-badge line--rrts">RRTS + Meerut Metro</span>'
        : '<span class="mgi-line-badge line--rrts">Namo Bharat RRTS</span>');
    const transferNote = r.transferNote || (r.isMixed ? 'Transfer at Meerut South' : 'Direct (no interchange)');
    const filterTags = [
      r.systems === 'rrts' ? 'rrts' : 'meerut',
      r.isMixed ? 'interchange' : 'direct'
    ].join(' ');
    return `<a href="/routes/${esc(r.file)}" class="pr-card ${lineCls}" data-corridor="${filterTags}">
            <div class="pr-card-route">
              <span>${esc(r.fromName)}</span>
              <span class="pr-card-arrow" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#arrow-right"></use></svg></span>
              <span>${esc(r.toName)}</span>
            </div>
            <div class="st-route-pills">
              <span class="mgi-badge mgi-b-green">${esc(r.fare)}</span>
              <span class="mgi-badge mgi-b-gray">${esc(r.time)}</span>
              <span class="mgi-badge mgi-b-gray">${esc(r.distance)}</span>
            </div>
            <div class="st-card-foot">
              ${lineBadge}
              <span>${esc(transferNote)} · ${r.stopsCount} stops · Starts here</span>
            </div>
          </a>`;
  }).join('\n          ');

  // Exclude stray/redirect routes (<2000B stubs like anand-vihar-to-brahampuri.html) from return-route lists
  const outgoingHrefs = new Set(outgoing.map(r => `/routes/${r.file}`));
  const extraLinks = [];
  for (const r of incoming) {
    extraLinks.push({ href: `/routes/${r.file}`, label: `${r.fromName} to ${r.toName} (${r.fare}, ${r.time}, ${r.distance}) · Ends here` });
  }
  const extraHrefSet = new Set(extraLinks.map(x => x.href));
  for (const bHref of (mainBase?.internalLinks || [])) {
    if (bHref.startsWith('/routes/') && !outgoingHrefs.has(bHref) && !extraHrefSet.has(bHref) && !SMALL_REDIRECT_ROUTES.has(bHref)) {
      const diskFile = path.join('routes', path.basename(bHref));
      if (fs.existsSync(diskFile) && fs.statSync(diskFile).size >= 2000) {
        extraLinks.push({ href: bHref, label: bHref.replace('/routes/', '').replace('.html', '').replace(/-/g, ' ') });
        extraHrefSet.add(bHref);
      }
    }
  }

  const prHead = mainBase?.headings?.find(h => /^Popular Routes from/i.test(h.text));
  const prTag = prHead?.tag === 'h2' ? 'h2' : 'h3';

  return `<section class="mgi-card" aria-label="Popular Routes from ${esc(name)}">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <${prTag} class="mgi-sec-title">Popular Routes from ${esc(name)}</${prTag}>
          <div class="mgi-sec-line"></div>
        </div>
        <p class="st-lead">Route Matrix — Namo Bharat and Meerut Metro route guides linked to this station hub. ${outgoing.length} route guides start here and ${incoming.length} more end here, with fares, travel times, distances, and transfer details matching each published route page.</p>
        <div class="st-route-bar">
          <div class="mgi-tabs" role="tablist" aria-label="Filter routes by service">
            <button type="button" class="mgi-tab is-active" data-filter="all" role="tab" aria-selected="true">All Routes (${outgoing.length})</button>
            <button type="button" class="mgi-tab" data-filter="rrts" role="tab" aria-selected="false">Namo Bharat (${rrtsCount})</button>
            <button type="button" class="mgi-tab" data-filter="meerut" role="tab" aria-selected="false">Meerut Metro (${meerutOrMixedCount})</button>
            <button type="button" class="mgi-tab" data-filter="direct" role="tab" aria-selected="false">Direct (${directCount})</button>
            <button type="button" class="mgi-tab" data-filter="interchange" role="tab" aria-selected="false">Interchange (${xchangeCount})</button>
          </div>
          <input type="search" id="popular-route-filter-input" class="mgi-input st-route-search" placeholder="Filter destinations…" aria-label="Filter popular routes"/>
        </div>
        <div class="pr-grid" id="popular-routes-grid">
          ${cardsHtml}
        </div>
        <p id="popular-routes-empty" class="st-note" hidden>No matching routes found. Use the route planner above to search any station pair.</p>
        <details class="st-details">
          <summary><span>Return route guides ending at ${esc(name)} (${extraLinks.length})</span><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#chevron-down"></use></svg></summary>
          <div class="st-details-body">
            <ul class="mgi-list">
              ${extraLinks.map(l => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`).join('\n              ')}
            </ul>
          </div>
        </details>
      </section>`;
}

function buildInterchangeSection(rec) {
  const conns = rec.rrts?.interchange?.connections || [];
  const buses = rec.rrts?.connectivity?.bus_stops || [];
  const rail = rec.rrts?.connectivity?.railway_station || null;

  if (!conns.length && !buses.length && !rail) return '';

  const cards = [];
  for (const c of conns) {
    cards.push(`<div class="mgi-card st-interchange-card">
            <span class="st-interchange-sys">${esc(c.with_system)}${c.with_line_id ? ` · ${esc(c.with_line_id)}` : ''}</span>
            <span class="st-interchange-name">${esc(c.station_name)}</span>
            <p class="st-interchange-desc">${esc(c.directions_text || '')}${c.walking_time_min ? ` (~${c.walking_time_min} min walk)` : ''}</p>
          </div>`);
  }
  if (rail && !conns.some(c => /railway/i.test(c.with_system || ''))) {
    cards.push(`<div class="mgi-card st-interchange-card">
            <span class="st-interchange-sys">Indian Railways</span>
            <span class="st-interchange-name">${esc(rail.name)}</span>
            <p class="st-interchange-desc">Distance: ${rail.distance_km} km${rail.via ? ` via ${esc(rail.via)}` : ''}.</p>
          </div>`);
  }

  let busHtml = '';
  if (buses.length) {
    const pills = [];
    for (const b of buses) {
      const routeLabels = (b.routes || []).map(rt => {
        if (rec.file === 'anand-vihar.html' && rt === 'D035') return 'Route D-035 (Anand Vihar ISBT – Ashok Nagar Border, every 20 min)';
        if (rec.file === 'anand-vihar.html' && rt === 'D039') return 'Route D-039 (Anand Vihar ISBT – Ashok Nagar Namo Bharat, every 20 min)';
        return `${b.name}: ${rt}`;
      });
      for (const lbl of routeLabels) {
        pills.push(`<span class="st-feeder-pill"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#bus"></use></svg> ${esc(lbl)}</span>`);
      }
    }
    busHtml = `<div class="st-feeder-list" aria-label="Feeder bus routes">${pills.join('')}</div>`;
  }

  const lmNote = rec.rrts?.connectivity?.last_mile_note ? `<p class="mgi-note">${esc(rec.rrts.connectivity.last_mile_note)}</p>` : '';

  return `<section class="mgi-card" aria-label="Multi-Modal Interchange and Feeder Buses">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">Multi-Modal Interchange &amp; Feeder Buses</h2>
          <div class="mgi-sec-line"></div>
        </div>
        ${cards.length ? `<div class="st-interchange-grid">\n          ${cards.join('\n          ')}\n        </div>` : ''}
        ${busHtml}
        ${lmNote}
      </section>`;
}

function buildAmenitiesSection(rec, mainBase) {
  const f = rec.rrts?.facilities;
  const items = [];
  if (rec.isRrts && f) {
    items.push({ label: 'Washrooms', icon: 'restroom', badgeCls: f.toilets ? 'mgi-b-green' : 'mgi-b-red', badge: f.toilets ? 'Available' : 'Not Available' });
    items.push({ label: 'Drinking Water', icon: 'droplet', badgeCls: f.drinking_water ? 'mgi-b-green' : 'mgi-b-red', badge: f.drinking_water ? 'Available' : 'Not Available' });
    items.push({ label: 'First Aid', icon: 'heart-pulse', badgeCls: f.first_aid ? 'mgi-b-green' : 'mgi-b-red', badge: f.first_aid ? 'Available' : 'Not Available' });
    items.push({ label: 'Divyangjan Friendly', icon: 'accessibility', badgeCls: f.tactile_path ? 'mgi-b-green' : 'mgi-b-gray', badge: f.tactile_path ? 'Available' : 'Check Station' });
    items.push({ label: 'Premium Lounge', icon: 'ticket', badgeCls: 'mgi-b-blue', badge: 'Available on Platform' });
    items.push({ label: 'Lost &amp; Found', icon: 'info', badgeCls: 'mgi-b-gray', badge: 'Control Room' });
    if (f.ev_charging) {
      items.push({ label: 'EV Charging', icon: 'auto', badgeCls: 'mgi-b-green', badge: 'Available' });
    }
  } else {
    // Meerut Metro-only station: NO false Premium Lounge!
    items.push({ label: 'Washrooms', icon: 'restroom', badgeCls: 'mgi-b-green', badge: 'Available' });
    items.push({ label: 'Drinking Water', icon: 'droplet', badgeCls: 'mgi-b-green', badge: 'Available' });
    items.push({ label: 'First Aid', icon: 'heart-pulse', badgeCls: 'mgi-b-green', badge: 'Available' });
    items.push({ label: 'Divyangjan Friendly', icon: 'accessibility', badgeCls: 'mgi-b-green', badge: 'Available' });
    items.push({ label: 'Waiting Rooms', icon: 'station', badgeCls: 'mgi-b-green', badge: 'Available' });
    items.push({ label: 'Ticket Counters', icon: 'ticket', badgeCls: 'mgi-b-green', badge: 'Available' });
    items.push({ label: 'Lost &amp; Found', icon: 'info', badgeCls: 'mgi-b-gray', badge: 'Control Room' });
  }

  const keyFacHead = mainBase?.headings?.find(h => h.text === 'Key Facilities');
  const keyFacTag = keyFacHead?.tag || 'h3';
  const subH = keyFacHead ? `<${keyFacTag} class="st-sub-heading">Key Facilities</${keyFacTag}>\n        ` : '';

  return `<section class="mgi-card" aria-label="Station amenities">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">Station Amenities</h2>
          <div class="mgi-sec-line"></div>
        </div>
        ${subH}<div class="mgi-fac-grid">
          ${items.map(it => `<div class="mgi-card mgi-fac-card">
            <div class="mgi-icon-wrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#${it.icon}"></use></svg></div>
            <span class="mgi-fac-label">${it.label}</span>
            <span class="mgi-badge ${it.badgeCls}">${it.badge}</span>
          </div>`).join('\n          ')}
        </div>
      </section>`;
}

function buildParkingSection(rec, legacyBase, mainBase) {
  const hasBaselineParking = mainBase?.headings?.some(h => /Parking Charges/i.test(h.text)) || legacyBase?.headings?.some(h => /Parking Charges/i.test(h.text));
  const kbParking = rec.rrts?.facilities?.parking;
  const meerutParkingVerified = rec.meerut?.parking_verified;
  if (!kbParking?.available && !meerutParkingVerified && !hasBaselineParking) return '';

  const t = kb.parking_tariffs[rec.tariffZone];
  const slotPills = [];
  if (kbParking?.four_wheeler_capacity != null) {
    slotPills.push(`<span class="mgi-badge mgi-b-blue"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#parking"></use></svg> Four-Wheeler Slots: ${kbParking.four_wheeler_capacity}</span>`);
  }
  if (kbParking?.two_wheeler_capacity != null) {
    slotPills.push(`<span class="mgi-badge mgi-b-green"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#parking"></use></svg> Two-Wheeler Slots: ${kbParking.two_wheeler_capacity}</span>`);
  }
  if (!slotPills.length && legacyBase?.facts?.parkingSlotsText) {
    slotPills.push(`<span class="mgi-badge mgi-b-gray">Capacity: ${esc(legacyBase.facts.parkingSlotsText)}</span>`);
  }
  slotPills.push(`<span class="mgi-badge mgi-b-gray">Tariff Zone: ${rec.isDelhi ? 'Delhi' : 'Uttar Pradesh'}</span>`);

  const parkHeading = mainBase?.headings?.find(h => /^Parking Charges/i.test(h.text))?.text || 'Parking Charges';
  const fwHeading = mainBase?.headings?.find(h => /^Four Wheeler/i.test(h.text))?.text || 'Four Wheeler Cars/SUV';
  const twHeading = mainBase?.headings?.find(h => /^Two Wheelers/i.test(h.text))?.text || 'Two Wheelers';

  const fw = t.four_wheeler;
  const tw = t.two_wheeler;
  const hm = t.helmet;
  const bc = t.bicycle;

  const fwMonthly = fw.monthly_24x7
    ? `<tr><td>Monthly Charges Tariff A (5:00am to 11:00pm)</td><td>₹ ${fw.monthly_5am_11pm}/-</td></tr>
          <tr><td>Monthly Charges Tariff B: Available 24/7</td><td>₹ ${fw.monthly_24x7}/-</td></tr>`
    : `<tr><td>Monthly Pass</td><td>₹ ${fw.monthly}/-</td></tr>`;

  const twMonthly = tw.monthly_24x7
    ? `<tr><td>Monthly Charges Tariff A (5:00am to 11:00pm)</td><td>₹ ${tw.monthly_5am_11pm}/-</td></tr>
          <tr><td>Monthly Charges for Tariff B: Available 24/7</td><td>₹ ${tw.monthly_24x7}/-</td></tr>`
    : `<tr><td>Monthly Pass</td><td>₹ ${tw.monthly}/-</td></tr>`;

  const bcDayRows = bc['6_to_12_hrs'] != null
    ? `<tr><td>Up-to 10 minutes only for Pick-up &amp; Drop Off</td><td>₹ ${bc.up_to_10_min_pickup_drop}/-</td></tr>
          <tr><td>Beyond 10 min up-to 6 Hours</td><td>₹ ${bc['10_min_to_6_hrs']}/-</td></tr>
          <tr><td>Beyond 6 Hours up-to 12 Hours</td><td>₹ ${bc['6_to_12_hrs']}/-</td></tr>
          <tr><td>Beyond 12 hours up to 16 hours</td><td>₹ ${bc['12_to_16_hrs']}/-</td></tr>
          <tr><td>Beyond 16 hrs. up-to operations of Namo Bharat Station</td><td>₹ ${bc['16_hrs_to_close']}/-</td></tr>`
    : `<tr><td>Up-to 10 minutes only for Pick-up &amp; Drop Off</td><td>₹ ${bc.up_to_10_min_pickup_drop}/-</td></tr>
          <tr><td>Beyond 10 min up-to 12 Hours</td><td>₹ ${bc['10_min_to_12_hrs']}/-</td></tr>
          <tr><td>Beyond 12 hours up-to operations</td><td>₹ ${bc['12_hrs_to_close']}/-</td></tr>`;

  return `<section class="mgi-card" aria-label="Parking charges">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">${esc(parkHeading)}</h2>
          <div class="mgi-sec-line"></div>
        </div>
        <div class="st-slots-bar">${slotPills.join('')}</div>
        <div class="mgi-park-grid">
          <div class="mgi-card mgi-park-card">
            <h3>${esc(fwHeading)}</h3>
            <div class="mgi-park-sub">Day Charges</div>
            <table class="mgi-park-table" aria-label="Four wheeler day charges">
              <tr><td>Up-to 10 minutes only for Pick-up &amp; Drop Off</td><td>₹ ${fw.up_to_10_min_pickup_drop}/-</td></tr>
              <tr><td>Beyond 10 min up-to 6 Hours</td><td>₹ ${fw['10_min_to_6_hrs']}/-</td></tr>
              <tr><td>Beyond 6 Hours up-to 12 Hours</td><td>₹ ${fw['6_to_12_hrs']}/-</td></tr>
              <tr><td>Beyond 12 hours up to 16 hours</td><td>₹ ${fw['12_to_16_hrs']}/-</td></tr>
              <tr><td>Beyond 16 hrs. up-to operations of Namo Bharat Station</td><td>₹ ${fw['16_hrs_to_close']}/-</td></tr>
            </table>
            <div class="mgi-park-sub">Night Charges</div>
            <table class="mgi-park-table" aria-label="Four wheeler night charges">
              <tr><td>Night Parking: Available during non-operational hours of Namo Bharat Trains (00:00 Hours - 05:00 Hours)</td><td>₹ ${fw.night_00_05}/-</td></tr>
            </table>
            <div class="mgi-park-sub">Monthly Charges</div>
            <table class="mgi-park-table" aria-label="Four wheeler monthly charges">
              ${fwMonthly}
            </table>
          </div>
          <div class="mgi-card mgi-park-card">
            <h3>${esc(twHeading)}</h3>
            <div class="mgi-park-sub">Day Charges</div>
            <table class="mgi-park-table" aria-label="Two wheeler day charges">
              <tr><td>Up-to 10 minutes only for Pick-up &amp; Drop Off</td><td>₹ ${tw.up_to_10_min_pickup_drop}/-</td></tr>
              <tr><td>Beyond 10 min up-to 6 Hours</td><td>₹ ${tw['10_min_to_6_hrs']}/-</td></tr>
              <tr><td>Beyond 6 Hours up-to 12 Hours</td><td>₹ ${tw['6_to_12_hrs']}/-</td></tr>
              <tr><td>Beyond 12 hours up to 16 hours</td><td>₹ ${tw['12_to_16_hrs']}/-</td></tr>
              <tr><td>Beyond 16 hrs. up-to operations of Namo Bharat Station</td><td>₹ ${tw['16_hrs_to_close']}/-</td></tr>
            </table>
            <div class="mgi-park-sub">Night Charges</div>
            <table class="mgi-park-table" aria-label="Two wheeler night charges">
              <tr><td>Night Parking: Available during non-operational hours of Namo Bharat Trains (00:00 Hours - 05:00 Hours)</td><td>₹ ${tw.night_00_05}/-</td></tr>
            </table>
            <div class="mgi-park-sub">Monthly Charges</div>
            <table class="mgi-park-table" aria-label="Two wheeler monthly charges">
              ${twMonthly}
            </table>
          </div>
          <div class="mgi-card mgi-park-card">
            <h3>Helmet Charges</h3>
            <table class="mgi-park-table" aria-label="Helmet charges">
              <tr><td>Helmet charges for 0 up to 12 hours (per helmet)</td><td>₹ ${hm.up_to_12_hrs}/-</td></tr>
              <tr><td>Helmet charges beyond 12 hours up to 24 hours (per helmet)</td><td>₹ ${hm['12_to_24_hrs']}/-</td></tr>
            </table>
          </div>
          <div class="mgi-card mgi-park-card">
            <h3>Bicycle Charges</h3>
            <div class="mgi-park-sub">Day Charges</div>
            <table class="mgi-park-table" aria-label="Bicycle day charges">
              ${bcDayRows}
            </table>
            <div class="mgi-park-sub">Night Charges</div>
            <table class="mgi-park-table" aria-label="Bicycle night charges">
              <tr><td>Night Parking: Available during non-operational hours of Namo Bharat Trains (00:00 Hours - 05:00 Hours)</td><td>₹ ${bc.night_00_05}/-</td></tr>
            </table>
          </div>
        </div>
        ${kbParking?.charges_note ? `<p class="mgi-note">${esc(kbParking.charges_note)}</p>` : ''}
      </section>`;
}

function buildExitGatesSection(rec, legacyBase, mainBase) {
  const name = rec.corr.name;
  const kbGates = rec.rrts?.exits || rec.meerut?.gates || [];
  let gates = kbGates.map(g => ({
    label: g.label || `Gate ${g.gate_no}`,
    side: g.side || (g.landmarks?.length ? g.landmarks.join(', ') : 'Station Entry/Exit'),
    status: g.status || 'open',
    features: g.facilities || (g.step_free ? ['lift'] : []),
    landmarks: g.landmarks || []
  }));

  // If Meerut Metro station has no KB gate list yet, preserve baseline gates
  if (!gates.length && legacyBase?.facts?.gateNames?.length) {
    gates = legacyBase.facts.gateNames.map((gName, idx) => ({
      label: gName,
      side: idx === 0 ? 'Main entrance' : 'Secondary entrance',
      status: 'open',
      features: ['lift', 'escalator'],
      landmarks: []
    }));
  }

  const bpHead = mainBase?.headings?.find(h => h.text === 'Exit Gate Blueprint');
  const hasBlueprintSub = Boolean(bpHead);
  if (!gates.length && !hasBlueprintSub) return '';

  const bpTag = bpHead?.tag || 'h3';
  const subH3 = hasBlueprintSub ? `<${bpTag} class="st-sub-heading">Exit Gate Blueprint</${bpTag}>\n        ` : '';
  const headingText = mainBase?.headings?.find(h => /^Exit Gates/i.test(h.text))?.text || `Exit Gates — ${name} Station`;
  if (!gates.length) {
    return `<section class="mgi-card" aria-label="Exit gates">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">${esc(headingText)}</h2>
          <div class="mgi-sec-line"></div>
        </div>
        ${subH3}<p class="st-lead">Exit gate details are currently not listed in the verified NCRTC station directory for ${esc(name)}.</p>
      </section>`;
  }

  return `<section class="mgi-card" aria-label="Exit gates">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">${esc(headingText)}</h2>
          <div class="mgi-sec-line"></div>
        </div>
        ${subH3}<div class="mgi-exit-grid">
          ${gates.map(g => {
            const statusCls = /closed/i.test(g.status) ? 'mgi-b-red' : 'mgi-b-green';
            const statusLbl = /closed/i.test(g.status) ? 'Closed' : 'Open';
            const badges = [`<span class="mgi-badge ${statusCls}">${statusLbl}</span>`];
            if (g.features.includes('lift')) badges.push('<span class="mgi-badge mgi-b-blue">Lift</span>');
            if (g.features.includes('escalator')) badges.push('<span class="mgi-badge mgi-b-gray">Escalator</span>');
            if (g.landmarks.some(l => /metro|isbt|interchange/i.test(l))) badges.push('<span class="mgi-badge mgi-b-blue">Interchange</span>');
            return `<div class="mgi-card mgi-exit-card">
            <div class="mgi-exit-hd">
              <div class="mgi-exit-icon" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#gate"></use></svg></div>
              <span class="mgi-exit-name">${esc(g.label)}</span>
            </div>
            <span class="mgi-exit-sub">${esc(g.side)}</span>
            <div class="mgi-exit-tags">${badges.join('')}</div>
          </div>`;
          }).join('\n          ')}
        </div>
      </section>`;
}

function buildPeakHoursSection() {
  const slots = [
    { time: '6:00 – 7:00 AM', lbl: 'Early morning', fillCls: 'green mgi-peak-fill--35', badgeCls: 'mgi-b-green', badge: 'Low crowd' },
    { time: '7:00 – 9:30 AM', lbl: 'Morning rush', fillCls: 'mgi-peak-fill--95', badgeCls: 'mgi-b-red', badge: 'Very crowded' },
    { time: '9:30 AM – 4:30 PM', lbl: 'Off-peak midday', fillCls: 'green mgi-peak-fill--30', badgeCls: 'mgi-b-green', badge: 'Comfortable' },
    { time: '4:30 – 7:00 PM', lbl: 'Evening rush', fillCls: 'mgi-peak-fill--90', badgeCls: 'mgi-b-red', badge: 'Very crowded' },
    { time: '7:00 – 9:00 PM', lbl: 'Post-rush taper', fillCls: 'amber mgi-peak-fill--55', badgeCls: 'mgi-b-amber', badge: 'Moderate' },
    { time: 'After 9:00 PM', lbl: 'Late night', fillCls: 'green mgi-peak-fill--18', badgeCls: 'mgi-b-green', badge: 'Sparse' }
  ];
  return `<section class="mgi-card" aria-label="Peak traveling hours">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">Peak Traveling Hours</h2>
          <div class="mgi-sec-line"></div>
        </div>
        <div class="mgi-peak-grid">
          ${slots.map(s => `<div class="mgi-card mgi-peak-card">
            <span class="mgi-peak-time">${s.time}</span>
            <span class="mgi-peak-lbl">${s.lbl}</span>
            <div class="mgi-peak-bar"><div class="mgi-peak-fill ${s.fillCls}"></div></div>
            <span class="mgi-badge ${s.badgeCls} mgi-peak-badge">${s.badge}</span>
          </div>`).join('\n          ')}
        </div>
      </section>`;
}

function buildCorridorSliderSection(rec, mainBase) {
  const curIdx = rec.corr.index;
  // Show a window of up to 5 nearby stations around curIdx (2 before, current, 2 after), keeping all others in <details>
  let winStart = Math.max(0, curIdx - 2);
  let winEnd = Math.min(CORRIDOR_STATIONS.length - 1, winStart + 4);
  if (winEnd - winStart < 4) winStart = Math.max(0, winEnd - 4);

  const beforeStations = CORRIDOR_STATIONS.slice(0, winStart);
  const windowStations = CORRIDOR_STATIONS.slice(winStart, winEnd + 1);
  const afterStations = CORRIDOR_STATIONS.slice(winEnd + 1);

  const renderRow = (st) => {
    const isCurrent = st.file === rec.file;
    const isSf = sfStopsNorm.has(norm(st.name));
    const sysAttr = st.system === 'meerut' ? 'meerut' : 'rrts';
    const tagHtml = st.system === 'both'
      ? '<span class="line-tag line-tag--rrts">Namo Bharat RRTS</span><span class="line-tag line-tag--meerut">Meerut Metro</span>'
      : (st.system === 'meerut'
        ? '<span class="line-tag line-tag--meerut">Meerut Metro</span>'
        : '<span class="line-tag line-tag--rrts">Namo Bharat RRTS</span>');
    const sfTag = isSf ? '<span class="st-sf-badge">Superfast Halt</span>' : '';
    const rowCls = isCurrent ? 'station-row is-active is-current-station' : 'station-row';
    const youBadge = isCurrent
      ? `<span class="badge-endpoint ${sysAttr === 'meerut' ? 'badge-endpoint--dest' : 'badge-endpoint--origin'}">YOU ARE HERE</span>`
      : '';

    return `<div class="${rowCls}" data-system="${sysAttr}" tabindex="0">
              <span class="station-node-dot" aria-hidden="true"></span>
              <div class="station-row-flex">
                <div>
                  <div class="station-title"><a class="station-title-link" href="/namo-bharat/stations/${esc(st.file)}">${esc(st.name)}</a></div>
                  <div class="station-tags">
                    ${tagHtml}
                    ${sfTag}
                    <span class="city-tag">${esc(st.city)}</span>
                  </div>
                </div>
                ${youBadge}
              </div>
            </div>`;
  };

  const beforeHtml = beforeStations.length
    ? `<details class="rrts-stops-collapse">
            <summary><span>Earlier corridor stations (${beforeStations.length}: ${esc(beforeStations[0].name)} – ${esc(beforeStations[beforeStations.length - 1].name)})</span><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#chevron-down"></use></svg></summary>
            ${beforeStations.map(renderRow).join('\n            ')}
          </details>`
    : '';

  const afterHtml = afterStations.length
    ? `<details class="rrts-stops-collapse">
            <summary><span>Further corridor stations (${afterStations.length}: ${esc(afterStations[0].name)} – ${esc(afterStations[afterStations.length - 1].name)})</span><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#chevron-down"></use></svg></summary>
            ${afterStations.map(renderRow).join('\n            ')}
          </details>`
    : '';

  const mapHeading = mainBase?.headings?.find(h => /^(?:Route|Corridor) Map/i.test(h.text))?.text || 'Route Map — Namo Bharat RRTS';

  return `<section class="mgi-card" aria-label="Position on the corridor">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">${esc(mapHeading)}</h2>
          <div class="mgi-sec-line"></div>
        </div>
        <div class="seq-header-bar">
          <p class="seq-subtitle">Position on the corridor: <strong class="seq-emph--rrts">Red</strong> on Namo Bharat RRTS stations, <strong class="seq-emph--meerut">Green</strong> on Meerut Metro stations.</p>
          <span id="slider-mode-badge" class="slider-mode-badge">
            <span class="slider-mode-dot" aria-hidden="true"></span>
            <span id="slider-mode-label">Scroll-Synced Train</span>
          </span>
        </div>
        <div id="metro-track-container" class="metro-track-container${rec.corr.system === 'meerut' ? ' is-meerut-mode' : ''}">
          <div id="metro-track-rail" class="metro-track-rail" aria-hidden="true">
            <div id="metro-track-progress" class="metro-track-progress"></div>
          </div>
          <div id="metro-train-runner" class="metro-train-runner" aria-hidden="true">
            <div class="metro-train-pill">
              <svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#train"></use></svg>
            </div>
          </div>
          ${beforeHtml}
          ${windowStations.map(renderRow).join('\n          ')}
          ${afterHtml}
        </div>
        <div class="mgi-map-legend">
          <span><i class="mgi-dot-red" aria-hidden="true"></i> Namo Bharat RRTS</span>
          <span><i class="mgi-dot-green" aria-hidden="true"></i> Meerut Metro</span>
        </div>
      </section>`;
}

function buildSafetyTipsSection(rec) {
  const helpline = kb.field_verification?.['helpline.ncrtc']?.verified ? '080-69651515' : kb.helpline.ncrtc;
  const ctrl = rec.rrts?.facilities?.station_control_room_phone;
  const helpCopy = `Use the Talk-Back button in the coach or call NCRTC helpline ${helpline}.${ctrl ? ` Station Control Room: ${ctrl}.` : ''}`;

  const tips = [
    { icon: 'warning', wrapCls: 'mgi-icon-wrap--red', title: 'Mind the gap', desc: 'Step carefully while boarding. Stand behind the yellow line until the train fully stops.' },
    { icon: 'luggage', wrapCls: 'mgi-icon-wrap--blue', title: 'Watch your belongings', desc: 'Keep bags in front of you during peak hours. Report unattended luggage immediately.' },
    { icon: 'warning', wrapCls: 'mgi-icon-wrap--amber', title: 'No eating or drinking', desc: 'Consuming food or beverages inside the train is prohibited and carries a fine.' },
    { icon: 'accessibility', wrapCls: 'mgi-icon-wrap--green', title: 'Priority seating', desc: 'Seats near doors are reserved for elderly, pregnant, and Divyangjan passengers.' },
    { icon: 'phone', wrapCls: 'mgi-icon-wrap--amber', title: 'Emergency helpline', desc: helpCopy },
    { icon: 'camera-off', wrapCls: 'mgi-icon-wrap--red', title: 'No photography', desc: 'Photography inside trains, platforms, or restricted areas is strictly prohibited.' }
  ];

  return `<section class="mgi-card" aria-label="Safety tips">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">Safety Tips</h2>
          <div class="mgi-sec-line"></div>
        </div>
        <div class="mgi-safety-grid">
          ${tips.map(t => `<div class="mgi-card mgi-safety-card">
            <div class="mgi-icon-wrap ${t.wrapCls}" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#${t.icon}"></use></svg></div>
            <div class="mgi-safety-text"><h4>${esc(t.title)}</h4><p>${esc(t.desc)}</p></div>
          </div>`).join('\n          ')}
        </div>
      </section>`;
}

function buildEcoSection() {
  const cards = [
    { icon: 'leaf', num: '8.3', unit: 'kg CO₂ saved', desc: 'vs. driving Delhi–Meerut by private car' },
    { icon: 'fare', num: '3.8', unit: 'litres fuel saved', desc: 'that would have burned in Delhi–Meerut traffic' },
    { icon: 'auto', num: '~350', unit: 'cars off the road', desc: 'every Namo Bharat coach removes ~350 cars per trip' },
    { icon: 'info', num: '30%', unit: 'solar powered', desc: "NCRTC's energy mix includes renewable solar generation" }
  ];
  return `<section class="mgi-card" aria-label="Environmental impact">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">Taking Namo Bharat means</h2>
          <div class="mgi-sec-line"></div>
        </div>
        <div class="mgi-eco-grid">
          ${cards.map(c => `<div class="mgi-card mgi-eco-card">
            <div class="mgi-eco-iwrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#${c.icon}"></use></svg></div>
            <span class="mgi-eco-num">${esc(c.num)}</span>
            <span class="mgi-eco-unit">${esc(c.unit)}</span>
            <span class="mgi-eco-desc">${esc(c.desc)}</span>
          </div>`).join('\n          ')}
        </div>
      </section>`;
}

function normalizeFaqItem(item) {
  return {
    q: (item.q ?? item.question ?? '').trim(),
    a: (item.a ?? item.answer ?? '').trim()
  };
}

function buildFaqs(rec, legacyBase, mainBase) {
  const faqs = [];
  const seenQ = new Set();
  const combined = [
    ...(mainBase?.visibleFaqs || []),
    ...(mainBase?.ldFaqs || []),
    ...(legacyBase?.visibleFaqs || []),
    ...(legacyBase?.ldFaqs || [])
  ].map(normalizeFaqItem);

  for (const item of combined) {
    if (!item.q) continue;
    const qKey = norm(item.q);
    if (seenQ.has(qKey)) continue;
    seenQ.add(qKey);
    let a = item.a;
    a = a.replace(/1800[-\s]?209[-\s]?0200/g, '08069651515');
    a = a.replace(/Premium Lounges are located at the Meerut end of both platforms\.?/gi, 'Premium Lounge access is available at the platform.');
    a = a.replace(/A Premium Lounge is available on both Platform 1 \(Meerut-bound\) and Platform 2 \(Delhi-bound\) at the Meerut end\.?/gi, 'First coach towards Modipuram (Meerut); last coach towards Sarai Kale Khan (Delhi), with Premium Lounge access available on the platform.');
    if (rec.file === 'anand-vihar.html' && /parking charges at Anand Vihar/i.test(item.q)) {
      a = a.replace(
        'Two-wheelers follow the same slab.',
        'Two-wheelers: up to 6 hrs ₹20, up to 12 hrs ₹30, up to 16 hrs ₹40, full day ₹50, night (12AM–5AM) ₹60. Monthly Tariff A (5AM–11PM) ₹600, Tariff B (24/7) ₹1000.'
      );
    }
    if (rec.file === 'new-ashok-nagar.html' && /Is parking available at New Ashok Nagar/i.test(item.q)) {
      a = 'Yes, parking is available at New Ashok Nagar station. Available | Zone: Delhi | Capacity: Gate 1 Four Wheelers 20, Gate 1 Two Wheelers 97, Gate 2 Two Wheelers 187 | Tariff: Daily ₹100 (4W), ₹50 (2W); Monthly ₹2000–₹3000 (4W), ₹600–₹1000 (2W).';
    }
    if (rec.file === 'shatabdi-nagar.html' && /What facilities are available at Shatabdi Nagar/i.test(item.q)) {
      a = a.replace('ofpaid concourse', 'of paid concourse');
    }
    if (rec.corr.system === 'meerut' && /What facilities are available/i.test(item.q)) {
      a = a.replace(/Premium Lounge,?\s*/gi, '');
    }
    faqs.push({ q: item.q, a });
  }

  // Additive KB-verified FAQ for Superfast service if not already present
  const sf = kb.timings?.superfast_trains;
  if (sf && kb.field_verification?.['timings.superfast_trains']?.verified && !faqs.some(f => /superfast|non-stop/i.test(f.q))) {
    const stopsList = sf.stops.join(', ');
    const deps = sf.departures_from_both_termini.join(', ');
    const ans = rec.isSuperfast
      ? `Yes. ${rec.corr.name} is a scheduled halt for Namo Bharat limited-stop Superfast trains (${sf.services_per_day} daily trips departing Sarai Kale Khan and Modipuram at ${deps}; stops at ${stopsList}; 50 min end-to-end).`
      : `No. Namo Bharat limited-stop Superfast trains (${sf.services_per_day} daily trips at ${deps}) do not stop at ${rec.corr.name}; they halt only at ${stopsList}. Regular trains stop here at ~${kb.timings.regular_trains.frequency_min} min intervals.`;
    faqs.push({
      q: `Do Namo Bharat Superfast trains stop at ${rec.corr.name} station?`,
      a: ans
    });
  }

  return faqs;
}

function buildFaqSection(faqs) {
  return `<section class="mgi-card mgi-faq-wrap" aria-label="Frequently asked questions">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">Frequently Asked Questions</h2>
          <div class="mgi-sec-line"></div>
        </div>
        ${faqs.map(f => `<details class="mgi-faq-item">
          <summary class="mgi-faq-q"><span>${esc(f.q)}</span><svg class="mgi-icon mgi-icon--sm mgi-chev" aria-hidden="true"><use href="/assets/icons/sprite.svg#chevron-down"></use></svg></summary>
          <div class="mgi-faq-a">${esc(f.a)}</div>
        </details>`).join('\n        ')}
      </section>`;
}

function buildJsonLd(rec, base, faqs) {
  const canonicalUrl = base.canonical || base.url;
  const stationName = rec.corr.name;

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://metroguideindia.com/' },
      { '@type': 'ListItem', position: 2, name: 'Namo Bharat', item: 'https://metroguideindia.com/namo-bharat/' },
      { '@type': 'ListItem', position: 3, name: 'Stations', item: 'https://metroguideindia.com/namo-bharat/stations/' },
      { '@type': 'ListItem', position: 4, name: stationName, item: canonicalUrl }
    ]
  };

  const trainStationLd = {
    '@context': 'https://schema.org',
    '@type': 'TrainStation',
    '@id': `${canonicalUrl}#trainstation`,
    name: stationName,
    url: canonicalUrl,
    description: `${stationName} is part of the Namo Bharat RRTS / Meerut Metro corridor. Use this page to discover direct route pages and quickly plan your trip.`,
    containedInPlace: {
      '@type': 'City',
      name: rec.isDelhi ? 'Delhi' : 'Meerut'
    },
    provider: {
      '@type': 'Organization',
      name: 'NCRTC',
      url: 'https://ncrtc.in'
    }
  };
  if (rec.code) trainStationLd.identifier = rec.code;
  if (rec.lat != null && rec.lng != null) {
    trainStationLd.geo = {
      '@type': 'GeoCoordinates',
      latitude: rec.lat,
      longitude: rec.lng
    };
  }
  if (rec.address) {
    trainStationLd.address = {
      '@type': 'PostalAddress',
      addressCountry: 'IN',
      streetAddress: rec.address,
      addressLocality: rec.district || rec.corr.city
    };
    if (rec.pincode) trainStationLd.address.postalCode = rec.pincode;
  }
  if (rec.rrts?.facilities?.station_control_room_phone) {
    trainStationLd.telephone = rec.rrts.facilities.station_control_room_phone;
  }
  const amenities = [];
  if (rec.isRrts && rec.rrts?.facilities) {
    if (rec.rrts.facilities.toilets) amenities.push({ '@type': 'LocationFeatureSpecification', name: 'Washrooms', value: true });
    if (rec.rrts.facilities.drinking_water) amenities.push({ '@type': 'LocationFeatureSpecification', name: 'Drinking Water', value: true });
    if (rec.rrts.facilities.tactile_path) amenities.push({ '@type': 'LocationFeatureSpecification', name: 'Divyangjan Friendly', value: true });
    if (rec.rrts.facilities.parking?.available) amenities.push({ '@type': 'LocationFeatureSpecification', name: 'Parking', value: true });
  } else {
    amenities.push(
      { '@type': 'LocationFeatureSpecification', name: 'Washrooms', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Drinking Water', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Divyangjan Friendly', value: true }
    );
  }
  trainStationLd.amenityFeature = amenities;

  const additionalProps = [
    { '@type': 'PropertyValue', name: 'Lines', value: rec.corr.system === 'meerut' ? 'Meerut Metro Line' : 'Delhi–Meerut Corridor' }
  ];
  if (rec.code) additionalProps.push({ '@type': 'PropertyValue', name: 'Station Code', value: rec.code });
  if (rec.structureLabel) additionalProps.push({ '@type': 'PropertyValue', name: 'Station Type', value: rec.structureLabel });
  trainStationLd.additionalProperty = additionalProps;

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(f => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.a
      }
    }))
  };

  return { breadcrumbLd, trainStationLd, faqLd };
}

function generatePage(file) {
  const mainBase = originMainBaseline[file];
  const legacyBase = oldBaseline[file] || mainBase;
  if (!mainBase) throw new Error(`Missing origin/main baseline for ${file}`);
  const rec = getStationKbRecord(file);
  const faqs = buildFaqs(rec, legacyBase, mainBase);
  const { breadcrumbLd, trainStationLd, faqLd } = buildJsonLd(rec, mainBase, faqs);
  const tickerHtml = buildTickerHtml(rec);

  const ogMetaHtml = Object.entries(mainBase.ogTags || {})
    .map(([k, v]) => `  <meta property="${esc(k)}" content="${esc(v)}"/>`)
    .join('\n');
  const twMetaHtml = Object.entries(mainBase.twitterTags || {})
    .map(([k, v]) => `  <meta name="${esc(k)}" content="${esc(v)}"/>`)
    .join('\n');
  const socialMetaBlock = [ogMetaHtml, twMetaHtml].filter(Boolean).join('\n');

  const sections = [
    buildAboutSection(rec, mainBase),
    buildTimingsSection(rec, legacyBase, mainBase),
    buildPopularRoutesSection(rec, mainBase),
    buildInterchangeSection(rec),
    buildAmenitiesSection(rec, mainBase),
    buildParkingSection(rec, legacyBase, mainBase),
    buildExitGatesSection(rec, legacyBase, mainBase),
    buildPeakHoursSection(),
    buildCorridorSliderSection(rec, mainBase),
    buildSafetyTipsSection(rec),
    buildEcoSection(),
    buildFaqSection(faqs)
  ].filter(Boolean).join('\n\n      ');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5420399473611868" crossorigin="anonymous"></script>
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon/favicon-32x32.png"/>
  <link rel="icon" type="image/png" sizes="16x16" href="/assets/favicon/favicon-16x16.png"/>
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/favicon/apple-touch-icon.png"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <meta http-equiv="Content-Security-Policy" content="upgrade-insecure-requests"/>
  <title>${esc(mainBase.title)}</title>
  <meta name="description" content="${esc(mainBase.metaDescription)}"/>
  <link rel="canonical" href="${esc(mainBase.canonical)}"/>
  <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large"/>
${socialMetaBlock ? `${socialMetaBlock}\n` : ''}  <link rel="preload" href="/assets/fonts/inter-var.woff2" as="font" type="font/woff2" crossorigin/>
  <link rel="preload" href="/assets/fonts/poppins-700-latin.woff2" as="font" type="font/woff2" crossorigin/>
  <link rel="stylesheet" href="/assets/css/main.css"/>
  <link rel="stylesheet" href="/assets/css/rrts.css"/>
  <script src="/assets/js/scripts.js"></script>
  <!-- Google tag (gtag.js) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-SV6378N2ZW"></script>
  <script type="application/ld+json">
${JSON.stringify(breadcrumbLd, null, 2)}
  </script>
  <script type="application/ld+json">
${JSON.stringify(trainStationLd, null, 2)}
  </script>
  <script type="application/ld+json">
${JSON.stringify(faqLd, null, 2)}
  </script>
</head>
<body>
  <header class="mgi-header">
    <div class="mgi-header-inner">
      <a href="/" class="logo" aria-label="MetroGuideIndia Home">
        <picture class="brand-emblem-wrap" aria-hidden="true"><source type="image/webp" srcset="/assets/brand/emblem-light-40.webp 1x, /assets/brand/emblem-light-80.webp 2x, /assets/brand/emblem-light-120.webp 3x"/><img class="brand-emblem" src="/assets/brand/emblem-light-40.png" srcset="/assets/brand/emblem-light-40.png 1x, /assets/brand/emblem-light-80.png 2x, /assets/brand/emblem-light-120.png 3x" width="38" height="38" alt="" decoding="async"/></picture>
        <span class="brand-wordmark"><span class="brand-wordmark-navy">metroguide</span><span class="brand-wordmark-orange">india</span></span>
      </a>
      <nav class="mgi-nav-links" aria-label="Primary navigation">
        <a class="mgi-nav-link" href="/namo-bharat/" aria-current="page">Namo Bharat</a>
        <a class="mgi-nav-link" href="/delhi-metro/">Delhi Metro</a>
        <a class="mgi-nav-link" href="/bengaluru-metro/">Bengaluru Metro</a>
        <a class="mgi-nav-link" href="/stations">Stations</a>
        <a class="mgi-nav-link" href="/blog">Blog</a>
      </nav>
      <button class="mgi-menu-btn" type="button" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="mgi-mobile-nav">
        <svg class="mgi-icon" aria-hidden="true"><use href="/assets/icons/sprite.svg#menu"></use></svg>
      </button>
    </div>
    <nav class="mgi-mobile-drawer" id="mgi-mobile-nav" aria-label="Mobile navigation">
      <a href="/">Home</a>
      <a href="/namo-bharat/" aria-current="page">Namo Bharat RRTS</a>
      <a href="/delhi-metro/">Delhi Metro (DMRC)</a>
      <a href="/bengaluru-metro/">Bengaluru Metro (BMRCL)</a>
      <a href="/stations">All Stations</a>
      <a href="/blog">Transit Blog</a>
    </nav>
  </header>

  ${tickerHtml}

  <main class="rrts-wrap">
    <div class="rrts-topbar">
      <nav class="mgi-breadcrumb" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
        <a href="/namo-bharat/">Namo Bharat</a>
        <span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
        <a href="/namo-bharat/stations/">Stations</a>
        <span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
        <span class="mgi-breadcrumb-current" aria-current="page">${esc(rec.corr.name)}</span>
      </nav>
    </div>

    ${buildHero(rec, mainBase)}

    <div class="mgi-sections">
      ${sections}
    </div>

    <section class="mgi-guide-banner" aria-label="Namo Bharat Travel Guide">
      <div class="rrts-guide-top">
        <span class="rrts-guide-tag">Essential Read</span>
        <span class="rrts-guide-sub">Namo Bharat RRTS Network</span>
      </div>
      <h3 class="rrts-guide-title">Planning a journey across the Delhi–Meerut RRTS corridor?</h3>
      <p class="rrts-guide-copy">
        Read our detailed <a href="https://metroguideindia.com/blog/namo-bharat-rrts-guide-2026-routes-stations-timings-fare-complete-travel-guide.html" title="Complete Namo Bharat RRTS Travel Guide 2026">Complete Namo Bharat RRTS Travel Guide (2026)</a> for in-depth insights on system rules, premium vs standard coaches, card recharges, and full corridor maps.
      </p>
    </section>
  </main>

  <footer class="mgi-footer">
    <div class="site-footer-inner">
      <div class="foot-logo"><a href="/" class="logo" aria-label="MetroGuideIndia Home"><picture class="brand-emblem-wrap" aria-hidden="true"><source type="image/webp" srcset="/assets/brand/emblem-light-40.webp 1x, /assets/brand/emblem-light-80.webp 2x, /assets/brand/emblem-light-120.webp 3x"/><img class="brand-emblem" src="/assets/brand/emblem-light-40.png" srcset="/assets/brand/emblem-light-40.png 1x, /assets/brand/emblem-light-80.png 2x, /assets/brand/emblem-light-120.png 3x" width="32" height="32" alt="" decoding="async"/></picture><span class="brand-wordmark"><span class="brand-wordmark-navy">metroguide</span><span class="brand-wordmark-orange">india</span></span></a></div>
      <p class="foot-desc">MetroGuideIndia route planner for Namo Bharat, Delhi Metro, and Bengaluru Metro.</p>
      <nav class="foot-links" aria-label="Footer links">
        <a href="/">Home</a><span>·</span>
        <a href="/namo-bharat/">Namo Bharat</a><span>·</span>
        <a href="/delhi-metro/">Delhi Metro</a><span>·</span>
        <a href="/bengaluru-metro/">Bengaluru Metro</a><span>·</span>
        <a href="/blog">Blog</a><span>·</span>
        <a href="/stations">Stations</a><span>·</span>
        <a href="/timings">Timings</a><span>·</span>
        <a href="/fares">Fares</a><span>·</span>
        <a href="/about.html">About</a><span>·</span>
        <a href="/contact.html">Contact</a><span>·</span>
        <a href="/privacy.html">Privacy Policy</a><span>·</span>
        <a href="/terms.html">Terms</a><span>·</span>
        <a href="/disclaimer.html">Disclaimer</a>
      </nav>
      <p class="foot-copy">© 2026 MetroGuideIndia. Independent Transit Resource. Not affiliated with NCRTC, DMRC, or BMRCL.</p>
    </div>
  </footer>

  <script defer src="/js/dataLoader.js?v=20261212"></script>
  <script defer src="/js/stationPagePlanner.js?v=20261212"></script>
  <script defer src="/assets/js/station-page.js?v=20261212"></script>
  <script defer src="/assets/js/rrts-route.js?v=20261212"></script>
</body>
</html>
`;
  return html;
}

const args = process.argv.slice(2);
let targetFiles = [];
if (args.includes('--canary')) {
  targetFiles = ['anand-vihar.html', 'partapur.html', 'sarai-kale-khan.html'];
} else {
  const filesArg = args.find(a => a.startsWith('--files='));
  if (filesArg) {
    targetFiles = filesArg.slice('--files='.length).split(',').map(s => s.trim()).filter(Boolean);
  } else if (args.includes('--all')) {
    targetFiles = CORRIDOR_STATIONS.map(c => c.file);
  } else {
    console.error('Usage: node generate_rrts_station_pages.js --canary | --files=a.html,b.html | --all');
    process.exit(1);
  }
}

for (const f of targetFiles) {
  const out = generatePage(f);
  fs.writeFileSync(path.join('namo-bharat/stations', f), out, 'utf8');
  console.log('Generated:', path.join('namo-bharat/stations', f));
}
