# Google Search Central & Schema.org SEO Rules (Bengaluru Namma Metro Route Pages)

Source: Official Google Search Central documentation (`developers.google.com/search/docs/...`) reviewed 2026-12-13 + Schema.org specifications.

## 1. Title Links (`developers.google.com/search/docs/appearance/title-link`)
- Google builds SERP title links primarily from `<title>`, `<h1>`, `og:title`, and anchor text.
- `<title>` must be unique, descriptive, concise, and free of boilerplate repetition or keyword stuffing; half-empty or inaccurate titles risk rewriting.
- Tier 1 (and live ranking) titles remain identical to baseline unless containing a verified factual error; non-Tier 1 titles follow `[A] to [B] Metro: Route, Fare (₹X) & Timings` with verified integer fares. Every title change (old vs new) is logged in `/seo-baseline/bengaluru/title-meta-changes.md` for approval before Stage B.

## 2. Snippets & Meta Descriptions (`developers.google.com/search/docs/appearance/snippet`)
- Google uses `<meta name="description">` when it accurately summarizes page intent better than page excerpts, and respects `robots` directives (`index, follow, max-snippet:-1, max-image-preview:large`).
- Descriptions must stay unique across all 681 route pages, be built strictly from verified KB facts, and avoid unverified or contradictory values.
- Core route facts, schedules, stops, fares, and FAQs must stay in plain static HTML (never hidden behind JS or tabs; avoid `nosnippet` on core answer blocks).

## 3. Structured Data General Guidelines (`developers.google.com/search/docs/appearance/structured-data/intro`)
- JSON-LD must be syntactically valid and match visible HTML content word-for-word (no empty fields, no hidden/unverified properties, no contradictions).
- Replace invalid Schema.org type `TransitTrip` from the template draft with valid `TrainTrip` (`departureStation`, `arrivalStation`, `provider`), alongside `BreadcrumbList` and `FAQPage`. Include `TrainStation` `address`/`geo` only from verified coordinates/addresses.

## 4. BreadcrumbList (`developers.google.com/search/docs/appearance/structured-data/breadcrumb`)
- Output `BreadcrumbList` reflecting exact visible breadcrumb hierarchy: `Home` -> `Bengaluru Metro` -> `Routes` -> `[Origin] to [Destination]`.

## 5. FAQPage (`developers.google.com/search/docs/appearance/structured-data/.../faqpage`)
- Visual FAQ rich results in Google Search are restricted to eligible authoritative government/health domains, so `FAQPage` JSON-LD primarily supports semantic parsing and answer engines.
- Every baseline FAQ question and verified answer must remain in BOTH visible `<details>` HTML and `FAQPage` `mainEntity` with exact parity; new KB-driven FAQs are strictly additive.

## 6. Spam Policies — Scaled Content Abuse (`developers.google.com/search/docs/essentials/spam-policies`)
- Programmatic city-corridor route pages are compliant only when each URL provides genuine, unique, utility-first data (verified exact stops, segment distances, transfer walking time & level changes at Majestic/RV Road, official BMRCL fare slabs, station gate landmarks, platform directions, parking/feeder details, commuter savings) rather than empty thin text or padded synonyms.
- Unverified data (app cab/auto/two-wheeler time & cost) must explicitly state `"Check app quote"` / `"Check live traffic"`; under-construction lines (Pink Line Nagawara underground / Blue Line Airport) get no invented route pages.

## 7. Creating Helpful, People-First Content (`developers.google.com/search/docs/fundamentals/creating-helpful-content`)
- Lead above the fold with answer-first summary metrics (line pill, distance, token/smart card fare, estimated time, frequency, boarding platform, Mon–Sat & Sunday timings), interactive/static full station sequence, gate blueprint, and commuter calculators so travelers complete their goal without bouncing back to Search.
