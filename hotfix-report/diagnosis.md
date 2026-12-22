# Diagnosis Report — metroguideindia.com Indexing & Publishing Health Check

- **Audit date:** 2026-12-22 (UTC) / 2026-12-21 (PST)
- **Baseline branch:** `origin/main` (`99115a85`)
- **Hotfix branch:** `hotfix-indexing`
- **Affected URLs CSV:** [`hotfix-report/affected_urls.csv`](./affected_urls.csv) (57 rows)

---

## Executive Summary of Confirmed Root Causes

We found **four confirmed indexing/crawling/publishing faults** (plus broken internal links and a canonical-mismatch set) with hard evidence. **Crucially, zero (0) of the 2,960 URLs currently listed in `sitemap.xml` carry `noindex`, `nofollow`, or `X-Robots-Tag`.**

1. **CRITICAL — `robots.txt` blocks all CSS and JS under `/assets/css/` and `/assets/js/`** (live & repo since `6d960f97`, Oct 10 2026):
   - Blocks **8 critical CSS/JS files** loaded across **2,924+ HTML pages**, preventing Googlebot from rendering styles, interactive scripts, station planners, and route trackers properly.
2. **CRITICAL — GitHub Pages is configured as `build_type: "legacy"` (serving raw `main` branch root `/`)** instead of **GitHub Actions** (`_site`):
   - `gh api repos/niksheydhiman-musician/metroguideindia_/pages` confirms `"build_type":"legacy","source":{"branch":"main","path":"/"}`.
   - Every push triggers **both** `pages-build-deployment` (dynamic, publishing raw `/`) and `Deploy to GitHub Pages` (uploading `_site`, which is bypassed).
   - As a result, **internal/audit folders are live with HTTP 200**, including `/seo-baseline/html/` (**462 duplicate HTML files** with `<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large"/>`), `/templates/*.html`, `/ui-review/styleguide.html`, `/tests/test_bengaluru_routes.py`, `/brand-source/logo-navy-bg.png.png`, and `/data/namma-metro-kb.json`.
3. **HIGH — 28 pages received `<meta name="robots" content="noindex,follow"/>` in commit `dcb9f3dd` (merged `aa307ebf`, Dec 17 2026 22:18 IST / 16:55 UTC)**:
   - Converted **22 legacy `/stations/*.html` pages** (previously full indexable station pages in `sitemap.xml`), **4 legacy `/routes/*.html` pages**, and **1 duplicate blog post** (`blog/anand-vihar-to-meerut-metro-route-fare-timings-and-complete-guide-2026-1.html`) into `<meta name="robots" content="noindex,follow"/>` + `<meta http-equiv="refresh" content="0;url=..."/>` redirect stubs.
   - Added `<meta name="robots" content="noindex,follow"/>` to **`/route.html`** (dynamic JS route planner shell).
   - Removed **29 URLs** from `sitemap.xml` (those 22 `/stations/*`, 4 `/routes/*`, `/route.html`, `/blog/connectivity-guide/`, `/blog/fare-guide/`).
   - Note: `admin/index.html` already carried `<meta name="robots" content="noindex" />` since `6d960f97` (Oct 10 2026).
   - All 28 `noindex,follow` pages were introduced on **Dec 17** — matching Google Search Console's Dec 21 notice ("Excluded by 'noindex' tag") against pages Google previously knew from the cached pre-Dec 17 sitemap.
4. **MEDIUM — 9 canonical mismatches on live `sitemap.xml` URLs**:
   - 6 directory hub pages (`delhi-metro/`, `delhi-metro/stations/`, `bengaluru-metro/`, `bengaluru-metro/stations/`, `namo-bharat/`, `namo-bharat/stations/`) canonicalise to `.../index.html` instead of trailing-slash `.../` (and 3 city hubs also have `og:url` ending in `index.html`).
   - 2 duplicate blog posts listed in `sitemap.xml` canonicalise to different existing blog posts.
   - 1 blog URL in `sitemap.xml` uses raw UTF-8 en-dash `–` while its canonical uses `%E2%80%93`.
