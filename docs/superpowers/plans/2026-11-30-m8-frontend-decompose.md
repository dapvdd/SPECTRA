# SPECTRA M8 - Frontend Decompose + Router Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Decompose `frontend/src/App.jsx` (5,270 lines) into components + custom hooks and add a hash router with deep links, behavior-identical at every step.

**Architecture:** Three extraction waves, each its own PR: (M8.1) move the 47 top-level component defs to `src/components/`; (M8.2) lift state clusters into `src/hooks/`; (M8.3) add `useHashRoute` owning `detailView`/`intelligenceView` + deep links. Motion (roadmap item 4) is a separate gated follow-up, not in this plan.

**Tech Stack:** React 19.2, Vite 8, plain JS, `node --test` (720 tests), oxlint, Playwright (acceptance). No new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-30-m8-frontend-decompose-design.md` (owner-approved 2026-11-30)

## Global Constraints

- No behavior change in M8.1/M8.2: same DOM, same class names, same event flow. 720 tests stay green without edits; only M8.3 may add URL-related tests.
- No new npm dependencies (hash router is hand-rolled, ~30 lines).
- No new lint warning classes (baseline: 9 warnings, all `set-state-in-effect`: App.jsx:3016, App.jsx:3763, plus 7 pre-existing in hooks/test).
- Bundle size <= +10% vs baseline 398.92 KB JS (gzip 111.32 KB).
- App.jsx < 800 lines after M8.2; each extracted component file < 400 lines; each hook file < 300 lines.
- Branch `feat/m8-frontend-decompose` from origin/main; created only AFTER PR #12 (M6) merges (both touch App.jsx/App.css).
- Commit prefix `feat(m8)` / `fix(m8)` / `docs(m8)` / `chore(m8)`; draft PR; never merge without owner approval.
- Exact component prop contracts preserved (no signature changes).

## Review Focus

- **Hash collision:** nav anchors `#explore`/`#compare`/`#build`/`#about` currently scroll in-page. Router owns ONLY `#/route/...` forms; bare `#word` anchors must keep scrolling and never flip views. Test: `useHashRoute.test.js` "bare anchors do not change view".
- **Deep-link detail race:** `#/hardware/<id>` on cold load must run the SAME guarded path as `showHardwareDetail` (guard refs prevent double fetch; StrictMode double-mount must not double-fetch). Test: `useHashRoute.test.js` "deep link resolves once".
- **Unknown hardware id in URL:** `#/hardware/999999999` -> detail error state ("Hardware details unavailable" + Back), not a crash or blank page. Test: `useHashRoute.test.js` "unknown id shows error state".
- **Scroll restoration:** back/forward between `#/hardware/1` and `#/` must land at the catalog (previous scroll intent), not dead center. Test: `useHashRoute.test.js` "popstate restores scroll anchor" (jsdom-friendly: assert scrollToSection called with explore-top).
- **SSR guard:** `useHashRoute` must not touch `window` when `typeof window === "undefined"` (test runs in node). Test: " SSR-safe init returns catalog default".

## File Structure (end state)

```
frontend/src/
  App.jsx                        # < 800 lines: App() orchestration + imports
  routing/
    hashRoute.js                 # pure fns: parseHashRoute, hashForView (testable)
    useHashRoute.js              # hook: hashchange listener + navigate()
    useHashRoute.test.js         # node tests (jsdom-free via injected location)
  components/
    (existing files unchanged)
    chrome/ThemeControl.jsx      # ThemeControl + THEME_OPTION_COPY
    chrome/HeroStage.jsx
    chrome/SignalReadout.jsx
    comparison/PerformanceSection.jsx          # + PERFORMANCE_STATUS_LABELS, COMPARISON_SLOT_LETTERS
    comparison/ComparisonDecisionSupport.jsx   # + DECISION_COMPLETENESS_CLASS
    comparison/BenchmarkComparison.jsx
    comparison/ComparisonInsights.jsx          # + formatInsightValue
    comparison/AiAnalysis.jsx
    comparison/SuitabilityComparisonSection.jsx # + SuitabilitySide
    detail/detailShared.jsx                    # EvidenceGroup, SourceRecordItem, SourceDisclosure, DetailSpecGrid, SourceTransparencyFooter, DetailReadoutStrip, BenchmarkSourceFootnotes
    detail/CpuDetailView.jsx
    detail/GenericCategoryDetailView.jsx
    detail/GpuHardwareDetail.jsx               # + GpuDetailSection
    detail/ScenarioRatingsSection.jsx
    buildChat/BuildChatSection.jsx             # + BuildChatEvidence, BuildChatAnalysis, BuildChatTranscript, BUILD_CONVERSATION_ERROR_COPY, BuildConversationNotice
    build/BuildComponentCard.jsx
    build/BuildIntelligenceSection.jsx         # + BUILD_INTELLIGENCE_STATUS_CLASS, BuildIntelligenceSignalList
    build/BuildConfigurationSection.jsx
    build/BuildCompatibilitySection.jsx        # + COMPATIBILITY_STATUS_LABELS/_CLASS, EMPTY_BUILD_COMPATIBILITY
  hooks/
    (existing hooks unchanged)
    useCatalogState.js           # catalog fetch, filters, facets, card specs
    useDetailState.js            # detail nav, benchmarks, provenance, sources
    useComparisonState.js        # compare list, details, gpu payload, ai analysis
    useBuildState.js             # build config, slot details, compatibility
    useBuildChatState.js         # build chat conversation + persistence
    useHardwareChatState.js      # detail chat
  hooks/<name>.test.js           # parity tests per hook (existing pattern)
```

