# SPECTRA M8 — Frontend Decompose + Router (design)

Status: DRAFT (owner approval pending) — Date: 2026-11-30
Branch (planned): `feat/m8-frontend-decompose` from origin/main
Depends on: M6 (PR #12) merge first — M8 touches App.jsx + App.css which M6
also modified; avoid parallel edits on the same files.

## Intent & why

`App.jsx` is 5,270 lines (App() body alone 2,481 lines, 41 useState, 72 hook
calls; 47 top-level component defs before it). V3 Phase D (2026-11-08) already
restructured the *visual* layer but kept the monolith. M8 decomposes the
*code*: extract top-level components to `components/`, extract state clusters
to custom hooks, add a hash router for deep links, then (gated) page-transition
motion. This opens the surface for future milestones without growing the
monolith (M5 already added a section + 2 components into it).

## Goals

1. App.jsx < 800 lines; each extracted section component < 400 lines.
2. Deep links work: `#/explore`, `#/hardware/<id>`, `#/compare`, `#/build`,
   `#/intelligence` (hash router, no dependency).
3. Back/forward browser buttons switch views correctly; scroll restoration on
   view change.
4. All 720+ frontend tests stay green without behavior-assertion changes
   (URL-related new tests allowed).
5. Bundle size +≤10%; no new lint warning classes.

## Non-goals

- No new UI surface, no restyle (V3 Phase D owns visuals; M8 is structure).
- No react-router dependency (lazy senior rule: stdlib/platform feature
  first — hash routing is ~30 lines; deep links need no server config).
- No page-transition motion until router is stable (V3 D gate in roadmap).

## Approaches considered

1. **Custom hooks + hash router (chosen)** — extract state clusters into
   `src/hooks/*` (useCatalogState, useDetailState, useComparisonState,
   useBuildState, useChatState, useViewRouting), sections into
   `src/components/sections/*`, router as a tiny `useHashRoute` hook.
   Tradeoff: several PRs; behavior-identical step needs care. Why: matches
   roadmap scope 1-3, keeps deps at zero, tests already node-based.
2. react-router-dom — rejected: adds a dep for what ~30 lines do; bundle +
   ~10KB; hash routing needs no server config for static deploy.
3. Context-based global store — rejected: re-architects state flow beyond
   roadmap scope; higher regression risk on 722 tests.

## Router map (approach 1)

| Hash | View state |
|---|---|
| `#/` or empty | catalog (detailView=false, intelligenceView=false) |
| `#/hardware/<id>` | detail (selectedHardware=<id>, detailView=true) |
| `#/compare` | compare section anchor |
| `#/build` | build workspace |
| `#/intelligence` | intelligenceView=true |

- `useHashRoute` reads `window.location.hash`, `hashchange` listener, writes
  on view switch (single writer: App handler).
- SSR guard: existing pattern (`typeof window === "undefined"`) retained.
- Detail deep link: resolves id → `requestHardwareDetail(id)` on load (same
  `showHardwareDetail` path; guard refs prevent races).
- Scroll restoration: `scrollToSection` reuse; browser back/forward handled by
  hashchange → view state sync (no scroll jump on popstate-style nav).

## Extraction plan (PR-separated, per roadmap "tiap langkah PR terpisah")

| PR | Content | Risk |
|---|---|---|
| M8.1 | Extract 47 top-level components to `components/` (cluster files: theme, detail, comparison, build, shared). App.jsx imports them. Behavior-identical. | L (mechanical; biggest diff) |
| M8.2 | Extract state clusters to hooks (`useCatalogState`, `useDetailState`, `useComparisonState`, `useBuildState`, `useChatState`), each with test parity (state-shape snapshot before/after). | M |
| M8.3 | `useHashRoute` + view wiring + deep-link tests (node) + Playwright direct-load check. | M |
| M8.4 | Page-transition motion (V3 Phase D gate): only after router stable; transform/opacity + reduced-motion guard. | S |

## Acceptance criteria

- Roadmap: App.jsx < 800 lines, sections < 400 lines, 720+ tests green,
  deep link works (Playwright direct-load → correct view), bundle +≤10%,
  no new lint warning classes.
- Extra (this design): each new hook file < 300 lines; each hook exports a
  single `use*` returning a stable object shape; components keep exact
  prop contracts (no signature changes).

## Constraints

- PR #12 (M6) merges first; rebase M8 branch on origin/main after.
- No behavior change in extraction PRs: same DOM, same class names, same
  event flow (verified by 722 tests + acceptance 13/13).
- Hash router must not break existing in-page anchors (`#about` nav) — nav
  buttons that currently `scrollToSection` keep working; hash writes use a
  distinct route prefix (`#/`) so pure-anchor scrolls don't trigger view sync.

## What's left to the builder

- Cluster file layout inside `components/` (one file per component vs per
  cluster) — builder's call by size.
- Test placement: parity tests in `src/<hook>.test.js` (existing pattern).
- Whether M8.4 ships in this milestone or defers to a follow-up — owner may
  cut after M8.3.

## SDD

Design doc at `docs/superpowers/specs/2026-11-30-m8-frontend-decompose-design.md`
(approval pending); plan at `docs/superpowers/plans/` after approval; ledger
entry per PR.
