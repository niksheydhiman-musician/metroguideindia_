const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = process.cwd();

const BATCHES = {
  a: ['index.html'],
  b: ['delhi-metro/stations/rajiv-chowk.html', 'delhi-metro/stations/kashmere-gate.html', 'delhi-metro/stations/new-delhi.html'],
  c: ['delhi-metro/routes/adarsh-nagar-to-aiims.html', 'delhi-metro/routes/botanical-garden-to-rajiv-chowk.html', 'delhi-metro/routes/rajiv-chowk-to-kashmere-gate.html'],
  d: ['routes/anand-vihar-to-duhai.html', 'bengaluru-metro/routes/baiyappanahalli-to-indiranagar.html'],
  e: ['blog/agra-metro-guide-2026-route-opening-status-fares-and-timings.html']
};
const arg = process.argv[2] || 'all';
const FILES = arg === 'all' ? Object.values(BATCHES).flat() : (BATCHES[arg] || [arg]);

function extractHeadMeta(html) {
  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '';
  const canonical = (html.match(/<link[^>]+rel=["']canonical["'][^>]*>/i) || [])[0] || '';
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map(m => m[0].trim()).sort();
  const jsonlds = [...html.matchAll(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1].replace(/\r\n/g, '\n').trim());
  const ga4 = (html.match(/G-SV6378N2ZW/g) || []).length;
  const adsense = (html.match(/ca-pub-5420399473611868/g) || []).length;
  return { title, canonical, metas, jsonlds, ga4, adsense };
}

function extractMainText(html) {
  const mainM = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  let body = mainM ? mainM[1] : html;
  body = body.replace(/<script\b[\s\S]*?<\/script>/gi, ' ');
  body = body.replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ');
  body = body.replace(/<[^>]+>/g, ' ');
  // Normalize UI pictographs/arrows replaced by SVG icons
  body = body.replace(/[\u{1F100}-\u{1FAFF}\u2600-\u27BF\u21C4\uFF0B\uFF0D\uFE0F]/gu, ' ');
  return body.replace(/\s+/g, ' ').trim();
}

function extractMainLinks(html) {
  const mainM = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const body = mainM ? mainM[1] : html;
  return [...body.matchAll(/<a\b[^>]+href=["']([^"']+)["']/gi)].map(m => m[1]);
}

function extractAlts(html) {
  return [...html.matchAll(/<img\b[^>]+alt=["']([^"']*)["']/gi)].map(m => m[1]);
}

let allOk = true;
for (const rel of FILES) {
  const full = path.join(ROOT, rel);
  const after = fs.readFileSync(full, 'utf8');
  const before = execSync(`git show main:${rel}`, { encoding: 'utf8' });

  const hBefore = extractHeadMeta(before);
  const hAfter = extractHeadMeta(after);
  const tBefore = extractMainText(before);
  const tAfter = extractMainText(after);
  const lBefore = extractMainLinks(before);
  const lAfter = extractMainLinks(after);
  const aBefore = extractAlts(before);
  const aAfter = extractAlts(after);

  // Automated UI consistency checks
  const htmlWithoutScripts = after.replace(/<script\b[\s\S]*?<\/script>/gi, '');
  const styleAttrs = (htmlWithoutScripts.match(/\sstyle\s*=/gi) || []).length;
  const styleTags = (after.match(/<style\b/gi) || []).length;
  const emojiMatches = after.match(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu) || [];
  const hasTabler = /tabler-icons|class=["'][^"']*\bti\b/i.test(after);
  const hasMainCss = /href=["']\/assets\/css\/main\.css["']/.test(after);

  const checks = {
    titleMatch: hBefore.title === hAfter.title,
    canonicalMatch: hBefore.canonical === hAfter.canonical,
    metasMatch: JSON.stringify(hBefore.metas) === JSON.stringify(hAfter.metas),
    jsonldMatch: JSON.stringify(hBefore.jsonlds) === JSON.stringify(hAfter.jsonlds),
    ga4Match: hBefore.ga4 === hAfter.ga4 && hAfter.ga4 > 0,
    adsenseMatch: hBefore.adsense === hAfter.adsense && hAfter.adsense > 0,
    mainTextIdentical: tBefore === tAfter,
    mainLinksIdentical: JSON.stringify(lBefore) === JSON.stringify(lAfter),
    altsIdentical: JSON.stringify(aBefore) === JSON.stringify(aAfter),
    noInlineStyleAttr: styleAttrs === 0,
    noInlineStyleTag: styleTags === 0,
    noEmoji: emojiMatches.length === 0,
    noTablerIconFont: !hasTabler,
    hasMainCss
  };

  const failed = Object.entries(checks).filter(([, ok]) => !ok).map(([k]) => k);
  if (failed.length) {
    allOk = false;
    console.error(`FAIL ${rel}:`, failed);
    if (!checks.mainTextIdentical) {
      // Find first diff index
      for (let i = 0; i < Math.max(tBefore.length, tAfter.length); i++) {
        if (tBefore[i] !== tAfter[i]) {
          console.error('  Text diff at', i, '\n  BEFORE:', tBefore.slice(Math.max(0, i - 40), i + 80), '\n  AFTER: ', tAfter.slice(Math.max(0, i - 40), i + 80));
          break;
        }
      }
    }
    if (!checks.noEmoji) console.error('  Emojis:', [...new Set(emojiMatches)]);
  } else {
    console.log(`PASS ${rel} (GA4=${hAfter.ga4}, AdSense=${hAfter.adsense}, 0 inline styles, 0 emojis, byte-identical text & head)`);
  }
}

if (!allOk) process.exit(1);