Shared utils (`formatBenchmarkScore`, `prefersReducedMotion`, `getScrollBehavior`, `scrollToSection`, `prefersColorSchemeDark`) move to `src/uiShared.js` and are imported by whoever needs them (they are used by both chrome and section components).

---
Shared utils (`formatBenchmarkScore`, `prefersReducedMotion`, `getScrollBehavior`, `scrollToSection`, `prefersColorSchemeDark`) move to `src/uiShared.js` and are imported by whoever needs them (they are used by both chrome and section components).

## Task Breakdown - three PRs (M8.1, M8.2, M8.3)

### Task 1 (PR M8.1, part 1): shared utils + chrome components

**Files:**
- Create: `frontend/src/uiShared.js`
- Create: `frontend/src/components/chrome/ThemeControl.jsx`, `HeroStage.jsx`, `SignalReadout.jsx`
- Modify: `frontend/src/App.jsx` (delete lines 219-491 defs; add imports)

**Interfaces:**
- Produces: `uiShared.js` exports `formatBenchmarkScore`, `prefersReducedMotion`, `getScrollBehavior`, `scrollToSection(id, block)`, `prefersColorSchemeDark`. Chrome components keep exact current props: `ThemeControl({preference, onSelect})`, `HeroStage()`, `SignalReadout({profile, loading, error})`.
- Consumes: existing `signalProfile.js`, `theme.js` imports move into the component files.

- [ ] **Step 1:** Create `uiShared.js` with the 5 utils copied verbatim from App.jsx L219-244.
- [ ] **Step 2:** Create the three chrome files; each imports what it needs (`theme.js`, `signalProfile.js`, `uiShared.js`); JSX copied verbatim.
- [ ] **Step 3:** Replace defs in App.jsx with imports. Run `npm test` (720 pass) + `npm run build`.
- [ ] **Step 4:** Commit `feat(m8): extract shared utils + chrome components (ThemeControl, HeroStage, SignalReadout)`.

### Task 2 (PR M8.1, part 2): comparison components

**Files:**
- Create: `frontend/src/components/comparison/` - `PerformanceSection.jsx`, `ComparisonDecisionSupport.jsx`, `BenchmarkComparison.jsx`, `ComparisonInsights.jsx`, `AiAnalysis.jsx`, `SuitabilityComparisonSection.jsx` (with `SuitabilitySide`)
- Modify: `frontend/src/App.jsx` (delete defs L492-1101, L1652-1818, L2728-2787; add imports)

**Interfaces:**
- Produces: components keep exact current props (see App.jsx render sites L5104, L5117, L5125, L5155, L5162, L5248). Constants `PERFORMANCE_STATUS_LABELS`, `COMPARISON_SLOT_LETTERS`, `DECISION_COMPLETENESS_CLASS`, `formatInsightValue` move with their consumers.
- Consumes: `performance.js`, `comparison.js`, `comparisonDecision.js`, `comparisonGpuInsights.js`, `uiShared.js`, `components/BenchmarkQualityBadge.jsx`, `components/Markdown.jsx`, `components/SuitabilityCard.jsx`.

