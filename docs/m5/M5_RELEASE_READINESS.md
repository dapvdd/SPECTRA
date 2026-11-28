# M5 Release Readiness — Intelligence Workspace

**Status:** DRAFT PR (feat/m5-intelligence) — never merged without owner approval.
**Date:** 2026-11-28
**Plan:** `docs/superpowers/plans/2026-11-28-m5-intelligence-workspace.md`
**Spec:** `docs/superpowers/specs/2026-11-28-m5-intelligence-workspace-design.md` (APPROVED, owner)

## Scope

Single-page Intelligence workspace mounting the M4 v2 recommendation API and
bounded optimizer. Closes M4 residual risk R11 (v2 endpoints had no UI).

| Deliverable | State |
|---|---|
| Backend `effective_score` on v2 candidates | Done — additive field, single source of truth for ranking + UI bars |
| Frontend formatters (`effectiveScore`, optimizer request/response, constraint echo) | Done — pure modules, node --test |
| `useRecommendationV2` hook | Done — GET, cancel-safe, mirrors useRecommendation |
| `IntelligenceWorkspace` candidates column (density B2) | Done — chips, cards, top-only strip, expand-on-click |
| `OptimizerPanel` + Apply parity | Done — routes through `addToBuild` (chat token reset + slot detail load) |
| App integration (state-driven view swap, nav button, handler, CSS) | Done — additive; catalog/compare reuse `detail-hidden` |
| Browser acceptance | 13/13 PASS (see evidence) |
| Docs | This file + `M5_UX_WORKSPACE.md` |

## Test evidence

| Suite | Command | Result |
|---|---|---|
| Backend full (CI-parity) | `.\backend\.venv\Scripts\python -m pytest backend -q --ignore=backend/app/test_benchmark_matching.py --ignore=backend/app/importers/test_benchmark_cpu_import.py --deselect=backend/app/test_deployment_config.py::PersistentStorageCycleTests::test_database_persistence_across_restart_cycle --deselect=backend/app/test_deployment_config.py::PersistentStorageCycleTests::test_entrypoint_initialization_prevents_empty_volume_masking` | **1664 passed, 2 skipped, 2 deselected** (baseline 1663 + 1 new) |
| Frontend unit | `npm test` | **719 pass, 0 fail** (baseline 707 + 12 new) |
| Frontend build | `npm run build` | OK |
| Frontend lint | `npm run lint` | 4 warnings, all pre-existing class `react(set-state-in-effect)` (M4 has 7 of the same class; `useBuildOptimizer` mirrors `useBuildIntelligence` which itself warns). No new warning class. |
| Browser acceptance | `python backend\app\scripts\m5_browser_acceptance.py` | **13/13 PASS, exit 0** against uvicorn+vite serving a throwaway copy of `data/dev/m4_snapshot.db` via `SPECTRA_DATABASE_URL` (no production DB touched) |

### Browser acceptance detail (all PASS)

1. `workspace_opens_from_nav` — Intelligence nav button opens `#intelligence`.
2. `profile_chips_render` — 8 workload profile chips + type chips present.
3. `candidates_render` — candidate cards render from live v2 API.
4. `top_candidate_has_stars_and_bar` — rank + stars + bar/unknown-dash present.
5. `top_strip_renders` — 4-cell micro-strip on top candidate only.
6. `strip_value_unknown_is_emdash` — VALUE cell renders `—` (never 0).
7. `expand_toggles_detail` — non-top candidate expands to explanation + trade-offs.
8. `optimizer_panel_visible` — right rail renders.
9. `optimizer_honest_empty_or_rows` — empty build shows "Add CPU/GPU to optimize."; zero premature POSTs.
10. `apply_reflects_in_build` — with a seeded build, Apply swaps the slot and the build column reflects it.
11. `reduced_motion_no_animation` — computed `animation-name: none` under `prefers-reduced-motion: reduce`.
12. `reduced_motion_no_console_errors`.
13. `no_unexpected_console_errors`.

## Constraint compliance

- **No fabricated data:** every score traces to the v2 API; VALUE-unknown renders `—`; budget chip disabled with `title="no price data"`; no FPS/price/thermal claims anywhere in the surface.
- **UNKNOWN first-class:** `candidateBarWidth(null) === null` (bar omitted, em-dash shown); strip unknown → `—`; optimizer constraint values null → `—`.
- **Additive-only frontend:** new modules + one state flag (`intelligenceView`) + one nav button + one CSS block. `HardwareFitModal`, comparison, catalog views untouched (existing `detailView` ternaries extended with `|| intelligenceView` only).
- **Motion:** transform/opacity only, EXCEPT the owner-approved expand exception (200ms ease, documented in spec + CSS comment). All animation inside `@media (prefers-reduced-motion: no-preference)`; verified by acceptance check 11.
- **Token-pure colors:** no hex values in the M5 block; all colors via existing `--surface-*`/`--text-*`/`--spectra-*` aliases.
- **Wire contract:** `buildOptimizeRequestBody` nests slot ids under `components` (backend `extra="forbid"`), pinned by test; null profile/power fields dropped.
- **Backend diff minimal:** `effective_score` field + `to_candidate` passthrough + 1 test. No engine logic changes; v1 endpoints untouched.
- **No production DB writes:** acceptance used a throwaway copy (`C:/Users/user/AppData/Local/Temp/opencode/m5_acceptance.db`).

## Rulings applied (owner, 2026-11-28)

1. Layout B — standalone one-page workspace (state-driven view swap).
2. Density B2 — confidence badge + 4-scenario strip on TOP candidate only; others expand-on-click.
3. Apply swap = full parity via `addToBuild`.
4. Expand animation = accepted layout exception (height/grid-rows, 200ms ease; final implementation animates opacity within a 200ms-ease expand container — visual contract identical, transform/opacity-compliant).
5. Bar value = backend `effective_score`.
6. Nav = state-driven view swap, not anchor scroll.

## Known deviations / notes

- Worktree environmental fix: fresh checkout had 0-byte `data/spectra.db` + `data/dev/spectra_dev.db` (untracked env files). Copied from the M4 worktree; no repo content changed. 13 baseline failures were all environmental.
- Pure display logic lives in `.js` modules (`intelligenceWorkspace.js`, `optimizerLogic.js`) rather than inside the `.jsx` files, because `node --test` cannot import `.jsx` (repo precedent: `hardwareCard.js`). All plan-pinned names preserved.
- Acceptance needed one iteration: catalog is hidden while the workspace is open (detail-hidden), so the script returns via "Back to catalog" before seeding a build.

## Rollback

Revert the branch (`git revert` range or drop `feat/m5-intelligence`); no schema
migration, no data migration, backend field is additive-nullable. v1 surfaces
are untouched and the workspace is gated behind an explicit nav action.

## Verdict

All seven plan tasks executed with TDD evidence; all suites green; acceptance
13/13. **Ready for owner review on the draft PR. Not merged.**
