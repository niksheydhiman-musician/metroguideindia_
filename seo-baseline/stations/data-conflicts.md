# RRTS & Meerut Metro Station Pages — Data Conflicts Report

Generated: 2026-12-12 | Branch: `rrts-stations` | Sources: `data/rrts-kb.json`, `data/rrts.json`, `seo-baseline/stations/baseline.json`, `routes/*.html`, `ncrtc.in`

---

## 1. Helpline Number Conflict
- **Live station pages (20/22):** Safety Tips card cites `NCRTC helpline 1800-209-0200`. Search across `ncrtc.in` found zero occurrences of `1800-209-0200`.
- **RRTS KB & `ncrtc.in`:** Official NCRTC / Namo Bharat Customer Care helpline is **`08069651515`** (`080-69651515`, `customercare@ncrtc.in`).
- **Resolution:** Verified `08069651515` in `rrts-kb.json` (`field_verification['helpline.ncrtc']`). Replaced unverified `1800-209-0200` with `080-69651515` (`08069651515`) on regenerated station pages and logged in `value-changes.md`. Station Control Room numbers verified on `ncrtc.in` (`Anand Vihar: 9289928746`, `Sahibabad: 9289928704`, etc.) are retained.

## 2. Parking Tariffs & Slot Conflicts (Delhi vs UP)
- **Live station pages (20/22 with tables):** `inject_rrts_station_data.py` injected **Anand Vihar's Delhi parking rates** (`4W: ₹50/80/90/100`, `2W: ₹20/30/40/50`, Monthly 24x7 `₹3000`/`₹1000`) onto **all 20 pages**, including UP stations (`Ghaziabad`, `Meerut South`, `Partapur`, `Modipuram`, etc.).
- **Internal contradiction on `partapur.html`:** FAQ #3 JSON-LD stated UP tariff (`Up to 6h ₹30 (4W), ₹10 (2W)...`), while the visible HTML table showed Delhi tariff (`₹50 / ₹20...`).
- **KB `parking_tariffs.standard_up_and_skk` mislabeling:** `rrts-kb.json` grouped Sarai Kale Khan (`skk`) into UP rates (`4W: ₹30/60/80/100`), whereas `ncrtc.in` confirms **Sarai Kale Khan** uses the **Delhi** tariff (`4W: ₹0/50/80/90/100, night ₹200, monthly ₹2000/₹3000`; `2W: ₹0/20/30/40/50, night ₹60, monthly ₹600/₹1000`), and **UP stations** (`Sahibabad`–`Modipuram` + Meerut Metro) use the **UP** tariff (`4W: ₹0/30/60/80/100, night ₹200, monthly ₹2000`; `2W: ₹0/10/25/30/30, night ₹60, monthly ₹600`).
- **Anand Vihar FAQ #3 copy error:** Live `anand-vihar.html` FAQ #3 ends with `"Two-wheelers follow the same slab."` — factually incorrect since two-wheelers at Anand Vihar have their own lower slab (`₹20 / ₹30 / ₹40 / ₹50, night ₹60, monthly ₹600 / ₹1000`).
- **Resolution:** Added verified `parking_tariffs.delhi` and `parking_tariffs.standard_up` in `rrts-kb.json`, fixed Sarai Kale Khan's KB tariff note, fixed Anand Vihar FAQ #3 and UP station parking tables, and logged all changes in `value-changes.md`.

## 3. Station Codes (`A16` / `A17` Nuance)
- Sequential NCRTC corridor numbering (`A10` Meerut South → `A21` Modipuram) assigns `A16` to **Bhaisali** and `A17` to **Begumpul** (matching `rrts-kb.json` and `namo-bharat-stations-data/`). One older `ncrtc.in` page lists Begumpul as `A16`. Retained `A16` = Bhaisali and `A17` = Begumpul for sequential consistency and flagged here.

## 4. `"11 km from Sarai Kale Khan"` & Inter-Station Distance Conflicts
- Official `ncrtc.in` updates reference an `"approx. 11 km elevated viaduct from Sarai Kale Khan up to the Elevated RRTS Ramp near Khichripur"`, whereas actual station-to-station rail distance from **Sarai Kale Khan → Anand Vihar** is **`12.4 km`** (`5.29 + 7.12 = 12.41 km` in `rrts-kb.json` and `12.4 km` on `/routes/sarai-kale-khan-to-anand-vihar.html`). Never display `"11 km from Sarai Kale Khan"` for Anand Vihar.
- `rrts-kb.json` `stations[].lines[0].distance_from_previous_km` uses rounded integers for several UP stations (`Guldhar: 4` vs `4.34` in `rrts.json`; `Modi Nagar South: 7` vs `6.818`; `Meerut South: 8` vs `8.313`; `Modipuram: 8` vs `8.401`) and includes spur station `Duhai Depot` (`2.13 km`) in `stations[]` between `Duhai` and `Muradnagar`. Cumulative corridor distances should exclude `Duhai Depot` spur and match `rrts.json` / route pages.

