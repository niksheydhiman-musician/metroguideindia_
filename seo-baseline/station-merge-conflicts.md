# Namo Bharat RRTS Station Merge Conflicts Log

**Merge Branch:** `rrts-stations-merge-test` (merging `origin/main` at `75692705` into `rrts-stations`)  
**Merge Base:** `f5f10b666b7549bab56db3cb25ecbc3be92efd6e`  
**Verification Date:** 2026-12-12  

## 1. Conflicting & Divergent Files

- **Differing `namo-bharat/stations/*.html` on `origin/main` vs merge-base:** `namo-bharat/stations/anand-vihar.html` (updated in commit `d2edd801`)
- **Git merge conflict (`UU`):** `namo-bharat/stations/anand-vihar.html` (resolved cleanly by generator regeneration; zero hand-edited conflict markers)

## 2. Station Fact Conflicts (`origin/main` vs `rrts-stations` / KB)

| Page | Field | `main` Value | `branch` / KB Value | Verified / Applied Value | Source & Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `anand-vihar.html` | Platform 1 First Train (Mon–Sat) | `06:11 AM` | `06:12 AM` | **Kept `06:11 AM` (`main`)** — flagged | Intermediate station timestamps not published on `ncrtc.in` (checked 2026-12-12); per merge rule, preserved live `main` value. |
| `anand-vihar.html` | Platform 1 First Train (Sunday) | `08:11 AM` | `08:00 AM` (KB corridor fallback) | **Kept `08:11 AM` (`main`)** — flagged | Intermediate station Sunday offset not published on `ncrtc.in` (checked 2026-12-12); preserved live `main` value. |
| `anand-vihar.html` | Platform 1 Last Train (Daily) | `10:11 PM` | `10:12 PM` | **Kept `10:11 PM` (`main`)** — flagged | Intermediate station last train not published on `ncrtc.in` (checked 2026-12-12); preserved live `main` value. |
| `anand-vihar.html` | Platform 2 First Train (Mon–Sat) | `06:13 AM` | `null` in KB (`06:12 AM` fallback) | **Kept `06:13 AM` (`main`)** — flagged | Not verified on `ncrtc.in` (checked 2026-12-12); preserved live `main` value. |
| `anand-vihar.html` | Platform 2 First Train (Sunday) | `08:23 AM` | `08:00 AM` (KB corridor fallback) | **Kept `08:23 AM` (`main`)** — flagged | Not verified on `ncrtc.in` (checked 2026-12-12); preserved live `main` value. |
| `anand-vihar.html` | Platform 2 Last Train (Daily) | `10:54 PM` | `null` in KB (`11:00 PM` fallback) | **Kept `10:54 PM` (`main`)** — flagged | Not verified on `ncrtc.in` (checked 2026-12-12); preserved live `main` value. |
| `anand-vihar.html` | Corridor Distance Metric (About card) | `11 km from Sarai Kale Khan` | Omitted (`7.12 km` from New Ashok Nagar in KB; `12.4 km` in `data/rrts.json`; `9.5 km` in `routes/anand-vihar-to-sarai-kale-khan.html`) | **Kept `11 km from Sarai Kale Khan` (`main`)** in About card — flagged; route card standardized to `12.4 km` | `ncrtc.in` verifies `5.29 km` SKK–New Ashok Nagar (2026-12-12); New Ashok Nagar–Anand Vihar distance is not explicitly published on `ncrtc.in`. |
| `anand-vihar.html` + 20 stations | Helpline Number | `1800-209-0200` (Safety Tip) | `08069651515` (`080-69651515`) + station Control Room phones | **Applied `08069651515` (`080-69651515`)** + verified Control Room phones | Verified on `https://ncrtc.in/` (2026-12-12); `1800-209-0200` is unverified. |
| `anand-vihar.html` + 13 RRTS stations | Per-platform Premium Lounge note | `"Premium Lounge at Meerut end"` on both platforms (`anand-vihar.html`) | `"Premium Lounge at Meerut end (...)"` on both platforms | **Removed duplicated per-platform note** | KB (`data/rrts-kb.json`) confirms coach position and station-level platform lounge, not separate Meerut-end lounges per platform. |
| `anand-vihar.html` | Old Popular Route Card: `Anand Vihar -> Sarai Kale Khan` | `₹40, 11 km` | Route pages `₹50, 9.5/12.4 km` | **Applied `₹50, 12.4 km, 14 min`** | Verified Official NCRTC Fare Matrix (`data/rrts-kb.json`, `js/routeFinder.js`, `https://ncrtc.in/`, 2026-12-12) & `data/rrts.json`. |
| `anand-vihar.html` | Old Popular Route Card: `Anand Vihar -> Shatabdi Nagar` | `₹150, 50 km` | `₹140, 51.8 km` | **Applied `₹140, 51.8 km, 57 min`** | Verified Official NCRTC Fare Matrix (`data/rrts-kb.json`, `https://ncrtc.in/`, 2026-12-12) & `routes/*.html`. |
| `anand-vihar.html` | Broken Corridor Map links (`bhaisali.html`, `brahmpuri.html`) | 404 hrefs | Valid `bhaisali-bus-adda.html`, `brahampuri.html` | **Applied valid station links** | Verified existing files in `namo-bharat/stations/` (2026-12-12). |
| All 22 stations | Route Cards false `"Transfer at Meerut South"` & stray redirect links | N/A | All cards labeled `"Transfer at Meerut South"`; `anand-vihar-to-brahampuri.html` (274B redirect) in return list | **Fixed transfer detection & removed redirect stubs** | Transfer now computed from true RRTS-only vs Meerut-Metro-only endpoints and real interchange edges; `<2000`B stub files excluded. |

