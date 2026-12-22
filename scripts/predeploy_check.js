#!/usr/bin/env node
/**
 * Permanent pre-deploy SEO, crawling & publishing guard for metroguideindia.com.
 * Usage: node scripts/predeploy_check.js [_site] [--strict-links]
 * Zero external dependencies (Node 22+ stdlib only).
 */
'use strict';

const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const strictLinks = args.includes('--strict-links');
const siteDir = path.resolve(args.find((a) => !a.startsWith('--')) || '_site');
const SITE_ORIGIN = 'https://metroguideindia.com';

const REQUIRED_FILES = ['CNAME', '.nojekyll', 'robots.txt', 'sitemap.xml', 'ads.txt'];
const EXCLUDED_DIRS = [
  '/seo-baseline/',
  '/ui-review/',
  '/templates/',
  '/tests/',
  '/docs/',
  '/brand-source/',
  '/admin/',
];

// Pre-existing broken internal links found on origin/main (2026-12-22) pending user decision.
// Any NEW broken internal link fails immediately. Run with --strict-links to fail on these too.
const KNOWN_BROKEN_LINK_ALLOWLIST = new Set([
  '/bengaluru-metro/routes/',
  '/bengaluru-metro/mg-road-metro-station.html',
  '/bengaluru-metro/whitefield-kadugodi-metro-station.html',
  '/bengaluru-metro/itpl-metro-station.html',
  '/blog/taj-mahal-by-agra-metro.html',
  '/namo-bharat-rrts-guide/',
]);

const errors = [];
const warnings = [];

function fail(msg) {
  errors.push(msg);
}

function warn(msg) {
  warnings.push(msg);
}

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtml(full, out);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

function urlToLocalPath(u) {
  const parsed = new URL(u);
  const p = decodeURIComponent(parsed.pathname);
  if (p === '/') return path.join(siteDir, 'index.html');
  if (p.endsWith('/')) return path.join(siteDir, p.slice(1), 'index.html');
  return path.join(siteDir, p.slice(1));
}

function localPathExists(pathname) {
  const clean = decodeURIComponent(pathname.split('#')[0].split('?')[0]);
  if (!clean) return true;
  const full = path.join(siteDir, clean.replace(/^\/+/, ''));
  if (fs.existsSync(full) && fs.statSync(full).isFile()) return true;
  if (fs.existsSync(full) && fs.statSync(full).isDirectory() && fs.existsSync(path.join(full, 'index.html'))) {
    return true;
  }
  if (fs.existsSync(full + '.html') && fs.statSync(full + '.html').isFile()) return true;
  return false;
}

if (!fs.existsSync(siteDir) || !fs.statSync(siteDir).isDirectory()) {
  console.error(`ERROR: build directory not found: ${siteDir}`);
  process.exit(1);
}

// 1. Required root files
for (const file of REQUIRED_FILES) {
  const full = path.join(siteDir, file);
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
    fail(`Missing required root file in build: ${file}`);
  }
}

// 2. Ensure excluded internal folders are NOT present in _site
for (const excl of EXCLUDED_DIRS) {
  if (excl === '/admin/') continue; // admin has noindex and is intentionally excluded from sitemap only
  const dirName = excl.replace(/^\/|\/$/g, '');
  if (fs.existsSync(path.join(siteDir, dirName))) {
    fail(`Excluded internal directory present in build: ${excl}`);
  }
}

// 3. Parse robots.txt Disallow directives & confirm Sitemap line
const robotsPath = path.join(siteDir, 'robots.txt');
const disallowRules = [];
if (fs.existsSync(robotsPath)) {
  const robotsTxt = fs.readFileSync(robotsPath, 'utf8');
  let hasSitemap = false;
  for (const rawLine of robotsTxt.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (/^sitemap:\s*https:\/\/metroguideindia\.com\/sitemap\.xml$/i.test(line)) {
      hasSitemap = true;
    }
    const m = line.match(/^disallow:\s*(.+)$/i);
    if (m && m[1].trim()) {
      disallowRules.push(m[1].trim());
    }
  }
  if (!hasSitemap) {
    fail('robots.txt is missing "Sitemap: https://metroguideindia.com/sitemap.xml"');
  }
}

// 4. Parse sitemap.xml
const sitemapPath = path.join(siteDir, 'sitemap.xml');
const sitemapUrls = [];
const sitemapSet = new Set();
const decodedSet = new Set();
if (fs.existsSync(sitemapPath)) {
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const locRe = /<loc>\s*([^<]+?)\s*<\/loc>/gi;
  let m;
  while ((m = locRe.exec(xml)) !== null) {
    const loc = m[1].trim();
    sitemapUrls.push(loc);
    if (!loc.startsWith(SITE_ORIGIN + '/')) {
      fail(`Sitemap URL has non-https or wrong host: ${loc}`);
    }
    for (const excl of EXCLUDED_DIRS) {
      if (loc.includes(excl)) {
        fail(`Sitemap lists excluded/internal folder URL: ${loc}`);
      }
    }
    if (sitemapSet.has(loc)) {
      fail(`Duplicate URL in sitemap.xml: ${loc}`);
    }
    sitemapSet.add(loc);
    const decoded = decodeURIComponent(loc);
    if (decodedSet.has(decoded)) {
      fail(`URL-decoded duplicate in sitemap.xml: ${loc}`);
    }
    decodedSet.add(decoded);
  }
  if (sitemapUrls.length === 0) {
    fail('sitemap.xml contains 0 <loc> entries');
  }
}

