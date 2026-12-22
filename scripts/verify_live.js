#!/usr/bin/env node
/**
 * Post-deploy live verifier for metroguideindia.com.
 * Checks every URL in live sitemap.xml for HTTP status, redirects, canonical,
 * robots meta tags, and X-Robots-Tag headers, plus key root files & audit folder checks.
 *
 * Usage: node scripts/verify_live.js [--concurrency 8] [--origin https://metroguideindia.com]
 * Zero external dependencies (Node 22+ stdlib only).
 */
'use strict';

const args = process.argv.slice(2);
function getArg(flag, def) {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
}

const ORIGIN = getArg('--origin', 'https://metroguideindia.com').replace(/\/+$/, '');
const CONCURRENCY = Math.max(1, Math.min(20, parseInt(getArg('--concurrency', '8'), 10) || 8));

const RE_ROBOTS = /<meta\b[^>]*name=["']?(robots|googlebot)["']?[^>]*>/gi;
const RE_CANON = /<link\b[^>]*rel=["']?canonical["']?[^>]*href=["']([^"']+)["']/i;
const RE_CANON_ALT = /<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']?canonical["']?/i;

async function fetchWithRetry(url, opts = {}, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const resp = await fetch(url, {
        ...opts,
        redirect: 'manual',
        headers: { 'User-Agent': 'MGI-Verify-Live/1.0', ...(opts.headers || {}) },
      });
      if (resp.status >= 500 && attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
      return resp;
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
}

async function checkSitemapUrl(url) {
  try {
    const resp = await fetchWithRetry(url);
    const status = resp.status;
    const xRobots = resp.headers.get('x-robots-tag') || '';
    const locHeader = resp.headers.get('location') || '';
    const body = status === 200 ? await resp.text() : '';
    const robotsTags = [...body.matchAll(RE_ROBOTS)].map((m) => m[0].replace(/\s+/g, ' ').trim());
    const hasNoindex = /noindex|\bnone\b/i.test(xRobots) || robotsTags.some((t) => /noindex|\bnone\b/i.test(t));
    const hasNofollow = /nofollow|\bnone\b/i.test(xRobots) || robotsTags.some((t) => /nofollow|\bnone\b/i.test(t));
    const cm = body.match(RE_CANON) || body.match(RE_CANON_ALT);
    const canonical = cm ? cm[1].trim() : '';
    const issues = [];
    if (status >= 300 && status < 400) issues.push(`redirect(${status}->${locHeader})`);
    else if (status !== 200) issues.push(`status(${status})`);
    if (hasNoindex) issues.push('noindex');
    if (hasNofollow) issues.push('nofollow');
    if (status === 200 && canonical !== url) issues.push(`canonical(${canonical || 'MISSING'})`);
    return { url, status, issues };
  } catch (err) {
    return { url, status: 'ERR', issues: [`error(${err.message})`] };
  }
}

async function run() {
  console.log(`=== verify_live.js against ${ORIGIN} (concurrency=${CONCURRENCY}) ===`);

  // 1. Check key root files
  const rootChecks = ['/CNAME', '/robots.txt', '/sitemap.xml', '/ads.txt'];
  let rootFailures = 0;
  for (const p of rootChecks) {
    const resp = await fetchWithRetry(ORIGIN + p);
    console.log(`  ROOT ${resp.status} ${p}`);
    if (resp.status !== 200) rootFailures++;
  }

  // 2. Check robots.txt doesn't block /assets/css/ or /assets/js/
  const robotsTxt = await (await fetchWithRetry(ORIGIN + '/robots.txt')).text();
  if (/^disallow:\s*\/assets\/(css|js)\//im.test(robotsTxt)) {
    console.error('  FAIL: live robots.txt still blocks /assets/css/ or /assets/js/');
    rootFailures++;
  }

  // 3. Warn if audit folders are still exposed live
  const auditSamples = [
    '/seo-baseline/baseline.json',
    '/ui-review/styleguide.html',
    '/templates/bengaluru-route-template.html',
    '/tests/test_bengaluru_routes.py',
    '/brand-source/logo-navy-bg.png.png',
  ];
  let auditExposed = 0;
  for (const p of auditSamples) {
    const resp = await fetchWithRetry(ORIGIN + p);
    if (resp.status === 200) {
      auditExposed++;
      console.warn(`  WARN: audit/internal file still live (HTTP 200): ${p}`);
    }
  }
  if (auditExposed > 0) {
    console.warn('  -> Switch GitHub Pages Source to "GitHub Actions" in repo Settings -> Pages.');
  }

  // 4. Fetch live sitemap.xml and verify every URL
  const smResp = await fetchWithRetry(ORIGIN + '/sitemap.xml');
  const smXml = await smResp.text();
  const urls = [...smXml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((m) => m[1].trim());
  console.log(`Checking ${urls.length} URLs from live sitemap.xml...`);

  const failures = [];
  let idx = 0;
  let done = 0;
  const t0 = Date.now();
  async function worker() {
    while (idx < urls.length) {
      const u = urls[idx++];
      const res = await checkSitemapUrl(u);
      if (res.issues.length > 0) failures.push(res);
      done++;
      if (done % 500 === 0 || done === urls.length) {
        console.log(`  ${done}/${urls.length} checked (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  console.log(`\n=== SUMMARY ===`);
  console.log(`Root failures: ${rootFailures}`);
  console.log(`Audit files exposed (WARN): ${auditExposed}`);
  console.log(`Sitemap URL failures: ${failures.length} / ${urls.length}`);
  for (const f of failures.slice(0, 40)) {
    console.error(`  FAIL: ${f.url} -> ${f.issues.join(', ')}`);
  }
  if (failures.length > 40) console.error(`  ...and ${failures.length - 40} more`);
  if (rootFailures > 0 || failures.length > 0) process.exit(1);
  console.log('PASS: All live sitemap URLs returned 200, indexable, no redirects, and exact self-canonical.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