## 3. SEO Items Ported from `origin/main`

- **`anand-vihar.html`**: Ported exact `<title>`, `<meta name="description">`, `og:title`, `og:description`, `og:type`, 4 missing `origin/main` FAQ questions (union with KB Superfast FAQ, no duplicates), `origin/main` headings (`h2:Popular Routes from Anand Vihar`, `h2:Parking Charges (Gate 1 Zone)`, `h3:Four Wheeler Cars/SUV 20 Slots`, `h3:Two Wheelers 105 Slots`, `h2:Corridor Map — Delhi–Meerut RRTS & Meerut Metro`), and valid footer internal links (`/timings`, `/fares`).
- **20 station pages**: Restored Safety Tip subheadings from `<h3>` back to `<h4>` to match `origin/main`.
- **`sarai-kale-khan.html`, `mes-colony.html`**: Preserved `<h2>Key Facilities</h2>` and `<h2>Exit Gate Blueprint</h2>` at `<h2>` level to match `origin/main`.

## 4. Bidirectional Route Asymmetries (19 Pairs)

All bidirectional discrepancies between `routes/<a>-to-<b>.html` and `routes/<b>-to-<a>.html` are resolved symmetrically on station route cards using the verified NCRTC Fare Matrix (`data/rrts-kb.json` `fares.standard_matrix`, `js/routeFinder.js` `FARE`) and `data/rrts.json` + `js/graphBuilder.js` track distances:

| Route Pair | `A -> B` Route Page | `B -> A` Route Page | Applied Symmetric Value on Station Cards | Source |
| :--- | :--- | :--- | :--- | :--- |
| `anand-vihar <-> begumpul` | ₹160, 55.3 km, 46 min | ₹160, 57.9 km, 64 min | ₹160, 53 km, 44 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `anand-vihar <-> ghaziabad` | ₹40, 11.2 km, 14 min | ₹40, 13.1 km, 17 min | ₹40, 11.2 km, 14 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `anand-vihar <-> meerut-south` | ₹130, 42.7 km, 36 min | ₹130, 45.5 km, 51 min | ₹130, 42.7 km, 36 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `anand-vihar <-> modipuram` | ₹180, 66.5 km, 53 min | ₹190, 67.5 km, 74 min | ₹180, 66.5 km, 53 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `anand-vihar <-> sarai-kale-khan` | ₹50, 9.5 km, 13 min | ₹50, 12.4 km, 14 min | ₹50, 12.4 km, 14 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `begumpul <-> meerut-south` | ₹40, 12.3 km, 16 min | ₹40, 12.7 km, 15 min | ₹40, 10.3 km, 13 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `bhaisali <-> ghaziabad` | ₹120, 42.9 km, 48 min, tx: Shatabdi Nagar | ₹140, 43.4 km, 49 min, tx: Meerut South | ₹140, 41.3 km, 39 min (Transfer at Shatabdi Nagar) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `ghaziabad <-> meerut-north` | ₹150, 46 km, 43 min, tx: Begumpul | ₹150, 51.4 km, 57 min, tx: Meerut South | ₹150, 48.1 km, 44 min (Transfer at Begumpul) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `ghaziabad <-> modipuram` | ₹140, 55.3 km, 45 min | ₹150, 54.4 km, 60 min | ₹140, 55.3 km, 45 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `ghaziabad <-> sarai-kale-khan` | ₹80, 22.6 km, 27 min | ₹80, 23.6 km, 22 min | ₹80, 23.6 km, 22 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `ghaziabad <-> shatabdi-nagar` | ₹110, 36 km, 31 min | ₹110, 38.7 km, 44 min | ₹110, 36 km, 31 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `meerut-central <-> sarai-kale-khan` | ₹200, 64.5 km, 71 min, tx: Meerut South | ₹200, 61 km, 53 min, tx: Shatabdi Nagar | ₹200, 62.8 km, 55 min (Transfer at Shatabdi Nagar) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `meerut-north <-> shatabdi-nagar` | ₹40, 12.7 km, 16 min, tx: Meerut South | ₹40, 12.8 km, 15 min, tx: Meerut South | ₹40, 12.8 km, 15 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `meerut-south <-> modipuram` | ₹60, 23.9 km, 23 min | ₹70, 21.9 km, 26 min | ₹60, 21.1 km, 21 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `meerut-south <-> new-ashok-nagar` | ₹150, 50.5 km, 56 min | ₹150, 49.8 km, 41 min | ₹150, 49.8 km, 41 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `meerut-south <-> sahibabad` | ₹110, 37.5 km, 42 min | ₹110, 36.5 km, 32 min | ₹110, 36.5 km, 32 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `modipuram <-> new-ashok-nagar` | ₹210, 72.5 km, 79 min | ₹200, 73.6 km, 58 min | ₹200, 73.6 km, 58 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `modipuram <-> sahibabad` | ₹170, 59.5 km, 65 min | ₹160, 60.4 km, 49 min | ₹160, 60.4 km, 49 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `modipuram <-> sarai-kale-khan` | ₹230, 77 km, 84 min | ₹210, 78.9 km, 62 min | ₹210, 78.9 km, 62 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |

