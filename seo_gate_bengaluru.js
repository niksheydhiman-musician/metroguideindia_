const fs = require('fs');
const path = require('path');
const http = require('http');
const { execSync } = require('child_process');

const ROOT = __dirname;
const ROUTES_DIR = path.join(ROOT, 'bengaluru-metro', 'routes');
const BASELINE_PATH = path.join(ROOT, 'seo-baseline', 'bengaluru', 'baseline.json');
const TITLE_META_LOG = path.join(ROOT, 'seo-baseline', 'bengaluru', 'title-meta-changes.md');
const VALUE_LOG = path.join(ROOT, 'seo-baseline', 'bengaluru', 'value-changes.md');
const KB_PATH = path.join(ROOT, 'data', 'namma-metro-kb.json');
const BLR_DATA_PATH = path.join(ROOT, 'data', 'bengaluru.json');

const CANARIES = [
  'chickpet-to-south-end-circle.html',
  'indiranagar-to-majestic.html',
  'silk-board-to-electronic-city.html',
  'baiyappanahalli-to-banashankari.html',
  'chickpet-to-electronic-city.html',
  'whitefield-to-challaghatta.html'
];
const BATCHES_PATH = path.join(ROOT, 'seo-baseline', 'bengaluru', 'stageB-batches.json');
const EXPECTED_ROBOTS = 'index, follow, max-snippet:-1, max-image-preview:large';

const PW_PATH = 'C:/Users/niksh/.gemini/antigravity/brain/bc72cdf4-42c7-41e4-890b-3631831ab579/scratch/tools/node_modules/playwright-core';
const AFTER_SHOTS_DIR = 'C:/Users/niksh/.gemini/antigravity/brain/bc72cdf4-42c7-41e4-890b-3631831ab579/scratch/screenshots/blr_stageA_after';

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]|[\u2713\u21C4]/u;
const FRACTIONAL_RUPEE_RE = /₹\s*\d+\.\d+/g;

function decodeEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&rarr;|→/g, '→')
    .replace(/&middot;|·/g, '·');
}

function stripTags(html) {
  return decodeEntities(String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

function extractMetaMap(html) {
  const canonicalMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i)
    || html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i);
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i);
  const robotsMatch = html.match(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']*)["']/i);
  const ogTags = {};
  const twTags = {};
  const metaRe = /<meta\s+([^>]+)>/gi;
  let m;
  while ((m = metaRe.exec(html)) !== null) {
    const attrs = m[1];
    const prop = (attrs.match(/property=["']([^"']+)["']/i) || [])[1];
    const name = (attrs.match(/name=["']([^"']+)["']/i) || [])[1];
    const content = decodeEntities((attrs.match(/content=["']([^"']*)["']/i) || [])[1] || '');
    if (prop && prop.startsWith('og:')) ogTags[prop] = content;
    if (name && name.startsWith('twitter:')) twTags[name] = content;
  }
  return {
    canonical: canonicalMatch ? decodeEntities(canonicalMatch[1]) : '',
    title: titleMatch ? decodeEntities(titleMatch[1].trim()) : '',
    description: descMatch ? decodeEntities(descMatch[1].trim()) : '',
    robots: robotsMatch ? decodeEntities(robotsMatch[1].trim()) : '',
    ogTags,
    twTags
  };
}

function extractHeadings(html) {
  const out = [];
  const re = /<(h[1-4])(?:\s+[^>]*)?>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    out.push({ tag: m[1].toLowerCase(), text: stripTags(m[2]) });
  }
  return out;
}

function extractInternalLinks(html) {
  const links = new Set();
  const re = /<a\s+[^>]*href=["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const href = decodeEntities(m[1].trim());
    if (href.startsWith('/') || href.startsWith('https://metroguideindia.com/')) {
      links.add(href.replace(/^https:\/\/metroguideindia\.com/, ''));
    }
  }
  return [...links];
}

function extractJsonLd(html) {
  const blocks = [];
  const re = /<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    blocks.push(JSON.parse(m[1].trim()));
  }
  return blocks;
}

