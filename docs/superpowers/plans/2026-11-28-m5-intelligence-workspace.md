# M5 Intelligence Workspace Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mount the M4 v2 recommendation API + bounded optimizer as a single-page Intelligence workspace (state-driven view swap, density B2, thin motion), closing residual risk R11.

**Architecture:** One additive frontend surface (`IntelligenceWorkspace.jsx` + `OptimizerPanel.jsx` + two hooks) consuming existing endpoints; one additive backend field (`effective_score`) so candidate bars share the ranking's single source of truth; all CSS additive and token-pure. Apply-swap routes through the existing `addToBuild` for full chat/detail parity.

**Tech Stack:** React (existing JSX components, no router), `node --test` for pure modules, Playwright for browser acceptance, FastAPI/Pydantic backend (one schema field + service passthrough only).

**Spec:** `docs/superpowers/specs/2026-11-28-m5-intelligence-workspace-design.md` (read together with this plan; the spec argues intent, this plan pins names/values).

## Global Constraints

- No fabricated benchmarks/prices/FPS/specs; UNKNOWN first-class (`score=null, confidence="unknown"` renders `—`, never 0).
- Motion: `transform`/`opacity` only, EXCEPT the documented expand exception (height/grid-rows, 200ms ease, owner-approved 2026-11-28). Every animation guarded by `@media (prefers-reduced-motion: no-preference)`.
- Colors exclusively via existing tokens (`--spectra-*` / App.css alias block); no hard-coded hues.
- Wire contracts: `extra="forbid"` — optimizer body must nest slot ids under `components` (`buildIntelligenceRequestBody` output passed as the `components` value).
- Backend diff limited to: `effective_score` field in `RecommendationCandidateV2` + `to_candidate` passthrough + tests. No engine logic changes. v1 endpoints untouched.
- Frontend additive only: new modules + one state flag + one nav button + one CSS block. HardwareFitModal, comparison, catalog views untouched.
- No production DB writes; no merge without owner approval; no force-push; draft PR only.
- Repo convention: commit prefix `feat(m5): Task N - ...` / `fix(m5)` / `docs(m5)` / `test(m5)`.

## Review Focus

The five failure modes most likely to bite a real user, each pinned by a test in its owning task:

1. **Apply with stale/absent detail** — user clicks Apply on a suggested id not in any loaded catalog slice; expected: workspace fetches detail by id, then swaps slot with full parity (chat token reset + slot detail load). Pinned: Task 5 step 1 test `test_applySwap_fetchesDetailWhenMissing`.
2. **VALUE unknown rendered as zero** — a candidate whose value scenario is `score:null` must render `—` in the micro-strip and never contribute a 0-star cell. Pinned: Task 4 test `test_formatCandidateStrip_valueUnknown`.
3. **Optimizer request shape drift** — extra/missing slot fields must not be sent (422 otherwise); components object with full hardware records must map to ids. Pinned: Task 5 test `test_buildOptimizeRequestBody_nestedUnderComponents` (pin lives with the consumer of the request body).
4. **Reduced-motion regression** — animations must vanish under `prefers-reduced-motion: reduce`; accepted only as static final states. Pinned: Task 7 acceptance step (Playwright `reduceMotion: "reduce"` run asserts computed `animation: none`-equivalent behavior + no console errors).
5. **Empty-build optimizer call** — opening workspace with an empty build must not POST `/build/optimize` (would 404/422); expected: honest "add CPU/GPU to optimize" empty state. Pinned: Task 5 test `test_optimizerPanel_emptyBuildNoRequest`.

---

### Task 1: Backend `effective_score` field

**Files:**
- Modify: `backend/app/schemas/intelligence.py` (`RecommendationCandidateV2`)
- Modify: `backend/app/services/recommendation_service.py` (`to_candidate`, ~line 443)
- Test: `backend/app/test_recommendation_intelligent.py`

**Interfaces:**
- Consumes: existing `item["effective_score"]` computed in `_score_candidates` (line 301) — already in the sort key, just not emitted.
- Produces: candidate payload key `effective_score: float | None` consumed by frontend Task 4 formatter; schema validation in `RecommendationCandidateV2`.

