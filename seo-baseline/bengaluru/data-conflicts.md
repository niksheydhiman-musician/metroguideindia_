# Namma Metro (Bengaluru) Data Conflicts Log

**Audit Date:** 2026-12-13  
**Sources Verified:** Official `https://www.bmrc.co.in/` (2026-12-13), `https://www.openstreetmap.org/` (2026-12-13), `data/bengaluru.json`, prior KB commit `58a71cd7`.

## 1. Critical Fare, Discount & Off-Peak Conflicts

| Field | Legacy Live Pages (`data/bengaluru.json`) | Verified Official BMRCL (`bmrc.co.in`, 2026-12-13) | Resolution & Flag |
| :--- | :--- | :--- | :--- |
| **Token / Base Fare Distance Slabs** | Corrupted mixed slabs: `0–2 km: ₹11`, `2–4 km: ₹21`, `4–6 km: ₹32`, `6–8 km: ₹42`, `8–10 km: ₹53` (from on-hold 5% Feb 2026 hike), then dropping backwards at `10–12 km: ₹35`, `12–15 km: ₹40`, `15–18 km: ₹45` ... `42–46 km: ₹85`, `>46 km: ₹90` | Active Feb 2025 FFC slabs (Feb 2026 5% hike kept on hold): `0–2 km: ₹10`, `2–4 km: ₹20`, `4–6 km: ₹30`, `6–8 km: ₹40`, `8–10 km: ₹50`, `10–15 km: ₹60`, `15–20 km: ₹70`, `20–25 km: ₹80`, `25–30+ km: ₹90` | **Verified Official BMRCL Slabs (`₹10–₹90`)** recorded in `/data/namma-metro-kb.json` (`data/bengaluru.json` flagged for sync so planner matches route pages). |
| **8–10 km Off-Peak Anomaly** | `tokenFare: ₹53`, `smartCardQrOffPeakFare: ₹27` (nearly 50% off typo in `bengaluru.json`) | 10% off `₹50` = **₹45** | Fixed in `/data/namma-metro-kb.json` to `₹45`. |
| **Smart Card / NCMC Rounding** | Fractional rupees (`₹30.4`, `₹28.8`, `₹33.25`, `₹31.5`, monthly `₹1,459.2`, `₹1,382.4`) | Percentage discounts rounded to nearest integer rupee by AFC (`Math.round`: 5% peak on `₹10/20/30/40/50/60/70/80/90` -> `₹10/19/29/38/48/57/67/76/86`; 10% off-peak -> `₹9/18/27/36/45/54/63/72/81`) | **Applied integer rupee rounding** across summary, calculator, comparison table, pass table, FAQ & JSON-LD (zero fractional rupees). |
| **WhatsApp / Digital QR Discount** | Claimed 5% peak / 10% off-peak discount on WhatsApp QR | BMRCL withdrew the 5% QR discount; QR / WhatsApp tickets cost the same base fare as paper tokens (Smart Card & NCMC get 5% / 10% discount) | Updated copy cleanly: **Smart Card / NCMC** carries 5% peak / 10% off-peak discount; QR & Token cost the base fare (`₹10–₹90`). |
| **Official Off-Peak Hours** | `05:00–08:00, 11:00–16:30 and 20:00–23:00` + Sundays | **Start–08:00 AM, 12:00 PM–04:00 PM, 09:00 PM–Close (Mon–Sat)**, plus **all day Sundays & National Holidays (26 Jan, 15 Aug, 2 Oct)** per `bmrc.co.in` | Updated all off-peak badges, pass footnotes, calculator copy, and FAQs to verified `bmrc.co.in` hours. |

## 2. Corridor Length, Station & Dataset Conflicts

| Item | `data/bengaluru.json` / Legacy Site | Prior KB `58a71cd7` / `bmrc.co.in` | Resolution |
| :--- | :--- | :--- | :--- |
| **Purple Line Total Length** | `43.95 km` (sum of `interstationDistances` edges) | `43.49 km` (`bmrc.co.in` official Whitefield–Challaghatta corridor length) | Documented `43.49 km` official corridor length in KB; retained graph segment distances (`43.95 km` sum) for route planner consistency (`flagged`). |
| **Green Line Total Length** | `36.20 km` (sum of `interstationDistances` edges) | `33.46 km` (`bmrc.co.in` official Madavara–Silk Institute corridor length) | Documented `33.46 km` official length in KB; retained graph segment distances (`flagged`). |
| **Yellow Line Total Length** | `18.80 km` (sum of `interstationDistances` edges) | `19.15 km` (BMRCL 16 elevated stations) | Documented `19.15 km` official length in KB; retained graph segment distances (`flagged`). |
| **Yellow Line Mon–Sat Operating Hours** | Blanket `05:00 AM – 11:00 PM` | Mondays `05:05 AM`, Tue–Sat `06:00 AM`, Sundays `07:00 AM`; last train `11:55 PM` (RV Road) / `10:42 PM` (Bommasandra) | Reflected Yellow Line-specific hours in `/data/namma-metro-kb.json` and Yellow Line route pages. |
| **Pattanduru Agrahara Alias (`pattandur-agrahara`)** | Broken mapping `pattandur-agrahara -> pattandur-agrahara` | Station ID is `pattanduru-agrahara` (`PTAG`) | Fixed alias mapping in `/data/namma-metro-kb.json`. |
| **Station Codes & Kannada Names (`58a71cd7`)** | Clean codes (`CKPE`, `SBC`, etc.) | `79` stations had wikitext artifact `align="center" |` | Cleaned all `align="center" |` strings in `/data/namma-metro-kb.json`. |