5. **MEDIUM — Broken internal links (6 unique 404 targets)**:
   - `/bengaluru-metro/routes/` returns **HTTP 404** live and is referenced **682+ times** (Bengaluru route page breadcrumbs + `generate_bengaluru_routes.js` lines 842 and 950).
   - 5 other broken links inside 3 blog posts.

> **Important honesty note on the 97% impression drop (Dec 17–19):** We do not have access to the user's Google Search Console account (exact affected URLs, query/page breakdown, Manual Actions, or Security Issues). No page *currently* in `sitemap.xml` returns `noindex`, `nofollow`, or `X-Robots-Tag`. The Dec 17 merge (`aa307ebf` / `dcb9f3dd`) simultaneously: (a) turned 22 legacy `/stations/*.html` + 4 `/routes/*.html` + 1 blog post into `noindex,follow` meta-refresh stubs and removed them + `/route.html` + 2 blog guide redirects from `sitemap.xml`, and (b) modified **2,957 files** (including titles, meta descriptions, content, and schema across route/station pages). Please check GSC Performance → Pages (Dec 14–16 vs Dec 18–20) to verify whether the lost impressions belonged mainly to the 22 legacy `/stations/*.html` URLs or site-wide.

---

## 1. Timeline (Merges, Deploys & Workflow History)

### Merges to `main` (`git log --merges --first-parent main`)
| Commit | Date (IST) | Summary |
|---|---|---|
| `aa307ebf` | 2026-12-17 22:18:42 +0530 | `Merge branch 'brand-rollout'` (contains `dcb9f3dd`: SEO overhaul Phases 1-5) |
| `a4b8e77c` | 2026-12-13 21:25:11 +0530 | `Merge pull request #180 from niksheydhiman-musician/brand-rollout` |
| `46049e0f` | 2026-12-13 14:31:53 +0530 | `Merge pull request #179 from niksheydhiman-musician/bengaluru-routes` |
| `d05a8e85` | 2026-12-12 22:40:59 +0530 | `Merge pull request #178 from niksheydhiman-musician/rrts-stations-merge-test` |
| `75692705` | 2026-12-12 13:24:04 +0530 | `Merge pull request #176 from niksheydhiman-musician/rrts-pages` |
| `f5f10b66` | 2026-12-12 13:03:08 +0530 | `Merge pull request #175 from niksheydhiman-musician/rrts-pages` |
| `c33d50fa` | 2026-12-12 12:33:53 +0530 | `Merge remote-tracking branch 'origin/main'` |
| `ca17dbef` | 2026-12-12 12:30:55 +0530 | `Merge branch 'station-pages' into main` |

### GitHub Pages Deploy Runs (Dec 10 – Dec 22, 2026)
*(Source: `gh run list -R niksheydhiman-musician/metroguideindia_ --limit 50`)*

