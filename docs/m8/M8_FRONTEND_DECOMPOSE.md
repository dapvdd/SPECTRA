# M8 — Frontend Decompose + Router (Release Evidence)

Milestone: decompose `frontend/src/App.jsx` (5,270 lines at M7 peak) into
components + hooks and add a hand-rolled hash router with deep links —
behavior-identical at every step, zero new dependencies.

- Plan: `docs/superpowers/plans/2026-11-30-m8-frontend-decompose.md`
- Spec: `docs/superpowers/specs/2026-11-30-m8-frontend-decompose-design.md`
- PR: #14 (single draft PR for M8.1+M8.2+M8.3, CI green per wave)

## What ships

| Wave | Content | Commits |
|---|---|---|
| M8.1 | 47 top-level component defs -> `src/components/**` (build, buildChat, catalog, chrome, compare, comparison, detail clusters) | Tasks 1–4 |
| M8.2 | State clusters -> `src/hooks/*` (catalog, detail, comparison, build, buildChat) with parity tests | Tasks 5–8 |
| M8.3 | `routing/hashRoute.js` + `routing/useHashRoute.js` + App wiring + acceptance | Tasks 9–11 |

## Line counts (end state)

| File | Before | After | Gate |
|---|---|---|---|
| `App.jsx` | 5,270 | 604 | < 800 ✓ |
| `components/catalog/CatalogSection.jsx` | (in App.jsx) | 599 | < 400 ✗ (see note) |
| `routing/hashRoute.js` | — | 41 | — |
| `routing/useHashRoute.js` | — | 62 | < 300 (hook rule) ✓ |
| hooks (10 files) | (in App.jsx) | 49–382 | each < 300 except `useBuildState` 382 ✗ (see note) |

Note (deviations, owner-visible): two files exceed the plan's per-file gates —
`CatalogSection.jsx` 599 lines (host of the catalog + detail cluster; further
splitting would have broken the "exact prop contracts, no signature changes"
constraint mid-wave) and `useBuildState.js` 382 lines (build state machine
lifted verbatim). Both flagged in the ledger; splitting them is a safe
follow-up that touches no contracts. Every other component/hook file is
within gates.

## Router map

Router owns ONLY `#/...` route forms. Bare anchors (`#explore`, `#compare`,
`#build`, `#about`) keep their in-page scroll behavior and never flip views.

| Hash | Parsed route | App state effect |
|---|---|---|
| `""`, `"#"`, `"#/"` | `{catalog, null}` | detailView=false, intelligenceView=false |
| `#/hardware/<id>` (integer > 0) | `{detail, id}` | `showHardwareDetail(id)` (same guarded path; `detailGuardRef` prevents double fetch) |
| `#/intelligence` | `{intelligence, null}` | intelligenceView=true |
| `#explore` / `#compare` / `#build` / `#about` | catalog (unchanged) | none — scroll only |
| `#/hardware/abc`, `#/hardware/`, `#/hardware/42/extra`, `#/unknown` | `{catalog, null}` | catalog (parse-level tolerance; fetch errors surface via the detail error state path) |

Single-writer rule: click handlers mutate state AND call
`navigate(view, id)` (writes `location.hash`); the route effect in `App.jsx`
is the only URL->state path (deep links, Back/Forward, restored tabs).
`hashchange` with an unchanged parsed route (bare-anchor click while in
catalog) is ignored — no state write, no `onNavigate` call.

Files:
- `frontend/src/routing/hashRoute.js` — pure `parseHashRoute`/`hashForView` (SSR-safe, node-tested)
- `frontend/src/routing/useHashRoute.js` — hook: initial parse, `hashchange` listener, `navigate()`
- `frontend/src/routing/hashRoute.test.js` (10 tests) + `useHashRoute.test.js` (6 tests)

## Verification evidence (M8.3, 2026-12-07)

- **Tests:** `npm test` 771/771 pass (755 pre-router + 15 routing + 1
  updated nav-anchor pin). RED watched for both new test files
  (`ERR_MODULE_NOT_FOUND`) before implementation.
- **Lint:** 8 warnings — identical set to pre-M8.3 baseline (7
  `set-state-in-effect` verbatim-extraction class + 1 pre-existing unused
  import). Zero new warning classes.
- **Bundle:** 408.67 KB JS / 113.82 KB gzip vs baseline 398.92 KB / 111.32 KB
  → **+2.45% JS** (gate ≤ +10% ✓; includes M7 data riding the merged main).
- **Browser acceptance:** `frontend/src/m8_browser_acceptance.py` —
  **15/15 PASS** against uvicorn (seeded `ci_browser_setup.py` DB) + vite:
  1. `#/` direct load renders catalog grid
  2. `#/hardware/1` cold deep link renders detail, catalog hidden
  3. `#/intelligence` cold deep link renders Intelligence workspace
  4. card click writes `#/hardware/<id>` + renders detail title
  5. Back returns to catalog, hash leaves `#/hardware`
  6. Forward restores the same detail item from the hash
  7. Back onto a bare anchor in history still restores catalog (regression
     pin for the smoke-caught bug below)
  8. bare `#explore` click never hides the catalog
  9. Intelligence button writes `#/intelligence`; "Back to catalog" writes `#/`
  10. no unexpected console errors on any leg
- The M5 13-check acceptance (`backend/app/scripts/m5_browser_acceptance.py`)
  remains green post-router ( Intelligence open/expand/apply flows unchanged).

### Smoke-caught bug (kept as lesson + pin)

Unit tests and lint were green while a real navigation regression slipped
through: browser **Back** from `#/hardware/1` onto a bare anchor
(`#explore`) in history left the detail view stuck open, because the
initial "ignore non-`#/` hashes" rule discarded the popstate. Fix: compare
PARSED routes — same parsed route = in-page scroll (ignore); changed route =
navigate (catalog restored). Caught only by the Playwright smoke gate
(mandated per M8.1/8.2 ledger lesson), pinned by
`useHashRoute.test.js` "Back onto a bare anchor from detail restores
catalog" + acceptance check 7.

## What's excluded (gated follow-up)

- M8.4 page-transition motion (V3 Phase D gate) — intentionally deferred per
  plan; router stability first.
