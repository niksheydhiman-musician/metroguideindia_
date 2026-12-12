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

---

## 6. Stage B Batch 1 (100 Stations) — Post-Research Coverage & Omitted Sections

### Network-Wide KB Coverage After Batch 1 OSM Research (244 KB Stations)
- `location.address` (cleaned): **202** / 244 (up from 171)
- `location.pincode` (verified): **193** / 244 (up from 152; 1 conflicting unverified, 50 missing)
- `location.district`: **49** / 244 (up from 6)
- `structure.total_platforms` (verified): **238** / 244 (6 unverified conflicts flagged)
- `exits` (entry/exit gates): **128** / 244 (up from 97)
- `connectivity.bus_stops`: **111** / 244 (up from 80)
- `nearby_places`: **44** / 244 (up from 4)
- `lines[].platforms` & `first_last_train` (verified): **0** / 244 (official DMRC API HTTP 403 Cloudflare block)

### Omitted Sections Across Batch 1 (100 Regenerated Pages)
- **Platforms & First/Last Train Timings table:** Omitted on all **100** Batch 1 stations (no verified official first/last train or per-platform direction entries).
- **Popular Routes section:** Omitted on **32** stations with 0 outgoing route HTML guides in `delhi-metro/routes/`.
- **Entry & Exit Gates section:** Omitted on **24** stations lacking verified OSM/DMRC gate records.
- **Nearby Places & Bus Stops section:** Omitted on **13** stations lacking verified OSM nearby POIs or bus stops.
- **PIN code:** Omitted on **2** stations (`noida-sector-15`, `indraprastha`) due to Nominatim/state boundary conflicts.

### Thin Pages in Batch 1 (0 Route Pages AND Missing Gates or Nearby Places — 11 Stations)
Recommend manual review or DMRC official data supply for these stations:

| Station | Routes | Gates | Nearby Places / Bus Stops | Verified PIN | Note |
|---|---:|---|---|---|---|
| `ashok-park-main` (Ashok Park Main) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `kirti-nagar` (Kirti Nagar) | 0 | Yes | Omitted | Yes | Missing route guides and one of Gates / Nearby Places |
| `punjabi-bagh-west` (Punjabi Bagh West) | 0 | Yes | Omitted | Yes | Missing route guides and one of Gates / Nearby Places |
| `new-ashok-nagar` (New Ashok Nagar) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `delhi-aerocity` (Delhi Aerocity) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `dwarka-sector-10` (Dwarka Sector 10) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `dwarka-sector-11` (Dwarka Sector 11) | 0 | Omitted | Omitted | Yes | Thinnest in Batch 1 (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `dwarka-sector-12` (Dwarka Sector 12) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `dwarka-sector-14` (Dwarka Sector 14) | 0 | Yes | Omitted | Yes | Missing route guides and one of Gates / Nearby Places |
| `dwarka-sector-8` (Dwarka Sector 8) | 0 | Omitted | Omitted | Yes | Thinnest in Batch 1 (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `dwarka-sector-9` (Dwarka Sector 9) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |

### Per-Station Missing / Omitted Sections List (All 100 Batch 1 Stations)

| Station | Role | Route Guides | Gates | Places | Bus Stops | Omitted Sections |
|---|---|---:|---:|---:|---:|---|
| `dilli-haat-ina` | Interchange | 20 | 6 | 0 | 1 | Platforms & Timings section |
| `haiderpur-badli-mor` | Interchange | 20 | 2 | 0 | 0 | Platforms & Timings section; Nearby Places & Bus Stops |
| `karkarduma` | Interchange | 20 | 0 | 1 | 0 | Platforms & Timings section; Entry & Exit Gates |
| `sikanderpur` | Interchange | 20 | 1 | 0 | 1 | Platforms & Timings section |
| `new-delhi` | Interchange | 11 | 5 | 0 | 4 | Platforms & Timings section |
| `anand-vihar` | Interchange | 10 | 3 | 0 | 2 | Platforms & Timings section |
| `azadpur` | Interchange | 10 | 4 | 0 | 1 | Platforms & Timings section |
| `central-secretariat` | Interchange | 10 | 5 | 0 | 4 | Platforms & Timings section |
| `dwarka-sector-21` | Interchange | 10 | 0 | 0 | 0 | Platforms & Timings section; Entry & Exit Gates; Nearby Places & Bus Stops |
| `hauz-khas` | Interchange | 10 | 4 | 1 | 4 | Platforms & Timings section |
| `inderlok` | Interchange | 10 | 6 | 0 | 1 | Platforms & Timings section |
| `janakpuri-west` | Interchange | 10 | 0 | 0 | 2 | Platforms & Timings section; Entry & Exit Gates |
| `madhuban-chowk` | Interchange | 10 | 2 | 1 | 2 | Platforms & Timings section |
| `mandi-house` | Interchange | 10 | 4 | 1 | 1 | Platforms & Timings section |
| `netaji-subhash-place` | Interchange | 10 | 2 | 1 | 2 | Platforms & Timings section |
| `rajouri-garden` | Interchange | 10 | 1 | 1 | 1 | Platforms & Timings section |
| `ashok-park-main` | Interchange | 0 | 0 | 2 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `kalkaji-mandir` | Interchange | 0 | 4 | 0 | 1 | Platforms & Timings section; Popular Routes |
| `kirti-nagar` | Interchange | 0 | 1 | 0 | 0 | Platforms & Timings section; Popular Routes; Nearby Places & Bus Stops |
| `lajpat-nagar` | Interchange | 0 | 5 | 1 | 4 | Platforms & Timings section; Popular Routes |
| `majlis-park` | Interchange | 0 | 2 | 0 | 0 | Platforms & Timings section; Popular Routes |
| `maujpur-babarpur` | Interchange | 0 | 1 | 0 | 1 | Platforms & Timings section; Popular Routes |
| `mayur-vihar-i` | Interchange | 0 | 4 | 0 | 2 | Platforms & Timings section; Popular Routes |
| `punjabi-bagh-west` | Interchange | 0 | 1 | 0 | 0 | Platforms & Timings section; Popular Routes; Nearby Places & Bus Stops |
| `welcome` | Interchange | 0 | 2 | 0 | 3 | Platforms & Timings section; Popular Routes |
| `dhaula-kuan` | Interchange | 0 | 3 | 0 | 1 | Platforms & Timings section; Popular Routes |
| `durgabai-deshmukh-south-campus` | Interchange | 0 | 2 | 1 | 3 | Platforms & Timings section; Popular Routes |
| `new-ashok-nagar` | Interchange | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `sarai-kale-khan-nizamuddin` | Interchange | 0 | 2 | 0 | 2 | Platforms & Timings section; Popular Routes |
| `chandni-chowk` | Standard | 21 | 5 | 3 | 2 | Platforms & Timings section |
| `adarsh-nagar` | Standard | 20 | 4 | 3 | 0 | Platforms & Timings section |
| `akshardham` | Standard | 20 | 1 | 0 | 1 | Platforms & Timings section |
| `arjan-garh` | Standard | 20 | 2 | 0 | 1 | Platforms & Timings section |
| `arthala` | Standard | 20 | 0 | 1 | 0 | Platforms & Timings section; Entry & Exit Gates |
| `chawri-bazar` | Standard | 20 | 3 | 1 | 0 | Platforms & Timings section |
| `chhatarpur` | Standard | 20 | 3 | 0 | 3 | Platforms & Timings section |
| `civil-lines` | Standard | 20 | 3 | 0 | 2 | Platforms & Timings section |
| `dilshad-garden` | Standard | 20 | 2 | 1 | 2 | Platforms & Timings section |
| `dwarka-mor` | Standard | 20 | 2 | 3 | 1 | Platforms & Timings section |
| `ghitorni` | Standard | 20 | 2 | 0 | 2 | Platforms & Timings section |
| `green-park` | Standard | 20 | 4 | 1 | 2 | Platforms & Timings section |
| `guru-dronacharya` | Standard | 20 | 2 | 0 | 0 | Platforms & Timings section; Nearby Places & Bus Stops |
| `hindon-river` | Standard | 20 | 0 | 0 | 0 | Platforms & Timings section; Entry & Exit Gates; Nearby Places & Bus Stops |
| `iffco-chowk` | Standard | 20 | 3 | 1 | 0 | Platforms & Timings section |
| `jahangirpuri` | Standard | 20 | 4 | 0 | 1 | Platforms & Timings section |
| `jhandewalan` | Standard | 20 | 4 | 0 | 1 | Platforms & Timings section |
| `jhilmil` | Standard | 20 | 2 | 1 | 3 | Platforms & Timings section |
| `jor-bagh` | Standard | 20 | 3 | 0 | 3 | Platforms & Timings section |
| `kanhaiya-nagar` | Standard | 20 | 1 | 0 | 0 | Platforms & Timings section; Nearby Places & Bus Stops |
| `keshav-puram` | Standard | 20 | 3 | 0 | 2 | Platforms & Timings section |
| `laxmi-nagar` | Standard | 20 | 5 | 2 | 2 | Platforms & Timings section |
| `lok-kalyan-marg` | Standard | 20 | 2 | 0 | 2 | Platforms & Timings section |
| `mansarovar-park` | Standard | 20 | 0 | 0 | 1 | Platforms & Timings section; Entry & Exit Gates |
| `model-town` | Standard | 20 | 4 | 0 | 1 | Platforms & Timings section |
| `moti-nagar` | Standard | 20 | 4 | 1 | 2 | Platforms & Timings section |
| `nirman-vihar` | Standard | 20 | 5 | 1 | 2 | Platforms & Timings section |
| `noida-city-centre` | Standard | 20 | 4 | 0 | 1 | Platforms & Timings section |
| `noida-electronic-city` | Standard | 20 | 3 | 2 | 1 | Platforms & Timings section |
| `noida-sector-15` | Standard | 20 | 0 | 0 | 2 | Platforms & Timings section; Entry & Exit Gates; PIN code |
| `noida-sector-16` | Standard | 20 | 0 | 0 | 2 | Platforms & Timings section; Entry & Exit Gates |
| `patel-chowk` | Standard | 20 | 1 | 1 | 4 | Platforms & Timings section |
| `pratap-nagar` | Standard | 20 | 0 | 1 | 0 | Platforms & Timings section; Entry & Exit Gates |
| `rajendra-place` | Standard | 20 | 3 | 0 | 3 | Platforms & Timings section |
| `ramakrishna-ashram-marg` | Standard | 20 | 4 | 0 | 3 | Platforms & Timings section |
| `rohini-sector-18-19` | Standard | 20 | 2 | 2 | 0 | Platforms & Timings section |
| `saket` | Standard | 20 | 3 | 0 | 3 | Platforms & Timings section |
| `seelampur` | Standard | 20 | 0 | 0 | 1 | Platforms & Timings section; Entry & Exit Gates |
| `shahdara` | Standard | 20 | 0 | 2 | 0 | Platforms & Timings section; Entry & Exit Gates |
| `shastri-nagar` | Standard | 20 | 0 | 1 | 0 | Platforms & Timings section; Entry & Exit Gates |
| `shastri-park` | Standard | 20 | 0 | 0 | 0 | Platforms & Timings section; Entry & Exit Gates; Nearby Places & Bus Stops |
| `sultanpur` | Standard | 20 | 2 | 0 | 1 | Platforms & Timings section |
| `supreme-court` | Standard | 20 | 0 | 0 | 4 | Platforms & Timings section; Entry & Exit Gates |
| `vidhan-sabha` | Standard | 20 | 3 | 0 | 2 | Platforms & Timings section |
| `aiims` | Standard | 19 | 4 | 6 | 1 | Platforms & Timings section |
| `indraprastha` | Standard | 16 | 0 | 0 | 1 | Platforms & Timings section; Entry & Exit Gates; PIN code |
| `karol-bagh` | Standard | 10 | 0 | 4 | 2 | Platforms & Timings section; Entry & Exit Gates |
| `noida-sector-18` | Standard | 10 | 2 | 1 | 1 | Platforms & Timings section |
| `rithala` | Standard | 10 | 3 | 0 | 0 | Platforms & Timings section; Nearby Places & Bus Stops |
| `samaypur-badli` | Standard | 10 | 2 | 0 | 0 | Platforms & Timings section; Nearby Places & Bus Stops |
| `vaishali` | Standard | 10 | 3 | 1 | 0 | Platforms & Timings section |
| `vishwavidyalaya` | Standard | 10 | 4 | 1 | 3 | Platforms & Timings section |
| `ashram` | Standard | 0 | 3 | 0 | 2 | Platforms & Timings section; Popular Routes |
| `badarpur-border` | Standard | 0 | 1 | 0 | 2 | Platforms & Timings section; Popular Routes |
| `bahadurgarh-city` | Standard | 0 | 2 | 2 | 0 | Platforms & Timings section; Popular Routes |
| `barakhamba-road` | Standard | 0 | 6 | 0 | 5 | Platforms & Timings section; Popular Routes |
| `bata-chowk` | Standard | 0 | 2 | 1 | 0 | Platforms & Timings section; Popular Routes |
| `bhikaji-cama-place` | Standard | 0 | 3 | 0 | 4 | Platforms & Timings section; Popular Routes |
| `chirag-delhi` | Standard | 0 | 5 | 0 | 2 | Platforms & Timings section; Popular Routes |
| `dabri-mor-janakpuri-south` | Standard | 0 | 3 | 1 | 2 | Platforms & Timings section; Popular Routes |
| `dashrathpuri` | Standard | 0 | 3 | 0 | 1 | Platforms & Timings section; Popular Routes |
| `delhi-aerocity` | Standard | 0 | 0 | 0 | 1 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `delhi-gate` | Standard | 0 | 5 | 2 | 3 | Platforms & Timings section; Popular Routes |
| `dhansa-bus-stand` | Standard | 0 | 1 | 5 | 3 | Platforms & Timings section; Popular Routes |
| `dwarka-sector-10` | Standard | 0 | 0 | 0 | 1 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `dwarka-sector-11` | Standard | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `dwarka-sector-12` | Standard | 0 | 0 | 1 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `dwarka-sector-13` | Standard | 0 | 2 | 1 | 0 | Platforms & Timings section; Popular Routes |
| `dwarka-sector-14` | Standard | 0 | 2 | 0 | 0 | Platforms & Timings section; Popular Routes; Nearby Places & Bus Stops |
| `dwarka-sector-8` | Standard | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `dwarka-sector-9` | Standard | 0 | 0 | 1 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |

---

## 7. Stage B Batch 2 (99 Remaining Stations) — Post-Research Coverage & Omitted Sections

### Network-Wide KB Coverage After Batch 2 OSM Research (244 KB Stations)
- `location.address` (cleaned): **222** / 244
- `location.pincode` (verified): **216** / 244 (1 conflicting/unverified, 27 missing)
- `location.district`: **72** / 244
- `structure.total_platforms` (verified): **238** / 244 (6 conflicting/unverified)
- `exits` (entry/exit gates): **143** / 244
- `connectivity.bus_stops`: **132** / 244
- `nearby_places`: **80** / 244
- `lines[].platforms` & `first_last_train` (verified): **0** / 244 (official DMRC API HTTP 403 Cloudflare block)

### Omitted Sections Across Batch 2 (99 Regenerated Pages)
- **Platforms & First/Last Train Timings table:** Omitted on all **99** Batch 2 stations (no verified official first/last train or per-platform direction entries).
- **Popular Routes section:** Omitted on **99** stations (0 outgoing static route HTML guides in `delhi-metro/routes/`).
- **Entry & Exit Gates section:** Omitted on **43** stations lacking verified OSM/DMRC gate records.
- **Nearby Places & Bus Stops section:** Omitted on **33** stations lacking verified OSM nearby POIs or bus stops.
- **PIN code:** Omitted on **0** stations due to missing or state-boundary conflicting Nominatim PIN.

### Thin Pages in Batch 2 (55 Stations with 0 Route Guides AND Missing Gates or Nearby Places)

| Station | Routes | Gates | Nearby Places / Bus Stops | Verified PIN | Note |
|---|---:|---|---|---|---|
| `escorts-mujesar` (Escorts Mujesar) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `ghevra` (Ghevra) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `golf-course` (Golf Course) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `harkesh-nagar-okhla` (Harkesh Nagar Okhla) | 0 | Yes | Omitted | Yes | Missing route guides and one of Gates / Nearby Places |
| `jamia-millia-islamia` (Jamia Millia Islamia) | 0 | Yes | Omitted | Yes | Missing route guides and one of Gates / Nearby Places |
| `janakpuri-east` (Janakpuri East) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `jangpura` (Jangpura) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `jasola-apollo` (Jasola Apollo) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `johri-enclave` (Johri Enclave) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `kalindi-kunj` (Kalindi Kunj) | 0 | Yes | Omitted | Yes | Missing route guides and one of Gates / Nearby Places |
| `karkarduma-court` (Karkarduma Court) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `kaushambi` (Kaushambi) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `kohat-enclave` (Kohat Enclave) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `madipur` (Madipur) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `maharaja-surajmal-stadium` (Maharaja Surajmal Stadium) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `major-mohit-sharma-rajendra-nagar` (Major Mohit Sharma Rajendra Nagar) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `mayur-vihar-extension` (Mayur Vihar Extension) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `mohan-nagar` (Mohan Nagar) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `moolchand` (Moolchand) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `mundka` (Mundka) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `mundka-industrial-area` (Mundka Industrial Area) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `nangloi` (Nangloi) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `nangloi-railway-station` (Nangloi Railway Station) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `nawada` (Nawada) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `neelam-chowk-ajronda` (Neelam Chowk Ajronda) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `nhpc-chowk` (NHPC Chowk) | 0 | Yes | Omitted | Yes | Missing route guides and one of Gates / Nearby Places |
| `okhla-bird-sanctuary` (Okhla Bird Sanctuary) | 0 | Yes | Omitted | Yes | Missing route guides and one of Gates / Nearby Places |
| `old-faridabad` (Old Faridabad) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `panchsheel-park` (Panchsheel Park) | 0 | Yes | Omitted | Yes | Missing route guides and one of Gates / Nearby Places |
| `pandit-shree-ram-sharma` (Pandit Shree Ram Sharma) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `paschim-vihar-east` (Paschim Vihar East) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `paschim-vihar-west` (Paschim Vihar West) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `patel-nagar` (Patel Nagar) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `peeragarhi` (Peeragarhi) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `pulbangash` (Pulbangash) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `raj-bagh` (Raj Bagh) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `rajdhani-park` (Rajdhani Park) | 0 | Yes | Omitted | Yes | Missing route guides and one of Gates / Nearby Places |
| `sarai` (Sarai) | 0 | Yes | Omitted | Yes | Missing route guides and one of Gates / Nearby Places |
| `sarita-vihar` (Sarita Vihar) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `sarojini-nagar` (Sarojini Nagar) | 0 | Yes | Omitted | Yes | Missing route guides and one of Gates / Nearby Places |
| `satguru-ram-singh-marg` (Satguru Ram Singh Marg) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `sector-28` (Sector 28) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `shaheed-nagar` (Shaheed Nagar) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `shankar-vihar` (Shankar Vihar) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `shiv-vihar` (Shiv Vihar) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `shivaji-park` (Shivaji Park) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `shivaji-stadium` (Shivaji Stadium) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `shyam-park` (Shyam Park) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `subhash-nagar` (Subhash Nagar) | 0 | Yes | Omitted | Yes | Missing route guides and one of Gates / Nearby Places |
| `tikri-border` (Tikri Border) | 0 | Yes | Omitted | Yes | Missing route guides and one of Gates / Nearby Places |
| `tikri-kalan` (Tikri Kalan) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `tilak-nagar` (Tilak Nagar) | 0 | Yes | Omitted | Yes | Missing route guides and one of Gates / Nearby Places |
| `udyog-nagar` (Udyog Nagar) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |
| `uttam-nagar-west` (Uttam Nagar West) | 0 | Omitted | Yes | Yes | Missing route guides and one of Gates / Nearby Places |
| `yashobhoomi-dwarka-sector-25` (Yashobhoomi Dwarka Sector - 25) | 0 | Omitted | Omitted | Yes | Thinnest tier (Quick Facts + Neighbor links + Planner + 2 FAQs only) |

### Per-Station Missing / Omitted Sections List (All 99 Batch 2 Stations)

| Station | Route Guides | Gates | Places | Bus Stops | Omitted Sections |
|---|---:|---:|---:|---:|---|
| `east-azad-nagar` | 0 | 2 | 0 | 2 | Platforms & Timings section; Popular Routes |
| `east-vinod-nagar-mayur-vihar-ii` | 0 | 2 | 2 | 1 | Platforms & Timings section; Popular Routes |
| `escorts-mujesar` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `esi-basaidarapur` | 0 | 2 | 0 | 2 | Platforms & Timings section; Popular Routes |
| `ghevra` | 0 | 0 | 0 | 1 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `gokulpuri` | 0 | 1 | 1 | 1 | Platforms & Timings section; Popular Routes |
| `golf-course` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `greater-kailash` | 0 | 3 | 0 | 3 | Platforms & Timings section; Popular Routes |
| `harkesh-nagar-okhla` | 0 | 4 | 0 | 0 | Platforms & Timings section; Popular Routes; Nearby Places & Bus Stops |
| `iit` | 0 | 3 | 2 | 3 | Platforms & Timings section; Popular Routes |
| `ito` | 0 | 6 | 4 | 4 | Platforms & Timings section; Popular Routes |
| `jamia-millia-islamia` | 0 | 3 | 0 | 0 | Platforms & Timings section; Popular Routes; Nearby Places & Bus Stops |
| `janakpuri-east` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `jangpura` | 0 | 0 | 0 | 2 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `janpath` | 0 | 3 | 1 | 4 | Platforms & Timings section; Popular Routes |
| `jasola-apollo` | 0 | 0 | 2 | 1 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `jasola-vihar-shaheen-bagh` | 0 | 5 | 3 | 0 | Platforms & Timings section; Popular Routes |
| `johri-enclave` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `kailash-colony` | 0 | 3 | 2 | 1 | Platforms & Timings section; Popular Routes |
| `kalindi-kunj` | 0 | 4 | 0 | 0 | Platforms & Timings section; Popular Routes; Nearby Places & Bus Stops |
| `karkarduma-court` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `kaushambi` | 0 | 0 | 1 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `khan-market` | 0 | 4 | 0 | 2 | Platforms & Timings section; Popular Routes |
| `kohat-enclave` | 0 | 0 | 1 | 1 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `krishna-nagar` | 0 | 1 | 0 | 2 | Platforms & Timings section; Popular Routes |
| `madipur` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `maharaja-surajmal-stadium` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `major-mohit-sharma-rajendra-nagar` | 0 | 0 | 1 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `mandawali-west-vinod-nagar` | 0 | 1 | 2 | 3 | Platforms & Timings section; Popular Routes |
| `mayapuri` | 0 | 2 | 0 | 2 | Platforms & Timings section; Popular Routes |
| `mayur-vihar-extension` | 0 | 0 | 0 | 1 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `millennium-city-centre-gurugram` | 0 | 4 | 1 | 3 | Platforms & Timings section; Popular Routes |
| `mohan-estate` | 0 | 2 | 0 | 2 | Platforms & Timings section; Popular Routes |
| `mohan-nagar` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `moolchand` | 0 | 0 | 0 | 2 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `mundka` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `mundka-industrial-area` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `munirka` | 0 | 3 | 0 | 4 | Platforms & Timings section; Popular Routes |
| `najafgarh` | 0 | 1 | 3 | 2 | Platforms & Timings section; Popular Routes |
| `nangli` | 0 | 2 | 0 | 2 | Platforms & Timings section; Popular Routes |
| `nangloi` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `nangloi-railway-station` | 0 | 0 | 1 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `naraina-vihar` | 0 | 2 | 1 | 2 | Platforms & Timings section; Popular Routes |
| `nawada` | 0 | 0 | 3 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `neelam-chowk-ajronda` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `nehru-enclave` | 0 | 5 | 2 | 3 | Platforms & Timings section; Popular Routes |
| `nehru-place` | 0 | 3 | 1 | 0 | Platforms & Timings section; Popular Routes |
| `nhpc-chowk` | 0 | 3 | 0 | 0 | Platforms & Timings section; Popular Routes; Nearby Places & Bus Stops |
| `okhla-bird-sanctuary` | 0 | 3 | 0 | 0 | Platforms & Timings section; Popular Routes; Nearby Places & Bus Stops |
| `okhla-nsic` | 0 | 2 | 0 | 4 | Platforms & Timings section; Popular Routes |
| `okhla-vihar` | 0 | 3 | 1 | 1 | Platforms & Timings section; Popular Routes |
| `old-faridabad` | 0 | 0 | 1 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `palam` | 0 | 3 | 0 | 2 | Platforms & Timings section; Popular Routes |
| `panchsheel-park` | 0 | 3 | 0 | 0 | Platforms & Timings section; Popular Routes; Nearby Places & Bus Stops |
| `pandit-shree-ram-sharma` | 0 | 0 | 2 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `paschim-vihar-east` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `paschim-vihar-west` | 0 | 0 | 4 | 2 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `patel-nagar` | 0 | 0 | 1 | 1 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `peeragarhi` | 0 | 0 | 0 | 2 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `preet-vihar` | 0 | 3 | 1 | 0 | Platforms & Timings section; Popular Routes |
| `pulbangash` | 0 | 0 | 0 | 3 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `qutab-minar` | 0 | 1 | 0 | 1 | Platforms & Timings section; Popular Routes |
| `r-k-puram` | 0 | 5 | 0 | 4 | Platforms & Timings section; Popular Routes |
| `raj-bagh` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `rajdhani-park` | 0 | 2 | 0 | 0 | Platforms & Timings section; Popular Routes; Nearby Places & Bus Stops |
| `ramesh-nagar` | 0 | 5 | 2 | 1 | Platforms & Timings section; Popular Routes |
| `sadar-bazar-cantonment` | 0 | 2 | 0 | 1 | Platforms & Timings section; Popular Routes |
| `sarai` | 0 | 3 | 0 | 0 | Platforms & Timings section; Popular Routes; Nearby Places & Bus Stops |
| `sarita-vihar` | 0 | 0 | 0 | 1 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `sarojini-nagar` | 0 | 2 | 0 | 0 | Platforms & Timings section; Popular Routes; Nearby Places & Bus Stops |
| `satguru-ram-singh-marg` | 0 | 0 | 0 | 1 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `sector-28` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `shadipur` | 0 | 7 | 1 | 2 | Platforms & Timings section; Popular Routes |
| `shaheed-nagar` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `shakurpur` | 0 | 2 | 1 | 2 | Platforms & Timings section; Popular Routes |
| `shalimar-bagh` | 0 | 5 | 0 | 3 | Platforms & Timings section; Popular Routes |
| `shankar-vihar` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `shiv-vihar` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `shivaji-park` | 0 | 0 | 2 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `shivaji-stadium` | 0 | 0 | 1 | 4 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `shyam-park` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `sir-m-vishweshwaraiah-moti-bagh` | 0 | 2 | 1 | 4 | Platforms & Timings section; Popular Routes |
| `south-extension` | 0 | 4 | 2 | 1 | Platforms & Timings section; Popular Routes |
| `subhash-nagar` | 0 | 2 | 0 | 0 | Platforms & Timings section; Popular Routes; Nearby Places & Bus Stops |
| `sukhdev-vihar` | 0 | 4 | 0 | 1 | Platforms & Timings section; Popular Routes |
| `tagore-garden` | 0 | 4 | 0 | 1 | Platforms & Timings section; Popular Routes |
| `terminal-1-igi-airport` | 0 | 5 | 0 | 3 | Platforms & Timings section; Popular Routes |
| `tikri-border` | 0 | 1 | 0 | 0 | Platforms & Timings section; Popular Routes; Nearby Places & Bus Stops |
| `tikri-kalan` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `tilak-nagar` | 0 | 4 | 0 | 0 | Platforms & Timings section; Popular Routes; Nearby Places & Bus Stops |
| `tis-hazari` | 0 | 3 | 2 | 2 | Platforms & Timings section; Popular Routes |
| `trilokpuri-sanjay-lake` | 0 | 1 | 0 | 3 | Platforms & Timings section; Popular Routes |
| `tughlakabad-station` | 0 | 2 | 0 | 1 | Platforms & Timings section; Popular Routes |
| `udyog-nagar` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
| `uttam-nagar-east` | 0 | 2 | 0 | 3 | Platforms & Timings section; Popular Routes |
| `uttam-nagar-west` | 0 | 0 | 1 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates |
| `vasant-vihar` | 0 | 4 | 1 | 4 | Platforms & Timings section; Popular Routes |
| `vinobapuri` | 0 | 2 | 2 | 5 | Platforms & Timings section; Popular Routes |
| `yashobhoomi-dwarka-sector-25` | 0 | 0 | 0 | 0 | Platforms & Timings section; Popular Routes; Entry & Exit Gates; Nearby Places & Bus Stops |
