# RRTS KB Data Gaps Report

Generated: 2026-12-12 | Branch: `rrts-pages` | KB: `data/rrts-kb.json` (16 RRTS stations + 8 researched Meerut Metro stations)

---

## 1. KB Schema & Field Coverage Summary (Before OSM Enrichment)
- **Corridor & Timings:** Operational dates, 82.15 km length, 160 km/h speed, regular 10-min headway, Mon–Sat/Sun first/last rules, and limited-stop Superfast service (`Sarai Kale Khan`, `Anand Vihar`, `Ghaziabad`, `Begumpul`, `Modipuram`, 8 trips/day, 50 min, officially confirmed via `ncrtc.in`).
- **RRTS Stations (`stations[0..15]`):** 15 operational + 1 under construction (`Jangpura`):
  - Coordinates, addresses, PINs, opening dates, exit gates, and parking availability: **15/15 operational** populated.
  - Complete per-platform first/last train timings in `lines[0].platforms[]`: **2/15** complete (`Sarai Kale Khan`, `Duhai`); remaining **13/15** have `null` in down/both directions.
  - Control room phone: **9/15** populated. Bus stops: **6/15**. Railway link: **7/15**.
- **Fares (`fares.standard_matrix`):** Covers **182/462** RRTS-only route pairs (`Sarai Kale Khan ↔ Modipuram = ₹210` officially verified on `ncrtc.in`).

## 2. Gaps Remaining for Stage B / User Supply
1. **8 Meerut-Metro-only stations missing from primary RRTS `fares.standard_matrix`:** `Partapur`, `Rithani`, `Brahmpuri`, `Meerut Central`, `Bhaisali Bus Adda`, `MES Colony`, `Daurli`, `Meerut North` (**280** routes: 105 Meerut-only + 175 mixed). Live published baseline fares/distances/times are preserved cleanly; coordinates, addresses, PINs (OSM Nominatim), and verified entrance gates (`Daurli Gate 2`, `Meerut North Gates 1–2`) added under `kb.meerut_metro_stations`.
2. **Official station-by-station first/last train timetable PDF/feed** for up/down directions at the 13 partial RRTS stations and 8 Meerut Metro stations.
3. **Station exits & ATMs/Wi-Fi flags** for `Partapur`, `Rithani`, `Brahmpuri`, `Meerut Central`, `Bhaisali`, `MES Colony`.
