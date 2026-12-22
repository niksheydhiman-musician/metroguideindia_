# Hotfix Report — `metroguideindia.com` (`hotfix-indexing`)

- **Branch:** `hotfix-indexing` (branched from `origin/main` at `99115a85`)
- **Detailed evidence:** [`hotfix-report/diagnosis.md`](./diagnosis.md) & [`hotfix-report/affected_urls.csv`](./affected_urls.csv)

---

## Root Cause Summary

No URL *currently* listed in `sitemap.xml` (`2,960` URLs on `origin/main`, all verified live) returns `noindex`, `nofollow`, or an `X-Robots-Tag` header. Instead, the site suffers from **three compounding indexing/crawling/publishing faults** plus canonical mismatches: (1) on Dec 17 2026, commit `dcb9f3dd` (merged in `aa307ebf`, `"SEO overhaul Phases 1-5: redirects, calculator, mobile UX & schema"`) replaced **22 previously indexed `/stations/*.html` pages**, **4 `/routes/*.html` pages**, and **1 duplicate blog post** with `<meta name="robots" content="noindex,follow"/>` + `<meta http-equiv="refresh">` stubs and added `<meta name="robots" content="noindex,follow"/>` to `/route.html` while removing 29 URLs from `sitemap.xml` — triggering Google Search Console's Dec 21 `"Excluded by 'noindex' tag"` notice against previously crawled sitemap URLs; (2) `robots.txt` (since `6d960f97`, Oct 10 2026) contained `Disallow: /assets/js/` and `Disallow: /assets/css/`, blocking **8 critical CSS/JS files** across **2,924+ HTML pages**; and (3) GitHub Pages is configured in **`build_type: "legacy"`** mode (`source: main /`), bypassing `.github/workflows/deploy-pages.yml`'s clean `_site` artifact and publishing internal/audit folders live — including `/seo-baseline/html/` (**462 duplicate HTML files** with `index, follow`). *(Note: because we cannot read your GSC account, we cannot verify how much of the 97% Dec 17–19 impression drop came from the 22 legacy `/stations/*.html` stubs vs the simultaneous 2,957-file title/content/schema rewrite in `dcb9f3dd` vs Google/manual actions.)*

- **Exact tag / setting causing visibility & crawl issues:**
  - `Disallow: /assets/js/` and `Disallow: /assets/css/` in `robots.txt` (introduced in `6d960f97`, Oct 10 2026)
  - `<meta name="robots" content="noindex,follow"/>` on 28 pages (introduced in `dcb9f3dd`, merged `aa307ebf`, Dec 17 2026)
  - GitHub Pages setting `build_type: "legacy"`, `source: {"branch": "main", "path": "/"}` (repo setting — requires 1-click switch to **GitHub Actions**)

---

## Before / After Verification Table

| Check | Before (`origin/main` / live) | After (`hotfix-indexing` `_site`) |
|---|---|---|
| `robots.txt` blocking CSS/JS | **8 files blocked** (`2,924+` page refs; `2–5` blocked per sample page) | **0 files blocked** (`0` blocked across all 25 sample pages) |
| Live `sitemap.xml` URLs with `noindex`/`nofollow`/`X-Robots-Tag` | `0 / 2,960` *(28 `noindex,follow` exist outside current sitemap)* | `0 / 2,957` |
| `sitemap.xml` total / unique / decoded-unique URLs | `2,960` / `2,960` / `2,959` (**1 raw UTF-8 en-dash duplicate**) | `2,957` / `2,957` / `2,957` (`0` duplicates) |
| `sitemap.xml` canonical mismatches (`canonical !== <loc>`) | **9** (6 `/index.html` hubs, 2 duplicate blog posts, 1 en-dash dup) | **0** |
| `sitemap.xml` `lastmod` values changed | — | **0** (all preserved) |
| `CNAME`, `.nojekyll`, `robots.txt`, `sitemap.xml`, `ads.txt` in `_site` | Present (`ads.txt` not asserted in workflow) | Present **and asserted** in `deploy-pages.yml` + `predeploy_check.js` |
| Pre-deploy permanent guard in `deploy-pages.yml` | None | `node scripts/predeploy_check.js _site` (**PASS**, 0 errors; `--strict-links` exits `1`) |
| Post-deploy live verifier script | None | `scripts/verify_live.js` (syntax checked, ready to run post-deploy) |
| Playwright 25-page check (404s / console errors / GA4 / AdSense) | `0` / `0` / `1` each / `1` each (`2–5` robots-blocked) | `0` / `0` / `1` each / `1` each (`0` robots-blocked) |
| Bengaluru planner fare vs static route page (10 samples) | `10 / 10` exact match *(incl. `pattanduru-agrahara` = ₹90)* | Unchanged (no planner/fare code touched) |

