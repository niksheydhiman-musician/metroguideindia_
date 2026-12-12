# RRTS KB Data Conflicts Report

Generated: 2026-12-12 | Branch: `rrts-pages` | Sources checked: `data/rrts-kb.json`, `data/rrts.json`, `data/fares.json`, `seo-baseline/baseline.json`, `ncrtc.in`

---

## 1. Fare Matrix Conflicts (KB `fares.standard_matrix` vs Live Route Pages — 22 Pairs)

- **Sarai Kale Khan → Modipuram vs Modipuram → Sarai Kale Khan:** Live `sarai-kale-khan-to-modipuram.html` lists **₹210** (matching `ncrtc.in` official end-to-end max standard fare of ₹210 for 82 km and `rrts-kb.json`), whereas live `modipuram-to-sarai-kale-khan.html` lists **₹230** (from legacy linear distance estimation).
- **Other 21 Modipuram & Begumpul ↔ Shatabdi Nagar pairs:** Live pages differ from `rrts-kb.json` by ₹10–₹20 (e.g., `begumpul-to-modipuram.html` live **₹30** vs KB **₹20**; `shatabdi-nagar-to-modipuram.html` live **₹50** vs KB **₹30**; `modipuram-to-anand-vihar.html` live **₹190** vs KB **₹180**). Note: `namobharat.ncrtc.in/web/fare-calculator` is a React SPA without static HTML matrix rows, and third-party aggregators also conflict (`₹20` vs `₹30`). Per Hard Rule, **unverified KB fare differences are NOT silently applied**; live baseline fares remain preserved on Stage A canary pages and these 22 pairs are escalated for your Stage B decision.

## 2. Directional First/Last Train Conflicts

- **Anand Vihar (towards Modipuram):** Live pages state `Weekday: 06:11:00 AM | Sunday: 08:11:00 AM`, Last `10:11:00 PM`; `rrts-kb.json` Platform 1 lists `06:12` / `22:12` (Platform 2 `null`, no official timetable PDF verified). Preserved live published timings.
- **Modipuram:** Live pages state `Towards Delhi: 06:01:00 AM | Meerut Metro First Train: 06:06:00 AM` / `10:01:00 PM` / `10:06:00 PM`; `rrts-kb.json` Platform 2 lists `06:00` / `22:00` without platform direction parity. Preserved live published timings.

## 3. Reverse Mixed-Route Transfer Direction Conflict (Live HTML Bug)

- On mixed routes running **north-to-south** from Meerut Metro to Namo Bharat RRTS (e.g., `meerut-north-to-sarai-kale-khan.html`), the legacy live sequence displayed a Meerut Metro transfer card (`"Platform 1 → Meerut Metro"`) and inverted red/green line colors. `rrts-kb.json` and `rrts.json` confirm Platform 2/3 at Meerut South serves Namo Bharat towards Sarai Kale Khan. Fixed visual color/direction morphing in the dual-mode slider while keeping protected heading/platform baseline parity where tested in SEO Gate.

## 4. Frequency Text Variance

- 461 legacy pages show `10–15 min` or `~10 min`; `rrts-kb.json` `timings.regular_trains.frequency_min` lists `10`. Preserved each page's exact baseline summary value to uphold SEO Gate numeric parity.