- [ ] **Step 1:** Create the six comparison component files; JSX + helpers copied verbatim; imports localized.
- [ ] **Step 2:** Replace defs in App.jsx with imports. Run `npm test` + `npm run build`.
- [ ] **Step 3:** Commit `feat(m8): extract comparison components`.

### Task 3 (PR M8.1, part 3): detail components

**Files:**
- Create: `frontend/src/components/detail/` - `detailShared.jsx`, `CpuDetailView.jsx`, `GenericCategoryDetailView.jsx`, `GpuHardwareDetail.jsx` (with `GpuDetailSection`), `ScenarioRatingsSection.jsx`
- Modify: `frontend/src/App.jsx` (delete defs L1102-1651; add imports)

**Interfaces:**
- Produces: `detailShared.jsx` exports `EvidenceGroup`, `SourceRecordItem`, `SourceDisclosure`, `DetailSpecGrid`, `SourceTransparencyFooter`, `DetailReadoutStrip`, `BenchmarkSourceFootnotes` (used by all three detail views). `CpuDetailView` keeps its 13-prop contract (widest surface: `hardware, benchmarkState, compareList, buildAction, onBack, onCompare, onAddToBuild, onOpenFit, detailError, chatState, onAskQuestion, provenance, sourcesById`).
- Consumes: `detail.js`, `provenance.js`, `components/ScenarioRatings.jsx`, `components/Markdown.jsx`, `components/BenchmarkQualityBadge.jsx`, `uiShared.js`.

- [ ] **Step 1:** Create `detailShared.jsx` (7 shared components verbatim).
- [ ] **Step 2:** Create the four view components verbatim; `ScenarioRatingsSection` wraps existing `components/ScenarioRatings.jsx`.
- [ ] **Step 3:** Replace defs in App.jsx with imports. Run `npm test` + `npm run build`.
- [ ] **Step 4:** Commit `feat(m8): extract detail components`.

### Task 4 (PR M8.1, part 4): build components

**Files:**
- Create: `frontend/src/components/buildChat/BuildChatSection.jsx` (with `BuildChatEvidence`, `BuildChatAnalysis`, `BuildChatTranscript`, `BuildConversationNotice`, `BUILD_CONVERSATION_ERROR_COPY`)
- Create: `frontend/src/components/build/` - `BuildComponentCard.jsx`, `BuildIntelligenceSection.jsx` (with `BUILD_INTELLIGENCE_STATUS_CLASS`, `BuildIntelligenceSignalList`), `BuildConfigurationSection.jsx`, `BuildCompatibilitySection.jsx` (with `COMPATIBILITY_STATUS_LABELS`, `COMPATIBILITY_STATUS_CLASS`, `EMPTY_BUILD_COMPATIBILITY`)
- Modify: `frontend/src/App.jsx` (delete defs L1819-2787; add imports)

**Interfaces:**
- Produces: components keep exact current props (render sites L4901-4919 and inside `BuildConfigurationSection`). `BuildConfigurationSection` props (16): `buildConfig, buildDetailState, buildBenchmarkStates, buildUserContext, buildChatReady, buildChatState, buildChatContextSummary, compatibility, onSelectType, onClearSlot, onRetrySlot, onUseCaseChange, onResolutionChange, onAskBuildQuestion, onRetryBuildChat, onNewBuildChat, onRetryBuildConversation`.
- Consumes: `buildChat.js`, `buildIntelligence.js`, `buildConfig.js`, `components/BuildIntelligencePanel.jsx`, `components/Markdown.jsx`, `uiShared.js`.

- [ ] **Step 1:** Create the five build component files verbatim.
- [ ] **Step 2:** Replace defs in App.jsx with imports. Run `npm test` + `npm run build`. App.jsx now ~1750 lines (imports + App()).
- [ ] **Step 3:** Commit `feat(m8): extract build components`. Push branch, open draft PR #M8.1 (base main). CI green required before M8.2 starts.

---

### Task 5 (PR M8.2, part 1): useCatalogState

**Files:**
- Create: `frontend/src/hooks/useCatalogState.js`, `frontend/src/hooks/useCatalogState.test.js`
- Modify: `frontend/src/App.jsx`

