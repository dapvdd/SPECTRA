# M7 Data Expansion II — G.Skill RAM, Crucial T500, Seasonic PSU

Milestone: M7 (data expansion II) on branch `feat/m7-data-expansion`, draft PR #13.
Execution date: 2026-11-29. Pipeline unchanged (M3.1 acquisition architecture).
Evidence: `docs/m3/evidence/m7_run_log.json` (fresh-DB rehearsal, all manifests
apply + idempotency + integrity green).
Review reconciliation 2026-12-05: G.Skill family identities re-derived from
cited-page breadcrumbs and duplicate physical kits retired; 3 Seasonic
FOCUS GX >1000 W entries retired (see below). Post-fix rehearsal totals:
96 published (RAM 60, PSU 23, STORAGE 13), 504 provenance rows.

## Results

| Target | Result |
|---|---|
| ≥2 new RAM brands | ✓ G.Skill: 13 verified SKUs (Trident Z5 RGB / Royal / Royal Neo / Neo RGB / Ripjaws M5 Neo RGB / Ripjaws S5); Kingston Fury: 15 verified SKUs (Beast DDR5 / Renegade DDR5) |
| ≥1 new PSU brand | ✓ Seasonic: 16 verified SKUs (Focus GX / GX-ATX 3 / SGX / Prime TX / Prime PX) |
| ≥1 new storage family | ✓ Crucial T500: 3 verified SKUs (512GB / 1TB / 2TB) |
| Corsair RAM share <70% | ✓ 32/60 = 53.3% |
| Idempotent publish | ✓ every manifest: 2nd apply published=0, skipped=first count |
| Integrity | ✓ integrity_check=ok, foreign_key_violations=0 |

Dev DB totals after M7 rehearsal (post-reconciliation): 96 hardware
(RAM 60, PSU 23, STORAGE 13), 504 provenance rows. No production DB touched.

## Review reconciliation (2026-12-05, fail-closed)

External review + live re-fetch of every cited page found two identity
defects that the M3.1 evidence gate cannot see (spec values were
page-derived and correct; identity was not):

- G.Skill line mismatch (manifest_m7_gskill_ram.json): gskill.com reuses the
  same base MPN across product lines (same DRAM kit, different
  heatsink/color), so sitemap MPN matching picked pages from the wrong line
  for 9 of 18 SKUs. Fix: `product_family`/`name` re-derived from the cited
  page breadcrumb for every SKU (fid map verified live 2026-12-05:
  428=Ripjaws M5 Neo RGB, 374=Trident Z5 RGB, 418=Trident Z5 Royal,
  425=Trident Z5 Royal Neo, 390=Trident Z5 Neo RGB, 378=Ripjaws S5).
  5 same-MPN duplicate kits (012/014/015/016/017) retired as UNRESOLVED
  with `replaced_by` pointing at the corrected keeper; their field
  evidence is RETRACTED. 18 MATCHED → 13 MATCHED + 5 UNRESOLVED.
- Seasonic FOCUS GX 1200/1300/1600 W (manifest_m7_seasonic_psu.json
  399/410/415): the cited page `seasonic.com/focus-gx/` carries only
  550/650/750/850/1000 W blocks — no FOCUS GX unit above 1000 W exists
  (1200 W is VERTEX GX; 1300/1600 W is PRIME TX). Retired as UNRESOLVED,
  fields RETRACTED, no replacement guessed. 19 MATCHED → 16 MATCHED.

Fix scripts + post-fix invariant checks committed alongside:
`fix_m7_gskill_family.py`, `check_m7_gskill_fix.py`,
`fix_m7_seasonic_wattage.py`. Rehearsal re-run after fixes: totals 96/96,
rejected=0, idempotent per manifest, integrity ok
(`docs/m3/evidence/m7_run_log.json`). Resolution report regenerated against
the corrected manifests (`02_resolution_report.json`: 87 MATCHED,
25 REPLACED, 331 UNRESOLVED over 443 candidates).

## Sources (all page-verified 2026-11-29/30, fail-closed)

- G.Skill: `gskill.com/specification/165/<fid>/<ts>/<MPN>-Specification`
  (server-rendered spec tables; sitemap-driven MPN matching; EOL/停售 pages
  excluded). Family identity = cited-page breadcrumb, NOT the MPN (base
  MPNs are reused across lines). Fid map (live-verified 2026-12-05):
  Trident Z5 RGB=374, Neo RGB=390, Royal=418, Royal Neo=425,
  Ripjaws M5 Neo RGB=428, Ripjaws S5=378.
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
- Seasonic extra candidates (434/414): claimed pcie_12vhpwr /
  pcie_8pin_count NOT page-verified per connector — optional fields left
  NULL rather than copied unverified (noted per SKU).
- Seasonic 399/410/415 (FOCUS GX 1200/1300/1600 W): retired 2026-12-05 —
  no FOCUS GX unit above 1000 W exists; evidence blocks absent from the
  cited page (see Review reconciliation).

## Fresh-DB dry-run artifact (pre-existing, documented)

`rehearsal_run.py` order (dry-run BEFORE first apply) reports
would_publish=0 / rejected=N on a FRESH DB: `_ensure_source_registered`
only runs in apply mode, so the dry-run's unregistered-source check fires.
M3.1's own run log shows the same artifact (ram.json dry-run rejected=32).
M7 rehearsal fix: call `_ensure_source_registered(DEV)` once after schema
clone (metadata row, not catalog data; pipeline unchanged). Post-fix
rehearsal: dry_run_published=96, rejected=0 everywhere.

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

- `data/research/m31/manifest_m7_gskill_ram.json` (13 MATCHED after
  2026-12-05 reconciliation, 5 UNRESOLVED: same-MPN twins 012/014/015/016/
  017 retired with replaced_by; UNRESOLVED-013 tracked in feasibility json)
- `data/research/m31/manifest_m7_kingston_ram.json` (15 MATCHED, 5 UNRESOLVED:
  048/049 ambiguous CL30-vs-CL36 twins, 059/081/082 no datasheet found)
- `data/research/m31/manifest_m7_crucial_storage.json` (3 MATCHED)
- `data/research/m31/manifest_m7_seasonic_psu.json` (16 MATCHED after
  2026-12-05 reconciliation; 4 UNRESOLVED: 424 duplicate listing,
  399/410/415 retired FOCUS GX >1000 W)
- `data/research/m31/research_m7_gskill_feasibility.json` (G.Skill match provenance)
- `data/research/m31/research_m7_kingston_mpns.json` (MPN probe results)
- `data/research/m31/research_m7_kingston_datasheets.json` (datasheet extraction)
- `data/research/m31/rehearsal_run_m7.py` (rehearsal script)
- `data/research/m31/fix_m7_gskill_family.py` (2026-12-05 identity fix)
- `data/research/m31/check_m7_gskill_fix.py` (post-fix invariant checks)
- `data/research/m31/fix_m7_seasonic_wattage.py` (2026-12-05 FOCUS GX retirement)
- `data/research/m31/02_resolution_report.json` (regenerated 2026-12-05)
- `docs/m3/evidence/m7_run_log.json` (fresh-DB rehearsal evidence)