| Created (UTC) | Workflow | Event | Conclusion | SHA | Run ID | Title |
|---|---|---|---|---|---|---|
| 2026-12-19T11:43:09Z | `pages-build-deployment` | dynamic | success | `99115a85` | 50483151872 | pages build and deployment |
| 2026-12-19T11:42:49Z | `Update Blog Index` | push | success | `841790f8` | 50483122990 | Create Blog Post “how-to-book-namo-bharat-tickets-online-...” |
| 2026-12-19T11:42:48Z | `pages-build-deployment` | dynamic | cancelled | `841790f8` | 50483122056 | pages build and deployment |
| 2026-12-17T16:55:01Z | `Update Blog Index` | push | cancelled | `aa307ebf` | 50106973988 | Merge branch 'brand-rollout' |
| 2026-12-17T16:55:01Z | `Deploy to GitHub Pages` | push | success | `aa307ebf` | 50106973983 | Merge branch 'brand-rollout' |
| 2026-12-17T16:55:00Z | `pages-build-deployment` | dynamic | success | `aa307ebf` | 50106969902 | pages build and deployment |
| 2026-12-13T15:55:14Z | `Deploy to GitHub Pages` | push | success | `a4b8e77c` | 49130703581 | Merge PR #180 brand-rollout |
| 2026-12-13T15:55:13Z | `pages-build-deployment` | dynamic | success | `a4b8e77c` | 49130702189 | pages build and deployment |
| 2026-12-13T09:01:56Z | `Deploy to GitHub Pages` | push | success | `46049e0f` | 49090319626 | Merge PR #179 bengaluru-routes |
| 2026-12-13T09:01:55Z | `pages-build-deployment` | dynamic | success | `46049e0f` | 49090318587 | pages build and deployment |
| 2026-12-12T17:11:02Z | `Deploy to GitHub Pages` | push | success | `d05a8e85` | 49002129533 | Merge PR #178 rrts-stations-merge-test |
| 2026-12-12T17:11:01Z | `pages-build-deployment` | dynamic | success | `d05a8e85` | 49002128380 | pages build and deployment |
| 2026-12-12T07:54:07Z | `Deploy to GitHub Pages` | push | success | `75692705` | 48949388262 | Merge PR #176 rrts-pages |
| 2026-12-12T07:54:06Z | `pages-build-deployment` | dynamic | success | `75692705` | 48949387065 | pages build and deployment |
| 2026-12-12T07:33:11Z | `Deploy to GitHub Pages` | push | success | `f5f10b66` | 48947541579 | Merge PR #175 rrts-pages |
| 2026-12-12T07:33:10Z | `pages-build-deployment` | dynamic | success | `f5f10b66` | 48947540670 | pages build and deployment |
| 2026-12-12T07:04:31Z | `Deploy to GitHub Pages` | push | success | `c33d50fa` | 48944975111 | Merge remote-tracking branch 'origin/main' |
| 2026-12-12T07:04:30Z | `pages-build-deployment` | dynamic | success | `c33d50fa` | 48944973566 | pages build and deployment |
| 2026-12-12T06:19:04Z | `Deploy to GitHub Pages` | push | success | `2f8b65df` | 48940881877 | Merge PR #174 station-pages |
| 2026-12-12T06:19:04Z | `pages-build-deployment` | dynamic | success | `2f8b65df` | 48940881708 | pages build and deployment |
| 2026-12-11T20:09:18Z | `Deploy to GitHub Pages` | push | success | `ba5d8ae8` | 48865777141 | Merge PR #173 ui-fixes |
| 2026-12-11T20:09:16Z | `pages-build-deployment` | dynamic | success | `ba5d8ae8` | 48865773263 | pages build and deployment |
| 2026-12-11T18:22:47Z | `Deploy to GitHub Pages` | push | success | `7c8a3efe` | 48846611921 | Merge PR #172 ui-fixes |
| 2026-12-11T18:22:47Z | `pages-build-deployment` | dynamic | success | `7c8a3efe` | 48846610792 | pages build and deployment |
| 2026-12-11T17:20:31Z | `Deploy to GitHub Pages` | push | success | `56bb0f49` | 48835151305 | Merge PR #171 ui-revamp |
| 2026-12-11T17:20:31Z | `pages-build-deployment` | dynamic | success | `56bb0f49` | 48835148953 | pages build and deployment |

### `.github/workflows/deploy-pages.yml` History
1. `6d960f97` (Oct 10 2026): Created workflow uploading `path: '.'` with comment requiring GitHub Pages source = **GitHub Actions**.
2. `b1031906` (Dec 13 2026 14:25 IST): Added `Build clean _site artifact` using `rsync -a --delete` excluding audit/dev folders (`/seo-baseline/`, `/ui-review/`, `/tests/`, `/templates/`, `/docs/`, `*.py`, `/data/namma-metro-kb.json`, etc.) and changed upload path to `'_site'`.
3. `9674c713` (Dec 13 2026 16:11 IST): Added `--exclude='/brand-source/'`, `--exclude='/assets/icons/logo-*.png.png'`, `--exclude='/assets/fonts/logo-*.png.png'`, and `test -d _site/assets/brand`.
4. **Missing check:** `test -f _site/ads.txt` was never added to the workflow assertions (though `ads.txt` is copied).

