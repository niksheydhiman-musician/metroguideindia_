const fs = require('fs');
const path = require('path');

const kb = JSON.parse(fs.readFileSync('data/rrts-kb.json', 'utf8'));
const rrtsGraph = JSON.parse(fs.readFileSync('data/rrts.json', 'utf8'));
const baseline = JSON.parse(fs.readFileSync('seo-baseline/baseline.json', 'utf8'));

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function decode(s) {
  return String(s || '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/gi, "'");
}

function stripTags(s) {
  return decode(String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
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

function toStationPageSlug(name) {
  const n = norm(name);
  const map = {
    'sarai kale khan': 'sarai-kale-khan',
    'new ashok nagar': 'new-ashok-nagar',
    'anand vihar': 'anand-vihar',
    'sahibabad': 'sahibabad',
    'ghaziabad': 'ghaziabad',
    'guldhar': 'guldhar',
    'duhai': 'duhai',
    'murad nagar': 'murad-nagar',
    'modi nagar south': 'modi-nagar-south',
    'modi nagar north': 'modi-nagar-north',
    'meerut south': 'meerut-south',
    'partapur': 'partapur',
    'rithani': 'rithani',
    'shatabdi nagar': 'shatabdi-nagar',
    'brahmpuri': 'brahmpuri',
    'meerut central': 'meerut-central',
    'bhaisali': 'bhaisali-bus-adda',
    'mes colony': 'mes-colony',
    'daurli': 'daurli',
    'meerut north': 'meerut-north',
    'modipuram': 'modipuram'
  };
  const s = map[n] || n.replace(/\s+/g, '-');
  const candidate = `/namo-bharat/stations/${s}.html`;
  return fs.existsSync(candidate.slice(1)) ? candidate : null;
}

const kbByName = new Map(kb.stations.map(s => [norm(s.names.en), s]));
const meerutByName = new Map((kb.meerut_metro_stations || []).map(s => [norm(s.name), s]));
const graphByName = new Map();
for (const s of rrtsGraph.stations) {
  const k = norm(s.station_name);
  if (!graphByName.has(k)) graphByName.set(k, s);
}

const MEERUT_ONLY_NAMES = new Set([
  'partapur', 'rithani', 'brahmpuri', 'meerut central',
  'bhaisali', 'mes colony', 'daurli', 'meerut north'
]);
const RRTS_NORTH_ONLY = new Set([]); // Shared corridor north of Meerut South includes Shatabdi Nagar, Begumpul, Modipuram
const RRTS_SOUTH_OF_MS = new Set([
  'sarai kale khan', 'new ashok nagar', 'anand vihar', 'sahibabad', 'ghaziabad',
  'guldhar', 'duhai', 'murad nagar', 'modi nagar south', 'modi nagar north'
]);

const allRouteFiles = new Set(Object.keys(baseline));

function buildTickerHtml(origName, destName, routeSystems) {
  const sf = kb.timings?.superfast_trains;
  const sfVer = kb.field_verification?.['timings.superfast_trains'];
  if (!sf || !sfVer?.verified || !Array.isArray(sf.stops) || sf.stops.length === 0) {
    return '';
  }

  const sfNormStops = sf.stops.map(norm);
  const origIsSf = sfNormStops.includes(norm(origName));
  const destIsSf = sfNormStops.includes(norm(destName));
  const deps = (sf.departures_from_both_termini || []).join(', ');
  const stopsStr = sf.stops.join(', ');

  let routeLead = '';
  if (origIsSf && destIsSf) {
    routeLead = `Direct Superfast stops at ${origName} &amp; ${destName}: `;
  } else if (origIsSf) {
    routeLead = `Limited-stop Superfast service halts at ${origName}: `;
  } else if (destIsSf) {
    routeLead = `Limited-stop Superfast service halts at ${destName}: `;
  } else if (routeSystems === 'meerut') {
    routeLead = `Regional Namo Bharat Superfast stops (transfer via Meerut South / Begumpul): `;
  }

  const msg = `${routeLead}Halts at ${stopsStr} · ${sf.services_per_day} daily trips (${deps} from Sarai Kale Khan &amp; Modipuram) · ${sf.end_to_end_duration_min} min end-to-end · Updated ${kb.as_of}`;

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

function buildBreadcrumbLd(origName, destName, canonicalUrl) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://metroguideindia.com/' },
          { '@type': 'ListItem', position: 2, name: 'Routes', item: 'https://metroguideindia.com/routes/' },
          { '@type': 'ListItem', position: 3, name: `${origName} to ${destName}`, item: canonicalUrl }
        ]
      }
    ]
  };
}