## 5. Symmetrical Route Pages with Official Fare or False-Transfer Conflicts (37 Pairs)

Where both `routes/*.html` directions agreed on an outdated Modipuram/Begumpul fare (vs Official NCRTC Fare Matrix in `data/rrts-kb.json`) or falsely stated `platform transfer at Meerut South` between two direct Meerut Metro stations, station cards apply the verified official fare and direct status:

| Route Pair | `A -> B` Route Page | `B -> A` Route Page | Applied Verified Value on Station Cards | Source |
| :--- | :--- | :--- | :--- | :--- |
| `begumpul <-> bhaisali` | ₹20, 1.4 km, 5 min, tx: Meerut South | ₹20, 1.4 km, 5 min, tx: Meerut South | ₹20, 1.2 km, 6 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `begumpul <-> brahmpuri` | ₹30, 4.4 km, 8 min, tx: Meerut South | ₹30, 4.4 km, 8 min, tx: Meerut South | ₹30, 4.7 km, 9 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `begumpul <-> daurli` | ₹20, 4.1 km, 7 min, tx: Meerut South | ₹20, 4.1 km, 7 min, tx: Meerut South | ₹20, 4.9 km, 9 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `begumpul <-> meerut-central` | ₹20, 2.9 km, 6 min, tx: Meerut South | ₹20, 2.9 km, 6 min, tx: Meerut South | ₹20, 3.3 km, 8 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `begumpul <-> meerut-north` | ₹30, 6.6 km, 10 min, tx: Meerut South | ₹30, 6.6 km, 10 min, tx: Meerut South | ₹30, 6.3 km, 10 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `begumpul <-> mes-colony` | ₹20, 2.1 km, 5 min, tx: Meerut South | ₹20, 2.1 km, 5 min, tx: Meerut South | ₹20, 2.1 km, 7 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `begumpul <-> partapur` | ₹40, 9.7 km, 13 min, tx: Meerut South | ₹40, 9.7 km, 13 min, tx: Meerut South | ₹40, 10.1 km, 13 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `begumpul <-> rithani` | ₹30, 7.9 km, 11 min, tx: Meerut South | ₹30, 7.9 km, 11 min, tx: Meerut South | ₹30, 8.6 km, 12 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `begumpul <-> shatabdi-nagar` | ₹30, 6.1 km, 9 min | ₹30, 6.1 km, 9 min | ₹20, 5.8 km, 10 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `bhaisali <-> meerut-south` | ₹50, 10.9 km, 14 min, tx: Meerut South | ₹50, 10.9 km, 14 min, tx: Meerut South | ₹40, 11.5 km, 14 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `bhaisali <-> modipuram` | ₹30, 11 km, 15 min, tx: Meerut South | ₹30, 11 km, 15 min, tx: Meerut South | ₹30, 9.6 km, 12 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `bhaisali <-> shatabdi-nagar` | ₹30, 4.7 km, 8 min, tx: Meerut South | ₹30, 4.7 km, 8 min, tx: Meerut South | ₹30, 5.3 km, 9 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `brahmpuri <-> meerut-south` | ₹40, 7.9 km, 11 min, tx: Meerut South | ₹40, 7.9 km, 11 min, tx: Meerut South | ₹30, 8.1 km, 11 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `brahmpuri <-> modipuram` | ₹40, 14 km, 18 min, tx: Meerut South | ₹40, 14 km, 18 min, tx: Meerut South | ₹40, 13.1 km, 15 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `brahmpuri <-> shatabdi-nagar` | ₹20, 1.7 km, 5 min, tx: Meerut South | ₹20, 1.7 km, 5 min, tx: Meerut South | ₹20, 1.8 km, 7 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `daurli <-> meerut-south` | ₹60, 16.4 km, 20 min, tx: Meerut South | ₹60, 16.4 km, 20 min, tx: Meerut South | ₹50, 17.6 km, 18 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `daurli <-> modipuram` | ₹20, 5.5 km, 9 min, tx: Meerut South | ₹20, 5.5 km, 9 min, tx: Meerut South | ₹20, 3.5 km, 8 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `daurli <-> shatabdi-nagar` | ₹40, 10.2 km, 14 min, tx: Meerut South | ₹40, 10.2 km, 14 min, tx: Meerut South | ₹40, 11.4 km, 14 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `duhai <-> modipuram` | ₹130, 45.1 km, 50 min | ₹130, 45.1 km, 50 min | ₹120, 47 km, 39 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `guldhar <-> modipuram` | ₹150, 50.1 km, 56 min | ₹150, 50.1 km, 56 min | ₹130, 51 km, 42 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `meerut-central <-> meerut-south` | ₹40, 9.4 km, 13 min, tx: Meerut South | ₹40, 9.4 km, 13 min, tx: Meerut South | ₹30, 9.4 km, 12 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `meerut-central <-> modipuram` | ₹40, 12.5 km, 16 min, tx: Meerut South | ₹40, 12.5 km, 16 min, tx: Meerut South | ₹40, 11.7 km, 14 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `meerut-central <-> shatabdi-nagar` | ₹20, 3.2 km, 6 min, tx: Meerut South | ₹20, 3.2 km, 6 min, tx: Meerut South | ₹20, 3.2 km, 8 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `meerut-north <-> meerut-south` | ₹70, 18.9 km, 23 min, tx: Meerut South | ₹70, 18.9 km, 23 min, tx: Meerut South | ₹60, 19 km, 19 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `meerut-north <-> modipuram` | ₹20, 3 km, 6 min, tx: Meerut South | ₹20, 3 km, 6 min, tx: Meerut South | ₹20, 2.1 km, 7 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `meerut-south <-> mes-colony` | ₹60, 14.4 km, 18 min, tx: Meerut South | ₹60, 14.4 km, 18 min, tx: Meerut South | ₹50, 14.8 km, 16 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `meerut-south <-> partapur` | ₹20, 2.6 km, 6 min, tx: Meerut South | ₹20, 2.6 km, 6 min, tx: Meerut South | ₹20, 2.6 km, 7 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `meerut-south <-> rithani` | ₹20, 4.4 km, 8 min, tx: Meerut South | ₹20, 4.4 km, 8 min, tx: Meerut South | ₹20, 4.1 km, 8 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `mes-colony <-> modipuram` | ₹30, 7.5 km, 11 min, tx: Meerut South | ₹30, 7.5 km, 11 min, tx: Meerut South | ₹30, 6.3 km, 10 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `mes-colony <-> shatabdi-nagar` | ₹30, 8.2 km, 12 min, tx: Meerut South | ₹30, 8.2 km, 12 min, tx: Meerut South | ₹30, 8.6 km, 12 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `modinagar-north <-> modipuram` | ₹90, 30.2 km, 35 min | ₹90, 30.2 km, 35 min | ₹80, 32.2 km, 29 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `modinagar-south <-> modipuram` | ₹100, 34.2 km, 39 min | ₹100, 34.2 km, 39 min | ₹90, 36.2 km, 32 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `modipuram <-> muradnagar` | ₹120, 41.1 km, 46 min | ₹120, 41.1 km, 46 min | ₹110, 43 km, 36 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `modipuram <-> partapur` | ₹60, 19.3 km, 23 min, tx: Meerut South | ₹60, 19.3 km, 23 min, tx: Meerut South | ₹60, 18.5 km, 19 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `modipuram <-> rithani` | ₹50, 17.5 km, 21 min, tx: Meerut South | ₹50, 17.5 km, 21 min, tx: Meerut South | ₹50, 17 km, 18 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `partapur <-> shatabdi-nagar` | ₹20, 3.6 km, 7 min, tx: Meerut South | ₹20, 3.6 km, 7 min, tx: Meerut South | ₹20, 3.6 km, 8 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
| `rithani <-> shatabdi-nagar` | ₹20, 1.8 km, 5 min, tx: Meerut South | ₹20, 1.8 km, 5 min, tx: Meerut South | ₹20, 2.1 km, 7 min (Direct) | `routes/*.html` + NCRTC Fare Matrix (`data/rrts-kb.json`) & `data/rrts.json` Graph |