## 5. Repeated `"Premium Lounge at Meerut end"` & Meerut Metro Amenities
- **Verification:** Confirmed on `ncrtc.in` that on Namo Bharat RRTS station platforms, the **Premium Lounge** is physically located at the **Meerut end** of the platform for both directions (matching train orientation: **first coach towards Modipuram**, **last coach towards Sarai Kale Khan**). Therefore, "Meerut end" under both directions is physically accurate rather than a typo, though adding the boarding coach direction (`First coach towards Modipuram / Last coach towards Sarai Kale Khan`) clarifies usage.
- **False Premium Lounge on Meerut Metro-only stations:** Legacy `inject_rrts_station_data.py` placed `"Premium Lounge: Both Platforms"` on Meerut Metro-only stations (including `partapur.html`, `bhaisali-bus-adda.html`, `brahampuri.html`, `daurli.html`, `meerut-central.html`, `meerut-north.html`, `rithani.html`), even though Meerut Metro trains do not operate RRTS Premium Coaches/Lounges. Removed from Meerut Metro-only stations and logged in `value-changes.md`.

## 6. Previous / Next Stations & Corridor Sequence
- `Duhai` (`A06`) has `previous_station: "Guldhar"` and `next_station: "Muradnagar"` (main corridor); `Duhai Depot` (`AS2`) is a spur off `Duhai`. The corridor map/slider orders the 22 main-corridor stations from `Sarai Kale Khan` (`Z00`) to `Modipuram` (`A21`) without inserting `Duhai Depot` between `Duhai` and `Muradnagar`.

## 7. Feeder Routes `D-035` / `D-039`
- **Verified on `ncrtc.in`:** Route **D-035** (`Anand Vihar ISBT ↔ Ashok Nagar Border`, every 20 min) and Route **D-039** (`Anand Vihar ISBT ↔ Ashok Nagar Namo Bharat Station`, every 20 min) are confirmed active feeder routes serving `Anand Vihar` (`A02`) and `New Ashok Nagar` (`A01`).

## 8. Route-Page vs Planner (`RouteFinder`) & Route-Link Mismatches
- **Route cards vs `RouteFinder`:** On 419/462 pairs, `js/routeFinder.js` (`rrts.json` edge sums + `calcTime` formula) yields slightly different distances/times than the static `/routes/*.html` pages (e.g., `anand-vihar-to-sarai-kale-khan.html` displays `9.5 km / 13 min` while `sarai-kale-khan-to-anand-vihar.html` displays `12.4 km / 14 min`; `begumpul_rrts → bhaisali_bus_adda_meerut_metro` yields `0 km` in `RouteFinder.calcDistance` due to interchange edge skipping).
  - **Rule applied:** Popular-route cards on station pages read exact `(fare, time, distance, stops, systems)` directly from each `/routes/*.html` page so they match the destination route pages 100%.
  - **Planner routing:** `js/stationPagePlanner.js` redirects to `/routes/<slug>.html` when the route file exists; fixing the RRTS slug aliases (`bhaisali-bus-adda → bhaisali`, `modi-nagar-* → modinagar-*`, `murad-nagar → muradnagar`, `brahampuri → brahmpuri`) ensures all valid RRTS/Meerut pairs redirect to their exact static route page instead of falling back to mismatched inline calculations.
- **`anand-vihar-to-brahampuri.html` redirect:** `anand-vihar.html` baseline linked to both `/routes/anand-vihar-to-brahampuri.html` (meta-refresh redirect) and `/routes/anand-vihar-to-brahmpuri.html` (canonical page). Kept in baseline superset check; card links use canonical `/routes/anand-vihar-to-brahmpuri.html`.
- **Unverified per-station departure minutes:** Live pages show station-specific first/last times (e.g. `Anand Vihar`: `06:11:00 AM` / `10:11:00 PM` vs KB Platform 1 `06:12` / `22:12`; `Partapur`: `06:06:00 AM` / `10:00:00 PM` vs KB corridor `06:00` / `22:00`). Per Hard Rule, unverified KB overrides do **not** overwrite live published timings; live baseline timings are preserved and KB platform values are shown alongside or noted as unverified where `null`.