---

## 2. `noindex` / `nofollow` / `X-Robots-Tag` / Meta Refresh Hunt

Scanned **4,161 HTML files** across the entire repo (plus JS, Python, YAML, config files).

- **`X-Robots-Tag` headers:** 0 in repo configs/workflows, 0 on live site (`2,960` sitemap URLs checked).
- **`unavailable_after`:** 0.
- **JS injecting/modifying robots meta tags:** 0 (`rg -n "robots|noindex"` in `assets/js/` and `js/` returned 0 matches).
- **Non-HTML `nofollow` mentions:** `generate_bengaluru_routes.js:492` (`rel="nofollow"` on reverse links pointing to `/route.html`), `js/routeUI.js` (`rel="nofollow noopener"` on external ticketing links).
- **HTML `<meta name="robots">` counts across repo:**
  - `bengaluru-metro/`: 681 × `index, follow, max-snippet:-1, max-image-preview:large`
  - `routes/`: 462 × `index, follow, max-snippet:-1, max-image-preview:large` + **4 × `noindex,follow`**
  - `seo-baseline/`: 462 × `index, follow, max-snippet:-1, max-image-preview:large` (audit folder, exposed live!)
  - `namo-bharat/`: 22 × `index, follow, max-snippet:-1, max-image-preview:large`
  - `templates/`: 2 × `index, follow, max-snippet:-1, max-image-preview:large` (exposed live!)
  - `stations/`: **22 × `noindex,follow`** (all meta-refresh redirect stubs)
  - `(root)`: **1 × `noindex,follow`** (`route.html`)
  - `blog/`: **1 × `noindex,follow`** (`blog/anand-vihar-to-meerut-metro-route-fare-timings-and-complete-guide-2026-1.html`, meta-refresh redirect stub)
  - `admin/`: **1 × `noindex`** (`admin/index.html`, intentional private admin page since `6d960f97`)
- **Total `noindex` HTML files:** **29** (28 added in `dcb9f3dd` on Dec 17; 1 pre-existing `admin/index.html`). **0 of 29** are in the current `sitemap.xml`, but **27 of 29** (22 `/stations/*` + 4 `/routes/*` + `/route.html`) were in the pre-Dec 17 `sitemap.xml` (`dcb9f3dd~1`).
- **Meta-refresh HTML files:** **29** (22 `stations/`, 4 `routes/`, 1 `blog/...-2026-1.html`, `blog/connectivity-guide/index.html`, `blog/fare-guide/index.html`). **All 29 redirect targets exist in `_site`.**
- Full per-URL list is in [`affected_urls.csv`](./affected_urls.csv).

---

## 3. Live Check of All 2,960 Sitemap URLs

- Live `sitemap.xml` is **byte-identical** to repo `sitemap.xml` (`619,421` bytes, `diff` exit code `0`).
- **HTTP status (initial concurrent pass, 10 workers):** `2,957 × 200`, `3 × 503` (transient GitHub Pages/Fastly rate-limit blips).
  - Re-checked immediately with `curl`:
    - `https://metroguideindia.com/delhi-metro/routes/azadpur-to-sarojini-nagar.html` → **200**
    - `https://metroguideindia.com/delhi-metro/routes/chandni-chowk-to-millennium-city-centre.html` → **200**
    - `https://metroguideindia.com/delhi-metro/routes/noida-sector-62-to-millennium-city-centre.html` → **200**
