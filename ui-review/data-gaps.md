# Data Gaps & Step 0 Audit Report

Generated: 2026-12-12 | Branch: `station-pages` | Total KB stations: **244** | Total station HTML files: **235**

---

## 1. KB Schema Overview (`data/delhi-metro-kb.json`)

- **Top-level:** `schema_version`, `system`, `operator`, `last_updated`, `network_summary`, `fare_rules`, `parking_rules`, `timings_rules`, `lines` (13 lines), `stations` (244 objects).
- **Per-station:** `station_id`, `code`, `slug`, `status`, `names` (`en`, `hi`, `former`), `location` (`lat`, `lng`, `address`, `pincode`, `district`, `zone`), `structure` (`type`, `platform_layout`, `levels`, `total_platforms`, `opened_on`, `last_renovated`), `lines[]` (`line_id`, `line_name`, `sequence_no`, `platforms[]`, `previous_station`, `next_station`, `opened_on`), `interchange`, `exits[]`, `facilities`, `connectivity`, `nearby_places[]`, `fares`, `timings_override[]`, `alerts[]`, `media`, `meta`, `field_verification` (added in Stage A).

---

## 2. Field-by-Field Coverage Across 244 KB Stations

| Field | Verified / Present | Unverified / Partial | None (Missing) |
|---|---:|---:|---:|
| `names.en` | 244 | 0 | 0 |
| `names.hi` | 244 | 0 | 0 |
| `names.former` | 48 | 0 | 196 |
| `status` | 244 | 0 | 0 |
| `location.lat_lng` | 244 | 0 | 0 |
| `location.address` | 171 | 0 | 73 |
| `location.pincode` | 152 | 2 | 90 |
| `location.district` | 6 | 0 | 238 |
| `location.zone` | 1 | 0 | 243 |
| `structure.type` | 244 | 0 | 0 |
| `structure.platform_layout` | 244 | 0 | 0 |
| `structure.levels` | 19 | 0 | 225 |
| `structure.total_platforms` | 243 | 1 | 0 |
| `structure.opened_on` | 243 | 0 | 1 |
| `lines` | 244 | 0 | 0 |
| `lines[].platforms` | 0 | 20 | 224 |
| `lines[].platforms.first_last_train` | 0 | 16 | 228 |
| `interchange.connections` | 29 | 0 | 215 |
| `exits (gates)` | 97 | 0 | 147 |
| `facilities.toilets` | 23 | 0 | 221 |
| `facilities.atm` | 95 | 0 | 149 |
| `facilities.lifts` | 9 | 0 | 235 |
| `facilities.escalators` | 10 | 0 | 234 |
| `facilities.tactile_path` | 244 | 0 | 0 |
| `facilities.parking.available` | 244 | 0 | 0 |
| `connectivity.bus_stops` | 80 | 0 | 164 |
| `connectivity.railway_station` | 9 | 0 | 235 |
| `nearby_places` | 4 | 0 | 240 |
| `alerts` | 2 | 0 | 242 |


---

## 3. Filename & KB Parity (Step 0)

- **Stations with an HTML page in `delhi-metro/stations/` but NO exact matching KB slug (30 files — left untouched per Hard Rule 2):**
  `airport.html`, `badkal-mor.html`, `brig-hoshiar-singh.html`, `delhi-cantt.html`, `dwarka.html`, `govind-puri.html`, `guru-teg-bahadur-nagar.html`, `i-p-extension.html`, `index.html`, `jafrabad.html`, `jln-stadium.html`, `lal-quila.html`, `m-g-road.html`, `mayur-vihar-pocket-1.html`, `mewala-maharajpur.html`, `pitampura.html`, `pul-bangash.html`, `punjabi-bagh.html`, `qutub-minar.html`, `raja-nahar-singh.html`, `rohini-east.html`, `rohini-west.html`, `sant-surdas.html`, `sector-34-noida.html`, `sector-52-noida.html`, `sector-59-noida.html`, `sector-61-noida.html`, `sector-62-noida.html`, `shaheed-sthal.html`, `udyog-bhawan.html`
  *(Note: includes `index.html` plus 29 legacy/variant slug filenames such as `lal-quila.html`, `jln-stadium.html`, `udyog-bhawan.html`, `sector-*-noida.html`.)*

