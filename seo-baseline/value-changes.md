# RRTS Route Pages — Approved Fact & Value Changes

Generated: 2026-12-12 | Branch: `rrts-pages`

---

## Stage A Canary (5 Pages)
No protected baseline numeric fact (`distance`, `fare`, `time`, `frequency`) is altered on any Stage A canary page (`anand-vihar-to-brahmpuri.html`, `anand-vihar-to-ghaziabad.html`, `begumpul-to-brahmpuri.html`, `brahmpuri-to-meerut-south.html`, `meerut-north-to-sarai-kale-khan.html`).

All KB-verified enrichments added in Stage A (non-stop Superfast train ticker directly below the header, verified station exit/parking metadata where placeholders existed, and `Last updated: 2026-12-11` KB date) are strictly **additive**.

## Pending Decision for Stage B (Escalated — Zero Changes Applied Yet)
- **`modipuram-to-sarai-kale-khan.html` Standard Fare:** Live page lists `₹230` (including inside `<title>` and `<meta description>`), whereas official `ncrtc.in` + `rrts-kb.json` verify **`₹210`**.
- **21 remaining `modipuram-*` & `begumpul ↔ shatabdi-nagar` pairs:** `rrts-kb.json` differs by ₹10–₹20 from live pages (detailed in `/seo-baseline/data-conflicts.md`). Awaiting user confirmation on whether to update `₹230 → ₹210` (and the 21 pairs) along with their `<title>`/`<meta>` strings in Stage B.
