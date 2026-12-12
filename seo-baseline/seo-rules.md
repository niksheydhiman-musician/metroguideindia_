# Google Search Central & Schema.org SEO Rules (RRTS / Meerut Route Pages)

Source: Official Google Search Central documentation reviewed 2026-12-12 + Schema.org specifications.

## 1. Prime Directive & Scaled Content / People-First Compliance
- **Avoid Scaled Content Abuse:** All 462 route pages must deliver genuine route-specific utility (exact station sequence, transfer platform instructions, station-specific parking/amenities/exits from verified NCRTC/OSM sources, distance-computed commuter & carbon savings) rather than thin boilerplate swaps.
- **Helpful, People-First Content:** Answer the traveler's intent above the fold (`A → B`, corridor pills, distance, fare, estimated time, headway, full stop sequence). Never rewrite or truncate passages already earning Google AI Overview citations.

## 2. Title Links Best Practices
- `<title>` must be unique, accurate, descriptive, and front-loaded with the route intent.
- Existing ranking `<title>` tags **must not be shortened or rewritten** (protected baseline parity unless explicitly approved for Tier 1).

## 3. Meta Descriptions & Snippets
- Keep existing `<meta name="description">` and `robots` (`index, follow, max-snippet:-1, max-image-preview:large`) intact so live SERP snippets and AI citation spans remain unaffected.
- Avoid hidden-in-tabs or JS-injected core text: all content must be present in static HTML and readable with JavaScript disabled.

## 4. Structured Data Guidelines, `TrainTrip`, `BreadcrumbList`, `FAQPage`
- **Format:** JSON-LD matching visible HTML content **word-for-word** (zero empty properties, zero contradictions).
- **`TrainTrip` (replacing invalid `TransitTrip`):** Use Schema.org `TrainTrip` (`departureStation`, `arrivalStation`, `provider`) which shares the same station/provider semantics as valid `TrainTrip` structured data without invalid type errors.
- **`BreadcrumbList`:** Reflect exact visible breadcrumb hierarchy (`Home → Routes → Origin to Destination`).
- **`FAQPage`:** Keep valid JSON-LD `FAQPage` matching every visible FAQ item word-for-word for semantic clarity and answer engines, noting Google restricts visual FAQ rich results to eligible authoritative domains.

## 5. Canonical, Duplicate Prevention & Internal Linking
- Self-referential `<link rel="canonical">` preserved verbatim on every page; never add `noindex` or redirects.
- Additive-only internal links: retain 100% of baseline internal links (superset invariant) and add verified origin/destination station links (`/namo-bharat/stations/...`), reverse route link, related routes, and RRTS hub (`/namo-bharat/`).