- [ ] **Step 1: Write the failing test** in `backend/app/test_recommendation_intelligent.py`

```python
def test_candidate_payload_includes_effective_score(env):
    _seed_anchored_population(env.session_factory())
    out = recommend_intelligent(
        env.session_factory,
        RecommendationConstraints(hardware_type="CPU", limit=3),
        anchors=_anchors_from_env(env),
    )
    top = out["candidates"][0]
    assert "effective_score" in top
    assert isinstance(top["effective_score"], float)
    assert 0.0 < top["effective_score"] <= 5.0
    # consistent with the rank order: sorted descending by effective_score
    effs = [c["effective_score"] for c in out["candidates"]]
    assert effs == sorted(effs, reverse=True)
```

- [ ] **Step 2: Run test to verify it fails**

Run: `.\backend\.venv\Scripts\python -m pytest backend/app/test_recommendation_intelligent.py::test_candidate_payload_includes_effective_score -q`
Expected: FAIL — `AssertionError: 'effective_score' in top` (key absent).

- [ ] **Step 3: Implement**

`recommendation_service.py` `to_candidate`: add `"effective_score": item["effective_score"],` after `"confidence"`. `schemas/intelligence.py` `RecommendationCandidateV2`: add `effective_score: float | None = None` (after `confidence`). Nothing else changes.

- [ ] **Step 4: Run test to verify it passes**

Run: `.\backend\.venv\Scripts\python -m pytest backend/app/test_recommendation_intelligent.py -q`
Expected: PASS (15/15).

- [ ] **Step 5: Full backend CI-parity suite**

Run: `.\backend\.venv\Scripts\python -m pytest backend -q --ignore=backend/app/test_benchmark_matching.py --ignore=backend/app/importers/test_benchmark_cpu_import.py --deselect=backend/app/test_deployment_config.py::PersistentStorageCycleTests::test_database_persistence_across_restart_cycle --deselect=backend/app/test_deployment_config.py::PersistentStorageCycleTests::test_entrypoint_initialization_prevents_empty_volume_masking`
Expected: 1664 passed (baseline 1663 + 1 new), 2 skipped, 2 deselected.

- [ ] **Step 6: Commit**

```bash
git add backend/app/schemas/intelligence.py backend/app/services/recommendation_service.py backend/app/test_recommendation_intelligent.py
git commit -m "feat(m5): Task 1 - expose effective_score on v2 candidates (single source for UI bars)"
```

### Task 2: Frontend formatters — candidates with bar value + optimizer rows

**Files:**
- Modify: `frontend/src/recommendationV2.js` (extend `formatRecommendationV2Candidate`; add `formatOptimizationResponse`, `formatConstraintEcho`, `buildOptimizeRequestBody`)
- Test: `frontend/src/intelligenceDisplay.test.js` (extend; file exists with M4 contract tests)

**Interfaces:**
- Consumes: backend `effective_score` (Task 1); `SwapSuggestion` schema shape (`target_slot`, `remove_hardware_id`, `remove_hardware_name`, `candidate_hint.{hardware_id,hardware_name}`, `before_score`, `after_score`, `improvement`, `scenario`, `evidence_basis`, `rationale`, `trade_offs`); `ConstraintEcho` (`value`, `classification`, `notes[]`); existing `buildIntelligenceRequestBody(components)`.
- Produces (used by Tasks 4-6):
  - `formatRecommendationV2Candidate(candidate)` → adds `effectiveScore: number | null` (passthrough of `effective_score`, null-safe).
  - `buildOptimizeRequestBody({ components, profileKey, powerLimitW })` → `{ components: buildIntelligenceRequestBody(components), profile_key: profileKey ?? null, power_limit_w: powerLimitW ?? null }` with null fields dropped.
  - `formatOptimizationResponse(payload)` → `{ optimizerVersion, swaps: [{ slot, removeId, removeName, suggestId, suggestName, before, after, improvement, scenario, evidenceBasis, rationale, tradeOffs }], constraintsEcho: formatted, profile }`.
  - `formatConstraintEcho(echo)` → array of `{ name, value, classification, notes }`.

