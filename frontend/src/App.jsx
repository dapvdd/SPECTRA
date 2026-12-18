import { useEffect, useRef, useState } from "react";
import "./App.css";
import { useCatalogState } from "./hooks/useCatalogState.js";
import { useComparisonState } from "./hooks/useComparisonState.js";
import { useDetailState } from "./hooks/useDetailState.js";
import { useHardwareChatState } from "./hooks/useHardwareChatState.js";
import { useBuildState } from "./hooks/useBuildState.js";
import { useBuildChatState } from "./hooks/useBuildChatState.js";
import { useHashRoute } from "./routing/useHashRoute.js"; /* M8.3 */

import { IntelligenceWorkspace } from "./components/IntelligenceWorkspace.jsx"; /* M5 */
import { CatalogSection } from "./components/catalog/CatalogSection.jsx"; /* M8.2 */
import {
  ThemeControl,
  HeroStage,
  SignalReadout,
} from "./components/chrome/index.js";
import { prefersColorSchemeDark } from "./uiShared.js";
import {
  applyThemeToDocument,
  createThemePreferenceState,
  getPrefersColorSchemeDark,
  normalizeThemePreference,
  readStoredThemePreference,
  selectThemePreference,
  writeStoredThemePreference,
} from "./theme.js";
import {
  buildSignalProfile,
  formatSignalCount,
} from "./signalProfile.js";
import { apiUrl } from "./api.js";
import { getBuildComponentAction } from "./buildConfig.js";
import {
  createChatRequestGuard,
  createHardwareChatState,
} from "./hardwareChat.js";

/* Slot letters for the A vs B pair in comparison. Two slots is a product
   constraint, not a coincidence, so the letters are fixed rather than derived. */
