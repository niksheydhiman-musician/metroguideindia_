# Data Conflicts Report (Step 0 + Stage A)

Generated: 2026-12-12 | Branch: `station-pages` | Source: `data/delhi-metro-kb.json`, `delhi-metro/routes/*.html`, `js/routeFinder.js`, `delhi-metro/stations/botanical-garden.html` (template)

---

## 1. Stage A Benchmark Station Conflicts

| Station | Field | Source A | Source B | Resolution on Page |
|---|---|---|---|---|
| **Botanical Garden** | `location.pincode` | Template / Sector 38 postal directories: `201301` (or `201303`) | OSM Nominatim (`28.5642, 77.3348`): `201313` (Chhalera) | **Marked `verified: false`** and omitted from page |
| **Botanical Garden** | `lines[MAGENTA].opened_on` | Prior KB: `2009-11-12` (Blue Line date) | Official PIB release (`pib.gov.in`): `2017-12-25` | Updated KB to `2017-12-25` (`verified: true`) |
| **Botanical Garden** | `location.geo` | Template: `28.5641, 77.3342` | KB: `28.5642, 77.3348` | Used KB coordinates (`28.5642, 77.3348`) |
| **Botanical Garden** | `botanical-garden-to-igi-airport` route | Template: `₹54 / ₹49 Smart, Direct, Magenta Line` (Terminal 1) | Route page `botanical-garden-to-igi-airport.html`: `₹11–₹75 (Airport Express), 19 Stops, Blue Line, 2 Interchanges` (T3) | Template card had wrong route target; omitted Airport Express range card from top cards and moved link to full-routes list |
| **Malviya Nagar** | `facilities.parking.available` | Official DMRC KB (`delhimetrorail.com/parking-details`): `false` | Third-party aggregators: claim Park & Ride near Gate 3 | Kept official DMRC `false` (`verified: true`); third-party claim not shown |
| **Rajiv Chowk** | `lines[].platforms` | Prior KB (`delhimetrorail.info`): partial entries naming `Vishwavidyalaya` (Yellow) and `Dwarka` (Blue), missing `platform_no` & `first_train` | Official DMRC termini: Yellow Line ends at Samaypur Badli / Millennium City Centre; Blue Line ends at Dwarka Sector 21 / Noida Electronic City | **Marked `verified: false`** and omitted from page |
| **Kashmere Gate** | `structure.total_platforms` | Prior KB: `1` | 3-line interchange structure (Red, Yellow, Violet); third-party sites list `6` | **Marked `verified: false`** and omitted from Quick Facts |
| **Kashmere Gate** | `lines[YELLOW/VIOLET].opened_on` | Prior KB: `2002-12-24` on all 3 lines | DMRC official records: Yellow `2004-12-20`, Violet `2017-05-28` | Updated KB to official DMRC opening dates (`verified: true`) |
| **Kashmere Gate** | `lines[].platforms` | Prior KB (`delhimetrorail.info`): partial timings (`05:07 / 00:00` Yellow P1, `06:00 / 00:00` Violet P5) | Official DMRC API returned Cloudflare 403; cannot confirm third-party timings | **Marked `verified: false`** and omitted from page |
| **Yamuna Bank** | `location.pincode` | Prior KB: `110092` (Laxmi Nagar / East Delhi) | OSM Nominatim (`28.62328, 77.26793`): `110002` | **Marked `verified: false`** and omitted from page |
| **Jama Masjid** | `names.hi` | Prior KB: `"बैंगनी लाइन (दिल्ली मेट्रो)"` (literally "Violet Line (Delhi Metro)") | OSM / Hindi transliteration: `"जामा मस्जिद"` | Fixed in KB (`verified: true`) |

---

## 2. Live Planner (`js/routeFinder.js`) vs Static Delhi Route Pages Mismatches (Hard Rule 5)

Static route pages (`/delhi-metro/routes/*.html`) and the live JS route engine (`js/routeFinder.js` + `data/delhi.json`) disagree on travel times and some branch interchanges. Route cards on station pages strictly match the static route pages, and `stationPagePlanner.js` redirects to static route pages whenever they exist.

| Route | Live JS (`RouteFinder`) | Static Route HTML | Mismatch Type |
|---|---|---|---|
| `botanical-garden-to-rajiv-chowk` | 14 steps · 18.2 km · ₹43 · **~19 min** · 0 ix | 14 stations · 18.2 km · ₹43 · **~52 min** · Direct | `RouteFinder.calcTime` uses `Math.ceil(dist * 0.72 + 5)` (RRTS speed) instead of ~4 min/stop |
| `botanical-garden-to-new-delhi` | **16 steps** · 19.6 km · ₹43 · **~24 min** · 1 ix | **15 stations** · 19.6 km · ₹43 · **~60 min** · 1 (Rajiv Chowk) | Interchange node counted as extra step in `path.length` + travel time formula mismatch |
| `malviya-nagar-to-rajiv-chowk` | 11 steps · 14.0 km · ₹43 · **~16 min** · 0 ix | 11 stations · 14 km · ₹43 · **~40 min** · Direct | Travel time formula mismatch |
| `kashmere-gate-to-rajiv-chowk` | 5 steps · 5.6 km · ₹32 · **~10 min** · 0 ix | 5 stations · 5.6 km · ₹32 · **~16 min** · Direct | Travel time formula mismatch |
| `yamuna-bank-to-vaishali` | **9 steps** · 9.8 km · ₹32 · **~17 min** · **1 ix** | **8 stations** · 9.8 km · ₹32 · **~28 min** · **Direct (no interchange)** | `delhi.json` splits Blue Line Main & Branch via an interchange edge at Yamuna Bank; static route page treats it as Direct |