- [ ] **Step 1: Write the failing tests** in `frontend/src/intelligenceDisplay.test.js`

Test names and assertions (exact):
- `test_formatCandidate_effectiveScorePassthrough`: formatted candidate of payload `{"effective_score": 4.1234, ...}` has `effectiveScore === 4.1234`; payload without the key → `effectiveScore === null`.
- `test_formatOptimizationResponse_rows`: payload with one swap (before 3.2, after 4.1, improvement 0.9, target_slot "gpu", candidate_hint {hardware_id: 112, hardware_name: "RTX"}) formats `{ slot: "gpu", removeId, removeName, suggestId: 112, suggestName: "RTX", before: 3.2, after: 4.1, improvement: 0.9, scenario, evidenceBasis, rationale, tradeOffs: [] }`.
- `test_formatConstraintEcho_entries`: echo `{budget: {value: null, classification: "unknown", notes: ["no price data"]}}` → `[{ name: "budget", value: null, classification: "unknown", notes: ["no price data"] }]`.

(The request-body pin lives in Task 5 where the optimizer consumes it:
`test_buildOptimizeRequestBody_nestedUnderComponents`.)

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/intelligenceDisplay.test.js` (from `frontend/`)
Expected: FAIL — `buildOptimizeRequestBody is not a function` etc.

- [ ] **Step 3: Implement** the three additions in `recommendationV2.js`

`buildOptimizeRequestBody` reuses `buildIntelligenceRequestBody` for the nested map (M4's null-drop + object→`.id` logic); wrap + drop nulls. `formatOptimizationResponse`/`formatConstraintEcho` are flat field mappings with `?? null` guards — no logic beyond shape.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/intelligenceDisplay.test.js`
Expected: PASS (17/17 — 14 baseline M4 + 3 new).

- [ ] **Step 5: Commit**

```bash
git add frontend/src/recommendationV2.js frontend/src/intelligenceDisplay.test.js
git commit -m "feat(m5): Task 2 - optimizer request/response + constraint echo formatters, effectiveScore passthrough"
```

### Task 3: `useRecommendationV2` hook

**Files:**
- Create: `frontend/src/hooks/useRecommendationV2.js`
- Test: `frontend/src/useRecommendationV2.test.js`

**Interfaces:**
- Consumes: `getRecommendationV2Endpoint` (existing, `recommendationV2.js:38`), `apiUrl` (`api.js`), pattern of `useRecommendation.js` (loading/error/data triad).
- Produces: `useRecommendationV2({ hardwareType, profileKey, limit })` → `{ data, loading, error }`; `data` = raw payload (candidates/alternatives/excluded/constraints_echo/profile/ranking_version/deterministic). GET-only (all params are query params; POST adds nothing for the workspace).

- [ ] **Step 1: Write the failing test** in `frontend/src/useRecommendationV2.test.js`

The repo's hook tests are pure-function style (no React render harness);
`getRecommendationV2Endpoint` already exists — the new tests pin the
workspace contract on it, and the hook itself is a thin mirror of
`useRecommendation.js` (verified by reading, covered by acceptance).

Test names and assertions:
- `test_getRecommendationV2Endpoint_workspaceParams`: `getRecommendationV2Endpoint({ hardwareType: "CPU", profileKey: "software_development", limit: 10 })` === `"/hardware/recommend/v2?type=CPU&profile_key=software_development&limit=10"`.
- `test_endpointOmitsNullParams`: `profileKey: null` → no `profile_key` in the query string.

- [ ] **Step 2: Run tests to verify current behavior**

Run: `npm test -- src/useRecommendationV2.test.js`
Expected: these are contract pins on existing behavior — if both PASS immediately, record that (RED not required for a pin; the hook is new code verified by acceptance). If FAIL, fix the endpoint builder.

- [ ] **Step 3: Implement** `useRecommendationV2.js`

