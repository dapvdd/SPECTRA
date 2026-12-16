# SPECTRA Build Planner — Design

Date: 2026-11-10
Status: DRAFT — owner approval pending (builder check done; both check findings resolved as designer calls in §5)
Owner: David (single-user tool; personal PC-building decisions)
Approach chosen: **1 — First-class catalog expansion, staged (3 milestones)**
Branch target: after V3.1 merge (this work starts from `main` post-V3.1, not from the hardening branch)

---

## 1. Intent and why

SPECTRA today compares CPUs and GPUs with evidence-backed facts. Real PC
building decisions need the whole build: RAM, storage, motherboard, PSU — and
whether the parts fit **together**, and what it **costs**. This project turns
SPECTRA from "component comparison tool" into "personal PC-building assistant":

1. Browse and compare the four missing component categories with the same
   evidence discipline as CPU/GPU.
2. Get compatibility verification of a full build (socket, RAM type, PSU watt,
   storage interface) — recommendations that can actually be assembled.
3. Track prices manually (owner-entered, license-free) and see
   performance-per-rupiah and total build cost.

The owner is a single user. No multi-user features, no public sharing, no
collaborative editing. Auth stays opt-in as it is today.

## 2. Goals, non-goals, anti-goals

**Goals**
- Four new catalog categories: RAM, Storage, Motherboard, PSU — browsable,
  filterable, with per-field provenance like CPU/GPU.
- A compatibility engine that verifies a full build and explains every
  conflict in plain language.