- **Stations with a KB entry but NO matching `<slug>.html` file (39 entries):**
  `badkhal-mor`, `bhajanpura`, `bhalaswa`, `brigadier-hoshiyar-singh`, `burari`, `deepali-chowk`, `delhi-cantonment`, `dr-baba-saheb-ambedkar-hospital`, `dwarka-kakrola`, `govindpuri`, `guru-tegh-bahadur-nagar`, `haiderpur-village`, `indira-gandhi-international-airport`, `ip-extension`, `jaffrabad`, `jagatpur-wazirabad`, `jawaharlal-nehru-stadium`, `jharoda-majra`, `khajuri-khas`, `krishna-park-extension`, `lal-qila`, `mewla-maharajpur`, `mg-road`, `nanaksar-sonia-vihar`, `noida-sector-34`, `noida-sector-52`, `noida-sector-59`, `noida-sector-61`, `noida-sector-62`, `punjabi-bagh-east`, `raja-nahar-singh-ballabhgarh`, `rohini`, `sant-surdas-sihi`, `seva-teerth`, `shaheed-sthal-new-bus-adda`, `shree-ram-mandir-mayur-vihar`, `soorghat`, `uttari-pitampura-prashant-vihar`, `yamuna-vihar`

---

## 4. Stage A Benchmark Stations — Remaining Missing / Unverified Data

Note: `backend.delhimetrorail.com` station API returned HTTP 403 (Cloudflare protection), so official platform numbers, first/last train timings, and official DMRC gate landmark descriptions remain missing/unverified where OpenStreetMap or PIB/India Post did not cover them.

### Botanical Garden (`botanical-garden`)
- **Missing or Unverified:** Verified PIN code; Zone; Station levels; Official platform numbers, termini directions & first/last train timings (weekday + Sunday); Official gate-by-gate landmarks / road sides; Toilets availability; ATM availability; Escalators availability.

### Malviya Nagar (`malviya-nagar`)
- **Missing or Unverified:** Zone; Station levels; Official platform numbers, termini directions & first/last train timings (weekday + Sunday); Official gate-by-gate landmarks / road sides; Toilets availability; ATM availability; Escalators availability.

### Rajiv Chowk (`rajiv-chowk`)
- **Missing or Unverified:** Zone; Station levels; Official platform numbers, termini directions & first/last train timings (weekday + Sunday); Official gate-by-gate landmarks / road sides; Toilets availability; ATM availability; Escalators availability.

### Kashmere Gate (`kashmere-gate`)
- **Missing or Unverified:** Zone; Station levels; Verified total platform count (KB has conflicting 1); Official platform numbers, termini directions & first/last train timings (weekday + Sunday); Official gate-by-gate landmarks / road sides; Toilets availability; ATM availability; Escalators availability; Lifts availability.

### Yamuna Bank (`yamuna-bank`)
- **Missing or Unverified:** Verified PIN code; Zone; Station levels; Official platform numbers, termini directions & first/last train timings (weekday + Sunday); Verified exit gates; Toilets availability; ATM availability; Escalators availability; Lifts availability.

### Jama Masjid (`jama-masjid`)
- **Missing or Unverified:** Zone; Station levels; Official platform numbers, termini directions & first/last train timings (weekday + Sunday); Official gate-by-gate landmarks / road sides; Toilets availability; ATM availability; Escalators availability; Lifts availability.


---

## 5. Thin Pages Flagged for Stage B Decision

Among existing station HTML files with matching KB slugs, the thinnest entries (38–39 populated leaf values; missing address, PIN, gates, platforms, bus stops, and outgoing route pages) include:
`jama-masjid` (enriched in Stage A with OSM address/PIN/gates/bus stops/places), `krishna-nagar`, `arthala`, `civil-lines`, `ghevra`, `golf-course`, `jhandewalan`, `karol-bagh`, `mohan-nagar`, `shiv-vihar`, `shyam-park`, `vidhan-sabha`.
