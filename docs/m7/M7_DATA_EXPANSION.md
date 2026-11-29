# M7 Data Expansion II — G.Skill RAM, Crucial T500, Seasonic PSU

Milestone: M7 (data expansion II) on branch `feat/m7-data-expansion`, draft PR #13.
Execution date: 2026-11-29. Pipeline unchanged (M3.1 acquisition architecture).
Evidence: `docs/m3/evidence/m7_run_log.json` (fresh-DB rehearsal, all manifests
apply + idempotency + integrity green).

## Results

| Target | Result |
|---|---|
| ≥2 new RAM brands | ✓ G.Skill: 18 verified SKUs (Trident Z5 RGB / Neo RGB / Ripjaws S5); Kingston Fury: 15 verified SKUs (Beast DDR5 / Renegade DDR5) |
| ≥1 new PSU brand | ✓ Seasonic: 19 verified SKUs (Focus GX / GX-ATX 3 / SGX / Prime TX / Prime PX) |
| ≥1 new storage family | ✓ Crucial T500: 3 verified SKUs (512GB / 1TB / 2TB) |
| Corsair RAM share <70% | ✓ 32/65 = 49.2% |
| Idempotent publish | ✓ every manifest: 2nd apply published=0, skipped=first count |
| Integrity | ✓ integrity_check=ok, foreign_key_violations=0 |

Dev DB totals after M7 rehearsal: 104 hardware (RAM 65, PSU 26, STORAGE 13),
543 provenance rows. No production DB touched.

## Sources (all page-verified 2026-11-29/30, fail-closed)

- G.Skill: `gskill.com/specification/165/<fid>/<ts>/<MPN>-Specification`
  (server-rendered spec tables; sitemap-driven MPN matching; EOL/停售 pages
  excluded). Family→fid map: Trident Z5 RGB=374, Neo RGB=390, Ripjaws S5=377
  (+Neo=393, Flare X5=396, Aegis 5=440 reserved).
- Kingston Fury: `kingston.com/datasheets/<MPN>.pdf` (official per-MPN
  datasheets, fetched via urllib with browser UA; kingston.com search pages
  403 to plain urllib). MPN grammar `KF<speed>C<CL><fam>[E]<rank/org>[-K<n>][-<cap>]`;
  voltage from the XMP/EXPO profile row matching the headline speed; BB vs
  BBE singles verified identical published fields (twin = profile support
  only). DDR4 Beast MPN naming differs → unresolved (separate search needed).
- Crucial T500: official Crucial datasheet PDF (simms.com mirror,
  `simms.co.uk/PDFS/Products/SSD/Crucial-T500-Datasheet.pdf`); micron.com
  asset CDN WAF-blocks plain urllib; crucial.com product page JS-rendered
  for spec table.
- Seasonic: `seasonic.com/focus-gx/`, `/focus-gx-atx-3/`, `/focus-sgx/`,
  `/prime-tx/`, `/prime-px/` — family pages carry per-wattage spec tables
  server-side (80PLUS row + 'Total continuous power' per block). MPN
  identity anchors `FOCUS-GX-<W>` style (pilot_sku_verified pattern) satisfy
  the Layer-2 evidence gate for family-page citations.

## Reconciliation notes (fail-closed, page wins)

- Candidate 018 (Ripjaws S5 32GB 2x16 DDR5-5200): inventory claimed 1.25V;
  page value 1.20V adopted (CL36 kit); CL40 kit is 1.10V (farther).
- Candidate 013 (Trident Z5 Neo RGB 64GB 2x32 DDR5-6400): UNRESOLVED — no
  live spec page for 32GX2@6400 in the Neo RGB family; not fabricated.
- Candidate 424 (Seasonic Focus GX 650 duplicate listing): UNRESOLVED,
  replaced_by=339 (identical canonical key; duplicate inventory entry).
- Kingston 048/049 (Fury Beast 32/64GB 2-module DDR5-6000 Kit): ambiguous
  twin MPN — KF560C30BBEK2-* (CL30 @1.4V) and KF560C36BBEK2-* (CL36 @1.35V)
  both exist; candidate name does not identify CL → UNRESOLVED (fail-closed).
- Kingston 059/081/082: no datasheet at probed MPNs (Renegade 7200 64GB kit;
  DDR4 Beast naming scheme differs) → UNRESOLVED.
- Seasonic extra candidates (399/410/415/434/414): claimed pcie_12vhpwr /
  pcie_8pin_count NOT page-verified per connector — optional fields left
  NULL rather than copied unverified (noted per SKU).

## Fresh-DB dry-run artifact (pre-existing, documented)

`rehearsal_run.py` order (dry-run BEFORE first apply) reports
would_publish=0 / rejected=N on a FRESH DB: `_ensure_source_registered`
only runs in apply mode, so the dry-run's unregistered-source check fires.
M3.1's own run log shows the same artifact (ram.json dry-run rejected=32).
M7 rehearsal fix: call `_ensure_source_registered(DEV)` once after schema
clone (metadata row, not catalog data; pipeline unchanged). Post-fix
rehearsal: dry_run_published=89, rejected=0 everywhere.

## Remaining gaps

- Storage: only T500 family (3 SKUs) — MX500/SA510/P3 Plus/BX500/P5 Plus
  candidates (18 more) need per-family datasheets.
- Kingston DDR4 Beast (081/082): MPN naming scheme differs from DDR5 (needs
  separate datasheet search).
- PSU: Thermaltake (20), Cooler Master (19), EVGA (10), be quiet! (21),
  Corsair (9 unresolved) still UNRESOLVED — be quiet! sitemap/product pages
  reachable (products/pure-power-12-850w verified server-rendered via
  webfetch; urllib rate-limited 429 — slow fetcher needed).
- M10/M11 (price, GPU benchmarks) gated on owner-approved licensed sources.

## Manifests committed

- `data/research/m31/manifest_m7_gskill_ram.json` (18 MATCHED, 1 UNRESOLVED-013
  tracked in feasibility json)
- `data/research/m31/manifest_m7_kingston_ram.json` (15 MATCHED, 5 UNRESOLVED:
  048/049 ambiguous CL30-vs-CL36 twins, 059/081/082 no datasheet found)
- `data/research/m31/manifest_m7_crucial_storage.json` (3 MATCHED)
- `data/research/m31/manifest_m7_seasonic_psu.json` (19 MATCHED, 1 UNRESOLVED-424)
- `data/research/m31/research_m7_gskill_feasibility.json` (G.Skill match provenance)
- `data/research/m31/research_m7_kingston_mpns.json` (MPN probe results)
- `data/research/m31/research_m7_kingston_datasheets.json` (datasheet extraction)
- `data/research/m31/rehearsal_run_m7.py` (rehearsal script)
- `docs/m3/evidence/m7_run_log.json` (fresh-DB rehearsal evidence)
