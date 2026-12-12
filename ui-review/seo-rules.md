# SEO Rules & Guidelines — Delhi Metro Station Pages (Phase 2)

Compiled from Google Search Central documentation (`developers.google.com/search/docs`) and Schema.org (`schema.org/TrainStation`).

---

## 1. Google Search Central Guidelines Applied

### 1.1 Title Links Best Practices
- **Source:** Google Search Central — *Influencing your title links in search results*.
- **Rules applied:**
  1. Every station page has a unique, concise, descriptive `<title>` element in `<head>`.
  2. Front-load the station name and intent: `[Station] Metro Station`.
  3. Target **50–60 characters** (never truncate mid-word). For long station names (e.g., `Millennium City Centre Gurugram`), shorten the suffix cleanly (`[Station] Metro Station – Lines & Gates`) or omit the brand suffix when it would exceed 60 chars.
  4. **No keyword stuffing** (no repeated "Delhi Metro Route Fare Map Timings Guide" lists).
  5. **No year in title** unless content is explicitly dated.
  6. **No facts in the title that vary by direction** or could be contradicted on the page (no hardcoded fare ranges or single-direction timings).
  7. Match `<h1 class="rp-title">` (`[Station] Metro Station`) to the title's primary intent.

### 1.2 Meta Descriptions & Snippets
- **Source:** Google Search Central — *Control your snippets in search results*.
- **Rules applied:**
  1. Unique per station, **120–155 characters**.
  2. Built strictly from **verified KB facts rendered on the page** (lines served, interchange status, platform count, gate count, earliest/latest verified first/last train across directions, area/PIN if verified).
  3. Zero hype, zero generic boilerplate (`"Planning your journey from..."`), zero unverified facts.
  4. **Thin-data fallback template** (when gates/timings/PIN are unverified or missing): concisely state verified station name, system (`Delhi Metro`), line(s) served, layout (`elevated` / `underground` / `at-grade`), and neighboring station names — still 120–155 chars and unique per station.

### 1.3 Canonical URLs & Duplicate Consolidation
- **Source:** Google Search Central — *Consolidate duplicate URLs*.
- **Rules applied:**
  1. Keep an absolute, self-referential `<link rel="canonical" href="https://metroguideindia.com/delhi-metro/stations/<slug>.html"/>` in `<head>`.
  2. Freeze every existing URL and filename (no renaming, no `noindex` added).
  3. Keep `og:title`, `og:description`, `og:url`, `og:type`, and `twitter:*` tags consistent with `<title>`, `<meta name="description">`, and canonical URL.

### 1.4 General Structured Data Guidelines & JSON-LD
- **Source:** Google Search Central — *General structured data guidelines*; Schema.org definitions.
- **Rules applied:**
  1. JSON-LD must represent **only content visible on the page** (no hidden facts, no placeholder strings, no empty objects/arrays).
  2. Valid JSON, valid Schema.org types and properties, no duplicate JSON-LD blocks of the same entity.
  3. **`BreadcrumbList`**: Matches the visible `<nav class="breadcrumb-nav">` trail item-for-item (`Home` → `Delhi Metro` → `Stations` → `[Station]`), sequential `position` 1–4, absolute `item` URLs.
  4. **`TrainStation`** (`Thing > Place > CivicStructure > TrainStation`):
     - `name`: `[Station] Metro Station`
     - `url`: self-referential canonical URL
     - `description`: concise verified summary matching the page overview
     - `address` (`PostalAddress`): included **only** when KB has verified address components (`addressLocality` / `addressRegion` / `postalCode` / `streetAddress` — never invent a PIN or street).
     - `geo` (`GeoCoordinates`): included **only** when KB has verified `lat` and `lng` (never empty or `0`).
     - `openingHours` / `openingHoursSpecification`: **omitted** unless the KB has verified station-wide operating hours (per-direction train timings do not equal station opening hours).
     - `amenityFeature` (`LocationFeatureSpecification`): included **only** for verified facilities/features shown on the page (e.g., verified parking availability, verified tactile path / helpdesk / ATM / lifts / toilets).
     - `containedInPlace`: `Delhi Metro` / city where verified.
  5. **`FAQPage`**:
     - Note: Google restricted FAQ rich results to authoritative government/health sites (Aug/Sep 2023) and subsequently deprecated FAQ rich results (May 2026), so **do not rely on `FAQPage` for SERP rich snippets**.
     - Still include valid `FAQPage` JSON-LD **only** when the page has visible `<details>/<summary>` FAQs, and ensure every `Question.name` and `acceptedAnswer.text` matches the visible FAQ text **word-for-word** from the exact same computed KB values.

### 1.5 People-First Content & Scaled Content Abuse Policy
- **Source:** Google Search Central — *Creating helpful, reliable, people-first content*; *Spam policies for Google web search (Scaled content abuse)*.
- **Rules applied:**
  1. Every page must deliver genuine, station-specific utility (interactive route planner pre-filled with the station, exact neighbouring station links, verified platform directions & timings, verified gates, matching route-page cards, verified accessibility/parking/facilities).
  2. **Never pad thin pages with filler** ("commonly available", "typically", "around 20–40 cars", generic gate descriptions). Omit sections that have no verified data, and report thin pages in `/ui-review/data-gaps.md` for human data supply.
  3. **Zero duplicated generic descriptions** across stations; every descriptive sentence is generated from station-specific verified KB attributes.

---

## 2. Site-Wide Uniqueness & Validation Checks
- Zero duplicate `<title>` tags across all station pages.
- Zero duplicate `<meta name="description">` tags across all station pages.
- Zero duplicate `<h1>` tags across all station pages.
- Flag near-duplicate / thin pages (stations lacking verified gates, timings, address, and route cards) in `/ui-review/data-gaps.md`.
- Every computed fact (opened year, platform count, gate count, earliest/latest train, route card fare/time/stops/interchanges) has **one single source of truth** and matches across `<title>`, `<meta>`, quick facts, tables, cards, FAQs, and JSON-LD.