// 5. Verify every sitemap URL exists, is indexable, followable, and has exact self-canonical
const RE_ROBOTS = /<meta\b[^>]*name=["']?(robots|googlebot)["']?[^>]*>/gi;
const RE_CANON_TAG = /<link\b[^>]*rel=["']?canonical["']?[^>]*>/gi;
const RE_HREF_ATTR = /href=["']([^"']+)["']/i;
const RE_REF = /<(?:a|link|script|img|source)\b[^>]*?(?:href|src)=["']([^"']+)["']/gi;

for (const u of sitemapUrls) {
  const local = urlToLocalPath(u);
  if (!fs.existsSync(local) || !fs.statSync(local).isFile()) {
    fail(`Sitemap URL missing file in build: ${u} -> ${path.relative(siteDir, local)}`);
    continue;
  }
  const html = fs.readFileSync(local, 'utf8');
  const robotsMatches = [...html.matchAll(RE_ROBOTS)].map((x) => x[0]);
  for (const tag of robotsMatches) {
    if (/\bnoindex\b|\bnone\b/i.test(tag)) {
      fail(`Sitemap page has noindex/none robots meta: ${u} -> ${tag}`);
    }
    if (/\bnofollow\b|\bnone\b/i.test(tag)) {
      fail(`Sitemap page has nofollow/none robots meta: ${u} -> ${tag}`);
    }
  }
  const canonTags = [...html.matchAll(RE_CANON_TAG)].map((x) => x[0]);
  if (canonTags.length === 0) {
    fail(`Sitemap page missing canonical tag: ${u}`);
  } else if (canonTags.length > 1) {
    fail(`Sitemap page has ${canonTags.length} canonical tags: ${u}`);
  } else {
    const hm = canonTags[0].match(RE_HREF_ATTR);
    const canonHref = hm ? hm[1].trim() : '';
    if (canonHref !== u) {
      fail(`Canonical mismatch: ${u} has canonical="${canonHref}"`);
    }
  }
}

// 6. Scan all HTML files in build for robots-blocked CSS/JS and broken internal links
const htmlFiles = walkHtml(siteDir);
const blockedAssets = new Set();
const newBrokenLinks = new Map();
const knownBrokenHits = new Map();

for (const full of htmlFiles) {
  const rel = path.relative(siteDir, full).replace(/\\/g, '/');
  const baseUrl = rel === 'index.html'
    ? SITE_ORIGIN + '/'
    : rel.endsWith('/index.html')
      ? SITE_ORIGIN + '/' + rel.slice(0, -10)
      : SITE_ORIGIN + '/' + rel;
  const html = fs.readFileSync(full, 'utf8');

  RE_REF.lastIndex = 0;
  let m;
  while ((m = RE_REF.exec(html)) !== null) {
    const ref = m[1].trim();
    if (!ref || /^(#|mailto:|tel:|javascript:|data:|blob:)/i.test(ref)) continue;
    if (ref.includes('${') || ref.includes('{{') || ref.startsWith('//')) continue;

    let targetPath = '';
    try {
      const resolved = new URL(ref, baseUrl);
      if (resolved.hostname !== 'metroguideindia.com' && resolved.hostname !== 'www.metroguideindia.com') {
        continue;
      }
      targetPath = resolved.pathname;
    } catch {
      continue;
    }

    // Check robots.txt blocking CSS/JS assets
    if (/\.(css|js)(\?|$)/i.test(targetPath)) {
      for (const rule of disallowRules) {
        if (rule && targetPath.startsWith(rule)) {
          blockedAssets.add(`${targetPath} (blocked by Disallow: ${rule})`);
        }
      }
    }

    // Check internal link resolution
    if (!localPathExists(targetPath)) {
      if (!strictLinks && KNOWN_BROKEN_LINK_ALLOWLIST.has(targetPath)) {
        knownBrokenHits.set(targetPath, (knownBrokenHits.get(targetPath) || 0) + 1);
      } else {
        if (!newBrokenLinks.has(targetPath)) newBrokenLinks.set(targetPath, []);
        const list = newBrokenLinks.get(targetPath);
        if (list.length < 3) list.push(rel);
      }
    }
  }
}

for (const b of blockedAssets) {
  fail(`robots.txt blocks CSS/JS asset used by pages: ${b}`);
}
for (const [target, sources] of newBrokenLinks.entries()) {
  fail(`Broken internal link: ${target} (e.g. ${sources.join(', ')})`);
}
for (const [target, count] of knownBrokenHits.entries()) {
  warn(`Allowlisted pre-existing broken link: ${target} (${count} refs)`);
}

console.log(`=== predeploy_check.js (${siteDir}) ===`);
console.log(`HTML files scanned: ${htmlFiles.length}`);
console.log(`Sitemap URLs checked: ${sitemapUrls.length}`);
console.log(`Warnings: ${warnings.length}`);
for (const w of warnings) console.warn(`  WARN: ${w}`);
console.log(`Errors: ${errors.length}`);
if (errors.length > 0) {
  for (const e of errors.slice(0, 50)) console.error(`  FAIL: ${e}`);
  if (errors.length > 50) console.error(`  ...and ${errors.length - 50} more errors`);
  process.exit(1);
}
console.log('PASS: All pre-deploy indexing/publishing checks passed.');