- **Redirects in sitemap:** `0`.
- **External domain redirects:**
  - `http://metroguideindia.com/` → `301` → `https://metroguideindia.com/` (`200`)
  - `https://www.metroguideindia.com/` → `301` → `https://metroguideindia.com/` (`200`)
  - `http://www.metroguideindia.com/` → `301` → `https://metroguideindia.com/` (`200`)
- **`X-Robots-Tag`:** `0` non-empty.
- **`noindex` / `nofollow` / `meta refresh`:** `0` / `0` / `0`.
- **Byte-for-byte SHA256 match with `_site`:** `2,957 / 2,957` non-503 responses matched (`100%`).
- **Canonical mismatches:** **9** (same 9 found in `_site` — detailed in Section 8).

---

## 4. `robots.txt` (Repo & Live — Identical)

```txt
User-agent: *
Allow: /
Disallow: /assets/js/
Disallow: /assets/css/

Sitemap: https://metroguideindia.com/sitemap.xml
```

- `Allow: /`
- `Disallow: /assets/js/` — **BLOCKS 4 files** loaded across pages:
  - `/assets/js/scripts.js` (`2,243` refs)
  - `/assets/js/delhi-route-tracker.js` (`1,419` refs)
  - `/assets/js/rrts-route.js` (`484` refs)
  - `/assets/js/station-page.js` (`341` refs)
  *(Folder also contains `/assets/js/bengaluru-route-tracker.js` — nothing private.)*
- `Disallow: /assets/css/` — **BLOCKS 4 files** loaded across pages:
  - `/assets/css/main.css` (`2,924` refs)
  - `/assets/css/delhi-route.css` (`1,419` refs)
  - `/assets/css/bengaluru-route.css` (`681` refs)
  - `/assets/css/rrts.css` (`484` refs)
  *(Folder also contains `main.min.css`, `transit-flow.css` — nothing private.)*
- `Sitemap: https://metroguideindia.com/sitemap.xml` — **valid and matches live sitemap URL**.
- Introduced in commit `6d960f97` (Oct 10 2026).

---

## 5. `sitemap.xml` Audit

- **Total `<url>` entries:** `2,960`
- **Unique URLs:** `2,960` (`0` duplicates)
- **Non-https / wrong host / www:** `0`
- **Excluded/internal folder URLs:** `0`
- **Invalid/empty `lastmod`:** `0` (top dates: `2026-05-22`: 1,566; `2026-12-12`: 689; `2026-12-13`: 677)
- **Missing files in `_site`:** `0`
- **Trailing-slash URLs:** `7` (all directory `index.html` hubs: `/`, `/bengaluru-metro/`, `/bengaluru-metro/stations/`, `/delhi-metro/`, `/delhi-metro/stations/`, `/namo-bharat/`, `/namo-bharat/stations/`)
- **Per-section counts:**
  - `delhi-metro`: `1,655`
  - `bengaluru-metro`: `768`
  - `routes` (RRTS): `462`
  - `blog`: `41`
  - `namo-bharat`: `24`
  - `other` (root): `10`

---

## 6. Published Artifact (`_site`) vs Repo

Built `_site` identically to `.github/workflows/deploy-pages.yml` (`rsync -a --delete` with all exclusions).
- **Required files present in `_site`:** `CNAME`, `.nojekyll`, `robots.txt`, `sitemap.xml`, `ads.txt`, `assets/`, `css/`, `js/`, `data/`, `bengaluru-metro/`, `delhi-metro/`, `namo-bharat/`, `routes/`, `stations/`, `blog/`.
- **Note:** `cloudflare-bulk-redirects.csv` is present in `_site` (not excluded in workflow; kept untouched pending user decision).
- **Files present at tag `pre-rrts-merge` but missing at `HEAD`:** `0`.
  - *(Note: 3 files were deleted in earlier commits since Dec 1: `delhi-metro/routes/adarsh-nagar-to-aiims.html`, `delhi-metro/routes/chandni-chowk-to-new-delhi.html` in `5aa44cc1`, and `test.html` in `31e083e2`.)*
