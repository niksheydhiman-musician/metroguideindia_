# RRTS & Meerut Metro Station Pages — SEO Improvements Log (Stage A)

Generated: 2026-12-12 | Branch: `rrts-stations`

---

| Page Scope | Improvement | Before | After | Status |
|---|---|---|---|---|
| All 3 Stage A pages | Add `robots` meta directive | Missing `<meta name="robots">` | `<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">` matching RRTS route pages | Applied |
| All 3 Stage A pages | `BreadcrumbList` JSON-LD & visible breadcrumb | Missing on all 3 station pages | Visible `<nav class="mgi-breadcrumb">` + matching `BreadcrumbList` JSON-LD (`Home → Namo Bharat → Stations → [Station]`) | Applied |
| All 3 Stage A pages | `TrainStation` JSON-LD accuracy | Generic `Nearby Landmarks` listing all 22 stations; missing verified `identifier` / `address` / `telephone` / `amenityFeature` | Verified station code (`identifier`), `PostalAddress`, verified `geo`, verified `telephone` (Control Room), and `amenityFeature` matching visible cards | Applied |
| `anand-vihar.html`, `partapur.html`, `sarai-kale-khan.html` | Visible FAQ parity with `FAQPage` JSON-LD | `anand-vihar.html` had 6 visible FAQs vs 4 different JSON-LD FAQs; `partapur.html` & `sarai-kale-khan.html` had 0 visible FAQs in HTML | All baseline visible + JSON-LD FAQs unified in static `<details>` accordions + additive verified Superfast FAQ, synced 1:1 with `FAQPage` JSON-LD | Applied |
| All 3 Stage A pages | Additive internal links | `partapur.html` had 0 route links; none had prev/next station links or corridor map links | Preserved 100% baseline links + added previous/next station links, all 22 corridor station links, all 21 outgoing + 21 incoming route links (with exact route-page fare/time/distance), and `/namo-bharat/stations/` | Applied |
| All 3 Stage A pages | Visible KB freshness stamp | None | `Last updated: 2026-12-12` in hero + `Updated 2026-12-12` in Superfast ticker | Applied |
| All 3 Stage A pages | Shared tokenized CSS/JS & zero CLS | Inline `<style>`, `style=` attributes, Google/Tabler CDNs, emoji UI, dynamic planner injection causing CLS `0.0503` | Unified `/assets/css/main.css` + `/assets/css/rrts.css`, SVG icon sprite, self-hosted `Inter`, static HTML hero planner (`From` pre-filled), shared `stationPagePlanner.js`, `station-page.js`, `rrts-route.js`, zero `style=`, zero overflow at 375px | Applied |
| `anand-vihar.html`, `partapur.html`, `sarai-kale-khan.html` | Sequential heading hierarchy (`Safety Tips`) | `h2` ("Safety Tips") skipped `h3` directly to `h4` ("Mind the gap", etc.) causing Lighthouse Accessibility 94–95 | Changed safety tip card titles to `<h3>` with identical visual styling (`h1 -> h2 -> h3`), raising Lighthouse Accessibility to 100 | Applied |
