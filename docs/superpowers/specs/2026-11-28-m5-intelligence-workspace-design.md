# M5 Intelligence Workspace — Design

**Date:** 2026-11-28
**Status:** APPROVED — owner rulings incorporated 2026-11-28
**Base:** origin/main @ `7a50612` (post-M4 merge)
**Repo:** dapvdd/SPECTRA

## 1. Intent & why

M4 shipped the v2 recommendation API (`GET/POST /hardware/recommend/v2`,
M4-REC-v2.0) and the bounded optimizer (`POST /build/optimize`, M4-OPT-v1.0)
with zero UI consumers — disclosed as residual risk R11. The API layer,
formatters, and contract tests exist; the user currently cannot see or act on
them. M5 mounts them as a single workspace page: ranked candidates on the
left, constraint + optimizer panel on the right, in the app's Neural Spectrum
design language.

**Why now:** the owner is the primary user, wants an aesthetic, animated,
low-text surface, and the entire backend leg is already built and tested.
This is the cheapest high-value milestone in the roadmap.

## 2. Goals

1. One workspace page exposing `/hardware/recommend/v2` and `/build/optimize`.
2. Density level **B2** (chosen): minimal cards; confidence badge + 4-scenario
   micro-strip on the **top candidate only**; everything else on
   click-to-expand (rank explanation, trade-offs, full per-scenario scores,
   constraint echo, excluded ledger behind one expandable strip).
3. Optimizer panel reads the active build; each swap suggestion has an
   **Apply** button that directly replaces the build slot (no confirm modal).
4. Thin motion per `docs/design/SPECTRA_V3_MOTION_SPEC.md`: entrance stagger
   (40ms step, cap 6), score bars `scaleX` 420ms ease-out on first settle,
   press = 1px drop + opacity 0.7 (120ms), scroll-reveal once for
   below-fold content. `transform`/`opacity` only; fully disabled under
   `prefers-reduced-motion`.
5. Honest-unknown everywhere: budget chip disabled with "no price data";
   `value —` renders as em-dash, never 0 stars (extends M4's
   `formatScenarioEntry` semantics).

## 3. Non-goals