- **Broken internal links across all HTML files in `_site` (6 unique targets):**
  1. `/bengaluru-metro/routes/` (`682` refs in HTML, 731 files mentioning path including breadcrumbs + `generate_bengaluru_routes.js:842,950`) — **live HTTP 404**
  2. `/bengaluru-metro/mg-road-metro-station.html` (`24` refs in `blog/whitefield-kadugodi-to-mg-road-metro-guide-2026.html`)
  3. `/bengaluru-metro/whitefield-kadugodi-metro-station.html` (`10` refs in `blog/whitefield-kadugodi-to-mg-road-metro-guide-2026.html`)
  4. `/bengaluru-metro/itpl-metro-station.html` (`1` ref in `blog/whitefield-kadugodi-to-mg-road-metro-guide-2026.html`)
  5. `/blog/taj-mahal-by-agra-metro.html` (`1` ref in `blog/agra-metro-stations-list-2026-both-corridors-interchange-and-nearby-places.html`)
  6. `/namo-bharat-rrts-guide/` (`1` ref in `blog/sarai-kale-khan-to-meerut-by-namo-bharat-route-distance-fare-and-timings.html`)
- **`fetch()` / data references in JS:**
  - `assets/js/scripts.js`: `/data/delhi.json` (exists)
  - `js/blogBridge.js`: `/data/blogs/`, `/data/blogs/index.json` (exist)

---

## 7. Audit Folders on Live Site

Because GitHub Pages has `build_type: "legacy"` (`source: main /`), audit folders excluded by `deploy-pages.yml` are **actually published live**:

| URL | Live HTTP | Risk |
|---|---|---|
| `/seo-baseline/` | 404 (no index.html) | — |
| `/seo-baseline/baseline.json` | **200** | Exposes 6.3 MB internal audit JSON |
| `/seo-baseline/html/anand-vihar-to-begumpul.html` | **200** | Sample of **462 duplicate HTML files** with `index, follow` |
| `/ui-review/` | 404 | — |
| `/ui-review/styleguide.html` | **200** | Internal styleguide published |
| `/templates/` | 404 | — |
| `/templates/bengaluru-route-template.html` | **200** | Template with `index, follow` published |
| `/templates/rrts-route-template.html` | **200** | Template with `index, follow` published |
| `/tests/` | 404 | — |
| `/tests/test_bengaluru_routes.py` | **200** | Python test script published |
| `/docs/` | 404 | Does not exist |
| `/brand-source/` | 404 | — |
| `/brand-source/logo-navy-bg.png.png` | **200** | Raw source PNG published |
| `/data/namma-metro-kb.json` | **200** | Internal KB JSON excluded by `deploy-pages.yml` |
| `/admin/` | **200** | Has `<meta name="robots" content="noindex" />` |

---

## 8. Canonical & `og:url` Audit (All HTML in `_site`)

