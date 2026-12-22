# Second Hotfix Report — `metroguideindia.com` (`hotfix-indexing-2`)

- **Branch:** `hotfix-indexing-2` (branched from `origin/main` at `90b23cff`, after PR #181 merged)
- **Scope:** Indexing/redirect/publishing exclusions only. No content, design, title, or schema changes.
- **Live check of PR #181:** `https://metroguideindia.com/robots.txt` is updated (`Allow: /`, no CSS/JS Disallow), **but GitHub Pages source is still `build_type: "legacy"` (`source: main /`)**, so `cloudflare-bulk-redirects.csv` and `seo-baseline/baseline.json` still return HTTP `200` live until you switch Settings → Pages → Source → **GitHub Actions**.

---

## 1. Analysis of Commit `dcb9f3dd` ("SEO overhaul Phases 1-5")

### `git show --stat dcb9f3dd` Summary
- **Totals:** `2,960` files changed (`2,957` modified, `3` added, `1` deleted; `2,947` HTML files, `14` non-HTML files), **`215,229` insertions, `172,371` deletions**.
- **By folder:** `delhi-metro/routes` (1,419), `bengaluru-metro/routes` (681), `routes` (466), `delhi-metro/stations` (234), `bengaluru-metro/stations` (85), `blog` (39 incl. 1 quoted UTF-8 en-dash filename), `stations` (22), `(root)` (10), `data` (3), `js` (2), `seo-baseline` (1).
- **Non-HTML files:** `cloudflare-bulk-redirects.csv` (A), `data/blogs/anand-vihar-...-2026-1.json` (D), `data/blogs/anand-vihar-...-2026.json` (A), `data/blogs/index.json` (M), `data/blogs/sarai-kale-khan-...json` (M), `generate_bengaluru_routes.js` (M), `generate_bengaluru_station_pages.js` (A), `generate_delhi_station_pages.js` (M), `generate_rrts_route_pages.js` (M), `js/commute-calculator.js` (M), `js/globalSearchBar.js` (M), `seo-baseline/bengaluru/title-meta-changes.md` (M), `sitemap.xml` (M).

### Category Counts Across Changed HTML Files (`dcb9f3dd~1` vs `dcb9f3dd`)
| Category | Files Affected |
|---|---:|
| Titles changed (`<title>`) | `2,909` |
| Meta descriptions changed | `2,695` |
| Headings changed (`H1–H3`) | `2,905` |
| H1 changed | `138` |
| Body text changed | `2,909` |
| JSON-LD raw changed (`schema_raw_changed`) | `614` |
| JSON-LD `@type` set changed (`schema_types_changed`) | `152` |
| Canonical changed | `28` |
| Robots meta changed / `noindex` added | `28` |
| Meta-refresh redirect stubs | `27` |
| CSS/JS/font refs changed (e.g. Poppins preload) | `1,480` |
| Word count drop > 20% (old > 50 words) | **`64`** (`bengaluru-metro/stations`: 41, `stations`: 22, `blog`: 1) |

*(Note: `seo-baseline/gsc-pages.csv` is **not present** in this repo, so the table below uses 30 high-value representative pages spanning every template—home, hubs, major Delhi/Bengaluru/RRTS stations & routes, blogs, and 2 moved legacy `/stations/*.html` stubs.)*

### Before/After Table (`dcb9f3dd~1` vs `HEAD`) — 30 High-Value Pages

| Page | Title (before → after) | Meta Desc | H1 (before → after) | Canonical | JSON-LD Types | Words | Flags |
|---|---|---|---|---|---|---|---|
| `index.html` | MetroGuideIndia: Namo Bharat RRTS, Delhi … → MetroGuideIndia: Namo Bharat RRTS, Delhi … | same | Select Your Metro City → Select Your Metro City | `https://metroguideindia.com/index.html` → `https://metroguideindia.com/` | `WebSite` → `WebSite` | 366 → 366 (+0%) | **OK** |
| `delhi-metro/index.html` | Delhi Metro Route Planner & Fare Calculat… → Delhi Metro Route Planner & Fare Calculat… | same | Delhi Metro Route Planner → Delhi Metro Route Planner | `https://metroguideindia.com/delhi-metro/index.html` → `https://metroguideindia.com/delhi-metro/` | `-` → `-` | 357 → 357 (+0%) | **OK** |
| `bengaluru-metro/index.html` | Namma Metro Route Planner & Fare Calculat… → Namma Metro Route Planner & Fare Calculat… | same | Bengaluru Metro Route Planner → Bengaluru Metro Route Planner | `https://metroguideindia.com/bengaluru-metro/index.html` → `https://metroguideindia.com/bengaluru-metro/` | `-` → `-` | 321 → 321 (+0%) | **OK** |
| `namo-bharat/index.html` | Namo Bharat RRTS & Meerut Metro Route Pla… → Namo Bharat RRTS & Meerut Metro Route Pla… | same | India's Fastest Transit Plann… → India's Fastest Transit Plann… | `https://metroguideindia.com/namo-bharat/index.html` → `https://metroguideindia.com/namo-bharat/` | `-` → `-` | 439 → 439 (+0%) | **OK** |
| `fares.html` | Namo Bharat Ticket Price 2026 — Fare Char… → Namo Bharat Ticket Price 2026 — Fare Char… | same | Fare Guide & Ticket Prices → Fare Guide & Ticket Prices | same | `-` → `-` | 200 → 200 (+0%) | **OK** |
| `timings.html` | Metro Timings 2026 — Namo Bharat, Delhi &… → Metro Timings 2026 — Namo Bharat, Delhi &… | same | First & Last Train Timings → First & Last Train Timings | same | `-` → `-` | 225 → 225 (+0%) | **OK** |
| `stations.html` | All Namo Bharat RRTS, Meerut Metro, Delhi… → All Namo Bharat RRTS, Meerut Metro, Delhi… | same | Metro Station Lists — Namo Bh… → Metro Station Lists — Namo Bh… | same | `-` → `-` | 83 → 83 (+0%) | **OK** |
| `blog.html` | Blog & Updates \| MetroGuideIndia → Blog & Updates \| MetroGuideIndia | same | Blog & Updates → Blog & Updates | same | `-` → `-` | 86 → 86 (+0%) | **OK** |
| `delhi-metro/stations/rajiv-chowk.html` | Rajiv Chowk Metro Station: Lines, Gates &… → Rajiv Chowk Metro Station: Exit Gates, Ti… | same | Rajiv Chowk Metro Station → Rajiv Chowk Metro Station | same | `BreadcrumbList,FAQPage,TrainStation` → `BreadcrumbList,FAQPage,TrainStation` | 874 → 934 (+7%) | **OK** |
| `delhi-metro/stations/new-delhi.html` | New Delhi Metro Station: Lines, Gates & R… → New Delhi Metro Station: Exit Gates, Plat… | same | New Delhi Metro Station → New Delhi Metro Station | same | `BreadcrumbList,FAQPage,TrainStation` → `BreadcrumbList,FAQPage,TrainStation` | 885 → 983 (+11%) | **OK** |
| `delhi-metro/stations/kashmere-gate.html` | Kashmere Gate Metro Station: Lines, Gates… → Kashmere Gate Metro Station: Exit Gates, … | same | Kashmere Gate Metro Station → Kashmere Gate Metro Station | same | `BreadcrumbList,FAQPage,TrainStation` → `BreadcrumbList,FAQPage,TrainStation` | 961 → 1057 (+10%) | **OK** |
| `delhi-metro/stations/dwarka-sector-21.html` | Dwarka Sector 21 Metro Station: Lines, Ne… → Dwarka Sector 21 Metro Station: Platform … | same | Dwarka Sector 21 Metro Station → Dwarka Sector 21 Metro Station | same | `BreadcrumbList,FAQPage,TrainStation` → `BreadcrumbList,FAQPage,TrainStation` | 730 → 777 (+6%) | **OK** |
| `delhi-metro/routes/rajiv-chowk-to-new-delhi.html` | Route from Rajiv Chowk to New Delhi: ₹11 … → Rajiv Chowk to New Delhi Metro Route: ₹11… | changed | Rajiv Chowk to New Delhi → Rajiv Chowk to New Delhi | same | `BreadcrumbList,FAQPage,Trip` → `BreadcrumbList,FAQPage,Trip` | 912 → 926 (+2%) | **OK** |
| `delhi-metro/routes/rajiv-chowk-to-kashmere-gate.html` | Route from Rajiv Chowk to Kashmere Gate: … → Rajiv Chowk to Kashmere Gate Metro Route:… | changed | Rajiv Chowk to Kashmere Gate → Rajiv Chowk to Kashmere Gate | same | `BreadcrumbList,FAQPage,Trip` → `BreadcrumbList,FAQPage,Trip` | 897 → 914 (+2%) | **OK** |
| `delhi-metro/routes/kashmere-gate-to-rajiv-chowk.html` | Route from Kashmere Gate to Rajiv Chowk: … → Kashmere Gate to Rajiv Chowk Metro Route:… | changed | Kashmere Gate to Rajiv Chowk → Kashmere Gate to Rajiv Chowk | same | `BreadcrumbList,FAQPage,Trip` → `BreadcrumbList,FAQPage,Trip` | 897 → 910 (+1%) | **OK** |
| `bengaluru-metro/stations/nadaprabhu-kempegowda-station-majestic.html` | Majestic (KGWA) Metro Station Routes: How… → Nadaprabhu Kempegowda Station, Majestic M… | changed | Majestic (KGWA) → Nadaprabhu Kempegowda Station… | same | `-` → `BreadcrumbList,FAQPage,TrainStation` | 573 → 455 (-21%) | **WORDS_DROP_-21%** |
| `bengaluru-metro/stations/mg-road.html` | MG Road Metro Station Routes: How to Trav… → Mahatma Gandhi Road (MG Road) Metro Stati… | changed | MG Road → Mahatma Gandhi Road (MG Road)… | same | `-` → `BreadcrumbList,FAQPage,TrainStation` | 618 → 534 (-14%) | **OK** |
| `bengaluru-metro/stations/whitefield-kadugodi.html` | Whitefield (Kadugodi) Metro Station Route… → Whitefield (Kadugodi) Metro Station: Exit… | changed | Whitefield (Kadugodi) → Whitefield (Kadugodi) Metro S… | same | `-` → `BreadcrumbList,FAQPage,TrainStation` | 598 → 346 (-42%) | **WORDS_DROP_-42%** |
| `bengaluru-metro/routes/majestic-to-whitefield.html` | Nadaprabhu Kempegowda Station, Majestic t… → Nadaprabhu Kempegowda Station, Majestic t… | changed | Nadaprabhu Kempegowda Station… → Nadaprabhu Kempegowda Station… | same | `BreadcrumbList,FAQPage,TrainTrip` → `BreadcrumbList,FAQPage,TrainTrip` | 1549 → 1551 (+0%) | **OK** |
| `bengaluru-metro/routes/majestic-to-silk-institute.html` | Nadaprabhu Kempegowda Station, Majestic t… → Nadaprabhu Kempegowda Station, Majestic t… | changed | Nadaprabhu Kempegowda Station… → Nadaprabhu Kempegowda Station… | same | `BreadcrumbList,FAQPage,TrainTrip` → `BreadcrumbList,FAQPage,TrainTrip` | 1463 → 1465 (+0%) | **OK** |
| `bengaluru-metro/routes/baiyappanahalli-to-banashankari.html` | Baiyappanahalli to Banashankari Metro: Ro… → Baiyappanahalli to Banashankari Metro Rou… | changed | Baiyappanahalli → Banashankari → Baiyappanahalli → Banashankari | same | `BreadcrumbList,FAQPage,TrainTrip` → `BreadcrumbList,FAQPage,TrainTrip` | 1538 → 1540 (+0%) | **OK** |
| `bengaluru-metro/routes/bommasandra-to-silk-board.html` | Delta Electronics Bommasandra to Central … → Delta Electronics Bommasandra to Central … | changed | Delta Electronics Bommasandra… → Delta Electronics Bommasandra… | same | `BreadcrumbList,FAQPage,TrainTrip` → `BreadcrumbList,FAQPage,TrainTrip` | 1459 → 1461 (+0%) | **OK** |
| `namo-bharat/stations/anand-vihar.html` | Anand Vihar Namo Bharat RRTS Station: Tim… → Anand Vihar Namo Bharat RRTS Station: Tim… | same | Anand Vihar → Anand Vihar | same | `BreadcrumbList,FAQPage,TrainStation` → `BreadcrumbList,FAQPage,TrainStation` | 2768 → 2768 (+0%) | **OK** |
| `routes/anand-vihar-to-ghaziabad.html` | Anand Vihar to Ghaziabad Namo Bharat RRTS… → Anand Vihar to Ghaziabad Metro Route: ₹40… | changed | Anand Vihar → Ghaziabad → Anand Vihar → Ghaziabad | same | `BreadcrumbList,FAQPage,TrainTrip` → `BreadcrumbList,FAQPage,TrainTrip` | 949 → 1047 (+10%) | **OK** |
| `routes/sarai-kale-khan-to-modipuram.html` | Sarai Kale Khan to Modipuram Namo Bharat … → Sarai Kale Khan to Modipuram Metro Route:… | changed | Sarai Kale Khan → Modipuram → Sarai Kale Khan → Modipuram | same | `BreadcrumbList,FAQPage,TrainTrip` → `BreadcrumbList,FAQPage,TrainTrip` | 1054 → 1154 (+9%) | **OK** |
| `routes/new-ashok-nagar-to-meerut-south.html` | New Ashok Nagar to Meerut South Namo Bhar… → New Ashok Nagar to Meerut South Metro Rou… | changed | New Ashok Nagar → Meerut South → New Ashok Nagar → Meerut South | same | `BreadcrumbList,FAQPage,TrainTrip` → `BreadcrumbList,FAQPage,TrainTrip` | 992 → 1067 (+8%) | **OK** |
| `blog/complete-rrts-fare-guide-2026.html` | Complete Namo Bharat RRTS Fare Guide 2026… → Complete Namo Bharat RRTS Fare Guide 2026… | same | Complete Namo Bharat RRTS Far… → Complete Namo Bharat RRTS Far… | same | `BlogPosting,FAQPage` → `BlogPosting,FAQPage` | 1719 → 1719 (+0%) | **OK** |
| `blog/delhi-meerut-rrts-stations-parking-connectivity.html` | Delhi-Meerut RRTS: Complete Guide to Stat… → Delhi-Meerut RRTS: Complete Guide to Stat… | same | Delhi-Meerut RRTS: Complete G… → Delhi-Meerut RRTS: Complete G… | same | `BlogPosting` → `BlogPosting` | 950 → 950 (+0%) | **OK** |
| `stations/rajiv-chowk.html` | Rajiv Chowk Metro Station — Routes, Fares… → Redirecting to rajiv chowk \| MetroGuideI… | changed | Rajiv Chowk →  | `https://metroguideindia.com/stations/rajiv-chowk.html` → `https://metroguideindia.com/delhi-metro/stations/rajiv-chowk.html` | `-` → `-` | 278 → 8 (-97%) | **WORDS_DROP_-97%, H1_LOST_rajiv, H1_LOST_chowk** |
| `stations/majestic-bengaluru.html` | Majestic (Nadaprabhu Kempegowda) Metro St… → Redirecting to majestic bengaluru \| Metr… | changed | Majestic (Nadaprabhu Kempegow… →  | `https://metroguideindia.com/stations/majestic-bengaluru.html` → `https://metroguideindia.com/bengaluru-metro/stations/nadaprabhu-kempegowda-station-majestic.html` | `-` → `-` | 284 → 8 (-97%) | **WORDS_DROP_-97%, H1_LOST_majestic** |

*(Across the full repo, **41 Bengaluru station pages** dropped 28%–57% in word count in `dcb9f3dd`—e.g. `chickpete.html` 797→342 `-57%`, `whitefield-kadugodi.html` 598→346 `-42%`, `nadaprabhu-kempegowda-station-majestic.html` 573→455 `-21%`. Nothing was reverted per instructions.)*

---

## 2. Audit & Fix of the 27 Redirect Stubs (`noindex` Removed)

- Removed `<meta name="robots" content="noindex,follow"/>` from all **27 stubs** (exact 1-line deletion per file; `27 files changed, 27 deletions`).
- Kept `<link rel="canonical">` pointing to the target, `<meta http-equiv="refresh" content="0;...">`, and the visible `<a href="...">` link on all 27 stubs.
- Verified **`route.html`** (`noindex,follow`) and **`admin/index.html`** (`noindex`) remain `noindex`.

| Old URL | Target URL | Target Live | Target in Sitemap | Target Self-Canonical | Old URL in Pre-Dec 17 Sitemap | Action |
|---|---|---:|---:|---:|---:|---|
| `/stations/bommasandra.html` | `/bengaluru-metro/stations/bommasandra.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/botanical-garden.html` | `/delhi-metro/stations/botanical-garden.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/central-secretariat.html` | `/delhi-metro/stations/central-secretariat.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/challaghatta.html` | `/bengaluru-metro/stations/challaghatta.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/chandni-chowk.html` | `/delhi-metro/stations/chandni-chowk.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/dwarka-sector-21.html` | `/delhi-metro/stations/dwarka-sector-21.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/indiranagar.html` | `/bengaluru-metro/stations/indiranagar.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/jahangirpuri.html` | `/delhi-metro/stations/jahangirpuri.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/kashmere-gate.html` | `/delhi-metro/stations/kashmere-gate.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/majestic-bengaluru.html` | `/bengaluru-metro/stations/nadaprabhu-kempegowda-station-majestic.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/mg-road-bengaluru.html` | `/bengaluru-metro/stations/mg-road.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/millennium-city-centre.html` | `/delhi-metro/stations/millennium-city-centre-gurugram.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/nagasandra.html` | `/bengaluru-metro/stations/nagasandra.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/new-delhi.html` | `/delhi-metro/stations/new-delhi.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/noida-electronic-city.html` | `/delhi-metro/stations/noida-electronic-city.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/noida-sector-18.html` | `/delhi-metro/stations/noida-sector-18.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/rajiv-chowk.html` | `/delhi-metro/stations/rajiv-chowk.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/rv-road.html` | `/bengaluru-metro/stations/rv-road.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/sandal-soap-factory.html` | `/bengaluru-metro/stations/sandal-soap-factory.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/silk-institute.html` | `/bengaluru-metro/stations/silk-institute.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/whitefield-bengaluru.html` | `/bengaluru-metro/stations/whitefield-kadugodi.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/stations/yeshwanthpur.html` | `/bengaluru-metro/stations/yeshwantpur.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/routes/anand-vihar-to-brahampuri.html` | `/routes/anand-vihar-to-brahmpuri.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/routes/ghaziabad-to-murad-nagar.html` | `/routes/ghaziabad-to-muradnagar.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/routes/modi-nagar-north-to-meerut-south.html` | `/routes/modinagar-north-to-meerut-south.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/routes/new-ashok-nagar-to-bhaisali-bus-adda.html` | `/routes/new-ashok-nagar-to-bhaisali.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |
| `/blog/anand-vihar-to-meerut-metro-route-fare-timings-and-complete-guide-2026-1.html` | `/blog/anand-vihar-to-meerut-metro-route-fare-timings-and-complete-guide-2026.html` | 200 | Yes | Yes | Yes | `noindex,follow` removed |

---

## 3. Are Real HTTP 301 Redirects Possible Without Cloudflare?

**No.** Live response headers confirm Cloudflare is **not** in front of `metroguideindia.com` (`server: GitHub.com`, `via: 1.1 varnish`, `x-served-by: cache-sin-...`). GitHub Pages serves static files only and supports **no `.htaccess`, `_redirects`, or server-side HTTP 301 rules**.

- **Therefore, the step-2 stub approach (`<link rel="canonical">` to target + instant `<meta http-equiv="refresh" content="0;...">` + visible `<a href="...">` + NO `noindex`) is the best available option on pure GitHub Pages.**
- If you later put Cloudflare (free tier) in front of the domain, you can import `cloudflare-bulk-redirects.csv` as Cloudflare Bulk Redirects to get true HTTP `301` status codes.

---

## 4. Bengaluru Breadcrumb `/bengaluru-metro/routes/` (404 on 682 Pages) — Proposal (No Change Yet)

`/bengaluru-metro/routes/` returns HTTP `404` live and is linked from 682 Bengaluru route pages (plus `generate_bengaluru_routes.js` lines 842 and 950). Waiting for your choice:

- **Option (a) — Create hub page `/bengaluru-metro/routes/index.html`:** Generate a real hub page from `data/bengaluru.json` / `data/namma-metro-kb.json` listing all Bengaluru routes grouped by line (Purple, Green, Yellow), with a unique title/description, self-canonical `https://metroguideindia.com/bengaluru-metro/routes/`, and add it to `sitemap.xml`. *Pros:* preserves breadcrumb URL, strengthens internal linking for all 681 routes, zero edits to existing 681 HTML files.
- **Option (b) — Point breadcrumb middle item to `/bengaluru-metro/`:** Update the breadcrumb `<a>` and `BreadcrumbList` JSON-LD position 3 (or collapse it so it becomes Home → Bengaluru Metro → Route) across 681 HTML files and `generate_bengaluru_routes.js`. *Pros:* no new page to maintain; *Cons:* touches 681 static files and removes a routes-listing node.

---

## 5. Other Broken Internal Links From Hotfix #1 (No Change Yet)

| Source Blog File | Broken Target | Refs | Suggested Replacement Target |
|---|---|---:|---|
| `blog/whitefield-kadugodi-to-mg-road-metro-guide-2026.html` | `/bengaluru-metro/mg-road-metro-station.html` | `24` | `/bengaluru-metro/stations/mg-road.html` (exists, 200) |
| `blog/whitefield-kadugodi-to-mg-road-metro-guide-2026.html` | `/bengaluru-metro/whitefield-kadugodi-metro-station.html` | `10` | `/bengaluru-metro/stations/whitefield-kadugodi.html` (exists, 200) |
| `blog/whitefield-kadugodi-to-mg-road-metro-guide-2026.html` | `/bengaluru-metro/itpl-metro-station.html` | `1` | `/bengaluru-metro/stations/pattandur-agrahara.html` (KB maps `"itpl-back-gate": "pattanduru-agrahara"`, exists, 200) |
| `blog/agra-metro-stations-list-2026-both-corridors-interchange-and-nearby-places.html` | `/blog/taj-mahal-by-agra-metro.html` | `1` | `/blog/how-to-reach-the-taj-mahal-by-agra-metro-nearest-station-route-fare-and-travel-tips-2026.html` (exists, 200) |
| `blog/sarai-kale-khan-to-meerut-by-namo-bharat-route-distance-fare-and-timings.html` | `/namo-bharat-rrts-guide/` | `1` | `/blog/namo-bharat-rrts-guide-2026-routes-stations-timings-fare-complete-travel-guide.html` (exists, 200) |

---

## 6. Internal Exclusions & Single-Deploy Confirmation

- Verified **0 HTML/JS runtime references** across the repo to: `cloudflare-bulk-redirects.csv`, `rrts-data.json`, `namo-bharat-stations-data/`, `data/namma-metro-kb.json`, `data/delhi-metro-kb.json`, `data/delhi-metro-research.json`, `data/rrts-kb.json`, `data/rrts-routes.json`.
- Excluded all of the above (plus `/scripts/` and `/hotfix-report/`), added `test -f _site/ads.txt`, added `test ! -e` assertions for excluded paths, and added `node scripts/predeploy_check.js _site` in **both**:
  - `.github/workflows/deploy-pages.yml` (`paths-ignore: ['data/blogs/*.json']`)
  - `.github/workflows/update-blog-index.yml` (`paths: ['data/blogs/*.json']`)
- Both workflows are **mutually exclusive by trigger path** and share `concurrency: { group: pages, cancel-in-progress: true }`, so only one Actions workflow deploys any given push.
- **WARNING — Raw repo is STILL being published:** `gh api repos/niksheydhiman-musician/metroguideindia_/pages` confirms `"build_type":"legacy","source":{"branch":"main","path":"/"}`. Because of that setting, GitHub's built-in `pages-build-deployment` dynamic run publishes the raw `main` branch on every push (`cloudflare-bulk-redirects.csv` and `seo-baseline/baseline.json` both still return HTTP `200` live). **You must switch Repo Settings → Pages → Build and deployment → Source → `GitHub Actions` to stop raw repo publishing.**

---

## 7. Verification Results Against Hotfix Build (`/tmp/mgi_site`)

- **Workflow assertions (`test -f` / `test ! -e`):** **PASS** (`.nojekyll`, `CNAME`, `robots.txt`, `sitemap.xml`, `ads.txt` present; `cloudflare-bulk-redirects.csv`, `rrts-data.json`, `namo-bharat-stations-data`, `data/*-kb.json`, `scripts`, `hotfix-report` excluded).
- **`node scripts/predeploy_check.js /tmp/mgi_site`:** **PASS** (`2,993` HTML files scanned, `2,957` sitemap URLs checked, **`0` errors**, `6` allowlisted pre-existing broken link warnings).
- **`node scripts/verify_live.js --origin http://127.0.0.1:<port> --concurrency 12`:** **PASS** in `2.3s` (`ROOT 200` on `/CNAME`, `/robots.txt`, `/sitemap.xml`, `/ads.txt`; `0` audit files exposed; **`0 / 2,957` sitemap URL failures**).
- **Live check of PR #181:** `https://metroguideindia.com/robots.txt` is updated (`Allow: /`, no CSS/JS Disallow); `cloudflare-bulk-redirects.csv` and `seo-baseline/baseline.json` remain `200` until GitHub Pages Source is switched to `GitHub Actions`.