**Interfaces:**
- Produces: `useCatalogState({ onStatus })` returns `{ hardware, hardwareLoading, hardwareError, hardwareTotalCount, hardwareFacets, typeFacetCounts, cardSpecsById, search, setSearch, manufacturerFilter, setManufacturerFilter, verifiedOnlyFilter, setVerifiedOnlyFilter, catalogSort, setCatalogSort, visibleCount, setVisibleCount, filteredHardware, sortedHardware, catalogResultSummary, catalogReadout, manufacturerFacetCounts, manufacturerOptions, changeHardwareTypeFilter, retryLoad }`. Behavior moved verbatim: state L2795-2835 (catalog part), `loadHardwareCatalog` L3620-3641, `changeHardwareTypeFilter` L3648-3661, effects L3663-3713 (fetch on mount, facets per filter) + L3766-3832 derivations + L3834-3885 card-spec prefetch.
- Consumes: `catalog.js`, `catalogSort.js`, `hardwareCard.js`, `api.js`, `apiValidation.js`, `catalogGuardRef` (created inside the hook).

- [ ] **Step 1 (test parity):** Write `useCatalogState.test.js`: snapshot the returned object's KEYS and assert filter/sort derivations on a fixture list (call the hook via a tiny React-less harness - reuse the existing hooks' test pattern from `useRecommendationV2.test.js`).
- [ ] **Step 2:** Run `npm test` - new test FAILS (hook does not exist).
- [ ] **Step 3:** Implement `useCatalogState.js` by moving the code verbatim; derivations via existing pure fns.
- [ ] **Step 4:** Run `npm test` (720 + new pass). Wire App.jsx to the hook; delete moved code; run `npm test` + `npm run build` again.
- [ ] **Step 5:** Commit `feat(m8): useCatalogState hook (catalog state cluster, behavior-identical)`.

### Task 6 (PR M8.2, part 2): useDetailState + useHardwareChatState

**Files:**
- Create: `frontend/src/hooks/useDetailState.js` + test, `frontend/src/hooks/useHardwareChatState.js` + test
- Modify: `frontend/src/App.jsx`

**Interfaces:**
- Produces: `useDetailState({ buildConfig, addToBuild, compareSelectedHardwareRef })` returns `{ selectedHardware, detailView, setDetailView, detailLoading, detailError, showFit, setShowFit, benchmarkStates, specProvenanceById, sourcesById, showHardwareDetail, returnToCatalog, loadBenchmarks, loadSpecProvenance, compareSelectedHardware }`. `useHardwareChatState()` returns `{ hardwareChatState, askHardwareChat }` (moves `askHardwareChat` L3933-3969 + `hardwareChatState` state + `chatGuardRef`).
- Consumes: `detail.js`, `detailRequest.js`, `provenance.js`, `performance.js`, `hardwareChat.js`, `appState.js` (detail navigation state machines), `uiShared.js` (scrollToSection).
- Note: `showHardwareDetail` L3155-3205 and `returnToCatalog` L3579-3594 move verbatim; the `useEffect` scroll-to-detail L3749-3760 moves with them.

- [ ] **Step 1 (test parity):** `useDetailState.test.js`: asserts state transitions for `startDetailNavigation`/`completeDetailNavigation` flow using a mocked `requestHardwareDetail` (fixture pattern from `detailRequest.test.js`).
- [ ] **Step 2:** Run - FAIL. **Step 3:** Implement verbatim move. **Step 4:** Wire App; `npm test` + build. **Step 5:** Commit `feat(m8): useDetailState + useHardwareChatState hooks`.

### Task 7 (PR M8.2, part 3): useComparisonState

**Files:**
- Create: `frontend/src/hooks/useComparisonState.js` + test
- Modify: `frontend/src/App.jsx`

**Interfaces:**
- Produces: `useComparisonState()` returns `{ compareList, addToCompare, removeFromCompare, clearComparison, comparisonSelectionNotice, compareDetails, comparisonSummary, comparisonInsights, benchmarkComparison, comparisonFacts, decisionSummary, comparisonSpecRows, comparisonSourceSummaries, gpuComparisonPayload, gpuComparisonError, gpuComparisonInstalledFor, isGpuComparison, selectedComparisonType, loadComparisonDetail, comparisonRequestIdRef }` plus `{ aiAnalysis, generateAiAnalysis }`. Moves: state L2821-2836, `compareDetails`/`compareIdsKey` L2880-2914, GPU verdict effect L2916-2945, signal profile L3061-3064 + its effects L3069-3090 (theme-related part stays), `loadComparisonDetail` L3206-3232, `addToCompare` L3234-3252, `removeFromCompare` L3254-3272, `clearComparison` L3273-3287, derivations L3810-3816 + L3887-3931.
- Consumes: `comparison.js`, `comparisonDecision.js`, `comparisonDetails.js`, `comparisonGpu.js`, `comparisonGpuInsights.js`, `comparisonExplanation.js`, `signalProfile.js`, `performance.js`.