- **Missing canonical (in sitemap):** `0`
- **Multiple canonicals:** `0`
- **`og:url` != canonical:** `0`
- **Canonical != sitemap `<loc>` (in sitemap):** **9**:
  1. `bengaluru-metro/index.html`: sitemap `https://metroguideindia.com/bengaluru-metro/` vs canonical `.../bengaluru-metro/index.html`
  2. `bengaluru-metro/stations/index.html`: sitemap `https://metroguideindia.com/bengaluru-metro/stations/` vs canonical `.../bengaluru-metro/stations/index.html`
  3. `delhi-metro/index.html`: sitemap `https://metroguideindia.com/delhi-metro/` vs canonical `.../delhi-metro/index.html`
  4. `delhi-metro/stations/index.html`: sitemap `https://metroguideindia.com/delhi-metro/stations/` vs canonical `.../delhi-metro/stations/index.html`
  5. `namo-bharat/index.html`: sitemap `https://metroguideindia.com/namo-bharat/` vs canonical `.../namo-bharat/index.html`
  6. `namo-bharat/stations/index.html`: sitemap `https://metroguideindia.com/namo-bharat/stations/` vs canonical `.../namo-bharat/stations/index.html`
  7. `blog/delhi-metro-phase-v-b-7-new-corridors-65-new-stations-and-what-it-means-for-you-2026.html`: canonicalizes to `.../blog/delhi-metro-phase-5b-seven-new-corridors-2026.html` (which **also** exists and is in `sitemap.xml`)
  8. `blog/the-ultimate-anand-vihar-to-ghaziabad-transit-guide-distance-metro-routes-and-commuter-hacks-2026.html`: canonicalizes to `.../blog/the-ultimate-anand-vihar-to-ghaziabad-transit-guide-distance-metro-routes-and-commuter-hacks.html` (which **also** exists and is in `sitemap.xml`)
  9. `blog/namma-metro-purple-line-vs-green-line-which-one-should-you-take-–-complete-line-by-line-guide.html`: sitemap has raw UTF-8 `–` while canonical has `%E2%80%93`
- **Non-self canonicals outside sitemap:** 27 redirect stubs (22 `stations/`, 4 `routes/`, 1 `blog/...-2026-1.html`) + `blog/connectivity-guide/index.html` + `blog/fare-guide/index.html` (all point to their valid target URLs).

---

## 9. Headless Browser Rendering Check (25 Sample Pages)

Tested in Playwright Chromium against local `_site` with `robots.txt` rules simulated (external hosts aborted so GA4/AdSense tag presence was checked via DOM).

- **404 local resources:** `0` across all 25 pages.
- **Console / page errors:** `0` across all 25 pages.
- **GA4 (`G-SV6378N2ZW`) and AdSense (`ca-pub-5420399473611868`):** exactly `1` script tag each on all 25 pages.
- **Robots meta after JS execution:** unchanged from static HTML on all 25 pages.
- **Ticker presence:** only on RRTS hub (`/namo-bharat/`: 26), RRTS route pages (7 each), and RRTS station pages (7 each); `0` on home, Delhi, Bengaluru, blog, and legal pages.
- **JS-disabled visibility:** core content visible on all static route, station, blog, and legal pages; hubs/dynamic pages (`fares.html`, `stations.html`, `blog.html`, `delhi-metro/`, `bengaluru-metro/`) show shorter text without JS as expected because station grids/lists populate via JS.
- **`robots.txt`-blocked resources:**
  - Every page loading `/assets/css/main.css` and `/assets/js/scripts.js` was blocked (`2–5` blocked resources per page!).
  - Blog post (`blog_post_1`) loads `/css/styles.css` (not under `/assets/`), so `0` blocked.

---

## 10. Regression Check (Planner, Slider, Calculator & 10 Bengaluru Fares)

- **Autocomplete, swap, Find Route** (zero JS errors on all 3):
  - `/delhi-metro/`: autocomplete (`dd1=1, dd2=1`), swap OK, Find Route OK.
  - `/namo-bharat/`: autocomplete (`dd1=1, dd2=1`), swap OK, navigated to `/route/anand-vihar-to-ghaziabad`.
  - `/bengaluru-metro/`: autocomplete (`dd1=1, dd2=1`), swap OK, navigated to `/route.html?city=bengaluru&from=nadaprabhu-kempegowda-station-majestic&to=indiranagar`.
- **Slider & commute calculator on RRTS route** (`/routes/anand-vihar-to-ghaziabad.html`): `#mgi-commute-calculator` rendered (1,793 chars) and `#slider-mode-label` ("Continuous Train Flow") active; zero JS errors.
- **Bengaluru planner fare vs static route page fare (10 sampled routes):** 9/10 matched immediately in initial run; 10th (`pattandur-agrahara` vs JSON id `pattanduru-agrahara`) verified separately after fix — see `hotfix-report.md`.