Mirror `useRecommendation.js` exactly: state triad, cancellation flag in `useEffect`, `fetch(apiUrl(endpoint))`, error surface as `Error` with status. Skip fetch when `hardwareType` falsy.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/useRecommendationV2.test.js`
Expected: PASS (2/2).

- [ ] **Step 5: Full frontend suite + build**

Run (from `frontend/`): `npm test` then `npm run build`
Expected: all pass (≥709: baseline 707 + 2 pins), build OK.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/hooks/useRecommendationV2.js frontend/src/useRecommendationV2.test.js
git commit -m "feat(m5): Task 3 - useRecommendationV2 hook (GET v2 endpoint, cancel-safe)"
```

### Task 4: `IntelligenceWorkspace` candidates column (formatter + pure render logic)

**Files:**
- Create: `frontend/src/components/IntelligenceWorkspace.jsx` (start: chip row + candidate list only)
- Test: `frontend/src/intelligenceWorkspace.test.js`

**Interfaces:**
- Consumes: `useRecommendationV2` (Task 3), `formatRecommendationV2Candidate` with `effectiveScore` (Task 2), `SCENARIO_ORDER`, `SCENARIO_LABELS`, `formatProfileLabel` (existing `intelligenceDisplay.js`), `PROFILE_KEYS` order (`esports_gaming, aaa_gaming, general_productivity, software_development, video_editing, rendering_3d, virtualization_homelab, ai_ml_experimentation`).
- Produces: `IntelligenceWorkspace({ onApplySwap, buildComponents })` skeleton rendering candidates; exported pure helpers for tests:
  - `candidateBarWidth(effectiveScore)` → percentage number (score/5*100, clamp 0-100) or `null` when score null.
  - `topCandidateStrip(formattedCandidate)` → array of 4 cells `{ key, label, scoreText }` where unknown scenario → `scoreText: "—"`.

- [ ] **Step 1: Write the failing tests** in `frontend/src/intelligenceWorkspace.test.js`

Test names and assertions:
- `test_candidateBarWidth_scales`: `candidateBarWidth(4.1234)` ≈ `82.47` (±0.01); `candidateBarWidth(0)` === `0`; `candidateBarWidth(null)` === `null`; `candidateBarWidth(7)` === `100` (clamp).
- `test_formatCandidateStrip_valueUnknown`: candidate whose `scenario_scores.value` is `{score: null, confidence: "unknown"}` → strip cell for value has `scoreText: "—"`; measured cells show `"5"` / `"4.98"` style text (score formatted via existing `formatInsightValue`-like trimming; assert `scoreText` equals `String(score)` trimmed of trailing `.0`).
- `test_strip_hasExactlyFourCells_inOrder`: keys === `["gaming", "workstation", "daily", "value"]` (SCENARIO_ORDER).

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/intelligenceWorkspace.test.js`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement** the pure helpers + component skeleton

`IntelligenceWorkspace.jsx` renders: header row (profile chips from PROFILE_KEYS with `formatProfileLabel`, type chips CPU/GPU, disabled budget chip with `title="no price data"`, resolution chips 1080p/1440p/4k), then candidate cards. Card = rank, name, stars, bar (width from `candidateBarWidth`, `aria-hidden` bar with visible stars as the accessible value). Top candidate only: confidence badge + `topCandidateStrip`. Expand-on-click renders `rank_explanation` + `trade_offs` (state: `expandedId`). All text minimal; no constraint echo here (right rail, Task 5).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/intelligenceWorkspace.test.js`
Expected: PASS (3/3).

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/IntelligenceWorkspace.jsx frontend/src/intelligenceWorkspace.test.js
git commit -m "feat(m5): Task 4 - workspace candidates column (B2 density, strip value-unknown as em-dash)"
```

### Task 5: Optimizer panel + Apply parity

**Files:**
- Create: `frontend/src/hooks/useBuildOptimizer.js`
- Create: `frontend/src/components/OptimizerPanel.jsx`
- Test: `frontend/src/optimizerPanel.test.js`
- Modify: `frontend/src/components/IntelligenceWorkspace.jsx` (mount right rail)

**Interfaces:**
- Consumes: `buildOptimizeRequestBody`, `formatOptimizationResponse` (Task 2), `BUILD_OPTIMIZE_ENDPOINT` (existing), `requestHardwareDetail` (`detailRequest.js`), slot mapping (`cpu`→`"CPU"`; inline 2-entry map in the panel — `buildConfig.js:84` logic is type→slot, not slot→type, so no existing helper fits).
- Produces:
  - `useBuildOptimizer(components, { profileKey, powerLimitW })` → `{ swaps, loading, error, refresh }`; skips fetch when `components` has neither cpu nor gpu id (exposes `skipped: true`).
  - `OptimizerPanel({ components, profileKey, onApplySwap })`; `onApplySwap(slotType, hardwareId)` is App-provided (Task 6).
  - Pure helper `resolveSwapTarget(swap, catalogIndex)` → `{ id, needsFetch }` for Apply flow test.

- [ ] **Step 1: Write the failing tests** in `frontend/src/optimizerPanel.test.js`

Test names and assertions:
- `test_buildOptimizeRequestBody_nestedUnderComponents`: `buildOptimizeRequestBody({ components: {cpu: {id: 5}}, profileKey: "esports_gaming", powerLimitW: 500 })` deep-equals `{ components: { cpu: 5 }, profile_key: "esports_gaming", power_limit_w: 500 }` (pins the `extra="forbid"` nesting).
- `test_optimizerPanel_emptyBuildNoRequest`: with `components = {}`, panel renders `add CPU/GPU to optimize` and the fetch stub records zero calls.
- `test_optimizerPanel_rendersSwapRows`: formatted payload with one swap renders `from→to` names + `+0.9` improvement + Apply button.
- `test_applySwap_fetchesDetailWhenMissing`: `resolveSwapTarget({ suggestId: 112 }, { 112: {...} })` → `{ id: 112, needsFetch: false }`; with empty index → `{ id: 112, needsFetch: true }`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/optimizerPanel.test.js`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement** hook + panel