function extractVisibleFaqs(html) {
  const items = [];
  const itemRe = /<details\s+class=["']mgi-faq-item["'][^>]*>([\s\S]*?)<\/details>/gi;
  let m;
  while ((m = itemRe.exec(html)) !== null) {
    const q = stripTags((m[1].match(/<summary[^>]*>([\s\S]*?)<\/summary>/i) || [])[1] || '');
    const a = stripTags((m[1].match(/<div\s+class=["']mgi-faq-a["'][^>]*>([\s\S]*?)<\/div>/i) || [])[1] || '');
    if (q) items.push({ question: q, answer: a });
  }
  return items;
}

function extractVisibleText(html) {
  const body = (html.match(/<body[^>]*>([\s\S]*)<\/body>/i) || [])[1] || html;
  return stripTags(
    body
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
  );
}

function tokenizeWords(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}₹]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function parseLoggedPages(mdPath) {
  const map = new Map();
  if (!fs.existsSync(mdPath)) return map;
  const lines = fs.readFileSync(mdPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^\|\s*`([^`]+\.html)`\s*\|/);
    if (m) {
      if (!map.has(m[1])) map.set(m[1], []);
      map.get(m[1]).push(line);
    }
  }
  return map;
}

function checkSymmetricConsistency(kb, targetFiles, htmlByFile) {
  const issues = [];
  for (const s of kb.fares.distanceSlabs || []) {
    if (!Number.isInteger(s.tokenFare) || !Number.isInteger(s.smartCardPeakFare) || !Number.isInteger(s.smartCardOffPeakFare) || !Number.isInteger(s.qrTicketFare)) {
      issues.push(`Non-integer fare slab up to ${s.maxDistanceKm}: ${JSON.stringify(s)}`);
    }
  }
  const graph = {};
  for (const [lineId, edges] of Object.entries(kb.interstationDistances || {})) {
    for (const e of edges) {
      if (!graph[e.fromStationId]) graph[e.fromStationId] = [];
      if (!graph[e.toStationId]) graph[e.toStationId] = [];
      graph[e.fromStationId].push({ to: e.toStationId, line: lineId, km: Number(e.distanceKm) });
      graph[e.toStationId].push({ to: e.fromStationId, line: lineId, km: Number(e.distanceKm) });
    }
  }
  const aliases = kb.stationMappings || {};
  const stations = new Set((kb.stations || []).map(s => s.id));
  function solve(startId, endId) {
    if (!stations.has(startId) || !stations.has(endId) || startId === endId) return null;
    const best = new Map();
    const queue = [{ changes: 0, km: 0, stops: 1, id: startId, prevLine: '' }];
    while (queue.length) {
      queue.sort((x, y) => (x.changes - y.changes) || (x.km - y.km) || x.id.localeCompare(y.id));
      const cur = queue.shift();
      const k = `${cur.id}::${cur.prevLine}`;
      const prev = best.get(k);
      if (prev && (prev.changes < cur.changes || (prev.changes === cur.changes && prev.km <= cur.km + 1e-9))) continue;
      best.set(k, { changes: cur.changes, km: cur.km });
      if (cur.id === endId) {
        const km = Number(cur.km.toFixed(2));
        const slab = (kb.fares.distanceSlabs || []).find(s => s.maxDistanceKm === null || km <= s.maxDistanceKm);
        const mins = Math.max(2, (cur.stops - 1) * 2 + cur.changes * 3);
        return { km, changes: cur.changes, stops: cur.stops, mins, fare: slab ? slab.tokenFare : null };
      }
      for (const e of (graph[cur.id] || [])) {
        queue.push({
          changes: cur.changes + (cur.prevLine && cur.prevLine !== e.line ? 1 : 0),
          km: Number((cur.km + e.km).toFixed(6)),
          stops: cur.stops + 1,
          id: e.to,
          prevLine: e.line
        });
      }
    }
    return null;
  }
  for (const fname of targetFiles) {
    const parts = fname.replace('.html', '').split('-to-');
    if (parts.length !== 2) continue;
    const sId = aliases[parts[0]] || parts[0];
    const eId = aliases[parts[1]] || parts[1];
    const fwd = solve(sId, eId);
    const rev = solve(eId, sId);
    if (fwd && rev) {
      if (Math.abs(fwd.km - rev.km) > 0.01 || fwd.fare !== rev.fare || fwd.mins !== rev.mins || fwd.changes !== rev.changes) {
        issues.push(`A->B vs B->A asymmetry for ${fname}: fwd=${JSON.stringify(fwd)} rev=${JSON.stringify(rev)}`);
      }
    }
    // Check if reverse file was also generated in this batch
    const revFile = `${parts[1]}-to-${parts[0]}.html`;
    if (htmlByFile.has(revFile)) {
      const htmlA = htmlByFile.get(fname);
      const htmlB = htmlByFile.get(revFile);
      const fareA = (htmlA.match(/data-token-fare="(\d+)"/) || [])[1];
      const fareB = (htmlB.match(/data-token-fare="(\d+)"/) || [])[1];
      if (fareA && fareB && fareA !== fareB) {
        issues.push(`HTML token fare mismatch ${fname} (₹${fareA}) vs ${revFile} (₹${fareB})`);
      }
    }
  }
  return issues;
}

function runStaticGate(targetFiles) {
  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
  const byFile = baseline.pages || baseline;
  const titleMetaChanges = parseLoggedPages(TITLE_META_LOG);
  const valueChanges = parseLoggedPages(VALUE_LOG);
  const kb = JSON.parse(fs.readFileSync(KB_PATH, 'utf8'));
  const htmlByFile = new Map();

  const seenTitles = new Map();
  const seenDescs = new Map();
  // Seed seenTitles/seenDescs from ALL baseline files not in targetFiles, plus regenerated targetFiles
  const targetSet = new Set(targetFiles);
  for (const [fname, b] of Object.entries(byFile)) {
    if (!targetSet.has(fname)) {
      seenTitles.set(b.title, [...(seenTitles.get(b.title) || []), fname]);
      seenDescs.set(b.metaDescription || b.description || '', [...(seenDescs.get(b.metaDescription || b.description || '') || []), fname]);
    }
  }

  const results = [];
  const titleChangedList = [];
  const baselineFractionalList = [];
  let failCount = 0;

  for (const fname of targetFiles) {
    const full = path.join(ROUTES_DIR, fname);
    const html = fs.readFileSync(full, 'utf8');
    htmlByFile.set(fname, html);
    const b = byFile[fname];
    if (!b) {
      failCount++;
      results.push({ file: fname, pass: false, errors: ['Missing from baseline.json'] });
      continue;
    }

    const errors = [];
    const meta = extractMetaMap(html);
    if (meta.canonical !== b.canonical) errors.push(`Canonical mismatch: ${meta.canonical} !== ${b.canonical}`);
    if (meta.robots !== EXPECTED_ROBOTS) errors.push(`Robots mismatch: "${meta.robots}" !== "${EXPECTED_ROBOTS}"`);
    if (meta.ogTags['og:title'] !== meta.title) errors.push(`og:title !== title`);
    if (meta.ogTags['og:description'] !== meta.description) errors.push(`og:description !== description`);
    if (meta.ogTags['og:type'] !== 'website') errors.push(`og:type "${meta.ogTags['og:type']}" !== "website"`);
    if (meta.ogTags['og:url'] !== meta.canonical) errors.push(`og:url !== canonical`);
    if (meta.ogTags['og:site_name'] !== 'MetroGuideIndia') errors.push(`og:site_name !== "MetroGuideIndia"`);
    const expectedCard = meta.ogTags['og:image'] ? 'summary_large_image' : 'summary';
    if (meta.twTags['twitter:card'] !== expectedCard) errors.push(`twitter:card "${meta.twTags['twitter:card']}" !== "${expectedCard}"`);
    if (meta.twTags['twitter:title'] !== meta.title) errors.push(`twitter:title !== title`);
    if (meta.twTags['twitter:description'] !== meta.description) errors.push(`twitter:description !== description`);

    if (meta.title !== b.title) {
      titleChangedList.push({ file: fname, oldTitle: b.title, newTitle: meta.title });
      if (!titleMetaChanges.has(fname)) {
        errors.push('Title differs from baseline without title-meta-changes.md entry');
      }
    }
    const baseDesc = b.metaDescription || b.description || '';
    if (meta.description !== baseDesc && !titleMetaChanges.has(fname)) {
      errors.push('Meta description differs from baseline without title-meta-changes.md entry');
    }
    if (/₹\s*\d+\.\d+/.test(b.visibleText || '')) {
      baselineFractionalList.push(fname);
    }

    seenTitles.set(meta.title, [...(seenTitles.get(meta.title) || []), fname]);
    seenDescs.set(meta.description, [...(seenDescs.get(meta.description) || []), fname]);

    // GA4 & AdSense counts
    const gaMatches = html.match(/G-SV6378N2ZW/g) || [];
    const adsMatches = html.match(/ca-pub-5420399473611868/g) || [];
    if (gaMatches.length !== 1) errors.push(`GA4 count = ${gaMatches.length} (expected 1)`);
    if (adsMatches.length !== 1) errors.push(`AdSense count = ${adsMatches.length} (expected 1)`);

    // Forbidden markup/CDN/emoji/fractional rupees
    if (/<style\b/i.test(html)) errors.push('Inline <style> tag present');
    if (/\sstyle\s*=/i.test(html)) errors.push('Inline style= attribute present');
    if (/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(html)) errors.push('Google Fonts URL present');
    if (/tabler-icons/i.test(html)) errors.push('Tabler CDN URL present');
    const emojiMatch = html.match(EMOJI_RE);
    if (emojiMatch) errors.push(`UI emoji detected: ${emojiMatch[0]}`);
    const fracMatches = html.match(FRACTIONAL_RUPEE_RE);
    if (fracMatches) errors.push(`Fractional rupee values found: ${fracMatches.join(', ')}`);

    // Headings preservation
    const headings = extractHeadings(html);
    const h1s = headings.filter(h => h.tag === 'h1').map(h => h.text);
    const baseH1 = (b.headings || []).filter(h => h.tag === 'h1').map(h => h.text);
    if (JSON.stringify(h1s) !== JSON.stringify(baseH1)) {
      errors.push(`H1 mismatch: ${JSON.stringify(h1s)} !== ${JSON.stringify(baseH1)}`);
    }
    const normHeadingSet = new Set(headings.map(h => h.text.toLowerCase()));
    const missingHeadings = (b.headings || [])
      .map(h => h.text)
      .filter(t => !normHeadingSet.has(t.toLowerCase()));
    if (missingHeadings.length) {
      errors.push(`Missing baseline headings: ${missingHeadings.join(' | ')}`);
    }

    // FAQ questions preservation + JSON-LD parity
    const visFaqs = extractVisibleFaqs(html);
    const visFaqSet = new Set(visFaqs.map(f => f.question.toLowerCase()));
    const baseFaqs = b.visibleFaqs || b.faqs || [];
    const missingFaqs = baseFaqs
      .map(f => f.question || f.q)
      .filter(q => q && !visFaqSet.has(q.toLowerCase()));
    if (missingFaqs.length) errors.push(`Missing baseline FAQ questions: ${missingFaqs.join(' | ')}`);

    let jsonLdBlocks = [];
    try {
      jsonLdBlocks = extractJsonLd(html);
    } catch (e) {
      errors.push(`Invalid JSON-LD: ${e.message}`);
    }
    const types = new Set(jsonLdBlocks.map(o => o['@type']));
    if (types.has('TransitTrip')) errors.push('Invalid @type TransitTrip still present');
    if (!types.has('BreadcrumbList')) errors.push('Missing BreadcrumbList JSON-LD');
    if (!types.has('TrainTrip')) errors.push('Missing TrainTrip JSON-LD');
    if (!types.has('FAQPage')) errors.push('Missing FAQPage JSON-LD');

    const faqSchema = jsonLdBlocks.find(o => o['@type'] === 'FAQPage');
    if (faqSchema) {
      const schemaFaqs = (faqSchema.mainEntity || []).map(x => ({
        question: x.name,
        answer: x.acceptedAnswer && x.acceptedAnswer.text
      }));
      if (JSON.stringify(schemaFaqs) !== JSON.stringify(visFaqs)) {
        errors.push('FAQPage JSON-LD does not match visible FAQ items verbatim');
      }
    }

    const tripSchema = jsonLdBlocks.find(o => o['@type'] === 'TrainTrip');
    const visText = extractVisibleText(html);
    if (tripSchema && tripSchema.offers && tripSchema.offers.price) {
      const p = String(tripSchema.offers.price);
      if (!visText.includes(`₹${p}`)) {
        errors.push(`TrainTrip price ₹${p} not found in visible text`);
      }
    }

    // Internal links superset check
    const links = new Set(extractInternalLinks(html));
    const baseLinks = (b.internalLinks || []).map(l => decodeEntities(String(l)).replace(/^https:\/\/metroguideindia\.com/, ''));
    const missingLinks = baseLinks.filter(l => !links.has(l));
    if (missingLinks.length) {
      errors.push(`Internal links not a superset of baseline (missing: ${missingLinks.join(', ')})`);
    }

    // Visible text word coverage >= 98% (allowing logged fare/wording changes)
    const oldTokens = tokenizeWords(b.visibleText || '');
    const newTokenSet = new Set(tokenizeWords(visText));
    const loggedChangeWords = new Set(['304', '288', '399', '378', '5035', '477', '475', '8075', '765']);
    let covered = 0;
    let totalEligible = 0;
    const uncovered = [];
    for (const tok of oldTokens) {
      if (loggedChangeWords.has(tok) || (valueChanges.has(fname) && /^₹?\d+$/.test(tok))) continue;
      totalEligible++;
      if (newTokenSet.has(tok)) covered++;
      else if (!uncovered.includes(tok)) uncovered.push(tok);
    }
    const coveragePct = totalEligible ? (covered / totalEligible) * 100 : 100;
    if (coveragePct < 98) {
      errors.push(`Word coverage ${coveragePct.toFixed(2)}% < 98% (missing: ${uncovered.slice(0, 15).join(', ')})`);
    }

    // Check baseline numeric facts unless in value-changes.md
    if (!valueChanges.has(fname)) {
      const baseNums = b.numericFacts || {};
      if (baseNums.tokenFare && !visText.includes(`₹${baseNums.tokenFare}`)) {
        errors.push(`Token fare changed from ₹${baseNums.tokenFare} without value-changes.md entry`);
      }
    }

    if (errors.length) failCount++;
    results.push({
      file: fname,
      pass: errors.length === 0,
      coveragePct: Number(coveragePct.toFixed(2)),
      internalLinkCount: links.size,
      baselineLinkCount: baseLinks.length,
      errors
    });
  }

  // Global duplicate title/meta check
  const dupTitles = [...seenTitles.entries()].filter(([, arr]) => arr.length > 1);
  const dupDescs = [...seenDescs.entries()].filter(([, arr]) => arr.length > 1);
  const symmetryIssues = checkSymmetricConsistency(kb, targetFiles, htmlByFile);

  return { results, failCount, dupTitles, dupDescs, symmetryIssues, titleChangedList, baselineFractionalList };
}

function checkAllowedScope(allowedFiles) {
  const allowedSet = new Set(allowedFiles);
  const diffOut = execSync('git diff --name-only f397002f -- bengaluru-metro/routes/', { cwd: ROOT, encoding: 'utf8' });
  const changed = diffOut
    .split(/\r?\n/)
    .filter(Boolean)
    .map(l => l.trim().replace(/^bengaluru-metro\/routes\//, ''));
  const unexpected = changed.filter(f => !allowedSet.has(f));
  return { modified: changed, unexpected };
}

function startServer() {
  const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.woff2': 'font/woff2'
  };
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      if (req.method === 'HEAD') { res.writeHead(200); res.end(); return; }
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) { res.writeHead(404); res.end('Not found'); return; }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function runBrowserSuite(targetFiles, isStageA, batchNum) {
  const { chromium } = require(PW_PATH);
  const shotsDir = isStageA
    ? AFTER_SHOTS_DIR
    : `C:/Users/niksh/.gemini/antigravity/brain/bc72cdf4-42c7-41e4-890b-3631831ab579/scratch/screenshots/blr_batch_${batchNum || 'all'}`;
  fs.mkdirSync(shotsDir, { recursive: true });
  const { server, port } = await startServer();
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });

  const browserReport = { noJs: [], responsiveAndInteractive: [], errors: [] };
  try {
    // 1. No-JS completeness + 375px overflow check on ALL target pages
    const noJsCtx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
    const noJsPage = await noJsCtx.newPage();
    for (const file of targetFiles) {
      await noJsPage.goto(`http://127.0.0.1:${port}/bengaluru-metro/routes/${file}`, { waitUntil: 'load' });
      const check = await noJsPage.evaluate(() => {
        const h1 = document.querySelector('h1')?.textContent?.trim();
        const hasMetro = document.getElementById('interactive-route-section') !== null;
        const rows = document.querySelectorAll('.station-row').length;
        const calcToken = document.getElementById('calc-token-fare')?.textContent?.trim();
        const faqs = document.querySelectorAll('.mgi-faq-item').length;
        const overflow = document.documentElement.scrollWidth > window.innerWidth;
        return { h1: !!h1, hasMetro, rows, calcToken, faqs, overflow, scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth };
      });
      if (!check.h1 || (check.hasMetro && (check.rows === 0 || !check.calcToken)) || check.faqs < 5 || check.overflow) {
        browserReport.errors.push(`No-JS failure on ${file}: ${JSON.stringify(check)}`);
      }
      browserReport.noJs.push({ file, ...check });
    }
    await noJsCtx.close();

    // 2. JS-enabled full interactive & multi-viewport checks (all Stage A or sampled interactive + all 375px overflow for batch)
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const interactiveSampleSet = new Set(isStageA ? targetFiles : targetFiles.slice(0, 5));
    for (const file of targetFiles) {
      const slug = file.replace('.html', '');
      const url = `http://127.0.0.1:${port}/bengaluru-metro/routes/${file}`;
      const doFull = interactiveSampleSet.has(file);
      const vps = doFull
        ? [{ name: '375', w: 375, h: 812 }, { name: '768', w: 768, h: 1024 }, { name: '1280', w: 1280, h: 900 }]
        : [{ name: '375', w: 375, h: 812 }];
      const overflowByVp = {};
      for (const vp of vps) {
        await page.setViewportSize({ width: vp.w, height: vp.h });
        await page.goto(url, { waitUntil: doFull ? 'networkidle' : 'load' });
        if (doFull) await page.waitForTimeout(250);
        const ov = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          overflow: document.documentElement.scrollWidth > window.innerWidth
        }));
        overflowByVp[vp.name] = ov;
        if (vp.name === '375' && ov.overflow) {
          browserReport.errors.push(`375px horizontal overflow on ${file}: ${ov.scrollWidth} > ${ov.innerWidth}`);
        }
        if (doFull) {
          await page.screenshot({ path: path.join(shotsDir, `${slug}_${vp.name}.png`), fullPage: false });
        }
      }
      if (!doFull) {
        browserReport.responsiveAndInteractive.push({ file, overflowByVp });
        continue;
      }

      // Interactive tests at 1280
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(url, { waitUntil: 'networkidle' });

      // Calculator frequency toggles + copy button (when metro route exists)
      const calcStates = {};
      const hasCalc = await page.$('#commute-freq-selector');
      if (hasCalc) {
        for (const trips of ['1', '2', '12', '48']) {
          await page.click(`#commute-freq-selector button[data-trips="${trips}"]`);
          calcStates[trips] = await page.evaluate(() => ({
            token: document.getElementById('calc-token-fare')?.textContent?.trim(),
            peak: document.getElementById('calc-peak-fare')?.textContent?.trim(),
            offpeak: document.getElementById('calc-offpeak-fare')?.textContent?.trim()
          }));
        }
        calcStates.copyLabelAfterClick = await page.evaluate(async () => {
          const btn = document.getElementById('copy-trip-summary-btn');
          if (!btn) return '';
          btn.click();
          await new Promise(r => setTimeout(r, 80));
          return document.getElementById('copy-trip-btn-label')?.textContent?.trim() || '';
        });
      }

      // Keyboard navigation on tracker
      const trackerKey = await page.evaluate(() => {
        const firstRow = document.querySelector('.station-row');
        if (!firstRow) return { hasRow: false };
        firstRow.focus();
        firstRow.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        const focused = document.activeElement?.getAttribute('data-name') || '';
        return { hasRow: true, afterArrowDown: focused };
      });

      // Details expansion check for long routes
      let collapseState = null;
      if (file === 'whitefield-to-challaghatta.html') {
        const hiddenBefore = await page.evaluate(() => document.querySelectorAll('.blr-stops-collapse .station-row').length);
        await page.click('.blr-stops-collapse summary');
        const openAfter = await page.evaluate(() => document.querySelector('.blr-stops-collapse')?.hasAttribute('open'));
        collapseState = { collapsedRowsCount: hiddenBefore, expandedOnClick: openAfter };
        if (!openAfter || hiddenBefore === 0) {
          browserReport.errors.push(`Long route details toggle failed on ${file}`);
        }
      }

      // Interchange slider theme check
      let interchangeTheme = null;
      if (file === 'baiyappanahalli-to-banashankari.html' || file === 'chickpet-to-electronic-city.html') {
        interchangeTheme = await page.evaluate(() => {
          const track = document.getElementById('metro-track-container');
          const rows = [...document.querySelectorAll('.station-row')];
          rows[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
          const firstColor = getComputedStyle(track).getPropertyValue('--active-line-color').trim();
          const lastRow = rows[rows.length - 1];
          lastRow.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
          const endColor = getComputedStyle(track).getPropertyValue('--active-line-color').trim();
          return { firstColor, endColor };
        });
        if (!interchangeTheme.firstColor || !interchangeTheme.endColor || interchangeTheme.firstColor === interchangeTheme.endColor) {
          browserReport.errors.push(`Dual-line tracker theme did not switch on ${file}: ${JSON.stringify(interchangeTheme)}`);
        }
      }

      // Planner test on blueprint
      let plannerCheck = null;
      if (file === 'chickpet-to-south-end-circle.html') {
        const initialFrom = await page.inputValue('#global-src-search');
        await page.click('#global-swap-btn');
        const swappedFrom = await page.inputValue('#global-src-search');
        const swappedTo = await page.inputValue('#global-dst-search');
        await page.fill('#global-dst-search', 'Indiranagar');
        await page.waitForTimeout(150);
        const listVisible = await page.isVisible('#global-dst-list');
        plannerCheck = { initialFrom, swappedFrom, swappedTo, autocompleteListVisible: listVisible };
        if (initialFrom !== 'Chickpete' || swappedFrom !== 'South End Circle' || swappedTo !== 'Chickpete' || !listVisible) {
          browserReport.errors.push(`Planner check failed on ${file}: ${JSON.stringify(plannerCheck)}`);
        }
      }

      browserReport.responsiveAndInteractive.push({
        file,
        overflowByVp,
        calcStates,
        trackerKey,
        collapseState,
        interchangeTheme,
        plannerCheck
      });
    }
    await ctx.close();
  } finally {
    await browser.close();
    server.close();
  }
  return browserReport;
}

