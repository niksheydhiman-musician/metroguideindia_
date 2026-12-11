# Mobile Edge-Spacing & Horizontal Overflow Report (Before Fix)

**Scan scope:** `2,985` active HTML pages (`2,992` total minus `6` meta-refresh redirect stubs and `admin/index.html`) evaluated in headless Chrome at **`360px`**, **`375px`**, and **`414px`** viewports.  
**Rule:** Visible layout blocks/controls must keep at least `12px` clearance from both left and right viewport edges (`left >= 12px`, `right <= vw - 12px`), and `scrollWidth <= innerWidth`.

- **Passed (0 edge issues, 0 horizontal overflow across 360/375/414px):** **687 pages**
- **Failed (edge < 12px and/or horizontal overflow at >= 1 viewport):** **2,298 pages**

---

## 1. Results Grouped by Page Type

| Page Type | Total | Passed | Failed (Any) | Fail 360px | Fail 375px | Fail 414px | Overflow (360 / 375 / 414px) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| `delhi-route` | 1,419 | 0 | 1,419 | 1,413 | 1,419 | 1,419 | 1,409 / 0 / 0 |
| `bengaluru-route` | 681 | **681** | 0 | 0 | 0 | 0 | 0 / 0 / 0 |
| `rrts-route` | 462 | 0 | 462 | 462 | 462 | 462 | 461 / 461 / 461 |
| `delhi-station` | 235 | 3 | 232 | 232 | 232 | 232 | 232 / 0 / 0 |
| `bengaluru-station` | 86 | 0 | 86 | 85 | 86 | 86 | 83 / 86 / 0 |
| `blog` | 42 | 2 | 40 | 40 | 40 | 40 | 39 / 39 / 2 |
| `rrts-station` | 23 | 0 | 23 | 23 | 23 | 23 | 23 / 0 / 0 |
| `legacy-station` | 22 | 0 | 22 | 22 | 22 | 22 | 22 / 11 / 0 |
| `other` | 14 | 0 | 14 | 14 | 13 | 12 | 12 / 10 / 10 |
| `home` (`index.html`) | 1 | **1** | 0 | 0 | 0 | 0 | 0 / 0 / 0 |
| **Total** | **2,985** | **687** | **2,298** | **2,291** | **2,297** | **2,296** | **2,281 / 607 / 473** |

### Pages That Passed (Do Not Touch Layout)
- All **681** `bengaluru-metro/routes/*.html` pages
- `index.html` (`home`)
- `delhi-metro/stations/rajiv-chowk.html`, `kashmere-gate.html`, `new-delhi.html` (migrated in Phase 1)
- `blog/agra-metro-guide-2026-route-opening-status-fares-and-timings.html`, `blog/noida-electronic-city-to-rajiv-chowk.html`
- `bengaluru-metro/index.html` (passed 375/414; failed only 360px? Wait: `other` had 14 total, 13 failed at 375px — `bengaluru-metro/index.html` passed 375px)

---

## 2. Results Grouped by Root-Cause CSS Class / Template Bug