- No backend changes of any kind (engines, schemas, routes untouched).
- No router (view is a conditional-section swap + nav entry, matching the
  app's existing pattern and the V3 blueprint constraint).
- No HardwareFitModal changes (stays v1).
- No new data, no price features, no fabrication of any value.
- No redesign of shared CSS infrastructure (additive block only, M4 style).

## 4. Anti-goals (failure even if it works)

- A text-dense dashboard (the B3 outcome the owner rejected).
- Animations on dense data regions or looping bars/spinners over data.
- Optimizer applying a swap that silently changes compatibility state without
  the panel reflecting the new build (apply must re-render intelligence).
- Any UI affordance implying budget filtering works (it does not — no prices).

## 5. Constraints

- Global mission rules: no fabricated benchmarks/prices/FPS/specs; UNKNOWN
  first-class; evidence gates never bypassed; no production DB writes; no
  merge without owner approval; no force-push; additive frontend only.
- Motion compliance: `transform`/`opacity` only; token-pure colors
  (`var(--spectra-*)` via the App.css alias block); 4.5:1 text contrast.
- `extra="forbid"` request contracts: requests must carry top-level slot ids
  (`buildIntelligenceRequestBody` pattern from M4's `50516eb`).
- CI-parity suites must stay green; new modules get `node --test` coverage;
  browser acceptance script extended (M4 pattern, throwaway snapshot copy).

## 6. Approaches considered

| Approach | Verdict |
|---|---|
| **A — Upgrade HardwareFitModal in place** | Rejected: cramming v2 + optimizer into the fit modal makes it dense (anti-goal), and the modal is opened per-hardware, not per-workspace. |
| **B — Standalone one-page workspace (chosen)** | Everything on one page, room for optimizer + motion, modal untouched. Matches "aesthetik, minim tulisan, layout terjaga". |
| **C — Two-layer (modal v1 + workspace behind a button)** | Rejected: two-step journey for a single-user tool; the extra click serves nobody. |
| Router-based page | Rejected: the app deliberately has no router; V3 roadmap scopes router as a future proposal, not a decision. |
| DOM-heavy component framework (e.g. framer-motion) | Rejected: new dependency for what CSS keyframes + one IntersectionObserver can do. |

**Chosen: B**, density **B2**, renderer = section swap, apply = direct slot
replacement. Decided in conversation with the owner 2026-11-28.

## 7. Architecture (the decided how)

### 7.1 Surface & navigation

- **State-driven view swap (owner ruling):** a new `intelligenceView`
  boolean (alongside the existing `detailView` pattern, App.jsx:2815) gates
  the `IntelligenceWorkspace` section; the nav "Intelligence" entry sets
  state (button semantics, not anchor scroll). Entering the workspace from
  another view hides the catalog sections while mounted; leaving restores.
- Deep detail stays in existing views; the workspace links out via existing
  detail-navigation helpers where cheap (non-goal to perfect cross-linking).

### 7.2 New frontend modules (all additive)

| Module | Role |
|---|---|
| `frontend/src/hooks/useRecommendationV2.js` | Fetches `GET /hardware/recommend/v2` for {type, profileKey, resolution}; stable loader state; abort/cancel on change (mirrors `useRecommendation.js` pattern). |
| `frontend/src/hooks/useBuildOptimizer.js` | POSTs `/build/optimize` with `{ components: buildIntelligenceRequestBody(components), profile_key, power_limit_w? }` (schema nests the slot-id map under `components`, `intelligence.py:209-218`); exposes swaps, loading, error. |
| `frontend/src/recommendationV2.js` (extend) | `formatOptimizationResponse(payload)` → swap rows {slot, from→to, improvement, scenario, evidence basis, rationale, trade-offs}; `formatConstraintEcho(echo)` → compact classification chips. |
| `frontend/src/components/IntelligenceWorkspace.jsx` | Page composition: profile/type/constraint chip row, candidate list, right rail (optimizer + expandable constraint/ledger strip). |
| `frontend/src/components/OptimizerPanel.jsx` | Swap cards + Apply buttons; empty state when build slots empty or zero swaps (honest: "no swap found within bounds", "empty build"). |
| `frontend/src/App.css` (additive block) | `.intelligence-workspace` grid, candidate cards, optimizer cards, motion keyframes — token-pure, reduced-motion guards. |

### 7.3 Data flow

1. Owner picks profile chip + type chip → `useRecommendationV2` fires
   `GET /hardware/recommend/v2?type=…&profile_key=…` (limit 10).
2. Candidate cards render from `formatRecommendationV2Candidate` (existing);
   top candidate gets confidence badge + micro-strip from
   `formatScenarioSet`-shaped entries; expand reveals `rank_explanation`,
   `trade_offs`, full scenarios.
3. **Bar value = `effective_score` from the backend (owner ruling):**
   add an optional `effective_score: float | None` field to
   `RecommendationCandidateV2` (schemas/intelligence.py) and include it in
   `to_candidate` (recommendation_service.py — same value the ranking sort
   uses, single source of truth). Frontend bar width = `effective_score/5`;
   `None` → indeterminate bar style (never zero). One additive backend field
   + schema test; no engine logic changes.
4. `constraints_echo` + `excluded` render inside one collapsible strip
   (default collapsed, count badge when non-empty).
5. Optimizer panel: on workspace open with a non-empty build,
   `useBuildOptimizer` POSTs
   `{ components: {cpu, gpu, ...ids}, profile_key, power_limit_w? }`.
   Each `SwapSuggestion` → card with before→after bars, Apply.
6. **Apply = full parity via `addToBuild` (owner ruling):** the workspace
   receives `onApplySwap` from App.jsx which mirrors the existing
   `addToBuild` flow (`App.jsx:3443-3469`): chat-token reset for CPU/GPU
   (`getBuildChatSlotKey`/`getNextBuildChatToken`), `setBuildConfig` update,
   and `loadBuildSlotDetail(type, id)`. The suggested hardware object is
   fetched via `requestHardwareDetail(candidate_id)` (detail endpoint,
   `detailRequest.js`); the detail payload carries `type` (uppercase
   "CPU"/"GPU") satisfying `setBuildComponent`'s guard. If the id already
   exists in a loaded catalog slice, the state map may skip the fetch.
7. After an apply, optimizer refetches (build changed → new payload).

### 7.4 Motion contract (from SPECTRA_V3_MOTION_SPEC.md)

| Intent | Spec |
|---|---|
| Candidate list entrance | stagger 40ms, cap 6, `opacity 0→1 + translateY(6px)→0`, ease-out, first mount only |
| Score bars | `scaleX(0→1)`, origin left, 420ms ease-out, once per mount |
| Chip/hover | color/opacity only, 120–160ms; press = opacity .7 + inset hairline |
| Apply button | press = opacity .7 + inset hairline (120ms, spec §4); success settle (160ms state flip) |
| Expand (candidate detail, constraint strip) | **Accepted layout exception (owner ruling):** height/grid-rows animation allowed for expand/collapse only, 200ms ease + opacity fade; documented as the single deviation from transform/opacity in the motion contract note below |
| Scroll-reveal | once per session per element, IntersectionObserver, below-fold blocks only |
| Reduced motion | every rule above under `@media (prefers-reduced-motion: no-preference)`; static fallback = fully visible, no bars animation |

### 7.5 Density rules (B2)

- Candidate row surface: rank, name, stars, weighted bar (from
  `effective_score`). Nothing else.
- Top candidate only: confidence badge (`high`/`medium` tint) + 4-cell
  micro-strip (gaming/work/daily/value; `value —` for UNKNOWN).
- Expanded card (click): full per-scenario entries, rank explanation lines,
  trade-offs. Collapsed again on second click.
- Right rail: optimizer swap cards (slot, from→to, +improvement, scenario
  tag, Apply) + one collapsed "constraints & exclusions" strip.
- Empty/edge states (each one line, honest): no evidence → "no candidates
  passed the evidence gate"; empty build → "add CPU/GPU to optimize";
  zero swaps → "already balanced within bounds"; budget chip disabled
  tooltip "no price data".

**Motion contract note:** the expand/collapse height animation is the single
documented deviation from the transform/opacity-only rule
(`SPECTRA_V3_MOTION_SPEC.md` §0/§10), accepted by the owner 2026-11-28; it
must still be disabled under `prefers-reduced-motion`. The Apply press uses
opacity + inset hairline per spec §4 (no translateY — the earlier draft's
"1px drop" is dropped as spec-inconsistent).

## 8. What's left to the builder

- Exact class names, easing token names, and stagger cap tuning.
- IntersectionObserver threshold (0.15–0.25 suggested).
- Whether Apply skips the detail fetch when the id already exists in a
  loaded catalog slice (both paths valid; document the choice in the plan).
- Test file organization (extend `recommendationV2.js` tests + new
  component-level pure tests; acceptance script extension scope).

## 9. Builder-check record

Fresh builder review (subagent, 2026-11-28) returned NEEDS-CLARIFICATION
with four owner questions; all four asked and answered:

1. **Apply route** → full parity via `addToBuild` (§7.3.6).
2. **Expand animation** → accepted layout exception, documented (§7.4/§7.5).
3. **Bar value** → backend emits `effective_score` (§7.3.3).
4. **Nav mechanism** → state-driven swap (§7.1).

Code-verified corrections folded in: `formatRecommendationV2Candidate`
already carries everything else B2 needs; `buildIntelligenceRequestBody`
shape matches `OptimizationRequest.components`; nav is anchor-scroll today
(so the state-driven swap is genuinely new mechanism, kept minimal); no
existing test greps pin the nav/detail markup (707 baseline low-risk).

## 10. Acceptance criteria

1. All new modules pass `node --test`; existing 707 frontend tests stay green.
2. Backend CI-parity suite green with the one additive `effective_score`
   field (schema + service test; no engine logic changes).
3. Build + lint clean (no new warnings).
4. Browser acceptance (Playwright, throwaway snapshot copy): workspace opens
   from nav (state-driven), candidates render with stars/bars, top-candidate
   strip shows `value —`, expand works, optimizer reflects active build,
   Apply swaps the slot with full addToBuild parity (chat token + slot
   detail refresh) and panel re-derives, reduced-motion path renders without
   animation, no console errors.
5. `prefers-reduced-motion` audit: zero animated properties outside
   transform/opacity except the documented expand exception (also disabled
   under reduced motion).
6. Residual risk R11 closed in a new `docs/m5/` readiness doc; mission
   constraint compliance recorded.