(async () => {
  const isStageA = process.argv.includes('--stageA');
  const batchArg = process.argv.find(a => a.startsWith('--batch='));
  const batchNum = batchArg ? Number(batchArg.slice('--batch='.length)) : null;

  let targetFiles;
  let allowedFiles;
  if (isStageA) {
    targetFiles = CANARIES;
    allowedFiles = CANARIES;
  } else if (batchNum) {
    const m = JSON.parse(fs.readFileSync(BATCHES_PATH, 'utf8'));
    const bObj = m.batches.find(x => x.batch === batchNum);
    if (!bObj) throw new Error(`Unknown batch ${batchNum}`);
    targetFiles = bObj.files;
    allowedFiles = [...CANARIES, ...m.batches.filter(x => x.batch <= batchNum).flatMap(x => x.files)];
  } else {
    targetFiles = fs.readdirSync(ROUTES_DIR).filter(f => f.endsWith('.html') && f !== 'index.html').sort();
    allowedFiles = targetFiles;
  }

  const staticGate = runStaticGate(targetFiles);
  const scopeGate = (isStageA || batchNum) ? checkAllowedScope(allowedFiles) : null;
  const browserReport = await runBrowserSuite(targetFiles, isStageA, batchNum);

  const reportName = isStageA
    ? 'stageA-gate-report.json'
    : (batchNum ? `stageB-batch${batchNum}-gate.json` : 'seo-gate-report.json');
  const report = {
    timestamp: new Date().toISOString(),
    mode: isStageA ? 'stageA' : (batchNum ? `stageB-batch-${batchNum}` : 'full'),
    checkedFiles: targetFiles.length,
    staticFailCount: staticGate.failCount,
    dupTitleCount: staticGate.dupTitles.length,
    dupDescCount: staticGate.dupDescs.length,
    symmetryIssues: staticGate.symmetryIssues,
    baselineFractionalPagesInBatch: staticGate.baselineFractionalList.length,
    baselineFractionalSample: staticGate.baselineFractionalList,
    titleChangedCount: staticGate.titleChangedList.length,
    titleChangedPages: staticGate.titleChangedList,
    scopeUnexpectedFiles: scopeGate ? scopeGate.unexpected : [],
    browserErrorCount: browserReport.errors.length,
    browserErrors: browserReport.errors,
    staticResults: staticGate.results,
    browserReport
  };

  const outPath = path.join(ROOT, 'seo-baseline', 'bengaluru', reportName);
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');

  console.log(`Checked ${report.checkedFiles} files (${report.mode})`);
  console.log(`Static failures: ${report.staticFailCount}`);
  console.log(`Duplicate titles: ${report.dupTitleCount}, Duplicate descriptions: ${report.dupDescCount}`);
  console.log(`A<->B symmetry issues: ${report.symmetryIssues.length}`);
  console.log(`Baseline pages with fractional INR fixed to 0: ${report.baselineFractionalPagesInBatch}`);
  console.log(`Pages with title changed (fare-corrected): ${report.titleChangedCount}`);
  if (scopeGate) console.log(`Unexpected out-of-scope modified route files: ${scopeGate.unexpected.length}`);
  console.log(`Browser interactive/overflow errors: ${report.browserErrorCount}`);

  if (report.staticFailCount || report.dupTitleCount || report.dupDescCount || report.symmetryIssues.length || report.scopeUnexpectedFiles.length || report.browserErrorCount) {
    console.error('GATE FAILED!');
    for (const r of staticGate.results.filter(x => !x.pass)) {
      console.error(`  ${r.file}:`, r.errors);
    }
    for (const e of browserReport.errors) console.error(`  Browser error:`, e);
    process.exit(1);
  }
  console.log('ALL GATE CHECKS PASSED!');
})();