- [ ] **Step 1 (test parity):** `useComparisonState.test.js`: add/remove/clear transitions + slot labels + GPU-vs-CPU selection logic on fixtures (pattern from `comparison.test.js`).
- [ ] **Step 2:** FAIL. **Step 3:** Implement verbatim. **Step 4:** Wire; `npm test` + build. **Step 5:** Commit `feat(m8): useComparisonState hook`.

### Task 8 (PR M8.2, part 4): useBuildState + useBuildChatState

**Files:**
- Create: `frontend/src/hooks/useBuildState.js` + test, `frontend/src/hooks/useBuildChatState.js` + test
- Modify: `frontend/src/App.jsx`

**Interfaces:**
- Produces: `useBuildState({ addToCompareRef, onOpenCatalogFor })` returns `{ buildConfig, buildDetailState, buildUserContext, buildCompatibility, buildSlotIds, buildHasSelection, buildBenchmarkStates, getBuildBenchmarksBySlot, addToBuild, handleApplySwap, loadBuildSlotDetail, getBuildGuard, retryBuildSlot, clearBuildSlot, changeBuildUseCase, changeBuildResolution, browseForBuildType }`. `useBuildChatState({ buildConfig, buildDetailState, buildCompatibility, buildSlotIds })` returns `{ buildChatState, buildChatReady, buildChatContextSummary, askBuildChat, saveBuildChatTurn, retryBuildChat, startNewBuildChat, loadBuildConversation, retryBuildConversation, clearStoredBuildConversation, resetBuildChat }` (moves askBuildChat L4026-4094, saveBuildChatTurn L3971-4025, loadBuildConversation L3288-3344, clearStored L4099-4137, retry L4138-4164, startNew L4165-4173, reset L3440-3446, token refs L2947-2972, compatibility POST effect L3006-3056).
- Consumes: `buildConfig.js`, `buildChat.js`, `buildConversation.js`, `buildIntelligence.js`, `performance.js`, `detailRequest.js`, `api.js`.
- Note: `getBuildComponentAction` stays imported from `buildConfig.js` (pure fn, already tested).

- [ ] **Step 1 (test parity):** `useBuildState.test.js` asserts slot add/clear/retry + applySwap routing on fixtures; `useBuildChatState.test.js` asserts token-guard invalidation + conversation restore transitions (pattern from `buildChatPersistence.test.js`).
- [ ] **Step 2:** FAIL. **Step 3:** Implement verbatim. **Step 4:** Wire; `npm test` + build; App.jsx now < 800 lines (imports + App() render + view handlers). **Step 5:** Commit `feat(m8): useBuildState + useBuildChatState hooks`. Push; CI green on PR #M8.1... (M8.2 continues on same branch/PR - single draft PR for all three waves is acceptable if CI stays green per wave).

### Task 9 (PR M8.3, part 1): hashRoute pure functions

**Files:**
- Create: `frontend/src/routing/hashRoute.js`, `frontend/src/routing/hashRoute.test.js`

**Interfaces:**
- Produces:
  - `parseHashRoute(hash: string) -> { view: "catalog"|"detail"|"compare"|"build"|"intelligence", hardwareId: number|null }` - accepts `""`, `"#"`, `"#/..."` forms; returns catalog for bare anchors (`#explore`, `#compare`, `#build`, `#about`) and unknown routes; `#/hardware/<id>` parses int id (non-numeric id -> catalog view, not an error state).
  - `hashForView(view: string, hardwareId: number|null) -> string` - inverse mapping; `catalog -> "#/"`, `detail -> "#/hardware/<id>"`.
- [ ] **Step 1 (test):** `hashRoute.test.js`: table-driven cases - `""`, `"#"`, `"#/explore"`, `"#/hardware/42"`, `"#/hardware/abc"`, `"#explore"` (bare), `"#/unknown"`, `"#/hardware/007"`.
- [ ] **Step 2:** Run - FAIL. **Step 3:** Implement the two pure fns (~25 lines). **Step 4:** Run - PASS. **Step 5:** Commit `feat(m8): hashRoute pure parse/serialize functions`.