function parseBaselineDetails(file) {
  const html = fs.readFileSync(path.join('seo-baseline/html', file), 'utf8');
  const b = baseline[file];
  const h1Text = b.headings.find(h => h.tag === 'h1')?.text || '';
  const [origName, destName] = h1Text.split('→').map(s => s.trim());
  const rpSub = stripTags((html.match(/<p class=["']rp-sub["'][^>]*>([\s\S]*?)<\/p>/i) || [])[1] || '');

  // Exact numeric numbers
  const distNum = (b.facts.distance || '').replace(/[^\d.]/g, '') || '0';
  const fareNum = (b.facts.fare || '').replace(/[^\d]/g, '') || '0';
  const timeNum = (b.facts.time || '').replace(/[^\d]/g, '') || '0';
  const freqRaw = b.facts.frequency || '~10 min';

  // Extract step objects in order from baseline DOM
  const stepSysList = [];
  const stepRegex = /<(?:div class=["']step step-regular[^"']*["']|div class=["']station-row[^"']*["'][^>]*data-system=["']([^"']+)["'])[^>]*>[\s\S]*?<(?:div class=["'](?:station-title|step-name)["']>([\s\S]*?)<\/div>)[\s\S]*?<(?:span class=["'](?:line-tag|mgi-line-badge)[^"']*["'][^>]*>([\s\S]*?)<\/span>)[\s\S]*?<(?:span class=["']city-tag["'][^>]*>([\s\S]*?)<\/span>)/gi;
  for (const m of html.matchAll(stepRegex)) {
    const name = stripTags(m[2]);
    const tagSys = stripTags(m[3]);
    const city = stripTags(m[4]);
    const isMeerutTag = /meerut metro/i.test(tagSys) || MEERUT_ONLY_NAMES.has(norm(name));
    stepSysList.push({
      name,
      city: city || (graphByName.get(norm(name))?.city || 'NCR'),
      system: isMeerutTag ? 'meerut' : 'rrts'
    });
  }

  // Fallback if regex skipped any step on alternate HTML shapes
  const finalSteps = stepSysList.length ? stepSysList : b.facts.stops.map((name, i) => {
    const gs = graphByName.get(norm(name));
    const isMeerut = MEERUT_ONLY_NAMES.has(norm(name)) || (b.facts.systems === 'meerut');
    return {
      name,
      city: gs?.city || 'NCR',
      system: isMeerut ? 'meerut' : 'rrts'
    };
  });

  // Extract Peak hours cards
  const peakCards = [];
  for (const m of html.matchAll(/<div class=["']mgi-card mgi-peak-card["']>[\s\S]*?<span class=["']mgi-peak-time["']>([\s\S]*?)<\/span>\s*<span class=["']mgi-peak-lbl["']>([\s\S]*?)<\/span>[\s\S]*?(?:width:\s*(\d+)%|mgi-peak-fill--(\d+)|<div class=["']mgi-peak-fill\s*([^"']*)["'])[\s\S]*?<span class=["']mgi-badge (mgi-b-[a-z]+)["'][^>]*>([\s\S]*?)<\/span>/gi)) {
    const colorHint = (m[5] || '').trim().toLowerCase();
    const badgeCls = m[6];
    let pct = m[3] || m[4];
    if (!pct) {
      if (colorHint === 'green' || badgeCls === 'mgi-b-green') pct = '25';
      else if (colorHint === 'amber' || badgeCls === 'mgi-b-amber') pct = '55';
      else pct = '88';
    }
    peakCards.push({
      time: stripTags(m[1]),
      lbl: stripTags(m[2]),
      pct,
      badgeCls,
      badgeText: stripTags(m[7])
    });
  }

  // Extract Amenities cards
  const facCards = [];
  for (const m of html.matchAll(/<div class=["']mgi-card mgi-fac-card["']>[\s\S]*?<span class=["']mgi-fac-label["']>([\s\S]*?)<\/span>\s*<span class=["']mgi-badge (mgi-b-[a-z]+)["'][^>]*>([\s\S]*?)<\/span>/gi)) {
    facCards.push({
      label: stripTags(m[1]),
      badgeCls: m[2],
      badgeText: stripTags(m[3])
    });
  }

  // Extract Exit Gates cards
  const exitCards = [];
  for (const m of html.matchAll(/<div class=["']mgi-card mgi-exit-card["']>[\s\S]*?<span class=["']mgi-exit-name["']>([\s\S]*?)<\/span>[\s\S]*?<span class=["']mgi-exit-sub["']>([\s\S]*?)<\/span>\s*<div class=["']mgi-exit-tags["']>([\s\S]*?)<\/div>\s*<\/div>/gi)) {
    const tags = [...m[3].matchAll(/<span class=["']mgi-badge (mgi-b-[a-z]+)["'][^>]*>([\s\S]*?)<\/span>/gi)]
      .map(t => ({ cls: t[1], text: stripTags(t[2]) }));
    exitCards.push({ name: stripTags(m[1]), sub: stripTags(m[2]), tags });
  }

  // Extract Safety cards
  const safetyCards = [];
  for (const m of html.matchAll(/<div class=["']mgi-card mgi-safety-card["']>[\s\S]*?<h4>([\s\S]*?)<\/h4>\s*<p>([\s\S]*?)<\/p>/gi)) {
    safetyCards.push({ title: stripTags(m[1]), text: stripTags(m[2]) });
  }

  // Extract Eco cards
  const ecoCards = [];
  for (const m of html.matchAll(/<div class=["']mgi-card mgi-eco-card["']>[\s\S]*?<span class=["']mgi-eco-num["']>([\s\S]*?)<\/span>\s*<span class=["']mgi-eco-unit["']>([\s\S]*?)<\/span>\s*<span class=["']mgi-eco-desc["']>([\s\S]*?)<\/span>/gi)) {
    ecoCards.push({ num: stripTags(m[1]), unit: stripTags(m[2]), desc: stripTags(m[3]) });
  }

  // Headings exact texts (to ensure 100% H1-H4 parity)
  const exitHeading = b.headings.find(h => h.tag === 'h2' && /Exit Gates/i.test(h.text))?.text || `Exit Gates — ${destName} Station`;
  const mapHeading = b.headings.find(h => h.tag === 'h2' && /Route Map/i.test(h.text))?.text || `Route Map — Namo Bharat RRTS`;

  // Fix factual punctuation bug in distance FAQ ("approximately 53.5." -> "approximately 53.5 km.")
  const faqs = b.faqs.map(item => ({
    q: item.q,
    a: item.a.replace(/approximately\s+([\d.]+)\.(?!\s*km)/i, 'approximately $1 km.')
  }));

  // Add 1 verified KB FAQ only if not already present (superfast/ticketing)
  if (kb.field_verification?.['timings.superfast_trains']?.verified && !faqs.some(f => /superfast|non-stop|limited-stop/i.test(f.q))) {
    const sf = kb.timings.superfast_trains;
    faqs.push({
      q: 'Which stations do Namo Bharat limited-stop Superfast trains halt at?',
      a: `Verified NCRTC schedules list ${sf.services_per_day} limited-stop Superfast Namo Bharat services daily halting at ${sf.stops.join(', ')} (covering the full corridor in ${sf.end_to_end_duration_min} min; departures at ${sf.departures_from_both_termini.join(', ')} from Sarai Kale Khan and Modipuram).`
    });
  }

  return {
    file,
    origName,
    destName,
    rpSub,
    distNum,
    fareNum,
    timeNum,
    freqRaw,
    steps: finalSteps,
    peakCards,
    facCards,
    exitCards,
    safetyCards,
    ecoCards,
    exitHeading,
    mapHeading,
    faqs,
    baseline: b
  };
}

function getTransferInfo(steps, systems) {
  if (systems !== 'mixed' || steps.length < 3) return null;
  const origIsMeerut = steps[0].system === 'meerut';
  const destIsMeerut = steps[steps.length - 1].system === 'meerut';
  if (origIsMeerut === destIsMeerut) return null;

  // Locate Meerut South step index (must be strictly interior)
  const msIdx = steps.findIndex((s, i) => i > 0 && i < steps.length - 1 && norm(s.name) === 'meerut south');
  if (msIdx < 0) return null;

  if (!origIsMeerut && destIsMeerut) {
    // Entering Meerut Metro from RRTS at Meerut South
    return {
      afterIndex: msIdx,
      toSystem: 'meerut',
      toSystemLabel: 'Meerut Metro',
      platform: 'Platform 1',
      station: 'Meerut South'
    };
  }
  // Entering RRTS from Meerut Metro at Meerut South
  return {
    afterIndex: msIdx,
    toSystem: 'rrts',
    toSystemLabel: 'Namo Bharat RRTS (towards Sarai Kale Khan)',
    platform: 'Platform 2',
    station: 'Meerut South'
  };
}

function getPeakWidthClass(pct) {
  const n = parseInt(pct, 10);
  if (n >= 92) return 'mgi-peak-fill--95';
  if (n >= 87) return 'mgi-peak-fill--90';
  if (n >= 80) return 'mgi-peak-fill--84';
  if (n >= 50) return 'mgi-peak-fill--55';
  if (n >= 33) return 'mgi-peak-fill--35';
  if (n >= 25) return 'mgi-peak-fill--30';
  return 'mgi-peak-fill--18';
}

function getFacilityIcon(label) {
  if (/washroom/i.test(label)) return 'restroom';
  if (/water/i.test(label)) return 'droplet';
  if (/first aid/i.test(label)) return 'heart-pulse';
  if (/food/i.test(label)) return 'utensils';
  if (/divyangjan|wheelchair/i.test(label)) return 'accessibility';
  if (/parking/i.test(label)) return 'parking';
  return 'info';
}

function getSafetyIcon(title, idx) {
  if (/gap/i.test(title)) return { icon: 'warning', wrapCls: 'mgi-icon-wrap' };
  if (/marking/i.test(title)) return { icon: 'map-pin', wrapCls: 'mgi-icon-wrap mgi-icon-wrap--blue' };
  if (/belonging/i.test(title)) return { icon: 'luggage', wrapCls: 'mgi-icon-wrap mgi-icon-wrap--amber' };
  if (/priority/i.test(title)) return { icon: 'accessibility', wrapCls: 'mgi-icon-wrap mgi-icon-wrap--green' };
  if (/helpline/i.test(title)) return { icon: 'phone', wrapCls: 'mgi-icon-wrap mgi-icon-wrap--amber' };
  if (/photo/i.test(title)) return { icon: 'camera-off', wrapCls: 'mgi-icon-wrap' };
  const fallbacks = ['warning', 'map-pin', 'luggage', 'accessibility', 'phone', 'camera-off'];
  return { icon: fallbacks[idx % fallbacks.length], wrapCls: 'mgi-icon-wrap' };
}

function getEcoIcon(unit) {
  if (/co₂|tree/i.test(unit)) return 'leaf';
  if (/fuel/i.test(unit)) return 'fare';
  if (/car/i.test(unit)) return 'auto';
  return 'info';
}

function getCommuteCalcSlug(name) {
  return norm(name).replace(/\s+/g, '-').replace(/^bhaisali$/, 'bhaisali');
}

function renderRoutePage(d) {
  const b = d.baseline;
  const canonicalUrl = b.canonical || b.url;
  const robots = b.robots || 'index, follow, max-snippet:-1, max-image-preview:large';
  const systems = b.facts.systems;

  // Corridor pills
  const pillsHtml = [
    systems !== 'meerut' ? '<span class="corridor-pill corridor-pill--rrts"><span class="corridor-pill-dot" aria-hidden="true"></span> Namo Bharat RRTS</span>' : '',
    systems !== 'rrts' ? '<span class="corridor-pill corridor-pill--meerut"><span class="corridor-pill-dot" aria-hidden="true"></span> Meerut Metro</span>' : ''
  ].filter(Boolean).join('\n      ');

  // Fix station step systems carefully around Meerut South interchange
  const transfer = getTransferInfo(d.steps, systems);
  const resolvedSteps = d.steps.map((st, idx) => {
    let sys = st.system;
    if (transfer) {
      sys = idx <= transfer.afterIndex
        ? (transfer.toSystem === 'meerut' ? 'rrts' : 'meerut')
        : transfer.toSystem;
    } else if (systems === 'rrts') {
      sys = 'rrts';
    } else if (systems === 'meerut') {
      sys = 'meerut';
    }
    return { ...st, system: sys };
  });

  // Render slider station row HTML
  const renderStepRow = (st, idx) => {
    const isOrigin = idx === 0;
    const isDest = idx === resolvedSteps.length - 1;
    const sysTag = st.system === 'meerut' ? 'Meerut Metro' : 'Namo Bharat RRTS';
    const tagCls = st.system === 'meerut' ? 'line-tag--meerut' : 'line-tag--rrts';
    const badge = isOrigin
      ? '<span class="badge-endpoint badge-endpoint--origin">Origin · A</span>'
      : (isDest ? '<span class="badge-endpoint badge-endpoint--dest">Destination · B</span>' : '');

    return `          <div class="station-row${isOrigin ? ' is-active' : ''}" data-system="${st.system}" tabindex="0">
            <span class="station-node-dot" aria-hidden="true"></span>
            <div class="station-row-flex">
              <div>
                <div class="station-title">${esc(st.name)}</div>
                <div class="station-tags">
                  <span class="line-tag ${tagCls}">${sysTag}</span>
                  <span class="city-tag">${esc(st.city)}</span>
                </div>
              </div>
              ${badge}
            </div>
          </div>`;
  };

  const renderTransferCard = (tr) => {
    const cls = tr.toSystem === 'meerut' ? 'xchange-to--meerut' : 'xchange-to--rrts';
    return `          <div class="xchange-step-card station-row" data-system="${tr.toSystem}" tabindex="0">
            <span class="xchange-node-dot" aria-hidden="true">
              <svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#interchange"></use></svg>
            </span>
            <div class="xchange-label"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#interchange"></use></svg> Change Train</div>
            <div class="xchange-name">${esc(tr.station)}</div>
            <div class="xchange-meta">
              <span class="platform-tag">${esc(tr.platform)}</span>
              <span aria-hidden="true">→</span>
              <span class="${cls}">${esc(tr.toSystemLabel)}</span>
            </div>
          </div>`;
  };

  // Build track sequence (collapse intermediate stops ONLY if 20+ stops)
  let sequenceHtml = '';
  const isLong = resolvedSteps.length >= 20;
  if (!isLong) {
    const chunks = [];
    resolvedSteps.forEach((st, idx) => {
      chunks.push(renderStepRow(st, idx));
      if (transfer && idx === transfer.afterIndex) {
        chunks.push(renderTransferCard(transfer));
      }
    });
    sequenceHtml = chunks.join('\n');
  } else {
    // Keep Origin (0), Transfer Hub (if any), and Destination visible; intermediate runs in <details>
    const pivot = transfer ? transfer.afterIndex : Math.floor(resolvedSteps.length / 2);
    const firstChunk = [renderStepRow(resolvedSteps[0], 0)];
    const mid1 = [];
    for (let i = 1; i < pivot; i++) mid1.push(renderStepRow(resolvedSteps[i], i));
    if (mid1.length > 0) {
      firstChunk.push(`          <details class="rrts-stops-collapse">
            <summary><span>Show ${mid1.length} stops between ${esc(resolvedSteps[0].name)} &amp; ${esc(resolvedSteps[pivot].name)}</span><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#chevron-down"></use></svg></summary>
${mid1.join('\n')}
          </details>`);
    }
    firstChunk.push(renderStepRow(resolvedSteps[pivot], pivot));
    if (transfer) firstChunk.push(renderTransferCard(transfer));
    const mid2 = [];
    for (let i = pivot + 1; i < resolvedSteps.length - 1; i++) mid2.push(renderStepRow(resolvedSteps[i], i));
    if (mid2.length > 0) {
      firstChunk.push(`          <details class="rrts-stops-collapse">
            <summary><span>Show ${mid2.length} stops between ${esc(resolvedSteps[pivot].name)} &amp; ${esc(resolvedSteps[resolvedSteps.length - 1].name)}</span><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#chevron-down"></use></svg></summary>
${mid2.join('\n')}
          </details>`);
    }
    firstChunk.push(renderStepRow(resolvedSteps[resolvedSteps.length - 1], resolvedSteps.length - 1));
    sequenceHtml = firstChunk.join('\n');
  }

  // Extract CO2 and Fuel numbers for Calculator
  const co2Num = parseFloat((d.ecoCards.find(c => /co₂/i.test(c.unit))?.num || '0').replace(/[^\d.]/g, '')) || Number((parseFloat(d.distNum) * 0.151).toFixed(1));
  const fuelNum = parseFloat((d.ecoCards.find(c => /fuel/i.test(c.unit))?.num || '0').replace(/[^\d.]/g, '')) || Number((parseFloat(d.distNum) * 0.069).toFixed(1));
  const ncmcFare = Math.round(Number(d.fareNum) * 0.9);
  const transferNoteText = transfer ? `Transfer at ${transfer.station}` : 'Direct corridor travel';
  const copySummaryText = `Namo Bharat / Meerut Metro: ${d.origName} -> ${d.destName} | Distance: ${d.distNum} km (~${d.timeNum} min) | Standard Fare: ₹${d.fareNum} (10% NCMC: ₹${ncmcFare})`;

  // Origin Entry Gates (only when verified KB gate data with landmarks/side exists)
  const origKb = kbByName.get(norm(d.origName));
  const origMeerut = meerutByName.get(norm(d.origName));
  let origEntryCards = [];
  if (origKb?.exits?.length) {
    origEntryCards = origKb.exits
      .filter(g => g.status !== 'closed')
      .map(g => {
        const guidance = (g.landmarks || []).join(', ') || g.side || '';
        if (!guidance) return null;
        return {
          name: g.label,
          sub: guidance,
          tags: g.step_free ? [{ cls: 'mgi-b-green', text: 'Step-free access' }] : []
        };
      })
      .filter(Boolean);
  } else if (origMeerut?.gates?.length) {
    origEntryCards = origMeerut.gates
      .map(g => {
        const guidance = [g.side, ...(g.landmarks || [])].filter(Boolean).join(', ');
        if (!guidance) return null;
        return {
          name: g.label,
          sub: guidance,
          tags: g.step_free === true ? [{ cls: 'mgi-b-green', text: 'Step-free access' }] : []
        };
      })
      .filter(Boolean);
  }

  // Enrich Exit Gates from KB; never use postal sub-area or "Verified Gate" badge when landmarks are missing
  let exitCards = d.exitCards;
  const destKb = kbByName.get(norm(d.destName));
  const destMeerut = meerutByName.get(norm(d.destName));
  const hasPlaceholderGate = exitCards.length === 1 && /Follow station signs/i.test(JSON.stringify(exitCards[0]));
  if (destMeerut?.gates?.length) {
    exitCards = destMeerut.gates.map(g => {
      const guidance = [g.side, ...(g.landmarks || [])].filter(Boolean).join(', ');
      const hasGuidance = Boolean(guidance);
      const tags = [];
      if (g.step_free === true) tags.push({ cls: 'mgi-b-green', text: 'Step-free access' });
      else if (!hasGuidance) tags.push({ cls: 'mgi-b-gray', text: 'Confirm signs on arrival' });
      return {
        name: g.label,
        sub: hasGuidance ? guidance : `${d.destName} station concourse (confirm exact exit signs on arrival)`,
        tags
      };
    });
  } else if (hasPlaceholderGate && destKb?.exits?.length) {
    exitCards = destKb.exits.filter(g => g.status !== 'closed').map(g => {
      const guidance = (g.landmarks || []).join(', ') || g.side || '';
      const hasGuidance = Boolean(guidance);
      const tags = [];
      if (g.step_free === true) tags.push({ cls: 'mgi-b-green', text: 'Accessible (Lift/Escalator)' });
      else if (!hasGuidance) tags.push({ cls: 'mgi-b-gray', text: 'Confirm signs on arrival' });
      return {
        name: g.label,
        sub: hasGuidance ? guidance : `${d.destName} station concourse (confirm exact exit signs on arrival)`,
        tags
      };
    });
  }

  // Build Exit Gate FAQ answer directly from the exact exitCards rendered on-page so they never contradict
  const hasSpecificGateGuidance = exitCards.some(ec =>
    !/^Gate Info$/i.test(ec.name) &&
    !/confirm exact exit signs on arrival/i.test(ec.sub) &&
    !/Follow station signs/i.test(ec.sub)
  );
  const exitFaqAnswer = hasSpecificGateGuidance
    ? `Exit gates at ${d.destName} include ${exitCards.map(ec => `${ec.name} (${ec.sub})`).join('; ')}. Follow station signs on arrival for any temporary gate updates.`
    : (exitCards.some(ec => !/^Gate Info$/i.test(ec.name))
      ? `${d.destName} station has ${exitCards.map(ec => ec.name).join(' and ')} at the concourse; specific street landmark details are not yet published, so follow station signs or ask staff on arrival.`
      : `Exit gate landmark details for ${d.destName} are not yet published; follow station signs or ask staff at the concourse for current exit guidance.`);

  const faqs = d.faqs.map(item =>
    /exit gate/i.test(item.q) ? { q: item.q, a: exitFaqAnswer } : item
  );

  // Quick Answer timing helpers (strictly from baseline/KB)
  const rawFirst = String(b.facts.firstTrainText || '').replace(/^The first train information[^:]*:\s*/i, '').replace(/:00\s+(AM|PM)/gi, ' $1').trim();
  const rawLast = String(b.facts.lastTrainText || '').replace(/^The last train information[^:]*:\s*/i, '').replace(/:00\s+(AM|PM)/gi, ' $1').trim();
  const timingShort = [rawFirst, rawLast ? `Last: ${rawLast}` : ''].filter(Boolean).join(' · ') || 'Mon–Sat 06:00 AM – 10:00 PM | Sun 08:00 AM – 10:00 PM';
  const interchangeShort = transfer ? `${transfer.station} (${transfer.platform} → ${transfer.toSystemLabel})` : 'Direct (No interchange)';

  // Superfast Halt flag (only when BOTH endpoints are verified Superfast halts so we never mislead)
  const sfStopsSet = new Set((kb.timings?.superfast_trains?.stops || []).map(norm));
  const bothSuperfast = systems !== 'meerut' && sfStopsSet.has(norm(d.origName)) && sfStopsSet.has(norm(d.destName));
  const hasAnyGateGuidance = hasSpecificGateGuidance || origEntryCards.length > 0;
  const routeTitle = `${d.origName} to ${d.destName} Metro Route: ₹${d.fareNum} Fare, ${d.timeNum} Min, First/Last Train${hasAnyGateGuidance ? ' & Gates' : ''} (2026)${bothSuperfast ? ' · Superfast Halt' : ''}`;
  const routeDesc = `${d.origName} to ${d.destName} (${systems === 'meerut' ? 'Meerut Metro' : (systems === 'rrts' ? 'Namo Bharat RRTS' : 'Namo Bharat RRTS + Meerut Metro')}): ₹${d.fareNum} fare (₹${ncmcFare} NCMC 10% off), ${d.distNum} km, ~${d.timeNum} min, ${interchangeShort}. ${timingShort}${hasAnyGateGuidance ? ', plus entry/exit gates' : ''}${bothSuperfast ? '. Direct Superfast halt.' : '.'}`;

  // Enrich Amenities only where baseline says "Check on arrival" and KB has verified true
  const facCards = d.facCards.map(fc => {
    if (!/Check on arrival/i.test(fc.badgeText) || !destKb?.facilities) return fc;
    const f = destKb.facilities;
    let avail = null;
    if (/washroom/i.test(fc.label)) avail = f.toilets;
    else if (/water/i.test(fc.label)) avail = f.drinking_water;
    else if (/first aid/i.test(fc.label)) avail = f.first_aid;
    else if (/divyangjan/i.test(fc.label)) avail = f.tactile_path;
    else if (/parking/i.test(fc.label)) avail = f.parking?.available;
    if (avail === true) return { ...fc, badgeCls: 'mgi-b-green', badgeText: 'Available' };
    if (avail === false) return { ...fc, badgeCls: 'mgi-b-red', badgeText: 'Not Available' };
    return fc;
  });

  // Additive internal links
  const origStationUrl = toStationPageSlug(d.origName);
  const destStationUrl = toStationPageSlug(d.destName);
  const revSlug = d.file.replace(/^([a-z0-9-]+)-to-([a-z0-9-]+)\.html$/, '$2-to-$1.html');
  const revUrl = allRouteFiles.has(revSlug) ? `/routes/${revSlug}` : null;
  const origPrefix = d.file.split('-to-')[0] + '-to-';
  const relatedRoutes = Array.from(allRouteFiles)
    .filter(f => f !== d.file && f.startsWith(origPrefix))
    .slice(0, 4)
    .map(f => {
      const rb = baseline[f];
      const rh1 = rb?.headings?.find(h => h.tag === 'h1')?.text || f;
      return { href: `/routes/${f}`, label: `${rh1} (${rb?.facts?.fare || ''})` };
    });

  // Render JSON-LD (TrainTrip + BreadcrumbList + FAQPage matching visible FAQs word-for-word)
  const trainTripLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TrainTrip',
        name: `${d.origName} to ${d.destName} transit trip`,
        departureStation: { '@type': 'TrainStation', name: d.origName },
        arrivalStation: { '@type': 'TrainStation', name: d.destName },
        provider: {
          '@type': 'Organization',
          name: 'National Capital Region Transport Corporation (NCRTC)',
          url: 'https://ncrtc.in'
        }
      }
    ]
  };
  const breadcrumbLd = buildBreadcrumbLd(d.origName, d.destName, canonicalUrl);
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(q => ({
      '@type': 'Question',
      name: q.q,
      acceptedAnswer: { '@type': 'Answer', text: q.a }
    }))
  };

  // Horizontal map HTML
  const mapNodesHtml = resolvedSteps.map((st, idx) => {
    const isDest = idx === resolvedSteps.length - 1;
    const isMeerut = st.system === 'meerut';
    const stCls = [
      'mgi-stn',
      isMeerut ? 'mgi-stn--meerut' : '',
      isDest ? (isMeerut ? 'current' : 'current current--rrts') : ''
    ].filter(Boolean).join(' ');
    const badge = isDest ? `<span class="mgi-you${isMeerut ? '' : ' mgi-you--rrts'}">DEST</span>` : '';
    const node = `<div class="${stCls}" role="listitem">${badge}<div class="dot"></div><span class="sname">${esc(st.name)}</span></div>`;
    if (isDest) return node;
    const nextMeerut = resolvedSteps[idx + 1].system === 'meerut';
    const connCls = nextMeerut ? 'mgi-conn mgi-conn--meerut' : 'mgi-conn';
    return `${node}<div class="${connCls}" aria-hidden="true"></div>`;
  }).join('');

  const freqDisp = d.freqRaw.replace(/(\s*min)$/i, '') + '<span> min</span>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5420399473611868" crossorigin="anonymous"></script>
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon/favicon-32x32.png"/>
  <link rel="icon" type="image/png" sizes="16x16" href="/assets/favicon/favicon-16x16.png"/>
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/favicon/apple-touch-icon.png"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>${esc(routeTitle)}</title>
  <meta name="description" content="${esc(routeDesc)}"/>
  <link rel="canonical" href="${esc(canonicalUrl)}"/>
  <meta name="robots" content="${esc(robots)}"/>
  <meta property="og:title" content="${esc(routeTitle)}"/>
  <meta property="og:description" content="${esc(routeDesc)}"/>
  <meta property="og:url" content="${esc(b.og['og:url'] || canonicalUrl)}"/>
  <meta property="og:type" content="${esc(b.og['og:type'] || 'website')}"/>
  <meta name="twitter:card" content="${esc(b.twitter['twitter:card'] || 'summary')}"/>
  <meta name="twitter:title" content="${esc(routeTitle)}"/>
  <meta name="twitter:description" content="${esc(routeDesc)}"/>
  <link rel="preload" href="/assets/fonts/inter-var.woff2" as="font" type="font/woff2" crossorigin/>
  <link rel="preload" href="/assets/fonts/poppins-700-latin.woff2" as="font" type="font/woff2" crossorigin/>
  <link rel="stylesheet" href="/assets/css/main.css"/>
  <link rel="stylesheet" href="/assets/css/rrts.css"/>
  <script src="/assets/js/scripts.js"></script>
  <!-- Google tag (gtag.js) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-SV6378N2ZW"></script>
  <script type="application/ld+json">
${JSON.stringify(trainTripLd, null, 2)}
  </script>
  <script type="application/ld+json">
${JSON.stringify(breadcrumbLd, null, 2)}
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

  ${buildTickerHtml(d.origName, d.destName, systems)}

  <main class="rrts-wrap">
    <div class="rrts-topbar">
      <nav class="mgi-breadcrumb" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
        <a href="/namo-bharat/">Routes</a>
        <span class="mgi-breadcrumb-sep" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#chevron-right"></use></svg></span>
        <span class="mgi-breadcrumb-current" aria-current="page">${esc(d.origName)} to ${esc(d.destName)}</span>
      </nav>
      <span class="rrts-updated-badge">Last updated: ${esc(kb.as_of)}</span>
    </div>

    <div class="corridor-badges">
      ${pillsHtml}
    </div>
    <h1 class="rp-title">${esc(d.origName)} → ${esc(d.destName)}</h1>
    <p class="rp-sub">${esc(d.rpSub)}</p>

    <div id="route-result">
      <div class="rc rc-visible">
        <div class="rc-summary">
          <div class="rc-sum-item">
            <div class="rc-val">₹${esc(d.fareNum)}<span> / ₹${ncmcFare} NCMC</span></div>
            <div class="rc-lbl">Fare (Std / 10% Off)</div>
          </div>
          <div class="rc-sum-item">
            <div class="rc-val">${esc(d.distNum)}<span> km</span></div>
            <div class="rc-lbl">Distance</div>
          </div>
          <div class="rc-sum-item">
            <div class="rc-val">${esc(d.timeNum)}<span> min</span></div>
            <div class="rc-lbl">Travel Time (${esc(d.freqRaw)})</div>
          </div>
          <div class="rc-sum-item">
            <div class="rc-val" style="font-size:.95rem;line-height:1.25">${esc(interchangeShort)}</div>
            <div class="rc-lbl">Interchange / Platform</div>
          </div>
        </div>
        <div class="mgi-note" style="margin:10px 0 14px;padding:10px 12px;border:1px solid var(--border2);border-radius:10px;background:var(--surface2)">
          <strong>First &amp; Last Train (${esc(d.origName)}):</strong> ${esc(timingShort)}
        </div>

        ${(origEntryCards.length > 0 || exitCards.length > 0) ? `<section aria-label="Entry and exit gates" style="margin-bottom:18px">
          ${origEntryCards.length > 0 ? `<h2 class="seq-title" style="font-size:1rem;margin:0 0 8px">Entry Gates — ${esc(d.origName)} Station</h2>
          <div class="mgi-exit-grid" style="margin-bottom:12px">
${origEntryCards.map(ec => `            <div class="mgi-card mgi-exit-card">
              <div class="mgi-exit-hd">
                <div class="mgi-exit-icon" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#gate"></use></svg></div>
                <span class="mgi-exit-name">${esc(ec.name)}</span>
              </div>
              <span class="mgi-exit-sub">${esc(ec.sub)}</span>
              ${ec.tags.length ? `<div class="mgi-exit-tags">${ec.tags.map(t => `<span class="mgi-badge ${t.cls}">${esc(t.text)}</span>`).join(' ')}</div>` : ''}
            </div>`).join('\n')}
          </div>` : ''}
          <h2 class="seq-title" style="font-size:1rem;margin:0 0 8px">${esc(d.exitHeading)}</h2>
          <div class="mgi-exit-grid">
${exitCards.map(ec => `            <div class="mgi-card mgi-exit-card">
              <div class="mgi-exit-hd">
                <div class="mgi-exit-icon" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#gate"></use></svg></div>
                <span class="mgi-exit-name">${esc(ec.name)}</span>
              </div>
              <span class="mgi-exit-sub">${esc(ec.sub)}</span>
              ${ec.tags.length ? `<div class="mgi-exit-tags">${ec.tags.map(t => `<span class="mgi-badge ${t.cls}">${esc(t.text)}</span>`).join(' ')}</div>` : ''}
            </div>`).join('\n')}
          </div>
        </section>` : ''}

        <div class="seq-header-bar">
          <h2 class="seq-title">Full Corridor Station Sequence &amp; Transfer</h2>
          <span id="slider-mode-badge" class="slider-mode-badge">
            <span class="slider-mode-dot" aria-hidden="true"></span>
            <span id="slider-mode-label">Scroll-Synced Train</span>
          </span>
        </div>
        <p class="seq-subtitle">
          Train indicator highlights <strong class="seq-emph--rrts">Red</strong> on Namo Bharat RRTS stations and shifts to <strong class="seq-emph--meerut">Green</strong> on Meerut Metro stations.
        </p>

        <div id="metro-track-container" class="metro-track-container${resolvedSteps[0]?.system === 'meerut' ? ' is-meerut-mode' : ''}">
          <div id="metro-track-rail" class="metro-track-rail" aria-hidden="true">
            <div id="metro-track-progress" class="metro-track-progress"></div>
          </div>

          <div id="metro-train-runner" class="metro-train-runner" aria-hidden="true">
            <div class="metro-train-pill">
              <svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#train"></use></svg>
            </div>
          </div>

${sequenceHtml}
        </div>
      </div>

      <p class="mgi-note">
        Fares, journey times, gate access, crowd estimates, parking and feeder details can change. Station-level details on this page are drawn from station information where provided; confirm current service information with the <a href="https://ncrtc.in" rel="noopener noreferrer">official NCRTC website</a> before travel.
      </p>
    </div>

    <section id="commuter-savings-calculator" class="mgi-card rrts-calc-card" data-fare="${esc(d.fareNum)}" data-co2="${co2Num}" data-fuel="${fuelNum}" data-time="${esc(d.timeNum)}" aria-label="Commuter Fare and Time Savings Calculator">
      <div class="rrts-calc-head">
        <div class="rrts-calc-title-wrap">
          <div class="mgi-icon-wrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#fare"></use></svg></div>
          <div>
            <h3 class="rrts-calc-title">Commuter Fare &amp; Savings Calculator</h3>
            <p class="rrts-calc-sub">Based on ₹${esc(d.fareNum)} Standard Fare &amp; ${esc(d.distNum)} km Delhi–Meerut Corridor</p>
          </div>
        </div>
        <span class="mgi-badge mgi-b-green">Headway: ${esc(d.freqRaw)}</span>
      </div>

      <div class="rrts-calc-freq-label">Select Travel Frequency</div>
      <div class="rrts-freq-group" id="commute-freq-selector">
        <button type="button" class="freq-pill-btn active" data-trips="1"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#ticket"></use></svg> Single Trip (1x)</button>
        <button type="button" class="freq-pill-btn" data-trips="2"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#interchange"></use></svg> Same-Day Return (2x)</button>
        <button type="button" class="freq-pill-btn" data-trips="44"><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#calendar"></use></svg> Monthly Commuter (44 trips)</button>
      </div>

      <div class="rrts-calc-metrics">
        <div class="rrts-calc-box">
          <div class="rrts-calc-box-lbl">Standard Fare Total</div>
          <div id="calc-std-fare" class="rrts-calc-box-val">₹${esc(d.fareNum)}</div>
          <div id="calc-ncmc-note" class="rrts-calc-box-sub">10% NCMC Loyalty Rebate: ₹${ncmcFare}</div>
        </div>
        <div class="rrts-calc-box rrts-calc-box--eco">
          <div class="rrts-calc-box-lbl">CO₂ Emissions Saved</div>
          <div id="calc-co2-saved" class="rrts-calc-box-val">${co2Num.toFixed(1)} kg</div>
          <div id="calc-fuel-note" class="rrts-calc-box-sub">${fuelNum.toFixed(1)} L fuel saved vs NH-58 drive</div>
        </div>
        <div class="rrts-calc-box rrts-calc-box--time">
          <div class="rrts-calc-box-lbl">Corridor Travel Time</div>
          <div id="calc-time-total" class="rrts-calc-box-val">~${esc(d.timeNum)} min</div>
          <div class="rrts-calc-box-sub">${esc(transferNoteText)}</div>
        </div>
      </div>

      <div class="rrts-calc-share">
        <span class="rrts-calc-sub">Share ${esc(d.origName)} → ${esc(d.destName)} timings &amp; transfer details:</span>
        <button type="button" id="copy-trip-summary-btn" class="rrts-copy-btn" data-summary="${esc(copySummaryText)}">
          <svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#external-link"></use></svg>
          <span id="copy-trip-btn-label">Copy Trip Summary</span>
        </button>
      </div>
    </section>

    <div class="mgi-sections">
      <section aria-label="Peak traveling hours">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">Peak Traveling Hours</h2>
          <div class="mgi-sec-line"></div>
        </div>
        <div class="mgi-peak-grid">
${d.peakCards.map(p => `          <div class="mgi-card mgi-peak-card">
            <span class="mgi-peak-time">${esc(p.time)}</span>
            <span class="mgi-peak-lbl">${esc(p.lbl)}</span>
            <div class="mgi-peak-bar"><div class="mgi-peak-fill ${p.badgeCls === 'mgi-b-green' ? 'green ' : (p.badgeCls === 'mgi-b-amber' ? 'amber ' : '')}${getPeakWidthClass(p.pct)}"></div></div>
            <span class="mgi-badge ${p.badgeCls}">${esc(p.badgeText)}</span>
          </div>`).join('\n')}
        </div>
      </section>

      <div id="mgi-commute-calculator" data-from="${esc(getCommuteCalcSlug(d.origName))}" data-to="${esc(getCommuteCalcSlug(d.destName))}" data-km="${esc(d.distNum)}" data-fare="${esc(d.fareNum)}" data-time="${esc(d.timeNum)}"></div>
      <script src="/js/commute-calculator.js" defer></script>

      <section aria-label="Station amenities">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">Station Amenities</h2>
          <div class="mgi-sec-line"></div>
        </div>
        <div class="mgi-fac-grid">
${facCards.map(fc => `          <div class="mgi-card mgi-fac-card">
            <div class="mgi-icon-wrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#${getFacilityIcon(fc.label)}"></use></svg></div>
            <span class="mgi-fac-label">${esc(fc.label)}</span>
            <span class="mgi-badge ${fc.badgeCls}">${esc(fc.badgeText)}</span>
          </div>`).join('\n')}
        </div>
        <p class="mgi-note">Amenities and accessibility features can vary by station; check current facilities on arrival.</p>
      </section>

      <section aria-label="Corridor route map">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">${esc(d.mapHeading)}</h2>
          <div class="mgi-sec-line"></div>
        </div>
        <div class="mgi-card mgi-map-outer">
          <div class="mgi-map-scroll">
            <div class="mgi-map-track" role="list">
              ${mapNodesHtml}
            </div>
          </div>
          <div class="mgi-map-legend">
            <span><i class="mgi-dot-red" aria-hidden="true"></i> Namo Bharat RRTS stops</span>
            <span><i class="mgi-dot-green" aria-hidden="true"></i> Meerut Metro stops</span>
          </div>
        </div>
      </section>

      <section aria-label="Frequently asked questions">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">Frequently Asked Questions</h2>
          <div class="mgi-sec-line"></div>
        </div>
        <div class="mgi-card mgi-faq-wrap">
${faqs.map(q => `          <details class="mgi-faq-item">
            <summary class="mgi-faq-q"><span>${esc(q.q)}</span><svg class="mgi-icon mgi-icon--sm" aria-hidden="true"><use href="/assets/icons/sprite.svg#chevron-down"></use></svg></summary>
            <div class="mgi-faq-a">${esc(q.a)}</div>
          </details>`).join('\n')}
        </div>
      </section>

      <section aria-label="Safety tips">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">Safety Tips</h2>
          <div class="mgi-sec-line"></div>
        </div>
        <div class="mgi-safety-grid">
${d.safetyCards.map((sc, i) => {
  const si = getSafetyIcon(sc.title, i);
  return `          <div class="mgi-card mgi-safety-card">
            <div class="${si.wrapCls}" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#${si.icon}"></use></svg></div>
            <div class="mgi-safety-text"><h4>${esc(sc.title)}</h4><p>${esc(sc.text)}</p></div>
          </div>`;
}).join('\n')}
        </div>
      </section>

      <section aria-label="Environmental impact of this ride">
        <div class="mgi-sec-head">
          <div class="mgi-sec-line"></div>
          <h2 class="mgi-sec-title">Taking this ride means</h2>
          <div class="mgi-sec-line"></div>
        </div>
        <div class="mgi-eco-grid">
${d.ecoCards.map(ec => `          <div class="mgi-card mgi-eco-card">
            <div class="mgi-eco-iwrap" aria-hidden="true"><svg class="mgi-icon mgi-icon--sm"><use href="/assets/icons/sprite.svg#${getEcoIcon(ec.unit)}"></use></svg></div>
            <span class="mgi-eco-num">${esc(ec.num)}</span>
            <span class="mgi-eco-unit">${esc(ec.unit)}</span>
            <span class="mgi-eco-desc">${esc(ec.desc)}</span>
          </div>`).join('\n')}
        </div>
      </section>
    </div>

    <section id="global-search-section" class="rrts-planner-sec">
      <div class="sec-eye">Route Planner</div>
      <h2 class="sec-head">Plan a Route</h2>
      <p class="rrts-planner-sub">Search any two stations to open the route planner with the correct city dataset.</p>
      <div class="sc">
        <div class="fd">
          <label class="fl" for="global-src-search">From</label>
          <div class="ac-wrap">
            <input type="text" id="global-src-search" class="ac-input" value="${esc(d.origName)}" placeholder="Search station…" autocomplete="off" spellcheck="false" aria-label="Source station"/>
            <input type="hidden" id="global-src"/>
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
            <input type="text" id="global-dst-search" class="ac-input" value="${esc(d.destName)}" placeholder="Search station…" autocomplete="off" spellcheck="false" aria-label="Destination station"/>
            <input type="hidden" id="global-dst"/>
            <ul class="ac-list" id="global-dst-list" hidden></ul>
          </div>
        </div>

        <button class="btn-find" id="global-find-btn" type="button"><span class="btn-label">Find Route</span></button>
      </div>
    </section>

    <section class="mgi-card rrts-links-card" aria-label="Related stations and routes">
      <div class="mgi-sec-head">
        <div class="mgi-sec-line"></div>
        <h2 class="mgi-sec-title">Stations &amp; Related Corridor Routes</h2>
        <div class="mgi-sec-line"></div>
      </div>
      <div class="rrts-links-grid">
        <a class="rrts-link-pill" href="/namo-bharat/">Namo Bharat RRTS Hub</a>
        ${origStationUrl ? `<a class="rrts-link-pill" href="${origStationUrl}">${esc(d.origName)} Station Guide</a>` : ''}
        ${destStationUrl ? `<a class="rrts-link-pill" href="${destStationUrl}">${esc(d.destName)} Station Guide</a>` : ''}
        ${revUrl ? `<a class="rrts-link-pill" href="${revUrl}">Reverse Route: ${esc(d.destName)} → ${esc(d.origName)}</a>` : ''}
        ${relatedRoutes.map(r => `<a class="rrts-link-pill" href="${esc(r.href)}">${esc(r.label)}</a>`).join('\n        ')}
      </div>
    </section>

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
      <p class="foot-desc">Delhi–Meerut Namo Bharat RRTS and Meerut Metro route planner.</p>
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
      <p class="foot-copy">© 2026 MetroGuideIndia. Not affiliated with NCRTC.</p>
    </div>
  </footer>

  <script defer src="/js/globalSearchBar.js?v=20260410"></script>
  <script defer src="/assets/js/rrts-route.js?v=20261212"></script>
</body>
</html>
`;
}

// CLI
const args = process.argv.slice(2);
const filesIdx = args.indexOf('--files');
const targetFiles = args.includes('--all')
  ? Object.keys(baseline).sort()
  : (filesIdx >= 0 && args[filesIdx + 1]
    ? args[filesIdx + 1].split(',').map(s => s.trim()).filter(Boolean)
    : []);

if (!targetFiles.length) {
  console.error('Usage: node generate_rrts_route_pages.js --all | --files a.html,b.html,...');
  process.exit(1);
}

for (const f of targetFiles) {
  if (!baseline[f]) {
    console.error('Missing in seo-baseline/baseline.json:', f);
    process.exit(1);
  }
  const parsed = parseBaselineDetails(f);
  const outHtml = renderRoutePage(parsed);
  fs.writeFileSync(path.join('routes', f), outHtml);
  console.log(`Generated routes/${f} | systems: ${parsed.baseline.facts.systems} | stops: ${parsed.steps.length} | transfer: ${parsed.baseline.facts.systems === 'mixed' ? 'checked' : 'none'} | faqs: ${parsed.faqs.length}`);
}
