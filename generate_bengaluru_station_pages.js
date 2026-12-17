#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const REPO_ROOT = __dirname;
const KB_PATH = path.join(REPO_ROOT, 'data', 'namma-metro-kb.json');
const STATIONS_DIR = path.join(REPO_ROOT, 'bengaluru-metro', 'stations');
const ROUTES_DIR = path.join(REPO_ROOT, 'bengaluru-metro', 'routes');

const kb = JSON.parse(fs.readFileSync(KB_PATH, 'utf8'));
const LINES = Object.fromEntries(kb.operational_lines.map((l) => [l.lineId, l]));
const STATIONS_BY_ID = Object.fromEntries(kb.stations.map((s) => [s.id, s]));
const ALIASES = Object.assign({}, kb.stationMappings || {}, {
  'balagangadaranatha-swamiji-station-hosahalli': 'sri-balagangadharanatha-swamiji-station-hosahalli',
  'jaya-prakash-nagar': 'jaya-prakash-nagar-jp-nagar',
  'k-r-pura': 'krishnarajapura-kr-puram',
  'kadugodi-twp-park': 'kadugodi-tree-park',
  'krishna-rajendra-market': 'krishna-rajendra-market-kr-market',
  'kundanahalli': 'kundalahalli',
  'rashtriya-vidyalaya-road': 'rashtreeya-vidyalaya-road-rv-road',
  'seetharampalya': 'seetharamapalaya',
  'singayya-sahitya-hospital': 'singayyanapalya-mahadevapura'
});

const existingStationFiles = fs.readdirSync(STATIONS_DIR).filter((f) => f.endsWith('.html') && f !== 'index.html').sort();
const existingRouteFiles = fs.readdirSync(ROUTES_DIR).filter((f) => f.endsWith('.html')).sort();