- Manual price entry per component (owner's own data), total build cost,
  performance-per-rupiah on CPU/GPU picks.
- Saved builds: name, component set, prices snapshot, compatibility verdict.
- Build chat (`/build/chat`) understands full-build context (all 6 categories).

**Non-goals**
- No scraping/import of price data from stores (license risk; manual entry
  only in this project).
- No public API changes beyond what the UI needs.
- No multi-user or sharing features.
- No automated compatibility *repair* ("change your RAM to…") — verdicts and
  explanations only; suggestions come from the existing recommendation engine
  extended to the new categories.

**Anti-goals (would make this a failure)**
- Inventing spec values where evidence is missing (SPECTRA's core discipline:
  `unavailable` is an honest answer; provenance or nothing).
- Compatibility rules that produce false "compatible" verdicts — fail-closed
  like the rest of the system: missing data → "cannot verify", not "pass".
- Breaking the existing CPU/GPU comparison or build chat behaviour.

## 3. Constraints

- **Architecture**: follow the established patterns exactly — models in
  `backend/app/models/`, versioned migrations via
  `backend/app/migrations/runner.py` (additive only), importers in
  `backend/app/importers/`, provenance via `field_provenance`, services in
  `backend/app/services/`.
- **Data sources**: only sources with `license_status` ∈ {clear} in
  `sources` registry may be auto-imported; everything else is owner-curated
  manual entry (an importer-friendly CSV path is still provided for the
  owner's own spreadsheets).
- **Schema**: SQLite, additive migrations, `schema_version` tracked; no
  destructive change to existing tables.
- **Tests**: every milestone keeps the full suite green (baseline 1095 backend
  / 635 frontend at V3.1 RC); new features ship with tests in the same commit.
- **Production**: no deployment in this work; deployment follows the
  DEPLOYMENT_GUARDRAILS.md path after review.
- **Frontend**: React + Vite patterns as-is; `HARDWARE_TYPES` in
  `catalog.js` grows; no new state library.

## 4. Approaches considered

1. **First-class catalog expansion, staged** (CHOSEN) — the four categories
   become real catalog citizens (spec tables + importers + provenance + API),
   then compatibility, then prices/saved builds. Highest effort; consistent
   with the evidence-first architecture; nothing thrown away.
2. **User-defined build layer** — owner types components + specs manually into
   a personal build JSON; compatibility runs over typed specs. Fast, but no
   provenance, no browsing, double work when real categories arrive later.
3. **Compatibility-only on existing CPU/GPU** — smallest, but doesn't serve
   the actual goal (full-build decisions need RAM/storage/mobo/PSU).

## 5. The design (decided parts)

### M1 — Data foundation (4 categories)

| Part | Decision |
|---|---|
| Tables | `ram_specifications`, `storage_specifications`, `motherboard_specifications`, `psu_specifications` — mirroring `cpu_specifications`/`gpu_specifications` shape (FK to `hardware.id`) |
| RAM fields | ddr_generation (DDR4/DDR5), capacity_gb, speed_mhz, modules, ecc, voltage_v, form_factor |
| Storage fields | storage_type (NVMe/SATA SSD/HDD), capacity_gb, interface, read_mb_s, write_mb_s, dram_cache, form_factor |
| Motherboard fields | socket, chipset, form_factor, ram_type, ram_slots, max_ram_gb, m2_slots, sata_ports, pcie_slots |
| PSU fields | wattage, efficiency_rating (80 Plus tier), modular, pcie_8pin_count, pcie_12vhpwr |
| Import | `generic_csv_importer.py` (**new file** — one flexible importer driven by per-category validator configs, following `cpu_importer.py`/`cpu_validator.py` patterns; NOT four separate importers); owner CSVs; licensed-source imports only where registry allows |
| Provenance schema | **Migration v3 includes a `field_provenance` table rebuild**: SQLite cannot ALTER a CHECK constraint, and `provenance.py` hard-codes the table vocabulary (`provenance.py:35-40`) plus a SQL CHECK (`provenance.py:70-74`). Path: create `field_provenance_new` with the extended vocabulary → copy all rows → drop old → rename (rehearsed on a DB copy first, per project discipline). Vocabulary enforcement moves to app-level validation (`VALID_TABLES` stays the single constant, checked in the model layer) so future categories don't need another rebuild |
| API | `GET /hardware` gains the types; per-type spec surfaces like existing CPU/GPU detail endpoints |
| Provenance | every populated field gets `field_provenance` rows (source = owner-entry source registered as `owner-manual`, license_status=clear) |
| Frontend | `HARDWARE_TYPES` + type labels + browse/filter/detail pages per category (reusing catalog components) |

### M2 — Compatibility engine

| Part | Decision |
|---|---|
| Service | `backend/app/services/compatibility_service.py` — pure, deterministic, like `comparison_service.py` |
| Rules (v1) | socket CPU↔mobo; RAM generation↔mobo ram_type; RAM speed > mobo max → downclock note; total TDP (CPU+GPU est.) ×1.3 headroom vs PSU wattage; PSU pcie connectors vs GPU power connectors; storage interface vs mobo m2/sata availability; GPU length/clearance is OUT (no case category) |
| Verdict model | `compatible` / `incompatible` / `unverifiable` per rule; overall = worst of rules; **missing data → unverifiable, never pass** (fail-closed) |
| API | `POST /build/compatibility` — full component set → per-rule verdicts + explanations |
| Build chat | `BuildContext` extends to all 6 categories (optional fields; existing 2-category payloads stay valid — additive) |
| Frontend | Build Planner view: pick components from catalog, live compatibility panel |

### M3 — Prices & saved builds

| Part | Decision |
|---|---|
| Tables | `component_prices` (hardware_id, price_idr, currency, store_note, recorded_at); `saved_builds` (name, component ids JSON, prices snapshot JSON, compatibility verdict snapshot, created_at); single-user — no user_id scoping needed now, but column reserved for the day auth activates |
| Price entry | manual UI form (owner types what they see in stores); history kept (multiple records per component, latest wins for "current price") |
| Math | total build cost = sum of current prices; performance-per-rupiah = normalized benchmark score / price for CPU & GPU picks; flags cheapest-per-performance alternatives from the catalog |
| API | CRUD `/builds` (saved builds), `/builds/{id}/prices` snapshot; price endpoints for components |
| Frontend | price entry UI, saved builds list, build detail with cost breakdown + perf/rupiah callouts |

## 6. What's left to the builder

- Exact column types/indexes per new table (follow existing spec tables).
- Endpoint signatures and response models (follow existing catalog API style,
  `X-Total-Count` pagination preserved). `/build/compatibility` chosen for the
  compatibility endpoint — consistent with the `/build/*` group; no shadowing
  (verified against declared routes).
- Provenance rebuild details: exact CHECK text, copy verification (row count
  + sample SHA), and rollback plan are the builder's, subject to the
  rehearsal-on-copy discipline.
- Frontend component structure (reuse existing catalog/detail patterns; new
  Build Planner view composition is the builder's call).
- Test file naming/placement per existing conventions.
- Migration numbering (next free versions after current v2; M1 ships v3, M2
  may add none, M3 ships v4 for prices/saved builds).
- Import CSV column mapping (owner provides real spreadsheets at build time).
- Perf-per-rupiah applies to CPU/GPU picks only (the categories with
  benchmark evidence); RAM/storage/mobo/PSU show cost contribution only.

## 7. Success check

The owner can: browse RAM/storage/mobo/PSU with provenance; assemble a full
build in the planner; see a compatibility verdict that flags a mismatched
socket or an undersized PSU **and explains it**; enter real store prices; and
see the total cost plus performance-per-rupiah for the CPU/GPU choices. All
new behaviour tested; existing 1095/635 suites still green.
