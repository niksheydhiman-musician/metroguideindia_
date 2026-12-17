#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const REPO_ROOT = __dirname;
const KB_PATH = path.join(REPO_ROOT, 'data', 'delhi-metro-kb.json');
const STATIONS_DIR = path.join(REPO_ROOT, 'delhi-metro', 'stations');
const ROUTES_DIR = path.join(REPO_ROOT, 'delhi-metro', 'routes');
const GATE_IMG_DIR = path.join(REPO_ROOT, 'assets', 'images', 'stations');

const kb = JSON.parse(fs.readFileSync(KB_PATH, 'utf8'));
const existingStationFiles = new Set(
  fs.readdirSync(STATIONS_DIR).filter((f) => f.endsWith('.html'))
);
const existingRouteFiles = fs.readdirSync(ROUTES_DIR).filter((f) => f.endsWith('.html'));

const FROZEN_SLUG_ALIASES = {
  'badkhal-mor': 'badkal-mor',
  'brigadier-hoshiyar-singh': 'brig-hoshiar-singh',
  'delhi-cantonment': 'delhi-cantt',
  'dr-baba-saheb-ambedkar-hospital': 'rohini-west',
  'dwarka-kakrola': 'dwarka',
  'govindpuri': 'govind-puri',
  'guru-tegh-bahadur-nagar': 'guru-teg-bahadur-nagar',
  'indira-gandhi-international-airport': 'airport',
  'ip-extension': 'i-p-extension',
  'jaffrabad': 'jafrabad',
  'jawaharlal-nehru-stadium': 'jln-stadium',
  'lal-qila': 'lal-quila',
  'madhuban-chowk': 'pitampura',
  'mewla-maharajpur': 'mewala-maharajpur',
  'mg-road': 'm-g-road',
  'noida-sector-34': 'sector-34-noida',
  'noida-sector-52': 'sector-52-noida',
  'noida-sector-59': 'sector-59-noida',
  'noida-sector-61': 'sector-61-noida',
  'noida-sector-62': 'sector-62-noida',
  'punjabi-bagh-east': 'punjabi-bagh',
  'pulbangash': 'pul-bangash',
  'qutab-minar': 'qutub-minar',
  'raja-nahar-singh-ballabhgarh': 'raja-nahar-singh',
  'rohini': 'rohini-east',
  'sant-surdas-sihi': 'sant-surdas',
  'seva-teerth': 'udyog-bhawan',
  'shaheed-sthal-new-bus-adda': 'shaheed-sthal',
  'shree-ram-mandir-mayur-vihar': 'mayur-vihar-pocket-1'
};