function App() {
  const [themeState, setThemeState] = useState(() =>
    createThemePreferenceState(
      readStoredThemePreference(typeof window === "undefined" ? null : window.localStorage),
      prefersColorSchemeDark()
    )
  );
  const [apiStatus, setApiStatus] = useState("Checking...");
  const catalogState = useCatalogState();
  const {
    hardware,
    hardwareLoading,
    hardwareError,
    typeFacetCounts,
    cardSpecsById,
    hardwareTypeFilter,
    setHardwareTypeFilter,
    search,
    setSearch,
    manufacturerFilter,
    setManufacturerFilter,
    verifiedOnlyFilter,
    setVerifiedOnlyFilter,
    catalogSort,
    setCatalogSort,
    visibleCount,
    setVisibleCount,
    sortedHardware,
    catalogResultSummary,
    catalogReadout,
    manufacturerFacetCounts,
    manufacturerOptions,
    changeHardwareTypeFilter,
    retryLoad,
  } = catalogState;
  const [benchmarkStates, setBenchmarkStates] = useState({});
  const benchmarkRequestIdsRef = useRef({});
  /* Detail fetchers are owned by useDetailState but useComparisonState
     consumes them; hooks cannot forward-declare, so App routes them through
     a ref (same late-bind idiom as applyBuildDetailState below). They fire
     post-render, after detailApi has populated the ref. */
  const detailFetchersRef = useRef({});
  /* Shared detail-cluster state, App-owned so hook mount order stays
     acyclic (comparison consumes the detail fetchers; detail consumes the
     compare list). specProvenanceById/sourcesById feed comparison source
     summaries and provenance chips. */
  const [specProvenanceById, setSpecProvenanceById] = useState({});
  const [sourcesById, setSourcesById] = useState({});
  const [hardwareChatState, setHardwareChatState] = useState(
    createHardwareChatState
  );
  const chatGuardRef = useRef(createChatRequestGuard());
  const comparisonState = useComparisonState({
    loadBenchmarks: (id) => detailFetchersRef.current.loadBenchmarks?.(id),
    loadSpecProvenance: (id) =>
      detailFetchersRef.current.loadSpecProvenance?.(id),
    benchmarkStates,
    setBenchmarkStates,
    benchmarkRequestIdsRef,
    specProvenanceById,
  });
  const {
    compareList,
    addToCompare,
    removeFromCompare,
    clearComparison,
    comparisonSelectionNotice,
    comparisonSummary,
    selectedComparisonType,
    comparisonDetailState,
    loadComparisonDetail,
    generateAiAnalysis,
  } = comparisonState;
  const detailApi = useDetailState({
    compareList,
    addToCompare,
    benchmarkStates,
    setBenchmarkStates,
    benchmarkRequestIdsRef,
    chatGuardRef,
    resetChat: () => setHardwareChatState(createHardwareChatState()),
    specProvenanceById,
    setSpecProvenanceById,
    sourcesById,
    setSourcesById,
  });
  /* Late-bind detail fetchers for useComparisonState: assignment runs in an
     effect, never during render (react/ref-access rule). Handlers only fire
     from user events, always after mount. */
  useEffect(() => {
    detailFetchersRef.current = {
      loadBenchmarks: detailApi.loadBenchmarks,
      loadSpecProvenance: detailApi.loadSpecProvenance,
    };
  });
  /* M8.3: hash router. The URL is the single writer for view flips: every
     navigation writes a "#/..." hash, and the route effect below calls the
     same public handlers the buttons used. Bare anchors ("#explore") keep
     their in-page scroll behavior and never reach this effect. */
  const { route, navigate } = useHashRoute({ onNavigate: () => {} });

  const {
    selectedHardware,
    detailView,
    detailLoading,
    detailError,
    showFit,
    setShowFit,
    returnToCatalog,
    compareSelectedHardware,
    showHardwareDetail,
  } = detailApi;

  /* M8.3 route -> state. The hook owns the route; these state clusters stay
     in their hooks (single-writer: route effect -> public handlers). */
  const goToDetail = (id) => {
    showHardwareDetail(id);
    navigate("detail", id);
  };
  const goToCatalog = () => {
    returnToCatalog();
    navigate("catalog");
  };
  const [intelligenceView, setIntelligenceView] = useState(false);
  const goToIntelligence = () => {
    setIntelligenceView(true);
    navigate("intelligence");
  };
  const leaveIntelligence = () => {
    setIntelligenceView(false);
    navigate("catalog");
  };
  const { askHardwareChat } = useHardwareChatState({
    selectedHardware,
    benchmarkStates,
    chatGuardRef,
    setHardwareChatState,
  });
  /* M5: standalone Intelligence workspace (state-driven view swap, not
     anchor scroll). Hidden catalog/compare sections reuse detail-hidden. */
  /* M6: surfaced when an Apply-swap detail fetch fails (was a silent catch). */
  const [applyError, setApplyError] = useState(null);
  /* Late-bind surface the build hook uses to reach the App-owned chat
     cluster and applyError (hooks cannot forward-declare across clusters).
     Populated in an effect after both hooks mount; handlers fire from user
     events, always post-mount. */
  const chatApiRef = useRef({});
  const buildApi = useBuildState({
    hardware,
    benchmarkStates,
    chatApiRef,
    catalogFilters: {
      setManufacturerFilter,
      setSearch,
      changeHardwareTypeFilter,
    },
    onApplyError: setApplyError,
  });
  const buildChatApi = useBuildChatState({
    benchmarkStates,
    buildConfig: buildApi.buildConfig,
    buildDetailState: buildApi.buildDetailState,
    buildUserContext: buildApi.buildUserContext,
    buildCompatibility: buildApi.buildCompatibility,
    buildSlotIds: buildApi.buildSlotIds,
  });
  /* eslint-disable-next-line react-hooks/exhaustive-deps -- late-bound
     bridge, refreshed every render (same no-deps idiom as the Task 6
     buildChatTokenRef mirror this replaces). */
  useEffect(() => {
    chatApiRef.current = {
      resetBuildChat: buildChatApi.resetBuildChat,
      resolveBuildChatRestore: (detailState, type, detail) =>
        buildChatApi.restoreBuildConversationForSlot(type, detail, detailState),
      loadBuildConversation: buildChatApi.loadBuildConversation,
    };
  });

  /* M8.3: route effect — the ONLY place the URL flips views. Derived from
     route + state, calls the same guarded public handlers (no new fetch
     logic; detailGuardRef still guards double-fetch). */
  useEffect(() => {
    if (route.view === "detail" && route.hardwareId) {
      /* Skip when the click handler already started this navigation
         (optimistic detailView=true) or the target is already shown — the
         hashchange event arrives after the state flush, so without this the
         effect would re-fetch (deep-link race). Cold deep link: detailView
         is false -> fetch runs once. */
      if (!detailView || selectedHardware?.id !== route.hardwareId) {
        showHardwareDetail(route.hardwareId);
      }
    } else if (route.view === "intelligence") {
      if (!intelligenceView) {
        setIntelligenceView(true);
      }
    } else {
      /* "catalog" (covers "#/"; the hook never calls onNavigate for bare
         anchors, so this fires only on real "#/" navigations). */
      if (detailView) {
        returnToCatalog();
      }
      if (intelligenceView) {
        setIntelligenceView(false);
      }
    }
    /* eslint-disable-next-line react-hooks/exhaustive-deps -- route is the
       single writer; handlers are late-bound public APIs (stable guards). */
  }, [route]);
  const {
    buildConfig,
    buildDetailState,
    buildUserContext,
    buildCompatibility,
    buildSlotIds,
    buildBenchmarkStates,
    addToBuild,
    handleApplySwap,
    retryBuildSlot,
    clearBuildSlot,
    changeBuildUseCase,
    changeBuildResolution,
    browseForBuildType,
  } = buildApi;
  const {
    buildChatState,
    buildChatReady,
    buildChatContextSummary,
    askBuildChat,
    retryBuildChat,
    startNewBuildChat,
    retryBuildConversation,
  } = buildChatApi;

  const signalProfile = buildSignalProfile(hardware);

  /* One effect owns the theme: it writes the attribute, persists an explicit
     choice, and follows the OS while the preference stays on "system". */
  useEffect(() => {
    applyThemeToDocument(themeState.theme, document, themeState.preference);
  }, [themeState.theme, themeState.preference]);

  useEffect(() => {
    const query =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;

    if (!query || typeof query.addEventListener !== "function") {
      return undefined;
    }

    const handleChange = () => {
      setThemeState((prev) =>
        prev.preference === "system"
          ? createThemePreferenceState("system", getPrefersColorSchemeDark(query))
          : prev
      );
    };

    query.addEventListener("change", handleChange);

    return () => query.removeEventListener("change", handleChange);
  }, []);

  const changeThemePreference = (preference) => {
    const normalized = normalizeThemePreference(preference);

    writeStoredThemePreference(
      typeof window === "undefined" ? null : window.localStorage,
      normalized
    );

    setThemeState((prev) => selectThemePreference(prev, normalized));
  };


  useEffect(() => {
    fetch(apiUrl("/"))
      .then((response) => response.json())
      .then((data) => {
        setApiStatus(data.status);
      })
      .catch(() => {
        setApiStatus("offline");
      });
  }, []);

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <nav className="navbar" aria-label="Primary">
        <div className="logo">SPECTRA</div>

        <div className="nav-links">
          <a href="#explore" className="nav-link" onClick={() => leaveIntelligence()}>
            Explore
          </a>

          <a href="#compare" className="nav-link" onClick={() => leaveIntelligence()}>
            Compare
          </a>

          <a href="#build" className="nav-link" onClick={() => leaveIntelligence()}>
            Build
          </a>

          <button
            type="button"
            className="nav-link nav-link-button"
            aria-pressed={intelligenceView}
            onClick={() => goToIntelligence()}
          >
            Intelligence
          </button>

          <a href="#about" className="nav-link" onClick={() => leaveIntelligence()}>
            About
          </a>
        </div>

        <ThemeControl
          preference={themeState.preference}
          onSelect={changeThemePreference}
        />
      </nav>

      <main className="hero" id="main-content">
        <div className="hero-content">
          <div className="hero-eyebrow">
            <p className="eyebrow">
              HARDWARE INTELLIGENCE PLATFORM
            </p>

            <span className="spectra-ref">S-01</span>
          </div>

          <h1>
            Know your hardware.
            <br />
            Beyond the specs.
          </h1>

          <p className="hero-lede">
            A catalog of CPUs and GPUs with verified benchmark records and
            traceable provenance.
          </p>

          <div className="hero-search-row">
            <div className="search-box">
              <span aria-hidden="true">⌕</span>

              <label className="sr-only" htmlFor="catalog-search">
                Search hardware by name
              </label>

              <input
                id="catalog-search"
                type="search"
                autoComplete="off"
                placeholder="Search hardware..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              {search && (
                <button
                  type="button"
                  className="clear-search-icon"
                  aria-label="Clear hardware search"
                  onClick={() => setSearch("")}
                >
                  ✕
                </button>
              )}
            </div>

            <div
              className="hero-quick-paths"
              role="group"
              aria-label="Explore a hardware class"
            >
              <a
                className="hero-quick-path"
                href="#explore"
                onClick={() => {
                  setManufacturerFilter("All");
                  changeHardwareTypeFilter("CPU");
                }}
              >
                <span className="hero-quick-path-class">CPU</span>
                <span className="hero-quick-path-count" aria-hidden="true">
                  {typeFacetCounts.CPU != null
                    ? formatSignalCount(typeFacetCounts.CPU)
                    : ""}
                </span>
                <span className="sr-only">processors in the catalog</span>
              </a>

              <a
                className="hero-quick-path"
                href="#explore"
                onClick={() => {
                  setManufacturerFilter("All");
                  changeHardwareTypeFilter("GPU");
                }}
              >
                <span className="hero-quick-path-class">GPU</span>
                <span className="hero-quick-path-count" aria-hidden="true">
                  {typeFacetCounts.GPU != null
                    ? formatSignalCount(typeFacetCounts.GPU)
                    : ""}
                </span>
                <span className="sr-only">graphics cards in the catalog</span>
              </a>
            </div>
          </div>

          <p
            className={`api-status ${
              apiStatus === "online" ? "api-status-online" : ""
            }`}
            role="status"
          >
            <span className="status-dot" aria-hidden="true" />
            Catalog {apiStatus === "online" ? "connected" : apiStatus}
          </p>
        </div>

        <HeroStage />
      </main>

      <SignalReadout
        profile={signalProfile}
        loading={hardwareLoading}
        error={hardwareError}
      />

      {compareList.length > 0 && (
        <section
          className="comparison-selection"
          aria-labelledby="comparison-selection-title"
        >
          <div className="comparison-selection-heading">
            <div>
              <p className="eyebrow">COMPARISON SET</p>
              <h2 id="comparison-selection-title">Ready to compare</h2>
              <p className="comparison-selection-status" role="status">
                {comparisonSummary.status}
              </p>
            </div>

            <a className="comparison-jump-link" href="#compare">
              View comparison <span aria-hidden="true">↓</span>
            </a>
          </div>

          <div className="comparison-selection-list">
            {compareList.map((item, index) => (
              <div className="comparison-selection-item" key={item.id}>
                <span className="comparison-selection-index">
                  {comparisonSummary.slotLabel(index + 1)}
                </span>
                <div>
                  <strong>{item.name}</strong>
                  <span>
                    {item.manufacturer} · {item.type || "Processor"}
                  </span>
                </div>
                <button
                  type="button"
                  className="selection-remove-button"
                  aria-label={`Remove ${item.name} from comparison`}
                  onClick={() => removeFromCompare(item.id)}
                >
                  Remove
                </button>
              </div>
            ))}

            {comparisonSummary.emptySlot && (
              <div className="comparison-selection-item comparison-selection-slot">
                <span className="comparison-selection-index">
                  {comparisonSummary.emptySlot.indexLabel}
                </span>
                <div>
                  <strong>{comparisonSummary.emptySlot.title}</strong>
                  <span>{comparisonSummary.emptySlot.hint}</span>
                </div>
              </div>
            )}
          </div>

          {comparisonSelectionNotice && (
            <p className="comparison-selection-notice" role="alert">
              {comparisonSelectionNotice}
            </p>
          )}

          <button
            type="button"
            className="selection-clear-button"
            onClick={clearComparison}
          >
            Clear selection
          </button>
        </section>
      )}

      {intelligenceView && (
        <section id="intelligence" className="intelligence-section" aria-labelledby="intelligence-title">
          <div className="section-head">
            <div className="section-head-text">
              <p className="eyebrow">INTELLIGENCE</p>
              <h2 id="intelligence-title" tabIndex={-1}>
                Intelligence Workspace
              </h2>
            </div>
            <button
              type="button"
              className="selection-clear-button"
              onClick={() => leaveIntelligence()}
            >
              Back to catalog
            </button>
          </div>
          <IntelligenceWorkspace
            onApplySwap={handleApplySwap}
            buildComponents={buildSlotIds}
            applyError={applyError}
          />
        </section>
      )}

        <CatalogSection
          hardwareLoading={hardwareLoading}
          hardwareError={hardwareError}
          retryLoad={retryLoad}
          sortedHardware={sortedHardware}
          visibleCount={visibleCount}
          setVisibleCount={setVisibleCount}
          hardwareTypeFilter={hardwareTypeFilter}
          manufacturerFilter={manufacturerFilter}
          manufacturerOptions={manufacturerOptions}
          typeFacetCounts={typeFacetCounts}
          manufacturerFacetCounts={manufacturerFacetCounts}
          verifiedOnlyFilter={verifiedOnlyFilter}
          setVerifiedOnlyFilter={setVerifiedOnlyFilter}
          setSearch={setSearch}
          setManufacturerFilter={setManufacturerFilter}
          setHardwareTypeFilter={setHardwareTypeFilter}
          changeHardwareTypeFilter={changeHardwareTypeFilter}
          catalogSort={catalogSort}
          setCatalogSort={setCatalogSort}
          catalogReadout={catalogReadout}
          catalogResultSummary={catalogResultSummary}
          detailView={detailView}
          intelligenceView={intelligenceView}
          compareList={compareList}
          removeFromCompare={removeFromCompare}
          addToCompare={addToCompare}
          buildConfig={buildConfig}
          addToBuild={addToBuild}
          getBuildComponentAction={getBuildComponentAction}
          cardSpecsById={cardSpecsById}
          specProvenanceById={specProvenanceById}
          sourcesById={sourcesById}
          benchmarkStates={benchmarkStates}
          selectedHardware={selectedHardware}
          detailLoading={detailLoading}
          detailError={detailError}
          showFit={showFit}
          setShowFit={setShowFit}
          returnToCatalog={goToCatalog}
          compareSelectedHardware={compareSelectedHardware}
          showHardwareDetail={goToDetail}
          hardwareChatState={hardwareChatState}
          askHardwareChat={askHardwareChat}
          retryBuildSlot={retryBuildSlot}
          clearBuildSlot={clearBuildSlot}
          changeBuildUseCase={changeBuildUseCase}
          changeBuildResolution={changeBuildResolution}
          browseForBuildType={browseForBuildType}
          askBuildChat={askBuildChat}
          retryBuildChat={retryBuildChat}
          startNewBuildChat={startNewBuildChat}
          retryBuildConversation={retryBuildConversation}
          buildDetailState={buildDetailState}
          buildBenchmarkStates={buildBenchmarkStates}
          buildChatReady={buildChatReady}
          buildChatState={buildChatState}
          buildChatContextSummary={buildChatContextSummary}
          buildCompatibility={buildCompatibility}
          buildUserContext={buildUserContext}
          comparisonSummary={comparisonSummary}
          selectedComparisonType={selectedComparisonType}
          clearComparison={clearComparison}
          compareDetails={comparisonState.compareDetails}
          isGpuComparison={comparisonState.isGpuComparison}
          comparisonDetailState={comparisonDetailState}
          loadComparisonDetail={loadComparisonDetail}
          decisionSummary={comparisonState.decisionSummary}
          comparisonSourceSummaries={comparisonState.comparisonSourceSummaries}
          benchmarkComparison={comparisonState.benchmarkComparison}
          comparisonInsights={comparisonState.comparisonInsights}
          aiAnalysis={comparisonState.aiAnalysis}
          generateAiAnalysis={generateAiAnalysis}
          comparisonSpecRows={comparisonState.comparisonSpecRows}
        />
    </div>
  );
}

export default App;