---

## Changed Files by Folder

- **Root:**
  - `robots.txt` — removed `Disallow: /assets/js/` and `Disallow: /assets/css/` (both folders verified public CSS/JS only; kept `Allow: /` and `Sitemap:`).
  - `sitemap.xml` — removed 3 non-canonical/duplicate `<url>` entries (`delhi-metro-phase-v-b-...-2026.html`, `the-ultimate-anand-vihar-...-2026.html`, raw UTF-8 en-dash duplicate of `namma-metro-purple-line-vs-green-line-...`). No `lastmod` values changed.
- **`bengaluru-metro/`:**
  - `bengaluru-metro/index.html` — `canonical` & `og:url` updated from `/bengaluru-metro/index.html` to `/bengaluru-metro/`.
  - `bengaluru-metro/stations/index.html` — `canonical` updated from `/bengaluru-metro/stations/index.html` to `/bengaluru-metro/stations/`.
- **`delhi-metro/`:**
  - `delhi-metro/index.html` — `canonical` & `og:url` updated from `/delhi-metro/index.html` to `/delhi-metro/`.
  - `delhi-metro/stations/index.html` — `canonical` updated from `/delhi-metro/stations/index.html` to `/delhi-metro/stations/`.
- **`namo-bharat/`:**
  - `namo-bharat/index.html` — `canonical` & `og:url` updated from `/namo-bharat/index.html` to `/namo-bharat/`.
  - `namo-bharat/stations/index.html` — `canonical` updated from `/namo-bharat/stations/index.html` to `/namo-bharat/stations/`.
- **`.github/workflows/`:**
  - `.github/workflows/deploy-pages.yml` — added `--exclude='/scripts/'`, `--exclude='/hotfix-report/'`, `test -f _site/ads.txt`, `test ! -e _site/scripts`, `test ! -e _site/hotfix-report`, and `node scripts/predeploy_check.js _site`.
- **`scripts/` (new):**
  - `scripts/predeploy_check.js` — permanent pre-deploy guard (zero deps, Node 22+).
  - `scripts/verify_live.js` — post-deploy live sitemap verifier (zero deps, Node 22+).
- **`hotfix-report/` (new):**
  - `hotfix-report/diagnosis.md`, `hotfix-report/affected_urls.csv`, `hotfix-report/hotfix-report.md`.

---

## Remaining Risks & Decisions Waiting for Your Approval

Per scope rules, **none of the items below were changed** and are waiting for your decision:

1. **CRITICAL — Switch GitHub Pages Source to `GitHub Actions` (manual 1-click setting):**
   - Go to **Repo Settings → Pages → Build and deployment → Source → GitHub Actions**.
   - Until switched, GitHub Pages keeps publishing raw `main /` (including 462 duplicate HTML files in `/seo-baseline/html/`, templates, tests, and internal JSON) and ignores the `_site` artifact and `predeploy_check.js`.
   - Also consider adding `--exclude='/scripts/'`, `--exclude='/hotfix-report/'`, `test -f _site/ads.txt`, and `node scripts/predeploy_check.js _site` to `.github/workflows/update-blog-index.yml`.
