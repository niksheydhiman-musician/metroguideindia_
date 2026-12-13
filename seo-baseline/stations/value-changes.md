# RRTS & Meerut Metro Station Pages — Approved Fact & Value Changes

Generated: 2026-12-12 | Branch: `rrts-stations`

---

## Stage A Canary (3 Pages: `anand-vihar.html`, `partapur.html`, `sarai-kale-khan.html`)

| Page | Field | Old (Live Baseline) | New (Verified) | Source |
|---|---|---|---|---|
| `anand-vihar.html` | Emergency Helpline (`Safety Tips`) | `NCRTC helpline 1800-209-0200` | `NCRTC helpline 080-69651515` (Station Control Room `9289928746` retained) | `ncrtc.in` / `data/rrts-kb.json` (`helpline.ncrtc`, verified 2026-12-12) |
| `anand-vihar.html` | FAQ #3 Two-Wheeler Parking Slab (`What are the parking charges at Anand Vihar Namo Bharat?`) | `"Two-wheelers follow the same slab."` | `"Two-wheelers: up to 6 hrs ₹20, up to 12 hrs ₹30, up to 16 hrs ₹40, full day ₹50, night (12AM–5AM) ₹60. Monthly Tariff A (5AM–11PM) ₹600, Tariff B (24/7) ₹1000."` | `ncrtc.in` / `data/rrts-kb.json` (`parking_tariffs.delhi`, verified 2026-12-12) |
| `anand-vihar.html` | JSON-LD FAQ #3 Two-Wheeler & Monthly Tariff (`Is parking available at Anand Vihar RRTS station?`) | `₹30 (2W); Monthly ₹1800 (4W), ₹500 (2W)` | `₹50 (2W); Monthly ₹2000–₹3000 (4W), ₹600–₹1000 (2W)` (matches visible table & `ncrtc.in`) | `ncrtc.in` / `data/rrts-kb.json` (`parking_tariffs.delhi`, verified 2026-12-12) |
| `partapur.html` | Emergency Helpline (`Safety Tips`) | `NCRTC helpline 1800-209-0200` | `NCRTC helpline 080-69651515` | `ncrtc.in` / `data/rrts-kb.json` (`helpline.ncrtc`, verified 2026-12-12) |
| `partapur.html` | Parking Charges Table (4W & 2W Day/Monthly Slabs) | Delhi slab injected (`4W: ₹50/80/90/100; 2W: ₹20/30/40/50; Monthly B ₹3000/₹1000`, contradicting FAQ #3) | Verified UP slab (`4W: ₹30/60/80/100; 2W: ₹10/25/30/30; Monthly ₹2000/₹600`, matching FAQ #3 & `ncrtc.in`) | `ncrtc.in` / `data/rrts-kb.json` (`parking_tariffs.standard_up`, verified 2026-12-12) |
| `partapur.html` | Station Amenities (`Premium Lounge`) | `Premium Lounge: Both Platforms` (false copy from RRTS template) | Removed from Meerut Metro-only station; replaced with `Waiting Rooms` & `Ticket Counters` (matching baseline FAQ #4) | `ncrtc.in` / `seo-baseline/stations/baseline.json` (`partapur.html` FAQ #4) |
| `sarai-kale-khan.html` | Parking Availability, Slots & Tariff | `"Parking: Not listed"` | `Four-Wheeler Slots: 50`, `Two-Wheeler Slots: 100`, Delhi Tariff (`4W: ₹0/50/80/90/100; 2W: ₹0/20/30/40/50`) | `ncrtc.in` / `data/rrts-kb.json` (`RRTS_SARAI_KALE_KHAN` & `parking_tariffs.delhi`, verified 2026-12-12) |
| `sarai-kale-khan.html` | First/Last Train & Exit Gates | `"First Train: Not listed"`, `"Last Train: Not listed"`, `"Exit gate details are currently not listed"` | Platforms 2–4 (`06:00 AM` Mon–Sat / `08:00 AM` Sun / `10:00 PM` last), Gates 1–4 Open & Gates 5–6 Closed | `ncrtc.in` / `data/rrts-kb.json` (`RRTS_SARAI_KALE_KHAN`, verified 2026-12-12) |

---

## Stage B (19 Remaining Pages Across Batches 1–3)

| Page Scope | Field | Old (Live Baseline) | New (Verified) | Source |
|---|---|---|---|---|
| 18 Stage B pages with Safety Tips (all except `mes-colony.html`) | Emergency Helpline (`Safety Tips`) | `NCRTC helpline 1800-209-0200` | `NCRTC helpline 080-69651515` (plus verified Station Control Room phone where populated in KB) | `ncrtc.in` / `data/rrts-kb.json` (`helpline.ncrtc`, verified 2026-12-12) |
| 17 UP Stage B pages with Parking tables (`rithani`, `brahampuri`, `daurli`, `meerut-north`, `guldhar`, `duhai`, `meerut-central`, `bhaisali-bus-adda`, `murad-nagar`, `modi-nagar-south`, `modi-nagar-north`, `shatabdi-nagar`, `sahibabad`, `meerut-south`, `begumpul`, `ghaziabad`, `modipuram`) | Parking Charges Table (4W & 2W Day/Monthly Slabs) | Delhi slab injected (`4W: ₹50/80/90/100; 2W: ₹20/30/40/50; Monthly B ₹3000/₹1000`) | Verified UP slab (`4W: ₹30/60/80/100; 2W: ₹10/25/30/30; Monthly ₹2000/₹600`) + verified KB 2W/4W slot counts where available | `ncrtc.in` / `data/rrts-kb.json` (`parking_tariffs.standard_up`, verified 2026-12-12) |
| 6 Meerut Metro-only Stage B pages (`rithani`, `brahampuri`, `daurli`, `meerut-north`, `meerut-central`, `bhaisali-bus-adda`) | Station Amenities (`Premium Lounge`) | `Premium Lounge: Both Platforms` (false copy from RRTS template) | Removed from Meerut Metro-only stations; replaced with `Waiting Rooms`, `Ticket Counters`, and `Lost & Found` | `ncrtc.in` / `seo-baseline/stations/baseline.json` |
| `new-ashok-nagar.html` | JSON-LD FAQ #3 Two-Wheeler & Monthly Tariff (`Is parking available at New Ashok Nagar RRTS station?`) | `₹30 (2W); Monthly ₹1800 (4W), ₹500 (2W)` | `₹50 (2W); Monthly ₹2000–₹3000 (4W), ₹600–₹1000 (2W)` (matches Delhi parking table & `ncrtc.in`) | `ncrtc.in` / `data/rrts-kb.json` (`parking_tariffs.delhi`, verified 2026-12-12) |
| `mes-colony.html` | Legacy stub metadata (`Station Facilities & Access`) | `"Live station metadata sourced from the RRTS station dataset"` | Verified KB station metadata (`A18`, Elevated, `Previous: Begumpul`, `Next: Daurli`, `080-69651515`, `Parking: Not available`) | `ncrtc.in` / `data/rrts-kb.json` (`mes_colony_meerut_metro`, verified 2026-12-12) |
