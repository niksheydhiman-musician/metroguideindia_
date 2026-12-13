# Namma Metro (Bengaluru) Data Gaps

**Audit Date:** 2026-12-13  
**KB File:** `/data/namma-metro-kb.json`  

## 1. Existing Route Page Coverage Gaps
- **Missing Alias in Legacy `generate_bengaluru_routes.py`:** All **20** `pattandur-agrahara-to-*.html` route pages fail in legacy `generate_bengaluru_routes.py` because `ALIASES["pattandur-agrahara"]` pointed to `"pattandur-agrahara"` instead of station ID `"pattanduru-agrahara"`. Fixed in `/data/namma-metro-kb.json` `stationMappings`.
- **Pink Line Phase 1 (Operational Nov 14, 2026):** 6 elevated stations (`Kalena Agrahara` to `S.G. Palya / Tavarekere`, `7.5 km`) are operational in the KB with `Jayadeva Hospital` interchange (`Yellow`/`Pink`), while the 12 underground Nagawara extension stations remain under construction. Zero existing HTML files in `/bengaluru-metro/routes/` belong to Pink Line; per Hard Rules (freeze existing URLs/filenames, no new pages for under-construction lines), no new Pink Line route files are added.
- **Blue Line (Airport Corridor):** Under construction (targeted May 2027); existing hybrid airport pages (`bommasandra-to-airport.html`, `electronic-city-to-airport.html`, `kr-puram-to-airport.html`, `silk-board-to-airport.html`) remain Metro-portion + BMTC Vayu Vajra bus guidance.

## 2. Unverified / Missing Official BMRCL Fields
- **Exact Per-Segment Track Distances:** `bmrc.co.in` publishes corridor totals (`43.49 km` Purple, `33.46 km` Green, `19.15 km` Yellow, `7.5 km` Pink Phase 1) and distance-slab fares, not individual adjacent-station track distances. `data/namma-metro-kb.json` retains `interstationDistances` from `data/bengaluru.json` (`interstationDistances` flagged `verified: false`) so route pages and the live route planner remain 100% consistent.
- **Exact Per-Station Intermediate Timings:** `bmrc.co.in` and official line timetables publish terminal first/last departures (`Purple`: 05:00/04:15 Mon–Sun 07:00–23:05; `Green`: 05:00–23:00 / Sun 07:00–23:00; `Yellow`: 05:05 Mon / 06:00 Tue–Sat / Sun 07:00, last 23:55 RV Road / 22:42 Bommasandra), not verified intermediate platform timestamps for all 88 stations. Pages display verified corridor-level terminal hours with advisories to confirm station-specific first/last trains.
- **App Cab, Auto Rickshaw & Two-Wheeler Time/Cost:** No verified real-time fare/duration feed exists for road modes; comparison tables retain `"Check app quote"` / `"Check live traffic"` (never fabricated).
- **Per-Station Washroom / Water / Food Kiosk Inventory:** Not individually published per station by BMRCL; station amenities use honest conditional wording (e.g. "Ask station staff for locations", "Availability varies by station").
- **GSC Traffic File (`/seo-baseline/gsc-pages.csv`):** Not present in repository; highest-traffic route candidates (top corridors & blueprint) treated conservatively in Stage A/B without modifying Tier-1/rankings safely.