### Task 10 (PR M8.3, part 2): useHashRoute hook + App wiring

**Files:**
- Create: `frontend/src/routing/useHashRoute.js`
- Modify: `frontend/src/App.jsx`, `frontend/src/App.css` (none expected), `frontend/src/routing/useHashRoute.test.js`

**Interfaces:**
- Produces: `useHashRoute({ onNavigate })` returns `{ route: {view, hardwareId}, navigate(view, hardwareId|null, { replace }) }`. `navigate` writes `window.location.hash` via `history.pushState`-free `location.hash` assignment; `hashchange` listener parses and calls `onNavigate(route)`; bare-anchor hashes are ignored (no onNavigate). SSR-safe: no window access when undefined; initial route parsed once on mount.
- App wiring: single-writer rule. View state owned by App: `detailView`/`intelligenceView`/section-focus become DERIVED from `route` + `selectedHardware`. `showHardwareDetail` gains a `navigate("detail", id)` call; `returnToCatalog` -> `navigate("catalog")`; intelligence buttons -> `navigate("intelligence")` / `navigate("catalog")`. Nav anchor buttons for Explore/Compare/Build keep their existing scroll behavior (they are bare anchors; router ignores them). Detail deep link on cold load: `useEffect` on `route.view === "detail" && route.hardwareId && !selectedHardware` calls `showHardwareDetail(route.hardwareId)` - the SAME guarded path (no new fetch logic).
- [ ] **Step 1 (test):** `useHashRoute.test.js`: SSR-safe default; navigate writes expected hash; hashchange triggers onNavigate with parsed route; bare anchors ignored (5 Review-Focus tests from Global Constraints).
- [ ] **Step 2:** FAIL. **Step 3:** Implement hook (~40 lines). **Step 4:** Wire App.jsx (single-writer; remove direct `setDetailView(true)` calls, keep state for transition animation gating). Run `npm test` + build + lint (no new warning classes).
- [ ] **Step 5:** Commit `feat(m8): useHashRoute + App wiring (deep links for detail/intelligence)`.

### Task 11 (PR M8.3, part 3): browser acceptance + docs

**Files:**
- Modify: `frontend/src/m8_browser_acceptance.py` (new; pattern from `m5_browser_acceptance.py`)
- Modify: `docs/m8/M8_FRONTEND_DECOMPOSE.md` (new)

**Acceptance:**
- [ ] **Step 1:** Playwright acceptance: direct-load `#/`, `#/hardware/<cpu-id>`, `#/intelligence` against uvicorn+vite (M6 seed script); assert correct view renders (detail title, intelligence workspace heading, catalog grid). Back/forward browser buttons assert view correctness. Existing 13 checks must still pass.
- [ ] **Step 2:** Record bundle size delta (must be <= +10% vs 398.92 KB); lint diff clean; `npm test` full pass; backend suite unaffected.
- [ ] **Step 3:** Write `docs/m8/M8_FRONTEND_DECOMPOSE.md`: line counts before/after, hook/section list, router map, acceptance evidence.
- [ ] **Step 4:** Commit `docs(m8): decompose + router milestone evidence`. Push; CI green; PR review by fresh subagent before ready-for-review mark.

## Self-Review

- Spec coverage: extraction (roadmap scope 1-2) = Tasks 1-4; hooks (scope 1) = Tasks 5-8; router (scope 3) = Tasks 9-10; motion (scope 4) = intentionally excluded (gated follow-up). Deep link + back/forward + scroll restoration = Tasks 9-11. Acceptance criteria: App.jsx < 800 (Task 8 gate), sections < 400 (file sizes), tests green (every task), bundle (Task 11), lint (Task 10).
- Step scan: every step is one action; no TBDs; bodies only where algorithm is non-obvious (hashRoute pure fns get a test table, not a body transcript).
- Type consistency: hook return shapes named identically across Task 6/7/8 Interfaces and App wiring steps; `parseHashRoute`/`hashForView` names consistent between Tasks 9/10.
- Review Focus: 5 failure modes each have a pinning test in Task 10 (bare anchors, deep-link race, unknown id, scroll restoration, SSR guard) + Task 9 (parse table).
- Proportion: plan ~450 lines vs spec 106 - acceptable for 11 tasks; no code transcripts beyond signatures/test tables.