const LINE_STYLE_MAP = {
  RED: { cls: 'line--delhi-red', short: 'Red Line', key: 'red' },
  YELLOW: { cls: 'line--delhi-yellow', short: 'Yellow Line', key: 'yellow' },
  BLUE: { cls: 'line--delhi-blue', short: 'Blue Line', key: 'blue' },
  BLUE_BRANCH: { cls: 'line--delhi-blue', short: 'Blue Line Branch', key: 'blue-branch' },
  GREEN: { cls: 'line--delhi-green', short: 'Green Line', key: 'green' },
  GREEN_BRANCH: { cls: 'line--delhi-green', short: 'Green Line Branch', key: 'green-branch' },
  VIOLET: { cls: 'line--delhi-violet', short: 'Violet Line', key: 'violet' },
  PINK: { cls: 'line--delhi-pink', short: 'Pink Line', key: 'pink' },
  MAGENTA: { cls: 'line--delhi-magenta', short: 'Magenta Line', key: 'magenta' },
  GREY: { cls: 'line--delhi-grey', short: 'Grey Line', key: 'grey' },
  AIRPORT_EXPRESS: { cls: 'line--delhi-orange', short: 'Airport Express', key: 'airport' }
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

function decodeBasicEntities(str) {
  return String(str ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function toSlug(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

const kbByName = new Map(kb.stations.map((s) => [s.names.en.toLowerCase(), s]));

function resolveExistingStationHref(stationName) {
  if (!stationName) return null;
  const st = kbByName.get(stationName.toLowerCase());
  const candidates = [];
  if (st) {
    candidates.push(st.slug);
    if (FROZEN_SLUG_ALIASES[st.slug]) candidates.push(FROZEN_SLUG_ALIASES[st.slug]);
  }
  const rawSlug = toSlug(stationName);
  candidates.push(rawSlug);
  if (FROZEN_SLUG_ALIASES[rawSlug]) candidates.push(FROZEN_SLUG_ALIASES[rawSlug]);
  for (const slug of candidates) {
    const file = `${slug}.html`;
    if (existingStationFiles.has(file)) {
      return `/delhi-metro/stations/${file}`;
    }
  }
  return null;
}

function lineClassFromName(lineName) {
  const n = String(lineName || '').toLowerCase();
  if (n.includes('red')) return { cls: 'line--delhi-red', key: 'red' };
  if (n.includes('yellow')) return { cls: 'line--delhi-yellow', key: 'yellow' };
  if (n.includes('blue') && n.includes('branch')) return { cls: 'line--delhi-blue', key: 'blue-branch' };
  if (n.includes('blue')) return { cls: 'line--delhi-blue', key: 'blue' };
  if (n.includes('green')) return { cls: 'line--delhi-green', key: 'green' };
  if (n.includes('violet')) return { cls: 'line--delhi-violet', key: 'violet' };
  if (n.includes('pink')) return { cls: 'line--delhi-pink', key: 'pink' };
  if (n.includes('magenta')) return { cls: 'line--delhi-magenta', key: 'magenta' };
  if (n.includes('grey') || n.includes('gray')) return { cls: 'line--delhi-grey', key: 'grey' };
  if (n.includes('airport') || n.includes('orange')) return { cls: 'line--delhi-orange', key: 'airport' };
  return { cls: 'line--delhi-blue', key: 'blue' };
}

function parseRouteFile(fileName, originName) {
  const html = fs.readFileSync(path.join(ROUTES_DIR, fileName), 'utf8');
  const h1 = decodeBasicEntities((html.match(/<h1 class="rp-title">([\s\S]*?)<\/h1>/) || [])[1] || '');
  const destName = h1.replace(new RegExp('^' + originName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+to\\s+', 'i'), '').trim()
    || fileName.replace('.html', '').split('-to-').slice(1).join(' ');
  const lineName = decodeBasicEntities((html.match(/<span class="dr-line-badge" data-line="([^"]+)"/) || [])[1] || '');

  const cards = [...html.matchAll(/<div class="mgi-metric-card">[\s\S]*?<div class="mgi-metric-lbl">[\s\S]*?<\/svg>\s*([\s\S]*?)<\/div>[\s\S]*?<div class="mgi-metric-val">([\s\S]*?)<\/div>/g)]
    .map((m) => ({
      lbl: decodeBasicEntities(stripTags(m[1])),
      val: decodeBasicEntities(stripTags(m[2]))
    }));

  let fare = '';
  let time = '';
  let stops = '';
  let interchange = '';
  for (const c of cards) {
    if (/^Fare$/i.test(c.lbl)) fare = c.val;
    else if (/Est\. Time/i.test(c.lbl)) time = c.val.split('·')[0].trim();
    else if (/Stops/i.test(c.lbl)) stops = c.val.split('·')[0].trim();
    else if (/Interchange/i.test(c.lbl)) interchange = c.val;
  }

  const isAirportTariff = /Tariff Range|₹\d+\s*[–-]\s*₹\d+/i.test(fare);
  const lineInfo = lineClassFromName(lineName);

  return {
    fileName,
    href: `/delhi-metro/routes/${fileName}`,
    originName,
    destName,
    lineName: lineName || 'Delhi Metro',
    lineCls: lineInfo.cls,
    corridorKey: lineInfo.key,
    fare,
    time,
    stops,
    interchange,
    isDirect: /Direct/i.test(interchange),
    isAirportTariff
  };
}

function getOutgoingRoutes(slugs, originName) {
  const slugList = Array.isArray(slugs) ? slugs : [slugs];
  const seen = new Set();
  const files = [];
  for (const s of slugList) {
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

function formatLayout(type) {
  const t = String(type || '').toLowerCase();
  if (t === 'elevated') return 'Elevated';
  if (t === 'underground') return 'Underground';
  if (t === 'at_grade') return 'At-Grade';
  return '';
}

function isFieldVerified(st, fieldKey) {
  const fv = st.field_verification?.[fieldKey];
  if (fv && fv.verified === false) return false;
  return true;
}

function hasOfficialSource(st) {
  const srcs = st.meta?.sources || [];
  return srcs.some((u) => /delhimetrorail\.com|pib\.gov\.in|indiapost\.gov\.in|openstreetmap\.org/i.test(u));
}

function getLineTerminiNames(lineId) {
  const onLine = kb.stations
    .filter((s) => s.lines.some((l) => l.line_id === lineId))
    .map((s) => ({ name: s.names.en, seq: s.lines.find((l) => l.line_id === lineId).sequence_no }))
    .sort((a, b) => a.seq - b.seq);
  if (!onLine.length) return { start: null, end: null };
  return { start: onLine[0].name, end: onLine[onLine.length - 1].name };
}

function computeModel(st, fileSlugOverride) {
  const name = st.names.en;
  const slug = fileSlugOverride || st.slug;
  const canonicalUrl = `https://metroguideindia.com/delhi-metro/stations/${slug}.html`;
  const layoutLabel = formatLayout(st.structure?.type);

  const verifiedTotalPlatforms = isFieldVerified(st, 'structure.total_platforms') && Number.isFinite(st.structure?.total_platforms)
    ? st.structure.total_platforms
    : null;

  const lines = (st.lines || []).map((l) => {
    const style = LINE_STYLE_MAP[l.line_id] || { cls: 'line--delhi-blue', short: l.line_name, key: 'blue' };
    const termini = getLineTerminiNames(l.line_id);
    const prevName = l.previous_station || null;
    const nextName = l.next_station || null;
    return {
      lineId: l.line_id,
      lineName: l.line_name,
      shortName: style.short,
      cls: style.cls,
      key: style.key,
      sequenceNo: l.sequence_no,
      openedOn: l.opened_on || st.structure?.opened_on || null,
      prevName,
      prevHref: resolveExistingStationHref(prevName),
      prevDir: termini.start && prevName ? `Towards ${termini.start}` : 'Previous Station',
      nextName,
      nextHref: resolveExistingStationHref(nextName),
      nextDir: termini.end && nextName ? `Towards ${termini.end}` : 'Next Station',
      platforms: isFieldVerified(st, 'lines[].platforms') ? (l.platforms || []).filter((p) => p.verified !== false) : []
    };
  });

  // Opening years summary (deduplicated / per-line if distinct)
  const openedYears = [];
  for (const l of lines) {
    if (l.openedOn) {
      const yr = String(l.openedOn).slice(0, 4);
      openedYears.push({ yr, short: l.shortName.replace(' Line', '') });
    }
  }
  const uniqueYears = Array.from(new Set(openedYears.map((x) => x.yr)));
  let openedDisplay = '';
  if (uniqueYears.length === 1) {
    openedDisplay = uniqueYears[0];
  } else if (uniqueYears.length > 1) {
    openedDisplay = openedYears.map((x) => `${x.yr} (${x.short})`).join(' · ');
  } else if (st.structure?.opened_on) {
    openedDisplay = String(st.structure.opened_on).slice(0, 4);
  }

  const verifiedAddress = isFieldVerified(st, 'location.address') && st.location?.address && st.location.address !== 'coordinates ='
    ? st.location.address
    : null;
  const verifiedPincode = isFieldVerified(st, 'location.pincode') && st.location?.pincode
    ? String(st.location.pincode)
    : null;
  const verifiedDistrict = st.location?.district || null;

  // Area display for Quick Facts & subtitle
  let areaDisplay = '';
  if (verifiedAddress) {
    areaDisplay = verifiedAddress;
  } else if (verifiedDistrict && verifiedPincode) {
    areaDisplay = `${verifiedDistrict} · PIN ${verifiedPincode}`;
  } else if (verifiedDistrict) {
    areaDisplay = verifiedDistrict;
  }

  const verifiedGates = isFieldVerified(st, 'exits')
    ? (st.exits || []).filter((ex) => ex.verified !== false)
    : [];

  // Check gate photos on disk
  const gatesWithPhotos = verifiedGates.map((ex) => {
    const n = ex.gate_no;
    let photoSrc = null;
    for (const ext of ['webp', 'jpg']) {
      const rel = `/assets/images/stations/${slug}-gate-${n}.${ext}`;
      if (fs.existsSync(path.join(REPO_ROOT, rel.replace(/^\//, '')))) {
        photoSrc = rel;
        break;
      }
    }
    return { ...ex, photoSrc };
  });

  // Platforms table rows (only verified)
  const platformRows = [];
  for (const l of lines) {
    for (const p of l.platforms) {
      if (p.towards) {
        platformRows.push({
          platformNo: p.platform_no,
          lineShort: l.shortName,
          lineCls: l.cls,
          towards: p.towards,
          firstTrain: p.first_train || null,
          lastTrain: p.last_train || null
        });
      }
    }
  }
  const hasVerifiedTimings = platformRows.some((r) => r.firstTrain || r.lastTrain);

  // Outgoing routes matching static route pages
  const allOutgoingRoutes = getOutgoingRoutes([st.slug, slug], name);
  const standardRoutes = allOutgoingRoutes.filter((r) => !r.isAirportTariff);
  // Featured cards: up to 12 standard-fare routes (direct first, then interchange)
  const featuredRoutes = [...standardRoutes]
    .sort((a, b) => (a.isDirect === b.isDirect ? 0 : (a.isDirect ? -1 : 1)))
    .slice(0, 12);

  // Verified nearby places & bus stops
  const nearbyPlaces = (st.nearby_places || []).filter((p) => p.verified === true);
  const busStops = (st.connectivity?.bus_stops || []).filter(
    (b) => b.verified === true && b.name && !/Nearest Bus Stand/i.test(b.name)
  );
  const lastMileNote = st.connectivity?.last_mile_note || null;
  const rawRail = st.connectivity?.railway_station || null;
  const railwayStation = rawRail
    ? (typeof rawRail === 'string'
      ? rawRail
      : [rawRail.name, rawRail.distance_km ? `(${rawRail.distance_km} km)` : '', rawRail.via ? `via ${rawRail.via}` : ''].filter(Boolean).join(' '))
    : null;

  // Parking & facilities (verified only)
  const parkingAvailable = st.facilities?.parking?.available;
  const parkingNote = parkingAvailable === true
    ? (st.facilities.parking.charges_note || kb.parking_rules?.tariffs?.standard || null)
    : null;

  const verifiedFacilities = [];
  if (st.facilities?.lifts === true) verifiedFacilities.push('Lifts available');
  if (st.facilities?.escalators === true) verifiedFacilities.push('Escalators available');
  if (st.facilities?.tactile_path === true) verifiedFacilities.push('Tactile guiding paths for visually impaired commuters');
  if (st.facilities?.helpdesk === true) verifiedFacilities.push('Customer care / help desk');
  if (st.facilities?.toilets === true) verifiedFacilities.push('Public restrooms');
  if (st.facilities?.atm === true) verifiedFacilities.push('ATM facility');
  if (st.facilities?.women_coach_info) verifiedFacilities.push(`Women's coach: ${st.facilities.women_coach_info}`);

  const verifiedDate = (st.meta?.last_verified && hasOfficialSource(st)) ? st.meta.last_verified : null;

  // Title (50-60 chars, front-load [Station] Metro Station, no year, no direction-dependent facts)
  const title = buildTitle(name, {
    hasGates: gatesWithPhotos.length > 0,
    hasRoutes: featuredRoutes.length > 0,
    hasTimings: hasVerifiedTimings,
    lineShort: lines[0]?.shortName || 'Delhi Metro'
  });

  // Meta description (120-155 chars, unique, verified facts only)
  const metaDescription = buildMetaDescription({
    name,
    lines,
    isInterchange: Boolean(st.interchange?.is_interchange && lines.length > 1),
    layoutLabel,
    platformCount: verifiedTotalPlatforms,
    gateCount: gatesWithPhotos.length,
    pincode: verifiedPincode,
    openedDisplay,
    hasParking: parkingAvailable === true
  });

  // FAQs (100% from computed values, zero unverified claims, zero forbidden phrases)
  const faqs = buildFaqs({
    name,
    lines,
    isInterchange: Boolean(st.interchange?.is_interchange && lines.length > 1),
    layoutLabel,
    platformCount: verifiedTotalPlatforms,
    openedDisplay,
    gates: gatesWithPhotos,
    parkingAvailable,
    parkingNote,
    featuredRoutes,
    verifiedAddress,
    verifiedPincode,
    busStops,
    nearbyPlaces
  });

  return {
    station: st,
    name,
    slug,
    canonicalUrl,
    title,
    metaDescription,
    layoutLabel,
    isInterchange: Boolean(st.interchange?.is_interchange && lines.length > 1),
    lines,
    platformCount: verifiedTotalPlatforms,
    openedDisplay,
    verifiedAddress,
    verifiedPincode,
    verifiedDistrict,
    areaDisplay,
    gates: gatesWithPhotos,
    platformRows,
    hasVerifiedTimings,
    featuredRoutes,
    allOutgoingRoutes,
    nearbyPlaces,
    busStops,
    lastMileNote,
    railwayStation,
    parkingAvailable,
    parkingNote,
    verifiedFacilities,
    verifiedDate,
    faqs
  };
}

function buildTitle(name, opts) {
  const base = `${name} Metro Station`;
  if (opts.hasGates) {
    const full = `${base}: Exit Gates, Platform Map, Timings & Landmarks (2026)`;
    if (full.length <= 78) return full;
    const mid = `${base}: Exit Gates, Timings & Landmarks (2026)`;
    if (mid.length <= 78) return mid;
    return `${base}: Exit Gates & Timings (2026)`;
  }
  const noGates = `${base}: Platform Map, Timings & Routes (2026)`;
  if (noGates.length <= 78) return noGates;
  return `${base}: Platform Map & Timings (2026)`;
}

function buildMetaDescription(ctx) {
  const lineNames = ctx.lines.map((l) => l.shortName.replace(' Line', '')).join(' & ') + ' Line';
  const role = ctx.isInterchange ? `${ctx.layoutLabel.toLowerCase()} interchange` : `${ctx.layoutLabel.toLowerCase()} station`;
  const facts = [];
  if (ctx.platformCount) facts.push(`${ctx.platformCount} platforms`);
  if (ctx.gateCount) facts.push(`${ctx.gateCount} entry/exit gates`);
  if (ctx.hasParking) facts.push('DMRC parking');
  if (ctx.pincode) facts.push(`PIN ${ctx.pincode}`);
  const neighbors = ctx.lines
    .flatMap((l) => [l.prevName, l.nextName])
    .filter(Boolean)
    .slice(0, 2);

  let desc = `${ctx.name} Metro Station on Delhi Metro ${lineNames} (${role})`;
  if (facts.length) desc += `: ${facts.join(', ')}`;
  if (desc.length < 115 && neighbors.length) {
    desc += `, adjacent to ${neighbors.join(' and ')}`;
  }
  if (desc.length < 118) {
    desc += `. Plan routes, check fares, and view station details.`;
  } else {
    desc += `.`;
  }

  // Ensure 120-155 chars without mid-word truncation
  if (desc.length < 120) {
    const pad = ` View lines, nearby links, and route planner.`;
    if ((desc + pad).length <= 155) desc += pad;
    else desc += ` Plan Delhi Metro routes.`;
  }
  if (desc.length > 155) {
    const trimmed = desc.slice(0, 154);
    const lastSpace = trimmed.lastIndexOf(' ');
    desc = (lastSpace > 110 ? trimmed.slice(0, lastSpace) : trimmed).replace(/[,:;.\s]+$/, '') + '.';
  }
  return desc;
}

function buildFaqs(ctx) {
  const faqs = [];
  const lineList = ctx.lines.map((l) => l.lineName).join(' and ');
  const neighborsText = ctx.lines.map((l) => {
    const parts = [];
    if (l.prevName) parts.push(`${l.prevName} (${l.prevDir})`);
    if (l.nextName) parts.push(`${l.nextName} (${l.nextDir})`);
    return `${l.shortName}: ${parts.join(', ')}`;
  }).join('; ');

  faqs.push({
    q: `Which Delhi Metro lines serve ${ctx.name} Metro Station?`,
    a: `${ctx.name} is ${ctx.isInterchange ? 'an interchange' : 'an'} ${ctx.layoutLabel.toLowerCase()} station on the ${lineList}.${ctx.platformCount ? ` It has ${ctx.platformCount} platforms.` : ''} Neighbouring stations — ${neighborsText}.`
  });

  if (ctx.gates.length > 0) {
    const gateLabels = ctx.gates.map((g) => g.label).join(', ');
    faqs.push({
      q: `How many entry and exit gates are at ${ctx.name} Metro Station?`,
      a: `Verified OpenStreetMap and DMRC records list ${ctx.gates.length} gates at ${ctx.name}: ${gateLabels}.`
    });
  }

  if (ctx.parkingAvailable === true || ctx.parkingAvailable === false) {
    faqs.push({
      q: `Is DMRC parking available at ${ctx.name} Metro Station?`,
      a: ctx.parkingAvailable
        ? `Yes, DMRC-authorized parking is available at ${ctx.name}. ${ctx.parkingNote}`
        : `No DMRC-operated parking lot is listed for ${ctx.name} in the official DMRC parking directory.`
    });
  }

  if (ctx.featuredRoutes.length > 0) {
    const top = ctx.featuredRoutes.slice(0, 3)
      .map((r) => `${r.destName} (${r.fare}, ${r.time}, ${r.stops})`)
      .join('; ');
    faqs.push({
      q: `What are popular metro routes and fares from ${ctx.name}?`,
      a: `Verified route guides from ${ctx.name} include: ${top}. Use the route planner above to check any destination.`
    });
  } else if (ctx.nearbyPlaces.length > 0 || ctx.busStops.length > 0) {
    const places = ctx.nearbyPlaces.slice(0, 3).map((p) => `${p.name} (${p.distance_m} m)`).join(', ');
    const buses = ctx.busStops.slice(0, 3).map((b) => `${b.name} (${b.distance_m} m)`).join(', ');
    faqs.push({
      q: `What bus stops and landmarks are near ${ctx.name} Metro Station?`,
      a: [
        places ? `Nearby landmarks (straight-line distance from station coordinates): ${places}.` : '',
        buses ? `Nearby bus stops: ${buses}.` : ''
      ].filter(Boolean).join(' ')
    });
  }

  return faqs;
}

function renderHtml(m) {
  const primaryLineCls = m.lines[0]?.cls || 'line--delhi-blue';

  const lineBadgesHtml = [
    m.isInterchange ? `<span class="mgi-badge mgi-badge--info"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#interchange"></use></svg> Interchange</span>` : '',
    ...m.lines.map((l) => `<span class="mgi-line-badge ${l.cls}">${esc(l.shortName)}</span>`)
  ].filter(Boolean).join('\n          ');

  const verifiedBadgeHtml = m.verifiedDate
    ? `<span class="mgi-badge mgi-badge--success">Last verified: ${esc(m.verifiedDate)}</span>`
    : '';

  const subParts = ['Delhi Metro (DMRC)'];
  if (m.layoutLabel) subParts.push(`${m.layoutLabel} ${m.isInterchange ? 'Interchange Station' : 'Station'}`);
  if (m.verifiedDistrict && m.verifiedPincode) subParts.push(`${m.verifiedDistrict} (PIN ${m.verifiedPincode})`);
  else if (m.verifiedDistrict) subParts.push(m.verifiedDistrict);
  else if (m.verifiedPincode) subParts.push(`PIN ${m.verifiedPincode}`);

  // Quick Facts 5-row compact table (verified KB data only)
  const lineSummary = m.lines.map((l) => l.lineName).join(' · ') +
    (m.station.interchange?.external_interchanges?.length
      ? ' + ' + m.station.interchange.external_interchanges.map((e) => e.system).join(', ')
      : '');
  const platDirSummary = m.platformRows.length
    ? `${m.platformCount ? `${m.platformCount} Platforms · ` : ''}` + m.platformRows.map((r) => `P${r.platformNo || '?'} → ${r.towards}`).join(' / ')
    : `${m.platformCount ? `${m.platformCount} Platforms` : m.layoutLabel}${m.lines.length ? ' · ' + m.lines.map((l) => [l.prevName ? `Prev: ${l.prevName}` : '', l.nextName ? `Next: ${l.nextName}` : ''].filter(Boolean).join(', ')).filter(Boolean).join(' | ') : ''}`;
  const firstLastSummary = m.hasVerifiedTimings
    ? m.platformRows.filter((r) => r.firstTrain || r.lastTrain).map((r) => `P${r.platformNo || '?'}: ${r.firstTrain || '—'} – ${r.lastTrain || '—'}`).join(' · ')
    : (kb.timings_rules?.weekday_typical_window || '05:30 – 23:00 (varies by line)');
  const parkingSummary = m.parkingAvailable === true
    ? `Available${m.parkingNote ? ` (${m.parkingNote})` : ''}`
    : (m.parkingAvailable === false ? 'Not available (DMRC parking directory)' : null);

  const qfRows = [
    { lbl: 'Line(s)', val: lineSummary },
    { lbl: 'Platforms & Direction', val: platDirSummary },
    { lbl: 'First / Last Train', val: firstLastSummary }
  ];
  if (parkingSummary) qfRows.push({ lbl: 'Parking Status', val: parkingSummary });
  if (m.gates.length > 0) qfRows.push({ lbl: 'Total Entry / Exit Gates', val: `${m.gates.length} Entry / Exit Gates` });

  const quickFactsHtml = `        <div class="st-table-wrap">
          <table class="st-table">
            <tbody>
${qfRows.map((r) => `              <tr><th scope="row">${esc(r.lbl)}</th><td>${esc(r.val)}</td></tr>`).join('\n')}
            </tbody>
          </table>
        </div>`;

  // Neighbouring stations block
  const corridorsHtml = m.lines.map((l) => {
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
          <div class="st-hub-pill">${esc(m.name)} (${esc(l.shortName)})</div>
          ${nextBlock}
        </div>`;
  }).join('\n');

  // Section d: Platforms and timings (only if verified platformRows exist)
  const platformsSectionHtml = m.platformRows.length > 0 ? `
      <section class="mgi-card" aria-label="Platforms and Train Timings">
        <div class="mgi-sec-head">
          <h2 class="mgi-sec-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#clock"></use></svg> Platforms &amp; Timings</h2>
          <span class="mgi-sec-line"></span>
        </div>
        <div class="st-table-wrap">
          <table class="st-table">
            <thead>
              <tr>
                <th>Platform</th>
                <th>Line</th>
                <th>Direction / Terminus</th>
                ${m.hasVerifiedTimings ? '<th>First Train</th><th>Last Train</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${m.platformRows.map((r) => `<tr>
                <td><span class="st-plat-badge">${r.platformNo ? `Platform ${esc(r.platformNo)}` : 'Platform'}</span></td>
                <td><span class="mgi-line-badge ${r.lineCls}">${esc(r.lineShort)}</span></td>
                <td>Towards <strong>${esc(r.towards)}</strong></td>
                ${m.hasVerifiedTimings ? `<td>${esc(r.firstTrain || '—')}</td><td>${esc(r.lastTrain || '—')}</td>` : ''}
              </tr>`).join('\n              ')}
            </tbody>
          </table>
        </div>
      </section>` : '';

  // Section e: Popular Routes
  let routesSectionHtml = '';
  if (m.featuredRoutes.length > 0) {
    const corridorCounts = new Map();
    for (const r of m.featuredRoutes) {
      const k = r.corridorKey;
      if (!corridorCounts.has(k)) corridorCounts.set(k, { label: r.lineName, count: 0 });
      corridorCounts.get(k).count += 1;
    }
    const filterButtons = corridorCounts.size > 1
      ? `<div class="mgi-tabs" role="tablist" aria-label="Filter routes by line">
            <button type="button" class="mgi-tab is-active" data-filter="all" role="tab" aria-selected="true">All Routes (${m.featuredRoutes.length})</button>
            ${Array.from(corridorCounts.entries()).map(([k, info]) => (
              `<button type="button" class="mgi-tab" data-filter="${esc(k)}" role="tab" aria-selected="false">${esc(info.label)} (${info.count})</button>`
            )).join('\n            ')}
          </div>`
      : '';

    const searchBox = m.featuredRoutes.length >= 6
      ? `<input type="search" id="popular-route-filter-input" class="mgi-input st-route-search" placeholder="Filter destinations…" aria-label="Filter popular routes"/>`
      : '';

    const cardsHtml = m.featuredRoutes.map((r) => `          <a href="${esc(r.href)}" class="pr-card ${r.lineCls}" data-corridor="${esc(r.corridorKey)}">
            <div class="pr-card-route">
              <span>${esc(r.originName)}</span>
              <span class="pr-card-arrow" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#arrow-right"></use></svg></span>
              <span>${esc(r.destName)}</span>
            </div>
            <div class="st-route-pills">
              <span class="mgi-badge mgi-badge--success">${esc(r.fare)}</span>
              <span class="mgi-badge">${esc(r.time)}</span>
              <span class="mgi-badge">${esc(r.stops)}</span>
            </div>
            <div class="st-card-foot">
              <span class="mgi-line-badge ${r.lineCls}">${esc(r.lineName)}</span>
              <span>${esc(r.interchange)}</span>
            </div>
          </a>`).join('\n');

    const fullListHtml = m.allOutgoingRoutes.length > m.featuredRoutes.length
      ? `        <details class="st-details">
          <summary><span>View all ${m.allOutgoingRoutes.length} route guides from ${esc(m.name)}</span><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#chevron-down"></use></svg></summary>
          <div class="st-details-body">
            <ul class="mgi-list">
              ${m.allOutgoingRoutes.map((r) => `<li><a href="${esc(r.href)}">${esc(r.originName)} to ${esc(r.destName)} (${esc(r.isAirportTariff ? 'Airport Express Tariff' : r.fare)}, ${esc(r.stops)})</a></li>`).join('\n              ')}
            </ul>
          </div>
        </details>`
      : '';

    routesSectionHtml = `
      <section class="mgi-card" aria-label="Top Routes from ${esc(m.name)}">
        <div class="mgi-sec-head">
          <h2 class="mgi-sec-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#train"></use></svg> Top Routes from ${esc(m.name)}</h2>
          <span class="mgi-sec-line"></span>
        </div>
        <p class="st-lead">Fares, travel times, stops, and interchanges matching each Delhi Metro route guide. <a href="/fares.html">View Delhi Metro Fare Chart →</a></p>
        ${(filterButtons || searchBox) ? `<div class="st-route-bar">${filterButtons}${searchBox}</div>` : ''}
        <div class="pr-grid" id="popular-routes-grid">
${cardsHtml}
        </div>
        <p id="popular-routes-empty" class="st-note" hidden>No matching routes found. Use the route planner above to search any Delhi Metro destination.</p>
${fullListHtml}
      </section>`;
  } else {
    routesSectionHtml = `
      <section class="mgi-card" aria-label="Top Routes from ${esc(m.name)}">
        <div class="mgi-sec-head">
          <h2 class="mgi-sec-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#train"></use></svg> Top Routes from ${esc(m.name)}</h2>
          <span class="mgi-sec-line"></span>
        </div>
        <p class="st-lead">Plan a trip from ${esc(m.name)} using the route planner above or check <a href="/fares.html">Delhi Metro Fares &amp; Smart Card Discounts</a> and <a href="/delhi-metro/">Delhi Metro Route Guides</a>.</p>
      </section>`;
  }

  // Section f1: Nearby places & last-mile connectivity
  let nearbySectionHtml = '';
  if (m.nearbyPlaces.length > 0 || m.busStops.length > 0 || m.lastMileNote || m.railwayStation) {
    const placeCards = m.nearbyPlaces.slice(0, 6).map((p) => `          <div class="st-place-card">
            <div>
              <div class="st-place-name"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#map-pin"></use></svg> ${esc(p.name)}</div>
              <p class="st-place-meta">${esc(String(p.category || '').replace(/_/g, ' '))}</p>
            </div>
            <div class="st-place-dist">${esc(p.distance_m)} m (${esc(p.distance_method)})</div>
          </div>`).join('\n');

    const busCards = m.busStops.slice(0, 4).map((b) => `          <div class="st-place-card">
            <div>
              <div class="st-place-name"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#bus"></use></svg> ${esc(b.name)}</div>
              <p class="st-place-meta">${b.routes?.length ? `Bus routes: ${esc(b.routes.join(', '))}` : 'Bus stop'}</p>
            </div>
            ${b.distance_m !== null ? `<div class="st-place-dist">${esc(b.distance_m)} m (straight-line distance from verified coordinates)</div>` : ''}
          </div>`).join('\n');

    const notesHtml = [
      m.lastMileNote ? `<li><strong>Connectivity:</strong> ${esc(m.lastMileNote)}</li>` : '',
      m.railwayStation ? `<li><strong>Rail Link:</strong> ${esc(m.railwayStation)}</li>` : ''
    ].filter(Boolean).join('\n          ');

    nearbySectionHtml = `
      <section class="mgi-card" aria-label="Nearby Places and Last-Mile Connectivity">
        <div class="mgi-sec-head">
          <h2 class="mgi-sec-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#map-pin"></use></svg> Nearby Places &amp; Last-Mile Connectivity</h2>
          <span class="mgi-sec-line"></span>
        </div>
        ${(placeCards || busCards) ? `<div class="st-places-grid">\n${[placeCards, busCards].filter(Boolean).join('\n')}\n        </div>` : ''}
        ${notesHtml ? `<ul class="st-clean-list">${notesHtml}</ul>` : ''}
      </section>`;
  }

  // Section f2: Gate-by-Gate Landmark Table (verified KB data only)
  let gatesSectionHtml = '';
  if (m.gates.length > 0) {
    const gateRows = m.gates.map((g) => {
      const landmarks = [g.side, ...(Array.isArray(g.landmarks) ? g.landmarks : [])].filter(Boolean).join(' · ') || '—';
      const accessParts = [];
      if (g.step_free === true) accessParts.push('Step-free');
      else if (g.step_free === false) accessParts.push('Stairs');
      if (Array.isArray(g.facilities) && g.facilities.includes('lift')) accessParts.push('Lift');
      if (g.open_hours?.from && g.open_hours?.to) accessParts.push(`${g.open_hours.from}–${g.open_hours.to}`);
      const accessText = accessParts.join(' · ') || '—';
      return `              <tr>
                <td><strong>${esc(g.label)}</strong></td>
                <td>${esc(landmarks)}</td>
                <td>${esc(accessText)}</td>
              </tr>`;
    }).join('\n');

    const gatePhotos = m.gates.filter((g) => g.photoSrc).map((g) =>
      `<div class="st-gate-card"><div class="st-gate-title">${esc(g.label)}</div><img src="${esc(g.photoSrc)}" alt="${esc(m.name)} Metro Station ${esc(g.label)}" width="480" height="320" loading="lazy"/></div>`
    ).join('\n');

    gatesSectionHtml = `
      <section class="mgi-card" aria-label="Entry and Exit Gates">
        <div class="mgi-sec-head">
          <h2 class="mgi-sec-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#gate"></use></svg> Gate-by-Gate Landmark Table</h2>
          <span class="mgi-sec-line"></span>
        </div>
        <div class="st-table-wrap">
          <table class="st-table">
            <thead><tr><th>Gate</th><th>Side &amp; Landmarks</th><th>Access / Hours</th></tr></thead>
            <tbody>
${gateRows}
            </tbody>
          </table>
        </div>
        ${gatePhotos ? `<div class="st-gates-grid" style="margin-top:14px">${gatePhotos}</div>` : ''}
      </section>`;
  }

  // Section f3: Parking, Accessibility & Facilities
  let essentialsSectionHtml = '';
  if (m.parkingAvailable === true || m.parkingAvailable === false || m.verifiedFacilities.length > 0) {
    const parkingBlock = (m.parkingAvailable === true || m.parkingAvailable === false) ? `
          <div class="st-subcard">
            <h3 class="st-subcard-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#parking"></use></svg> DMRC Parking</h3>
            <ul class="st-clean-list">
              ${m.parkingAvailable
                ? `<li><strong>Status:</strong> Paid DMRC-authorized parking available.</li>${m.parkingNote ? `<li><strong>Tariff:</strong> ${esc(m.parkingNote)}</li>` : ''}`
                : `<li><strong>Status:</strong> No DMRC-operated parking listed at ${esc(m.name)}.</li>`}
            </ul>
          </div>` : '';

    const facilitiesBlock = m.verifiedFacilities.length > 0 ? `
          <div class="st-subcard">
            <h3 class="st-subcard-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#accessibility"></use></svg> Accessibility &amp; Facilities</h3>
            <ul class="st-clean-list">
              ${m.verifiedFacilities.map((f) => `<li>${esc(f)}</li>`).join('\n              ')}
            </ul>
          </div>` : '';

    essentialsSectionHtml = `
      <section class="mgi-card" aria-label="Parking, Accessibility and Facilities">
        <div class="mgi-sec-head">
          <h2 class="mgi-sec-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#info"></use></svg> Parking, Accessibility &amp; Facilities</h2>
          <span class="mgi-sec-line"></span>
        </div>
        <div class="st-essentials-grid">
${parkingBlock}${facilitiesBlock}
        </div>
      </section>`;
  }

  // Section f4: FAQ (<details>/<summary>)
  const faqItemsHtml = m.faqs.map((f) => `        <details class="mgi-faq-item">
          <summary>
            <span>${esc(f.q)}</span>
            <span class="mgi-faq-icon" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-down"></use></svg></span>
          </summary>
          <div class="mgi-faq-answer"><p>${esc(f.a)}</p></div>
        </details>`).join('\n');

  const faqSectionHtml = m.faqs.length > 0 ? `
      <section class="mgi-card mgi-faq-wrap" aria-label="Frequently Asked Questions">
        <div class="mgi-sec-head">
          <h2 class="mgi-sec-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#help-circle"></use></svg> Frequently Asked Questions</h2>
          <span class="mgi-sec-line"></span>
        </div>
${faqItemsHtml}
      </section>` : '';

  // JSON-LD blocks (visible content only)
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://metroguideindia.com/' },
      { '@type': 'ListItem', position: 2, name: 'Delhi Metro', item: 'https://metroguideindia.com/delhi-metro/' },
      { '@type': 'ListItem', position: 3, name: 'Stations', item: 'https://metroguideindia.com/delhi-metro/stations/' },
      { '@type': 'ListItem', position: 4, name: m.name, item: m.canonicalUrl }
    ]
  };

  const trainStationLd = {
    '@context': 'https://schema.org',
    '@type': 'TrainStation',
    name: `${m.name} Metro Station`,
    description: m.metaDescription,
    url: m.canonicalUrl
  };
  if (m.verifiedAddress || m.verifiedPincode || m.verifiedDistrict) {
    const addr = { '@type': 'PostalAddress', addressCountry: 'IN' };
    if (m.verifiedAddress) addr.streetAddress = m.verifiedAddress;
    if (m.verifiedDistrict) addr.addressLocality = m.verifiedDistrict;
    if (m.verifiedPincode) addr.postalCode = m.verifiedPincode;
    trainStationLd.address = addr;
  }
  if (Number.isFinite(m.station.location?.lat) && Number.isFinite(m.station.location?.lng)) {
    trainStationLd.geo = {
      '@type': 'GeoCoordinates',
      latitude: m.station.location.lat,
      longitude: m.station.location.lng
    };
  }
  const amenities = [];
  if (m.parkingAvailable === true) amenities.push({ '@type': 'LocationFeatureSpecification', name: 'DMRC Parking', value: true });
  if (m.station.facilities?.tactile_path === true) amenities.push({ '@type': 'LocationFeatureSpecification', name: 'Tactile Path', value: true });
  if (m.station.facilities?.lifts === true) amenities.push({ '@type': 'LocationFeatureSpecification', name: 'Lifts', value: true });
  if (amenities.length) trainStationLd.amenityFeature = amenities;

  const faqLd = m.faqs.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: m.faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.a
      }
    }))
  } : null;

  const jsonLdScripts = [breadcrumbLd, trainStationLd, faqLd]
    .filter(Boolean)
    .map((obj) => `  <script type="application/ld+json">\n${JSON.stringify(obj, null, 2)}\n  </script>`)
    .join('\n');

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
${jsonLdScripts}
</head>
<body class="${primaryLineCls}">
  <header class="mgi-header">
    <div class="mgi-header-inner">
      <a href="/" class="logo" aria-label="MetroGuideIndia Home">
        <picture class="brand-emblem-wrap" aria-hidden="true"><source type="image/webp" srcset="/assets/brand/emblem-light-40.webp 1x, /assets/brand/emblem-light-80.webp 2x, /assets/brand/emblem-light-120.webp 3x"/><img class="brand-emblem" src="/assets/brand/emblem-light-40.png" srcset="/assets/brand/emblem-light-40.png 1x, /assets/brand/emblem-light-80.png 2x, /assets/brand/emblem-light-120.png 3x" width="38" height="38" alt="" decoding="async"/></picture>
        <span class="brand-wordmark"><span class="brand-wordmark-navy">metroguide</span><span class="brand-wordmark-orange">india</span></span>
      </a>
      <nav class="mgi-nav-links" aria-label="Primary navigation">
        <a class="mgi-nav-link" href="/namo-bharat/">Namo Bharat</a>
        <a class="mgi-nav-link" href="/delhi-metro/" aria-current="page">Delhi Metro</a>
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
      <a href="/namo-bharat/">Namo Bharat RRTS</a>
      <a href="/delhi-metro/" aria-current="page">Delhi Metro (DMRC)</a>
      <a href="/bengaluru-metro/">Bengaluru Metro (BMRCL)</a>
      <a href="/stations">All Stations</a>
      <a href="/blog">Transit Blog</a>
    </nav>
  </header>

  <main class="wrap">
    <nav class="mgi-breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
      <a href="/delhi-metro/">Delhi Metro</a>
      <span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
      <a href="/delhi-metro/stations/">Stations</a>
      <span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
      <span class="mgi-breadcrumb-current" aria-current="page">${esc(m.name)}</span>
    </nav>

    <section class="st-hero" aria-label="Station overview and route planner">
      <div class="st-hero-top">
        <div class="st-hero-badges">
          ${lineBadgesHtml}
        </div>
        ${verifiedBadgeHtml}
      </div>
      <h1 class="rp-title">${esc(m.name)} Metro Station</h1>
      <p class="rp-sub">${esc(subParts.join(' · '))}</p>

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
      <section class="mgi-card" aria-label="Quick facts and neighbouring stations">
        <div class="mgi-sec-head">
          <h2 class="mgi-sec-title"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#station"></use></svg> Quick Facts &amp; Neighbouring Stations</h2>
          <span class="mgi-sec-line"></span>
        </div>
        <p class="st-lead">${esc(m.name)} is ${m.isInterchange ? 'an interchange' : 'an'} ${esc(m.layoutLabel.toLowerCase())} station on the Delhi Metro ${esc(m.lines.map((l) => l.lineName).join(' and '))}.</p>
${quickFactsHtml}
        <div class="st-corridors">
${corridorsHtml}
        </div>
      </section>
${platformsSectionHtml}
${routesSectionHtml}
${nearbySectionHtml}
${gatesSectionHtml}
${essentialsSectionHtml}
${faqSectionHtml}
    </div>
  </main>

  <footer class="mgi-footer">
    <div class="site-footer-inner">
      <div class="foot-logo"><a href="/" class="logo" aria-label="MetroGuideIndia Home"><picture class="brand-emblem-wrap" aria-hidden="true"><source type="image/webp" srcset="/assets/brand/emblem-light-40.webp 1x, /assets/brand/emblem-light-80.webp 2x, /assets/brand/emblem-light-120.webp 3x"/><img class="brand-emblem" src="/assets/brand/emblem-light-40.png" srcset="/assets/brand/emblem-light-40.png 1x, /assets/brand/emblem-light-80.png 2x, /assets/brand/emblem-light-120.png 3x" width="32" height="32" alt="" decoding="async"/></picture><span class="brand-wordmark"><span class="brand-wordmark-navy">metroguide</span><span class="brand-wordmark-orange">india</span></span></a></div>
      <p class="foot-desc">MetroGuideIndia route planner for Namo Bharat, Delhi Metro, and Bengaluru Metro.</p>
      <nav class="foot-links" aria-label="Footer links">
        <a href="/">Home</a><span>·</span>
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
</body>
</html>
`;
}

// CLI
const args = process.argv.slice(2);
const reverseAliasMap = new Map(Object.entries(FROZEN_SLUG_ALIASES).map(([k, v]) => [v, k]));
const slugsArgIdx = args.indexOf('--slugs');
let targetFileSlugs = [];
if (args.includes('--all')) {
  targetFileSlugs = [...existingStationFiles]
    .filter((f) => f !== 'index.html')
    .map((f) => f.replace(/\.html$/, ''))
    .sort();
} else if (slugsArgIdx >= 0 && args[slugsArgIdx + 1]) {
  targetFileSlugs = args[slugsArgIdx + 1].split(',').map((s) => s.trim()).filter(Boolean);
}

if (!targetFileSlugs.length) {
  console.error('Usage: node generate_delhi_station_pages.js --all | --slugs slug1,slug2,...');
  process.exit(1);
}

for (const fileSlug of targetFileSlugs) {
  const kbSlug = reverseAliasMap.get(fileSlug) || fileSlug;
  const st = kb.stations.find((s) => s.slug === fileSlug) || kb.stations.find((s) => s.slug === kbSlug);
  if (!st) {
    console.error('Unknown KB slug for file:', fileSlug);
    process.exit(1);
  }
  const model = computeModel(st, fileSlug);
  const html = renderHtml(model);
  const outPath = path.join(STATIONS_DIR, `${fileSlug}.html`);
  fs.writeFileSync(outPath, html);
}
console.log(`Generated ${targetFileSlugs.length} Delhi Metro station pages.`);