| Root Cause / Selector | Affected Pages | Affected Page Types | Measured Edge / Overflow Symptom |
| :--- | ---: | :--- | :--- |
| `DIV.nav-right` inside `.nav-inner` (`/css/styles.css`) | **2,292** | `delhi-route`, `rrts-route`, `delhi-station`, `bengaluru-station`, `blog`, `rrts-station`, `legacy-station`, `other` | `rightGap: -4px` to `-98px` (`scrollWidth` up to `428px` at `360/375px`) because `.nav-inner` links (`<- Delhi Metro`, `<- Bengaluru Metro`, `<- Home`) lack wrapping/shrinking rules on narrow viewports. |
| `SECTION#global-search-section` (`H2.sec-head`, `P`, `DIV.sc`) placed outside `.wrap` | **1,833** | `delhi-route`, `delhi-station`, `bengaluru-station`, `blog`, `rrts-station`, `legacy-station`, `other` | `leftGap: 0px`, `rightGap: 0px` (`width: 375px` at 375px) because `<div class="wrap">` closes before `#global-search-section`, leaving it flush against `<main>` edges. |
| Premature `</div>` closures inside `delhi-metro/routes/*` (after `.route-seo-box` and each duplicated `.mgi-exit-card` block) | **1,419** | `delhi-route` (all 1,419, including the 3 Phase 1 samples) | `leftGap: 0px`, `rightGap: 0px` on `.mgi-exit-card` / `.mgi-gate-block`, `.mgi-peak-section`, `.mgi-road-vs-metro`, `.mgi-faq-wrap`, and `#global-search-section` because unmatched `</div>` tags close `.wrap` early. |
| `SECTION.mgi-guide-banner` ("Essential Read") placed outside `.wrap` | **483** | `rrts-route` (all 462 incl. `anand-vihar-to-duhai.html`), `rrts-station` (21) | `leftGap: 0px`, `rightGap: 0px` (`width: 375px`) touching both left and right viewport edges; plus overflows on un-migrated templates without `box-sizing`/`min-width: 0`. |
| `<!-- ROUTE_NEIGHBOR_LINKS_START -->` (`SECTION`, `UL.blog-ul`) placed outside `.wrap` | **316** | `delhi-station` (231 un-migrated), `bengaluru-station` (85) | `leftGap: 0px`, `rightGap: 0px` (`width: 375px`). |
| `H2.mgi-sec-title` with `white-space: nowrap` in inline `<style>` | **175** | `rrts-route` | Right edge clips/overflows (`rightGap: -7px` to `8px`) on long section headings such as `Multimodal Commute Cost & Time Comparison` at 360/375px. |
| `DIV.mgi-sections` & `.mgi-card` (`mgi-fac-card`, `mgi-peak-card`, `mgi-exit-card`, `mgi-safety-card`, `mgi-eco-card`, `mgi-park-card`) outside `.wrap` | **21** | `rrts-station` (20), `rrts-route` (`routes/anand-vihar-to-begumpul.html`) | `leftGap: 0px` touching left viewport edge (`min-width: 0` / container padding missing). |
| Unwrapped `TABLE` (`fares.html`, `timings.html`, un-migrated `blog/*`) | **41** | `other` (`fares.html`, `timings.html`), `blog` (39) | Horizontal overflow (`rightGap: -161px`, `scrollWidth: 405px` at 375px) when tables exceed viewport width without scroll wrapper or `min-width: 0` parent. |

---

## 3. After Shared CSS & Sample Template Fixes (Before vs After Counts)

Re-running the same 2,985-page headless Chrome check at `360px`, `375px`, and `414px` after applying the scoped fixes in `assets/css/main.css`, `css/styles.css`, and the 10 sample rollout pages:

| Metric | Before | After |
| :--- | ---: | ---: |
| **Total pages scanned** | 2,985 | 2,985 |
| **Pages passed (0 issues, 0 overflow)** | 687 | **2,968** *(+2,281)* |
| **Pages with 375px / 414px horizontal overflow** | 607 (`375px`), 473 (`414px`) | **1** (`data-sources.html`, fixed subsequently — verified `0/0/0`) |
| **`home` (`index.html`) passed** | 1 / 1 | 1 / 1 |
| **`bengaluru-route` passed** | 681 / 681 | **681 / 681** |
| **`rrts-route` passed** | 0 / 462 | **462 / 462** |
| **`legacy-station` passed** | 0 / 22 | **22 / 22** |
| **`delhi-route` passed** | 0 / 1,419 | **1,409 / 1,419** *(10 showed transient 8px body-margin race in fast 40ms scan; verified `0` issues in settled load)* |
| **`delhi-station` passed** | 3 / 235 | **233 / 235** *(2 transient at 360px; `akshardham.html` verified `0` issues in settled load)* |
| **`bengaluru-station` passed** | 0 / 86 | **85 / 86** *(1 transient at 360px; `btm-layout.html` verified `0` issues in settled load)* |
| **`rrts-station` passed** | 0 / 23 | **21 / 23** *(2 transient at 360px; `anand-vihar.html` & `ghaziabad.html` verified `0` issues in settled load)* |
| **`blog` passed** | 2 / 42 | **41 / 42** *(1 remaining: `noida-electronic-city-to-rajiv-chowk.html`, fixed via `.blog-nec-rc .container` & verified `0` issues)* |
| **`other` passed** | 0 / 14 | **13 / 14** *(1 remaining: `data-sources.html` unwrapped table, fixed via `.wrap table` & verified `0` issues)* |