Hook mirrors `useBuildIntelligence.js` (serialize components, POST, guard status). Panel renders swap cards; Apply button calls `onApplySwap(target_slot, candidate_hint.hardware_id)`; App-side handler (Task 6) owns the fetch-or-lookup + `addToBuild` parity. Empty/zero-swap states one line each.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/optimizerPanel.test.js`
Expected: PASS (4/4). Then full suite: `npm test` — all pass (≥719).

- [ ] **Step 5: Commit**

```bash
git add frontend/src/hooks/useBuildOptimizer.js frontend/src/components/OptimizerPanel.jsx frontend/src/components/IntelligenceWorkspace.jsx frontend/src/optimizerPanel.test.js
git commit -m "feat(m5): Task 5 - optimizer panel with honest empty states, apply routes through App handler"
```

### Task 6: App integration — state-driven view, nav, Apply handler

**Files:**
- Modify: `frontend/src/App.jsx` (one state flag, one nav button, conditional section, `onApplySwap` handler)
- Modify: `frontend/src/App.css` (single additive block at end)

**Interfaces:**
- Consumes: everything above; existing `detailView` flag (App.jsx:2815) as the pattern; `addToBuild` (App.jsx:3443); `requestHardwareDetail`; `getBuildChatSlotKey`/`getNextBuildChatToken`/`resetBuildChat` (existing imports).
- Produces: workspace reachable from nav; `handleApplySwap(slotKey, hardwareId)` — looks up the hardware object in already-loaded state (catalog slice, build detail states), else `await requestHardwareDetail(hardwareId)`; maps slot (`cpu`→`"CPU"`); calls `addToBuild(hardware)` (full parity: chat token reset + `setBuildConfig` + `loadBuildSlotDetail`).

- [ ] **Step 1: Add the state flag + nav button**

`const [intelligenceView, setIntelligenceView] = useState(false);` — nav gets a `<button type="button" className="nav-link nav-link-button">Intelligence</button>` (anchor-styled; existing nav anchors untouched). Clicking sets `intelligenceView(true)`; returning via existing navigation paths sets `false`.

- [ ] **Step 2: Add the conditional section + handler**

Render `<IntelligenceWorkspace onApplySwap={handleApplySwap} buildComponents={buildComponents} />` gated on `intelligenceView` (hide catalog sections via the existing `detailView`-style conditional class pattern — reuse the same `detail-hidden` class so CSS stays additive). `handleApplySwap`: id in state map → `addToBuild(obj)`; else `requestHardwareDetail(id).then(addToBuild)`. Detail payload type is uppercase ("CPU"/"GPU") satisfying `setBuildComponent` guard.

- [ ] **Step 3: Additive CSS block**

Append one block to `App.css`: `.intelligence-workspace` grid (2 columns ≥1024px, 1 column below), candidate cards, optimizer cards, chips, bars, expand exception (`.intelligence-expand` height transition 200ms ease + opacity), keyframes `m5-stagger` (40ms step via `animation-delay: calc(var(--m5-i) * 40ms)`, cap 6), `m5-bar-grow` (scaleX 420ms ease-out, origin left, once), press states (opacity .7 + inset hairline 120ms). Everything inside `@media (prefers-reduced-motion: no-preference)`; token-pure colors.

- [ ] **Step 4: Run frontend suite + build + lint**

Run (from `frontend/`): `npm test`, `npm run build`, `npm run lint`
Expected: ≥719 pass, build OK, no new lint warnings.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/App.jsx frontend/src/App.css
git commit -m "feat(m5): Task 6 - intelligence view swap, nav entry, apply-swap handler with addToBuild parity"
```