2. **27 `noindex,follow` meta-refresh redirect stubs** (`22 stations/*.html`, `4 routes/*.html`, `1 blog/...-2026-1.html`):
   - Left untouched because changing redirect behavior requires your decision. Note that combining `<meta name="robots" content="noindex,follow"/>` with `<meta http-equiv="refresh" content="0;...">` can prevent full link-equity transfer and triggers GSC `"Excluded by 'noindex' tag"` warnings for previously indexed URLs. Recommend either (a) real HTTP 301 redirects (e.g., via Cloudflare using `cloudflare-bulk-redirects.csv`), or (b) removing `noindex,follow` from those 27 redirect stubs while keeping `<link rel="canonical">` + `<meta http-equiv="refresh">`.
   - `route.html` (`noindex,follow`, planner shell) and `admin/index.html` (`noindex`, private admin) are intentionally not in `sitemap.xml` and should stay `noindex`.
3. **6 pre-existing broken internal link targets** (allowlisted with warnings in `scripts/predeploy_check.js` so this urgent hotfix can deploy cleanly; `--strict-links` fails on them):
   - `/bengaluru-metro/routes/` (`682` refs, live **404** — needs either a hub page `bengaluru-metro/routes/index.html` or breadcrumb link update in `bengaluru-metro/routes/*.html` + `generate_bengaluru_routes.js:842,950`).
   - `/bengaluru-metro/mg-road-metro-station.html` (`24` refs), `/bengaluru-metro/whitefield-kadugodi-metro-station.html` (`10` refs), `/bengaluru-metro/itpl-metro-station.html` (`1` ref) in `blog/whitefield-kadugodi-to-mg-road-metro-guide-2026.html`.
   - `/blog/taj-mahal-by-agra-metro.html` (`1` ref) in `blog/agra-metro-stations-list-2026-both-corridors-interchange-and-nearby-places.html`.
   - `/namo-bharat-rrts-guide/` (`1` ref) in `blog/sarai-kale-khan-to-meerut-by-namo-bharat-route-distance-fare-and-timings.html`.
4. **`cloudflare-bulk-redirects.csv`** is currently copied into `_site` (exclude it in `deploy-pages.yml` if you don't want it public).
5. **Confirm 2,957-file rewrite in `dcb9f3dd`:** Because `dcb9f3dd` updated titles, meta descriptions, and content site-wide on Dec 17, monitor GSC for normal re-evaluation volatility alongside the `robots.txt` / redirect recovery.

---

## What to Do in Google Search Console (After Merging & Switching Pages Source)

1. Run `node scripts/verify_live.js` to confirm live `robots.txt` is clean, audit folders return `404`, and all `2,957` sitemap URLs return `200` with exact self-canonicals.
2. In GSC **Settings → robots.txt**: request a refresh and verify `https://metroguideindia.com/assets/css/main.css` and `/assets/js/scripts.js` are **Allowed**.
3. In GSC **Sitemaps**: re-submit `https://metroguideindia.com/sitemap.xml` (now `2,957` URLs, 0 canonical mismatches).
4. In GSC **Indexing → Pages → Excluded by 'noindex' tag**: inspect the exact example URLs flagged on Dec 21 and click **Validate Fix** once your redirect decision is applied.
5. In GSC **URL Inspection**: test-and-request-indexing for the homepage (`/`), the 3 city hubs (`/delhi-metro/`, `/namo-bharat/`, `/bengaluru-metro/`), and top-traffic station pages (e.g. `/delhi-metro/stations/rajiv-chowk.html`, `/bengaluru-metro/stations/nadaprabhu-kempegowda-station-majestic.html`).
6. In GSC **Performance → Search results**: compare **Pages** for Dec 14–16 vs Dec 18–20 to confirm whether the 97% impression drop was concentrated in the 22 moved `/stations/*.html` URLs or site-wide, and check **Manual actions** / **Security issues**.