---

## 3. Network-Wide KB Anomalies Flagged for Stage B

1. **Placeholder `"coordinates ="` in `location.address` (22 stations):** `bhajanpura`, `burari`, `indira-gandhi-international-airport`, `indraprastha`, `jagatpur-wazirabad`, `janakpuri-east`, `jhandewalan`, `jharoda-majra`, `karol-bagh`, `khajuri-khas`, `kirti-nagar`, `madipur`, `nanaksar-sonia-vihar`, `paschim-vihar-east`, `rajendra-place`, `ramakrishna-ashram-marg`, `sarai-kale-khan-nizamuddin`, `satguru-ram-singh-marg`, `soorghat`, `supreme-court`, `tagore-garden`, `yashobhoomi-dwarka-sector-25`.
2. **Broken Hindi names containing `लाइन` / `मेट्रो` (5 remaining after `jama-masjid` fix):** `bhalaswa`, `haiderpur-village`, `shree-ram-mandir-mayur-vihar`, `uttari-pitampura-prashant-vihar`, `yamuna-vihar`.
3. **Interchange stations with `total_platforms < 3` (7 stations):** `dhaula-kuan` (2), `durgabai-deshmukh-south-campus` (2), `kashmere-gate` (1), `new-ashok-nagar` (2), `noida-sector-52` (2), `sarai-kale-khan-nizamuddin` (2), `sikanderpur` (2).
4. **Blue Line `sequence_no` order discrepancy:** KB `sequence_no` orders `Noida Sector 59` (3) before `Noida Sector 61` (4), whereas `delhi.json` orders `Sector 52` (46) → `Sector 61` (47) → `Sector 59` (48) → `Sector 62` (49).
5. **Non-official domains in `meta.sources` (25 stations):** `delhimetrorail.info` (24), `metrofare.in` (2), `yometro.com` (2), `delhigpt.in` (1), `dtcbusroutes.in` (1).

---

## 4. Stage B Batch 1 Conflicts (100 Stations)

| Station | Field | Source A | Source B | Resolution on Page |
|---|---|---|---|---|
| **Sikanderpur** (`sikanderpur`) | `structure.total_platforms` | KB lists `total_platforms: 2` | DMRC / Rapid Metro interchange structure (Yellow Line + Rapid Metro) requires separate platforms per corridor | Marked `verified: false` and omitted platform count from Quick Facts |
| **Dhaula Kuan** (`dhaula-kuan`) | `structure.total_platforms` | KB lists `total_platforms: 2` | Multi-line interchange status | Marked `verified: false` and omitted platform count from Quick Facts |
| **Durgabai Deshmukh South Campus** (`durgabai-deshmukh-south-campus`) | `structure.total_platforms` | KB lists `total_platforms: 2` | Pink Line / Airport Express interchange structure | Marked `verified: false` and omitted platform count from Quick Facts |
| **New Ashok Nagar** (`new-ashok-nagar`) | `structure.total_platforms` | KB lists `total_platforms: 2` | Blue Line / RRTS interchange structure | Marked `verified: false` and omitted platform count from Quick Facts |
| **Sarai Kale Khan - Nizamuddin** (`sarai-kale-khan-nizamuddin`) | `structure.total_platforms` | KB lists `total_platforms: 2` | Pink Line / RRTS interchange structure | Marked `verified: false` and omitted platform count from Quick Facts |
| **Noida Sector 15** (`noida-sector-15`) | `location.pincode` | Prior KB: missing / Noida (Uttar Pradesh, `201301` series) | OSM Nominatim boundary reverse geocode: `110096` (East Delhi) | Marked `verified: false` and omitted PIN from page |
| **Indraprastha** (`indraprastha`) | `location.pincode` | OSM Nominatim reverse geocode: `110503` (non-standard / mismatching local Delhi delivery zone) | Delhi postal zone rules | Marked `verified: false` and omitted PIN from page |
| **All Batch 1 stations with `lines[].platforms`** | `lines[].platforms` & `first_last_train` | Prior third-party KB (`delhimetrorail.info` / unverified strings) | `backend.delhimetrorail.com` API unavailable (HTTP 403 Cloudflare block) | Marked `verified: false`; per-line platform/timing table omitted on all 100 Batch 1 pages |

---

## 5. Stage B Batch 2 Conflicts (99 Stations)

- **New KB field conflicts in Batch 2:** **0** (all 23 Nominatim PIN lookups matched expected Delhi / Haryana / UP postal circles without cross-border bleed, and no broken Hindi `लाइन`/`मेट्रो` strings occurred in Batch 2 HTML stations).
- **Unverified third-party timings/platforms policy carried forward:** `backend.delhimetrorail.com` API remained unavailable (HTTP 403 Cloudflare protection), so official platform numbers and first/last train timings remain omitted on Batch 2 pages.