const LINE_STYLE_MAP = {
  PURPLE: { cls: 'line--blr-purple', short: 'Purple Line', key: 'purple' },
  GREEN: { cls: 'line--blr-green', short: 'Green Line', key: 'green' },
  YELLOW: { cls: 'line--blr-yellow', short: 'Yellow Line', key: 'yellow' },
  PINK: { cls: 'line--delhi-pink', short: 'Pink Line', key: 'pink' }
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripTags(str) {
  return String(str ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function decodeBasic(str) {
  return String(str ?? '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

function lineClassFromName(lineName) {
  const n = String(lineName || '').toLowerCase();
  if (n.includes('purple')) return LINE_STYLE_MAP.PURPLE;
  if (n.includes('green')) return LINE_STYLE_MAP.GREEN;
  if (n.includes('yellow')) return LINE_STYLE_MAP.YELLOW;
  if (n.includes('pink')) return LINE_STYLE_MAP.PINK;
  return LINE_STYLE_MAP.PURPLE;
}

function resolveStationHrefById(stId) {
  const reverseAlias = Object.entries(ALIASES).find(([, v]) => v === stId);
  const candidates = [
    `${stId}.html`,
    reverseAlias ? `${reverseAlias[0]}.html` : '',
    `${stId.replace(/-station.*$/, '')}.html`
  ].filter(Boolean);
  for (const c of candidates) {
    if (existingStationFiles.includes(c)) return `/bengaluru-metro/stations/${c}`;
  }
  return null;
}

function parseRouteFile(fileName, originName) {
  const html = fs.readFileSync(path.join(ROUTES_DIR, fileName), 'utf8');
  const h1 = decodeBasic((html.match(/<h1 class="rp-title">([\s\S]*?)<\/h1>/) || [])[1] || '');
  const destName = h1.includes('→') ? h1.split('→').slice(1).join('→').trim() : fileName.replace('.html', '').split('-to-').slice(1).join(' ');
  const linePill = decodeBasic(stripTags((html.match(/<span class="corridor-pill [^"]*">([\s\S]*?)<\/span>/) || [])[1] || ''));
  const cards = [...html.matchAll(/<div class="mgi-metric-card">[\s\S]*?<div class="mgi-metric-lbl">[\s\S]*?<\/svg>\s*([\s\S]*?)<\/div>[\s\S]*?<div class="mgi-metric-val">([\s\S]*?)<\/div>/g)]
    .map((m) => ({ lbl: decodeBasic(stripTags(m[1])), val: decodeBasic(stripTags(m[2])) }));
  let fare = '', time = '', dist = '';
  for (const c of cards) {
    if (/Token Fare/i.test(c.lbl)) fare = c.val;
    else if (/Est\. Time/i.test(c.lbl)) time = c.val;
    else if (/Distance/i.test(c.lbl)) dist = c.val;
  }
  const style = lineClassFromName(linePill);
  return {
    fileName,
    href: `/bengaluru-metro/routes/${fileName}`,
    originName,
    destName,
    lineName: linePill.replace(/\s*\(BMRCL\)\s*/i, '').trim() || 'Namma Metro',
    lineCls: style.cls,
    corridorKey: style.key,
    fare: fare ? `${fare} Token` : 'Check Fare',
    time: time || '—',
    dist: dist || '—'
  };
}

function getOutgoingRoutes(slugs, originName) {
  const seen = new Set();
  const files = [];
  for (const s of slugs) {
    const prefix = `${s}-to-`;
    for (const f of existingRouteFiles) {
      if (f.startsWith(prefix) && !seen.has(f)) {
        seen.add(f);
        files.push(f);
      }
    }
  }
  files.sort();
  return files.map((f) => parseRouteFile(f, originName));
}

function getNeighbors(st, lineId) {
  const lineStations = kb.stations
    .filter((s) => (s.lines || []).includes(lineId) && s.lineSequence && s.lineSequence[lineId] !== undefined)
    .sort((a, b) => a.lineSequence[lineId] - b.lineSequence[lineId]);
  const i = lineStations.findIndex((s) => s.id === st.id);
  return {
    prev: i > 0 ? lineStations[i - 1] : null,
    next: i >= 0 && i < lineStations.length - 1 ? lineStations[i + 1] : null,
    startName: lineStations[0]?.name || null,
    endName: lineStations[lineStations.length - 1]?.name || null
  };
}

function formatLineTimings(lineId) {
  const t = LINES[lineId]?.timings;
  if (!t) return null;
  const first = t.monSatFirst || t.monSatDisplay || t.monFirst || '';
  const sun = t.sundayFirst || '';
  const last = t.lastTrain || '';
  return `${LINES[lineId].lineName}: First ${first}${sun ? ` (${sun} Sun)` : ''}, Last ${last}`;
}

function buildTitle(name, hasGates, hasKb) {
  const base = `${name} Metro Station`;
  if (!hasKb) {
    return `${base} (Bengaluru): Status, Route Planner & Fares (2026)`;
  }
  if (hasGates) {
    const full = `${base}: Exit Gates, Platform Map, Timings & Landmarks (2026)`;
    if (full.length <= 78) return full;
    const mid = `${base}: Exit Gates, Timings & Landmarks (2026)`;
    if (mid.length <= 78) return mid;
    return `${base}: Exit Gates & Timings (2026)`;
  }
  return `${base}: Platform Map, Timings & Routes (2026)`;
}

function renderKbStation(fileSlug, st) {
  const name = st.name;
  const canonicalUrl = `https://metroguideindia.com/bengaluru-metro/stations/${fileSlug}.html`;
  const lines = (st.lines || []).map((lid) => {
    const style = LINE_STYLE_MAP[lid] || LINE_STYLE_MAP.PURPLE;
    const nb = getNeighbors(st, lid);
    return {
      lineId: lid,
      lineName: LINES[lid]?.lineName || style.short,
      shortName: style.short,
      cls: style.cls,
      prevName: nb.prev?.name || null,
      prevHref: nb.prev ? resolveStationHrefById(nb.prev.id) : null,
      prevDir: nb.startName && nb.prev ? `Towards ${nb.startName}` : 'Previous',
      nextName: nb.next?.name || null,
      nextHref: nb.next ? resolveStationHrefById(nb.next.id) : null,
      nextDir: nb.endName && nb.next ? `Towards ${nb.endName}` : 'Next'
    };
  });

  const gates = Array.isArray(st.gates) ? st.gates.filter((g) => g && g.gate) : [];
  const hasGates = gates.length > 0;
  const platRows = Array.isArray(st.directionalPlatforms) ? st.directionalPlatforms : [];
  const platCount = st.platformsCount || st.structure?.total_platforms || null;
  const layout = st.layout || (st.structure?.type ? (st.structure.type[0].toUpperCase() + st.structure.type.slice(1)) : '');

  const timingsList = (st.lines || []).map(formatLineTimings).filter(Boolean);
  const parking = st.parking || {};
  let parkingSummary = '';
  if (parking.available === true) {
    const caps = [];
    if (parking.twoWheelerCapacity > 0) caps.push(`${parking.twoWheelerCapacity} 2W`);
    if (parking.fourWheelerCapacity > 0) caps.push(`${parking.fourWheelerCapacity} 4W`);
    if (parking.bicycleCapacity > 0) caps.push(`${parking.bicycleCapacity} Cycle`);
    parkingSummary = `Available${caps.length ? ` (${caps.join(', ')})` : ''}`;
  } else if (parking.available === false) {
    parkingSummary = parking.bicycleCapacity > 0
      ? `No 2W/4W parking (${parking.bicycleCapacity} cycle racks)`
      : 'Not available (check BMRCL signage)';
  }

  const lineSummary = lines.map((l) => l.lineName).join(' · ');
  const platSummary = platRows.length
    ? `${platCount ? `${platCount} Platforms · ` : ''}` + platRows.map((p) => `P${p.platformNumber || p.platform_number} ${p.direction}`).join(' / ')
    : `${platCount ? `${platCount} Platforms` : layout}`;

  const qfRows = [
    { lbl: 'Line(s)', val: lineSummary },
    { lbl: 'Platforms & Direction', val: platSummary },
    { lbl: 'First / Last Train', val: timingsList.join(' | ') || '05:00 AM – 11:00 PM (Mon–Sat)' }
  ];
  if (parkingSummary) qfRows.push({ lbl: 'Parking Status', val: parkingSummary });
  if (hasGates) qfRows.push({ lbl: 'Total Entry / Exit Gates', val: `${gates.length} Entry / Exit Gates` });

  // Outgoing static routes
  const candidateSlugs = [...new Set([fileSlug, st.id, st.id.replace(/-station.*$/, '')])];
  const outgoing = getOutgoingRoutes(candidateSlugs, name);
  const featured = outgoing.slice(0, 12);

  const title = buildTitle(name, hasGates, true);
  const descParts = [
    `${name} Metro Station on Bengaluru Namma Metro ${lines.map((l) => l.shortName).join(' & ')} (${layout.toLowerCase()})`,
    platCount ? `${platCount} platforms` : '',
    hasGates ? `${gates.length} gates (${gates.map((g) => g.gate).join(', ')})` : '',
    timingsList[0] || ''
  ].filter(Boolean);
  let metaDescription = descParts.join(': ').replace(/: ([^:]+)$/, ', $1') + '. View routes & fares.';
  if (metaDescription.length > 160) metaDescription = `${name} Metro Station (Namma Metro ${lines.map((l) => l.shortName).join(' & ')}): ${platCount || 2} platforms${hasGates ? `, ${gates.length} entry/exit gates` : ''}, timings, landmarks & routes.`;

  const faqs = [
    {
      q: `Which Namma Metro lines serve ${name} Metro Station?`,
      a: `${name} is an ${layout.toLowerCase()} station on the ${lineSummary}${platCount ? ` with ${platCount} platforms` : ''}.`
    }
  ];
  if (hasGates) {
    faqs.push({
      q: `What are the entry and exit gates at ${name} Metro Station?`,
      a: `${name} has ${gates.length} verified gates: ${gates.map((g) => `${g.gate} (${g.direction})`).join('; ')}.`
    });
  }
  if (timingsList.length) {
    faqs.push({
      q: `What are the first and last train timings at ${name} Metro Station?`,
      a: timingsList.join('. ') + '.'
    });
  }
  if (parkingSummary) {
    faqs.push({
      q: `Is parking available at ${name} Metro Station?`,
      a: `Parking status at ${name}: ${parkingSummary}.`
    });
  }

  const primaryLineCls = lines[0]?.cls || 'line--blr-purple';
  const lineBadgesHtml = [
    st.isInterchange ? `<span class="mgi-badge mgi-badge--info"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#interchange"></use></svg> Interchange</span>` : '',
    ...lines.map((l) => `<span class="mgi-line-badge ${l.cls}">${esc(l.shortName)}</span>`)
  ].filter(Boolean).join('\n          ');

  const corridorsHtml = lines.map((l) => {
    const prevBlock = l.prevName
      ? (l.prevHref
        ? `<a href="${esc(l.prevHref)}" class="st-neighbor-box"><span class="st-neighbor-dir">${esc(l.prevDir)}</span><span class="st-neighbor-name">${esc(l.prevName)}</span></a>`
        : `<div class="st-neighbor-box"><span class="st-neighbor-dir">${esc(l.prevDir)}</span><span class="st-neighbor-name">${esc(l.prevName)}</span></div>`)
      : `<div class="st-neighbor-box is-terminus"><span class="st-neighbor-dir">${esc(l.shortName)}</span><span class="st-neighbor-name">Terminus</span></div>`;
    const nextBlock = l.nextName
      ? (l.nextHref
        ? `<a href="${esc(l.nextHref)}" class="st-neighbor-box"><span class="st-neighbor-dir">${esc(l.nextDir)}</span><span class="st-neighbor-name">${esc(l.nextName)}</span></a>`
        : `<div class="st-neighbor-box"><span class="st-neighbor-dir">${esc(l.nextDir)}</span><span class="st-neighbor-name">${esc(l.nextName)}</span></div>`)
      : `<div class="st-neighbor-box is-terminus"><span class="st-neighbor-dir">${esc(l.shortName)}</span><span class="st-neighbor-name">Terminus</span></div>`;
    return `        <div class="st-corridor-bar ${l.cls}" aria-label="${esc(l.shortName)} neighbouring stations">
          ${prevBlock}
          <div class="st-hub-pill">${esc(name)} (${esc(l.shortName)})</div>
          ${nextBlock}
        </div>`;
  }).join('\n');

  const gatesSectionHtml = hasGates ? `
      <section class="mgi-card" aria-label="Gate-by-Gate Landmark Table">
        <div class="mgi-sec-head">
          <h2 class="mgi-sec-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#gate"></use></svg> Gate-by-Gate Landmark Table</h2>
          <span class="mgi-sec-line"></span>
        </div>
        <div class="st-table-wrap">
          <table class="st-table">
            <thead><tr><th>Gate</th><th>Direction &amp; Landmarks</th></tr></thead>
            <tbody>
${gates.map((g) => `              <tr><td><strong>${esc(g.gate)}</strong></td><td>${esc(g.direction)}</td></tr>`).join('\n')}
            </tbody>
          </table>
        </div>
        ${Array.isArray(st.landmarks) && st.landmarks.length ? `<p class="st-note"><strong>Nearby Landmarks:</strong> ${esc(st.landmarks.join(' · '))}</p>` : ''}
      </section>` : '';

  const routesSectionHtml = featured.length > 0 ? `
      <section class="mgi-card" aria-label="Top Routes from ${esc(name)}">
        <div class="mgi-sec-head">
          <h2 class="mgi-sec-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#train"></use></svg> Top Routes from ${esc(name)}</h2>
          <span class="mgi-sec-line"></span>
        </div>
        <p class="st-lead">Direct &amp; interchange Namma Metro routes from ${esc(name)}. <a href="/fares.html">View Bengaluru Metro Fare Chart →</a></p>
        <div class="pr-grid" id="popular-routes-grid">
${featured.map((r) => `          <a href="${esc(r.href)}" class="pr-card ${r.lineCls}">
            <div class="pr-card-route">
              <span>${esc(r.originName)}</span>
              <span class="pr-card-arrow" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#arrow-right"></use></svg></span>
              <span>${esc(r.destName)}</span>
            </div>
            <div class="st-route-pills">
              <span class="mgi-badge mgi-badge--success">${esc(r.fare)}</span>
              <span class="mgi-badge">${esc(r.time)}</span>
              <span class="mgi-badge">${esc(r.dist)}</span>
            </div>
            <div class="st-card-foot">
              <span class="mgi-line-badge ${r.lineCls}">${esc(r.lineName)}</span>
            </div>
          </a>`).join('\n')}
        </div>
      </section>` : `
      <section class="mgi-card" aria-label="Top Routes from ${esc(name)}">
        <div class="mgi-sec-head">
          <h2 class="mgi-sec-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#train"></use></svg> Top Routes from ${esc(name)}</h2>
          <span class="mgi-sec-line"></span>
        </div>
        <p class="st-lead">Use the route planner above or check <a href="/fares.html">Bengaluru Namma Metro Fare Chart</a> and <a href="/bengaluru-metro/">Bengaluru Metro Route Guides</a>.</p>
      </section>`;

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://metroguideindia.com/' },
      { '@type': 'ListItem', position: 2, name: 'Bengaluru Metro', item: 'https://metroguideindia.com/bengaluru-metro/' },
      { '@type': 'ListItem', position: 3, name: 'Stations', item: 'https://metroguideindia.com/bengaluru-metro/stations/' },
      { '@type': 'ListItem', position: 4, name, item: canonicalUrl }
    ]
  };
  const trainStationLd = {
    '@context': 'https://schema.org',
    '@type': 'TrainStation',
    name: `${name} Metro Station`,
    description: metaDescription,
    url: canonicalUrl
  };
  if (st.location?.address || st.location?.pincode) {
    trainStationLd.address = {
      '@type': 'PostalAddress',
      addressCountry: 'IN',
      ...(st.location.address ? { streetAddress: st.location.address } : {}),
      addressLocality: 'Bengaluru',
      ...(st.location.pincode ? { postalCode: String(st.location.pincode) } : {})
    };
  }
  if (Number.isFinite(st.location?.lat) && Number.isFinite(st.location?.lng)) {
    trainStationLd.geo = { '@type': 'GeoCoordinates', latitude: st.location.lat, longitude: st.location.lng };
  }
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
  };

  return renderPageShell({
    name,
    canonicalUrl,
    title,
    metaDescription,
    bodyClass: primaryLineCls,
    badgesHtml: lineBadgesHtml,
    verifiedBadgeHtml: `<span class="mgi-badge mgi-badge--success">Last verified: ${esc(kb.as_of)}</span>`,
    subTitle: `Bengaluru Namma Metro (BMRCL) · ${layout} ${st.isInterchange ? 'Interchange Station' : 'Station'}${st.location?.pincode ? ` · PIN ${st.location.pincode}` : ''}`,
    leadText: `${name} is an ${layout.toLowerCase()} station on the Namma Metro ${lineSummary}.`,
    qfRows,
    corridorsHtml,
    gatesSectionHtml,
    routesSectionHtml,
    faqs,
    jsonLdScripts: [breadcrumbLd, trainStationLd, faqLd].map((o) => `  <script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n  </script>`).join('\n')
  });
}

function renderNonKbStation(fileSlug) {
  const existingHtml = fs.readFileSync(path.join(STATIONS_DIR, `${fileSlug}.html`), 'utf8');
  const h1Match = existingHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const name = h1Match ? stripTags(h1Match[1]).replace(/\s+Metro Station$/i, '') : fileSlug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const canonicalUrl = `https://metroguideindia.com/bengaluru-metro/stations/${fileSlug}.html`;
  const title = buildTitle(name, false, false);
  const metaDescription = `${name} Metro Station in Bengaluru (Namma Metro): check operational network status, plan routes across Purple, Green, Yellow & Pink lines, and view BMRCL fare slabs.`;

  const qfRows = [
    { lbl: 'Metro System', val: 'Bengaluru Namma Metro (BMRCL)' },
    { lbl: 'Dataset Status', val: 'Not listed in current operational BMRCL station dataset (verify opening status on bmrc.co.in)' },
    { lbl: 'Network Fares', val: 'Token ₹11–₹95 (Smart Card peak/off-peak discounts) — see /fares.html' }
  ];

  const popularHubRoutes = [
    { href: '/bengaluru-metro/routes/nadaprabhu-kempegowda-station-majestic-to-whitefield-kadugodi.html', from: 'Majestic', to: 'Whitefield (Kadugodi)', line: 'Purple Line', cls: 'line--blr-purple' },
    { href: '/bengaluru-metro/routes/indiranagar-to-mg-road.html', from: 'Indiranagar', to: 'MG Road', line: 'Purple Line', cls: 'line--blr-purple' },
    { href: '/bengaluru-metro/routes/rv-road-to-electronic-city.html', from: 'RV Road', to: 'Electronic City', line: 'Yellow Line', cls: 'line--blr-yellow' },
    { href: '/bengaluru-metro/routes/yeshwantpur-to-chickpete.html', from: 'Yeshwantpur', to: 'Chickpete', line: 'Green Line', cls: 'line--blr-green' }
  ].filter((r) => fs.existsSync(path.join(REPO_ROOT, r.href.slice(1))));

  const routesSectionHtml = `
      <section class="mgi-card" aria-label="Operational Bengaluru Metro Routes">
        <div class="mgi-sec-head">
          <h2 class="mgi-sec-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#train"></use></svg> Top Operational Bengaluru Metro Routes</h2>
          <span class="mgi-sec-line"></span>
        </div>
        <p class="st-lead">Explore operational Namma Metro routes or view <a href="/fares.html">Bengaluru Metro Fares &amp; Smart Card Discounts (2026) →</a></p>
        <div class="pr-grid" id="popular-routes-grid">
${popularHubRoutes.map((r) => `          <a href="${esc(r.href)}" class="pr-card ${r.cls}">
            <div class="pr-card-route">
              <span>${esc(r.from)}</span>
              <span class="pr-card-arrow" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#arrow-right"></use></svg></span>
              <span>${esc(r.to)}</span>
            </div>
            <div class="st-card-foot"><span class="mgi-line-badge ${r.cls}">${esc(r.line)}</span></div>
          </a>`).join('\n')}
        </div>
      </section>`;

  const faqs = [
    {
      q: `Is ${name} Metro Station currently in the operational Namma Metro dataset?`,
      a: `${name} is not listed among currently operational stations in our verified BMRCL station dataset. Check bmrc.co.in for official corridor opening dates, gate locations, and timings.`
    },
    {
      q: 'How can I check operational Bengaluru Namma Metro routes and fares?',
      a: 'Use the route planner above or visit our Bengaluru Metro hub and Fares page (/fares.html) for verified Purple, Green, Yellow, and Pink Line routes and token/Smart Card slabs.'
    }
  ];

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://metroguideindia.com/' },
      { '@type': 'ListItem', position: 2, name: 'Bengaluru Metro', item: 'https://metroguideindia.com/bengaluru-metro/' },
      { '@type': 'ListItem', position: 3, name: 'Stations', item: 'https://metroguideindia.com/bengaluru-metro/stations/' },
      { '@type': 'ListItem', position: 4, name, item: canonicalUrl }
    ]
  };
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
  };

  return renderPageShell({
    name,
    canonicalUrl,
    title,
    metaDescription,
    bodyClass: 'line--blr-purple',
    badgesHtml: `<span class="mgi-line-badge line--blr-purple">Namma Metro (BMRCL)</span>`,
    verifiedBadgeHtml: '',
    subTitle: 'Bengaluru Namma Metro (BMRCL) · Station Status & Route Planner',
    leadText: `${name} is not listed in the current operational BMRCL station dataset; unverified gate, platform, and timing details are omitted.`,
    qfRows,
    corridorsHtml: '',
    gatesSectionHtml: '',
    routesSectionHtml,
    faqs,
    jsonLdScripts: [breadcrumbLd, faqLd].map((o) => `  <script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n  </script>`).join('\n')
  });
}

function renderPageShell(m) {
  const faqItemsHtml = m.faqs.map((f) => `        <details class="mgi-faq-item">
          <summary>
            <span>${esc(f.q)}</span>
            <span class="mgi-faq-icon" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-down"></use></svg></span>
          </summary>
          <div class="mgi-faq-answer"><p>${esc(f.a)}</p></div>
        </details>`).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <!-- Google tag (gtag.js) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-SV6378N2ZW"></script>
  <script src="/assets/js/scripts.js"></script>
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5420399473611868" crossorigin="anonymous"></script>
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon/favicon-32x32.png"/>
  <link rel="icon" type="image/png" sizes="16x16" href="/assets/favicon/favicon-16x16.png"/>
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/favicon/apple-touch-icon.png"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <meta http-equiv="Content-Security-Policy" content="upgrade-insecure-requests"/>
  <title>${esc(m.title)}</title>
  <meta name="description" content="${esc(m.metaDescription)}"/>
  <link rel="canonical" href="${esc(m.canonicalUrl)}"/>
  <meta property="og:title" content="${esc(m.title)}"/>
  <meta property="og:description" content="${esc(m.metaDescription)}"/>
  <meta property="og:url" content="${esc(m.canonicalUrl)}"/>
  <meta property="og:type" content="website"/>
  <meta name="twitter:card" content="summary"/>
  <meta name="twitter:title" content="${esc(m.title)}"/>
  <meta name="twitter:description" content="${esc(m.metaDescription)}"/>
  <link rel="preload" href="/assets/fonts/inter-var.woff2" as="font" type="font/woff2" crossorigin/>
  <link rel="preload" href="/assets/fonts/poppins-700-latin.woff2" as="font" type="font/woff2" crossorigin/>
  <link rel="stylesheet" href="/assets/css/main.css"/>
${m.jsonLdScripts}
</head>
<body class="${esc(m.bodyClass)}">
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

  <main class="wrap">
    <nav class="mgi-breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
      <a href="/bengaluru-metro/">Bengaluru Metro</a>
      <span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
      <a href="/bengaluru-metro/stations/">Stations</a>
      <span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
      <span class="mgi-breadcrumb-current" aria-current="page">${esc(m.name)}</span>
    </nav>

    <section class="st-hero" aria-label="Station overview and route planner">
      <div class="st-hero-top">
        <div class="st-hero-badges">
          ${m.badgesHtml}
        </div>
        ${m.verifiedBadgeHtml}
      </div>
      <h1 class="rp-title">${esc(m.name)} Metro Station</h1>
      <p class="rp-sub">${esc(m.subTitle)}</p>

      <div class="st-planner-wrap" aria-label="Plan a route from ${esc(m.name)}">
        <div class="station-route-planner" data-station-planner data-planner-placement="hero" data-station-name="${esc(m.name)}">
          <div class="sc">
            <div class="fd">
              <label class="fl" for="station-planner-from">From</label>
              <div class="ac-wrap">
                <input id="station-planner-from" type="text" class="ac-input station-planner-from" list="station-planner-options" value="${esc(m.name)}" placeholder="Search origin station…" autocomplete="off" spellcheck="false" aria-label="Origin station"/>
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
    </section>

    <div class="mgi-sections">
      <section class="mgi-card" aria-label="Quick facts">
        <div class="mgi-sec-head">
          <h2 class="mgi-sec-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#station"></use></svg> Quick Facts</h2>
          <span class="mgi-sec-line"></span>
        </div>
        <p class="st-lead">${esc(m.leadText)}</p>
        <div class="st-table-wrap">
          <table class="st-table">
            <tbody>
${m.qfRows.map((r) => `              <tr><th scope="row">${esc(r.lbl)}</th><td>${esc(r.val)}</td></tr>`).join('\n')}
            </tbody>
          </table>
        </div>
        ${m.corridorsHtml ? `<div class="st-corridors">\n${m.corridorsHtml}\n        </div>` : ''}
      </section>
${m.gatesSectionHtml}
${m.routesSectionHtml}
      <section class="mgi-card mgi-faq-wrap" aria-label="Frequently Asked Questions">
        <div class="mgi-sec-head">
          <h2 class="mgi-sec-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#help-circle"></use></svg> Frequently Asked Questions</h2>
          <span class="mgi-sec-line"></span>
        </div>
${faqItemsHtml}
      </section>
    </div>
  </main>

  <footer class="mgi-footer">
    <div class="site-footer-inner">
      <div class="foot-logo"><a href="/" class="logo" aria-label="MetroGuideIndia Home"><picture class="brand-emblem-wrap" aria-hidden="true"><source type="image/webp" srcset="/assets/brand/emblem-light-40.webp 1x, /assets/brand/emblem-light-80.webp 2x, /assets/brand/emblem-light-120.webp 3x"/><img class="brand-emblem" src="/assets/brand/emblem-light-40.png" srcset="/assets/brand/emblem-light-40.png 1x, /assets/brand/emblem-light-80.png 2x, /assets/brand/emblem-light-120.png 3x" width="32" height="32" alt="" decoding="async"/></picture><span class="brand-wordmark"><span class="brand-wordmark-navy">metroguide</span><span class="brand-wordmark-orange">india</span></span></a></div>
      <p class="foot-desc">MetroGuideIndia route planner for Namo Bharat, Delhi Metro, and Bengaluru Metro.</p>
      <nav class="foot-links" aria-label="Footer links">
        <a href="/">Home</a><span>·</span>
        <a href="/bengaluru-metro/">Bengaluru Metro</a><span>·</span>
        <a href="/fares.html">Fares</a><span>·</span>
        <a href="/blog">Blog</a><span>·</span>
        <a href="/stations">Stations</a><span>·</span>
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
</body>
</html>
`;
}

let kbCount = 0, nonKbCount = 0;
for (const file of existingStationFiles) {
  const fileSlug = file.replace(/\.html$/, '');
  const mappedId = ALIASES[fileSlug] || fileSlug;
  const st = STATIONS_BY_ID[mappedId];
  const html = st ? (kbCount++, renderKbStation(fileSlug, st)) : (nonKbCount++, renderNonKbStation(fileSlug));
  fs.writeFileSync(path.join(STATIONS_DIR, file), html, 'utf8');
}
console.log(`Generated ${kbCount + nonKbCount} Bengaluru station pages (${kbCount} KB-verified, ${nonKbCount} status-only).`);
