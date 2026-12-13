# RRTS & Meerut Metro Station Pages — Data Gaps Report

Generated: 2026-12-12 | Branch: `rrts-stations` | KB: `data/rrts-kb.json`

---

## 1. Station Coverage Inventory
- **Existing station HTML pages (`/namo-bharat/stations/*.html`, excluding `index.html`):** **22 pages** (`anand-vihar.html`, `begumpul.html`, `bhaisali-bus-adda.html`, `brahampuri.html`, `daurli.html`, `duhai.html`, `ghaziabad.html`, `guldhar.html`, `meerut-central.html`, `meerut-north.html`, `meerut-south.html`, `mes-colony.html`, `modi-nagar-north.html`, `modi-nagar-south.html`, `modipuram.html`, `murad-nagar.html`, `new-ashok-nagar.html`, `partapur.html`, `rithani.html`, `sahibabad.html`, `sarai-kale-khan.html`, `shatabdi-nagar.html`).
- **Hub/index page (left untouched):** `/namo-bharat/stations/index.html`.
- **KB stations without a station page:** **2** — `Jangpura` (status: `under_construction`) and `Duhai Depot` (`AS2`, spur station).
- **Station pages without a KB entry:** **0** (all 22 station pages map to either `kb.stations[]` [14 operational main-corridor RRTS/interchange stations] or `kb.meerut_metro_stations[]` [8 Meerut Metro stations]).
- **GSC traffic file (`/seo-baseline/gsc-pages.csv`):** **Not present** in repository; no pages auto-marked Tier 1 from GSC CSV (all baseline titles, descriptions, headings, FAQs, and links remain protected).

---

## 2. KB Schema & Field Coverage (`data/rrts-kb.json`)
### A. Primary RRTS Stations (`stations[0..15]`, 15 operational + 1 under construction)
- `code`, `location.lat/lng`, `location.pincode`, `structure.opened_on`, `exits[]`, `facilities.parking.available`: **15/15 operational** populated.
- `facilities.parking.two_wheeler_capacity` & `four_wheeler_capacity`: **14/15 operational** populated (missing `Duhai Depot` `AS2` slot counts).
- `lines[0].previous_station` & `next_station`: **16/16** populated.
- `lines[0].platforms[].first_train` / `last_train`: **3/15 operational** complete (`Sarai Kale Khan`, `Duhai`, `Modipuram` down); **12/15** partial or `null` (`New Ashok Nagar` up-only, `Anand Vihar` up-only, remaining 10 RRTS stations `null`).
- `facilities.station_control_room_phone`: **11/15 operational** populated after official `ncrtc.in` verification added `Anand Vihar` (`9289928746`) and `Sahibabad` (`9289928704`). Still missing for **4/15** (`New Ashok Nagar`, `Modi Nagar North`, `Begumpul`, `Modipuram`).
- `connectivity.bus_stops`: **6/15 operational** populated (missing for `Guldhar`, `Duhai`, `Duhai Depot`, `Muradnagar`, `Modi Nagar South`, `Modi Nagar North`, `Meerut South`, `Shatabdi Nagar`, `Begumpul`).
- `connectivity.railway_station`: **7/15 operational** populated (only stations near rail hubs).
- `nearby_places`: **13/15 operational** populated (missing `Modi Nagar North`, `Modipuram`).

### B. Meerut Metro-Only Stations (`meerut_metro_stations[0..7]`, 8 stations)
- `code` (`A11`, `A12`, `A14`, `A15`, `A16`, `A18`, `A19`, `A20`) & `structure_type` (`elevated` vs `underground`) & `previous_station` / `next_station`: **8/8** verified from `ncrtc.in` and written to `rrts-kb.json`.
- `location.lat/lng`, `address`, `pincode`: **8/8** verified via OSM Nominatim.
- `gates[]`: **3/8** verified (`Brahampuri` Gates 1–2 from `ncrtc.in`; `Daurli` Gate 2 and `Meerut North` Gates 1–2 from OpenStreetMap). Still missing verified gate-level labels/statuses for **5/8** (`Partapur`, `Rithani`, `Meerut Central`, `Bhaisali Bus Adda`, `MES Colony`).
- `parking`: **1/8** verified (`Brahampuri` UP tariff confirmed on `ncrtc.in`, slot counts unlisted); **7/8** (`Partapur`, `Rithani`, `Meerut Central`, `Bhaisali`, `MES Colony`, `Daurli`, `Meerut North`) lack official per-station parking slot capacities in KB.
- **Per-station first/last train departure minutes & control room phones:** Missing in KB for all **8/8** Meerut Metro stations (only corridor-level timings `06:00`–`22:00` Mon–Sat / `08:00`–`22:00` Sun and ~10–15 min peak / 20 min off-peak headway are officially verified).

### C. Malformed Legacy Data File Flagged
- `data/rrts-routes.json` contains invalid JSON syntax (`"stations":,`) and is excluded as a data source.
