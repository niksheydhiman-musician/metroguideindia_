# Google Search Central & Schema.org SEO Rules (RRTS / Meerut Station Pages)

Source: Official Google Search Central documentation (`developers.google.com/search/docs`) reviewed 2026-12-12 and Schema.org specifications.

## 1. Title Links
- Every station page must have a unique, accurate, descriptive `<title>` reflecting the station and its transit corridor.
- Avoid keyword stuffing, vague labels, or duplicate boilerplate titles across station pages.
- Existing `<title>` elements are **protected baseline items** — never alter a station's `<title>` without explicit user approval (especially any Tier 1 page).

## 2. Meta Descriptions & Snippets
- Every `<meta name="description">` must remain unique, descriptive, and aligned with the page's visible content.
- Include `<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">` identically to the updated RRTS route pages to preserve full snippet and image-preview eligibility without restricting indexing.
- All station content (timings, platforms, gates, parking, amenities, popular routes, corridor map, FAQs) must live in static HTML and remain readable with JavaScript disabled. Never hide content behind JS-only tabs.

## 3. Structured Data General Guidelines
- All JSON-LD blocks must strictly represent visible HTML content on the page with zero contradictions, zero empty properties, and zero unverified claims.
- Only include `address`, `geo`, `telephone`, and station identifier properties (`identifier` / `TrainStation`) when verified in the KB.

## 4. `BreadcrumbList` Structured Data
- Provide a `BreadcrumbList` JSON-LD matching the visible breadcrumb hierarchy (`Home → Namo Bharat → Stations → [Station Name]`), with required `itemListElement` entries containing `position`, `name`, and `item`.

## 5. `FAQPage` Structured Data (Restricted Rich Results)
- Google restricts visual `FAQPage` rich results in Search to well-known, authoritative government and health websites; however, valid `FAQPage` JSON-LD remains valuable for semantic clarity and AI/answer-engine citations when paired 1:1 with visible HTML `<details>` FAQ items.
- Retain 100% of baseline FAQ questions and answers (fixing factual errors only when logged in `value-changes.md`), ensure every JSON-LD FAQ appears visibly in static HTML, and add only KB-verified FAQs.

## 6. `TrainStation` Structured Data
- Use Schema.org `TrainStation` with verified `@id`, `name`, `url`, `description`, `containedInPlace`, `provider` (`NCRTC`), `geo` (`latitude`, `longitude`), verified `address` (`PostalAddress`), verified `openingHoursSpecification` or `identifier` (station code), and verified `amenityFeature` entries matching visible station cards.

## 7. Spam Policies & People-First Content
- **Avoid Scaled Content Abuse & Doorway Spam:** Each of the 22 station pages must deliver genuine station-specific utility (exact station code, platform directions, verified exits/gates, verified parking slot capacities and regional Delhi vs UP tariffs, multi-modal interchange & feeder bus connections, Superfast halt status, and route-page-matched popular route cards).
- **No Cloaking / Hidden Text:** Visible HTML and JSON-LD must match identically for users and crawlers.
- **No Unapproved Link Removal:** Preserve 100% of baseline internal links (superset invariant) and add helpful additive links (previous/next stations, interchange stations, popular route guides, `/namo-bharat/` hub).