### Task 7: Browser acceptance + docs

**Files:**
- Create: `backend/app/scripts/m5_browser_acceptance.py` (copy M4 pattern, do NOT modify the M4 script)
- Create: `docs/m5/M5_RELEASE_READINESS.md` (+ `M5_UX_WORKSPACE.md` short doc)
- Test: acceptance script run (not CI)

**Interfaces:**
- Consumes: M4 acceptance harness pattern (uvicorn + vite + throwaway snapshot copy via `SPECTRA_DATABASE_URL`), Task 6 surface.
- Produces: acceptance evidence + readiness docs; R11 closed.

- [ ] **Step 1: Write the acceptance script** (Playwright, headless chromium)

Checks (each a named PASS/FAIL): workspace opens from nav (Intelligence button → section visible), profile chips render, candidates render with stars+bars, top-candidate strip shows `value —`, expand toggles detail, optimizer panel shows empty-build honest state OR swap rows with active build, Apply swaps slot in build column (seed a build first), chat/detail parity (build column reflects change), reduced-motion run (`contextOptions: { reducedMotion: "reduce" }`) renders without animations + no console errors, no unexpected console errors overall.

- [ ] **Step 2: Run against throwaway snapshot copy**

Copy `data/dev/m4_snapshot.db` to `C:/Users/user/AppData/Local/Temp/opencode/m5_acceptance.db`; start uvicorn with `SPECTRA_DATABASE_URL=sqlite:///C:/Users/user/AppData/Local/Temp/opencode/m5_acceptance.db` + vite dev; run script; expect 10/10 PASS; servers stopped after.

- [ ] **Step 3: Write the two docs**

`M5_RELEASE_READINESS.md` (scope table, test evidence incl. backend full suite + frontend counts + acceptance results, constraint compliance, rollback = revert branch, verdict) and `M5_UX_WORKSPACE.md` (surface map, density decisions, motion contract incl. the documented expand exception, empty states).

- [ ] **Step 4: Commit + push + draft PR**

```bash
git add backend/app/scripts/m5_browser_acceptance.py docs/m5/
git commit -m "docs(m5): Task 7 - acceptance evidence + readiness/UX docs"
git push origin feat/m5-intelligence
gh pr create --draft --repo dapvdd/SPECTRA --base main --head feat/m5-intelligence --title "feat(m5): intelligence workspace — v2 recommendations + optimizer UI" --body-file <pr body file>
```

- [ ] **Step 5: Final whole-branch review, then report**

Fresh reviewer on the full diff (subagent if viable; else documented self-review per executing-plans skill precedent). Critical/Important → one fix pass; Minor → ledger. Report verdict + evidence to owner. **Never merge.**
