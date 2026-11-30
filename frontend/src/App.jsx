import { useEffect, useRef, useState } from "react";
import "./App.css";
import { HardwareFitModal } from "./components/HardwareFitModal.jsx";
import { HardwareSlotVisual } from "./components/HardwareVisual.jsx";
import { EMPTY_BUILD_COMPATIBILITY } from "./components/build/compatibilityMeta.js";

import { IntelligenceWorkspace } from "./components/IntelligenceWorkspace.jsx"; /* M5 */
import {
  ThemeControl,
  HeroStage,
  SignalReadout,
} from "./components/chrome/index.js";
import {
  PerformanceSection,
  ComparisonDecisionSupport,
  BenchmarkComparison,
  ComparisonInsights,
  AiAnalysis,
  SuitabilityComparisonSection,
} from "./components/comparison/index.js";
import { CpuDetailView } from "./components/detail/CpuDetailView.jsx";
import { GenericCategoryDetailView } from "./components/detail/GenericCategoryDetailView.jsx";
import { GpuHardwareDetail } from "./components/detail/GpuHardwareDetail.jsx";
import {
  
  
  BuildConfigurationSection,
  
} from "./components/build/index.js";
import {
  CATALOG_SORTS,
  sortCatalogItems,
} from "./catalogSort.js";
import { getScrollBehavior, scrollToSection, prefersColorSchemeDark } from "./uiShared.js";
import {
  getBenchmarkComparisonData,
  
  
} from "./performance.js";
import {
  calculateComparisonInsights,
  buildComparisonFacts,
} from "./comparison.js";
import {
  
  buildComparisonDecisionSummary,
  buildComparisonSpecRows,
  isComparisonSupported,
} from "./comparisonDecision.js";
import {
  AI_ANALYSIS_STATUS,
  requestComparisonExplanation,
} from "./comparisonExplanation.js";
import { GPU_METRICS } from "./comparison.js";
import { buildGpuInsightsFromStatus } from "./comparisonGpuInsights.js";
import {
  
  
  
  getDetailComparisonAction,
} from "./detail.js";
import {
  
  
  
  
  
  normalizeSource,
  summarizeHardwareSources,
} from "./provenance.js";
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
import {
  BUILD_CHAT_CONVERSATION_ERROR_KIND,
  
  
  
  buildBuildChatCompatibilityDigest,
  buildChatPayload,
  completeBuildChatConversationLoad,
  completeBuildChatConversationSave,
  completeBuildChatRequest,
  createBuildChatState,
  failBuildChatConversationLoad,
  failBuildChatConversationReset,
  failBuildChatConversationSave,
  failBuildChatRequest,
  getBuildChatToken,
  
  getBuildChatConversationError,
  
  getLastBuildChatTurn,
  isBuildChatBusy,
  
  isSameBuildChatToken,
  requestBuildChatAnswer,
  resetBuildChatConversation,
  resolveBuildChatRestore,
  startBuildChatConversationLoad,
  startBuildChatRequest,
} from "./buildChat.js";
import {
  appendBuildConversationTurn,
  buildBuildTurnPayload,
  ensureBuildConversation,
  requestBuildConversation,
  requestBuildConversationMessages,
  resetBuildConversationMessages,
} from "./buildConversation.js";
import {
  HARDWARE_TYPES,
  createCatalogLoadGuard,
  deriveManufacturerOptions,
  getCatalogFilterState,
  getCatalogReadout,
  getCatalogResultSummary,
  getNextManufacturerFilter,
  mergeTypeFacetCounts,
  requestHardwareCatalog,
  requestHardwareCatalogPage,
  requestHardwareFacets,
} from "./catalog.js";
import {
  getCatalogRowSpecs,
  
  getVerifiedChip,
} from "./hardwareCard.js";
import { requestGpuComparison } from "./comparisonGpu.js";
import {
  createDetailRequestGuard,
  requestHardwareDetail,
} from "./detailRequest.js";
import {
  completeComparisonDetailRequest,
  createComparisonDetailState,
  failComparisonDetailRequest,
  getComparisonDetailsInSelectionOrder,
  removeComparisonDetail,
  startComparisonDetailRequest,
} from "./comparisonDetails.js";
import {
  assertSuccessfulResponse,
  validateBenchmarkPayload,
  validateComparisonDetailPayload,
  validateHardwareDetailPayload,
} from "./apiValidation.js";
import { apiUrl } from "./api.js";
import {
  
  buildHardwareChatContext,
  completeHardwareChatRequest,
  createChatRequestGuard,
  createHardwareChatState,
  failHardwareChatRequest,
  requestHardwareChatAnswer,
  startHardwareChatRequest,
} from "./hardwareChat.js";
import {
  
  
  BUILD_SLOTS,
  
  
  clearBuildComponent,
  clearBuildSlotDetail,
  completeBuildDetailRequest,
  createBuildConfig,
  createBuildDetailState,
  createBuildUserContext,
  failBuildDetailRequest,
  getBuildChatSlotKey,
  getBuildChatSnapshot,
  getBuildChatContextSummary,
  getBuildComponentAction,
  
  
  
  getBuildSelection,
  
  getBuildSlotDetail,
  
  
  
  hasSelectedBuildComponent,
  isBuildChatContextReady,
  setBuildComponent,
  setBuildResolution,
  setBuildUseCase,
  startBuildDetailRequest,
} from "./buildConfig.js";
import {
  addComparisonSelection,
  clearComparisonSelection,
  completeDetailNavigation,
  createDetailNavigationState,
  failDetailNavigation,
  getComparisonSelectionSummary,
  getComparisonTypeConflict,
  removeBenchmarkState,
  removeComparisonSelection,
  returnToCatalogState,
  setBenchmarkError,
  setBenchmarkLoading,
  setBenchmarkSuccess,
  startDetailNavigation,
} from "./appState.js";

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
  const [hardware, setHardware] = useState([]);
  const [hardwareLoading, setHardwareLoading] = useState(true);
  const [hardwareError, setHardwareError] = useState("");
  const [hardwareTotalCount, setHardwareTotalCount] = useState(0);
  const [hardwareFacets, setHardwareFacets] = useState(null);
  /* Type facet counts survive across filter changes: merged per type, because
     the facets endpoint only reports the type currently being filtered. */
  const [typeFacetCountsState, setTypeFacetCounts] = useState({});
  const [hardwareTypeFilter, setHardwareTypeFilter] = useState("All");
  const [cardSpecsById, setCardSpecsById] = useState({});
  const [search, setSearch] = useState("");
  const [manufacturerFilter, setManufacturerFilter] = useState("All");
  /* M3.2 Task 5: "Verified only" narrows the server query to M3
     verified-published rows (record_status APPROVED + identity confirmed).
     The server owns the decision; this flag only rides along on the
     request. Off by default so the catalog keeps its pre-M3.2 behavior. */
  const [verifiedOnlyFilter, setVerifiedOnlyFilter] = useState(false);
  const [catalogSort, setCatalogSort] = useState("default");
  const [visibleCount, setVisibleCount] = useState(12);
  const [selectedHardware, setSelectedHardware] = useState(null);
  const [detailView, setDetailView] = useState(false);
  /* M5: standalone Intelligence workspace (state-driven view swap, not
     anchor scroll). Hidden catalog/compare sections reuse detail-hidden. */
  const [intelligenceView, setIntelligenceView] = useState(false);
  /* M6: surfaced when an Apply-swap detail fetch fails (was a silent catch). */
  const [applyError, setApplyError] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [showFit, setShowFit] = useState(false);
  const [compareList, setCompareList] = useState([]);
  const [comparisonSelectionNotice, setComparisonSelectionNotice] =
    useState("");
  const [comparisonDetailState, setComparisonDetailState] = useState(
    createComparisonDetailState,
  );
  const [gpuComparisonPayload, setGpuComparisonPayload] = useState(null);
  const [gpuComparisonError, setGpuComparisonError] = useState(false);
  const [gpuComparisonInstalledFor, setGpuComparisonInstalledFor] = useState(
    "",
  );
  const [benchmarkStates, setBenchmarkStates] = useState({});
  const [specProvenanceById, setSpecProvenanceById] = useState({});
  const [sourcesById, setSourcesById] = useState({});
  const [aiAnalysis, setAiAnalysis] = useState({
    status: AI_ANALYSIS_STATUS.idle,
    explanation: "",
  });
  const detailGuardRef = useRef(createDetailRequestGuard());
  const catalogGuardRef = useRef(createCatalogLoadGuard());
  const cardSpecRequestIdsRef = useRef({});
  const comparisonRequestIdRef = useRef(0);
  const benchmarkRequestIdsRef = useRef({});
  const chatGuardRef = useRef(createChatRequestGuard());
  const [hardwareChatState, setHardwareChatState] = useState(
    createHardwareChatState
  );
  const [buildConfig, setBuildConfig] = useState(createBuildConfig);
  const [buildDetailState, setBuildDetailState] = useState(
    createBuildDetailState,
  );
  /* M2.5 Task 6 (F6): a live mirror of buildDetailState. The chat restore must
     read the state committed by the just-resolved slot request, not the
     render-scope snapshot captured when that request started. Every write goes
     through applyBuildDetailState so the mirror is never a render behind. */
  const buildDetailStateRef = useRef(buildDetailState);
  const applyBuildDetailState = (next) => {
    buildDetailStateRef.current = next;
    setBuildDetailState(next);
  };
  const [buildUserContext, setBuildUserContext] = useState(createBuildUserContext);
  const [compatibility, setCompatibility] = useState({
    state: "UNKNOWN",
    ruleResults: [],
    error: "",
    isLoading: false,
  });
  const buildCpuGuardRef = useRef(createDetailRequestGuard());
  const buildGpuGuardRef = useRef(createDetailRequestGuard());
  const buildRamGuardRef = useRef(createDetailRequestGuard());
  const buildStorageGuardRef = useRef(createDetailRequestGuard());
  const buildMotherboardGuardRef = useRef(createDetailRequestGuard());
  const buildPsuGuardRef = useRef(createDetailRequestGuard());
  const buildChatGuardRef = useRef(createChatRequestGuard());
  const buildConversationGuardRef = useRef(createChatRequestGuard());
  const buildConversationIdRef = useRef(null);

  const compareDetails = getComparisonDetailsInSelectionOrder(
    compareList,
    comparisonDetailState.detailsById,
  );

  /* The backend is the single source of truth for GPU comparison verdicts.
     Whenever a GPU pair is fully loaded, POST to /comparison/gpu and store the
     verdicts. The CPU path is untouched and remains entirely client-side.

     The loading status is derived in render (see gpuComparisonStatus below)
     from the installed pair key versus the settled payload/error, so the
     effect never synchronously writes loaded/pending state. AbortController
     cancels the in-flight request on re-run/cleanup, so a stale response can
     never overwrite a newer one: settled updates only land when the request
     that produced them is still the current one. */
  const compareIdsKey = compareList.map((item) => item.id).join(",");
  const gpuPairLoadedKey =
    compareList.length === 2 &&
    compareList.every((item) => item.type === "GPU")
      ? compareList
          .map(
            (item) =>
              comparisonDetailState.requestStatesById[item.id]?.status ?? "missing",
          )
          .join(",")
      : "";

  const gpuComparisonStatus =
    gpuPairLoadedKey !== "success,success"
      ? "idle"
      : gpuComparisonInstalledFor !== compareIdsKey
        ? "loading"
        : gpuComparisonError
          ? "error"
          : "success";

  useEffect(() => {
    if (gpuPairLoadedKey !== "success,success") {
      return undefined;
    }

    if (gpuComparisonInstalledFor === compareIdsKey) {
      return undefined;
    }

    const controller = new AbortController();
    const [gpuA, gpuB] = compareList;

    requestGpuComparison(gpuA.id, gpuB.id, fetch, controller.signal)
      .then((payload) => {
        setGpuComparisonInstalledFor(compareIdsKey);
        setGpuComparisonError(false);
        setGpuComparisonPayload(payload);
      })
      .catch((error) => {
        if (error?.name === "AbortError") {
          return;
        }
        console.error("Failed to load GPU comparison verdict:", error);
        setGpuComparisonInstalledFor(compareIdsKey);
        setGpuComparisonError(true);
        setGpuComparisonPayload(null);
      });

    return () => controller.abort();
  }, [compareIdsKey, gpuPairLoadedKey, compareList, gpuComparisonInstalledFor]);

  const buildCpuDetail = getBuildSlotDetail(buildDetailState, "CPU");
  const buildGpuDetail = getBuildSlotDetail(buildDetailState, "GPU");
  const buildChatReady = isBuildChatContextReady(
    buildCpuDetail,
    buildGpuDetail
  );
  const buildChatSnapshot = getBuildChatSnapshot(
    buildCpuDetail,
    buildGpuDetail,
    buildUserContext
  );
  const buildChatToken = getBuildChatToken(buildChatSnapshot);
  const buildChatContextSummary = getBuildChatContextSummary(
    buildCpuDetail,
    buildGpuDetail,
    buildUserContext
  );
  const buildChatTokenRef = useRef(buildChatToken);
  const [buildChatState, setBuildChatState] = useState(() =>
    createBuildChatState(buildChatToken)
  );

  useEffect(() => {
    buildChatTokenRef.current = buildChatToken;
  });

  const getBuildBenchmarksBySlot = () => ({
    CPU: buildCpuDetail
      ? benchmarkStates[buildCpuDetail.id]?.results ?? []
      : [],
    GPU: buildGpuDetail
      ? benchmarkStates[buildGpuDetail.id]?.results ?? []
      : [],
  });

  const buildBenchmarkStates = {
    CPU: buildCpuDetail ? (benchmarkStates[buildCpuDetail.id] ?? null) : null,
    GPU: buildGpuDetail ? (benchmarkStates[buildGpuDetail.id] ?? null) : null,
  };

  /* M2: compatibility check refreshes whenever a slot selection changes.
     The request idiom follows the catalog page fetch: AbortController,
     stale responses can never overwrite newer ones. */
  const buildSlotIds = {
    cpu: buildConfig.cpu?.id ?? null,
    gpu: buildConfig.gpu?.id ?? null,
    ram: buildConfig.ram?.id ?? null,
    storage: buildConfig.storage?.id ?? null,
    motherboard: buildConfig.motherboard?.id ?? null,
    psu: buildConfig.psu?.id ?? null,
  };
  const buildSlotIdsKey = JSON.stringify(buildSlotIds);
  const buildHasSelection = hasSelectedBuildComponent(buildSlotIds);
  /* Derived in render: an empty build reads as the honest empty verdict, so
     neither the panel nor the chat digest can surface stale rule results. */
  const buildCompatibility = buildHasSelection
    ? compatibility
    : EMPTY_BUILD_COMPATIBILITY;

  useEffect(() => {
    /* M2.5 Task 6 (F7): an empty build proves nothing, so skip the POST
       entirely instead of spending a round trip on it. */
    if (!buildHasSelection) {
      return undefined;
    }

    const controller = new AbortController();
    const { signal } = controller;

    setCompatibility((prev) => ({ ...prev, isLoading: true, error: "" }));

    fetch(apiUrl("/build/compatibility/check"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: buildSlotIdsKey,
      signal,
    })
      .then((response) => {
        return assertSuccessfulResponse(response).json();
      })
      .then((data) => {
        if (signal.aborted) {
          return;
        }

        setCompatibility({
          state: data.state ?? "UNKNOWN",
          ruleResults: Array.isArray(data.rule_results) ? data.rule_results : [],
          error: "",
          isLoading: false,
        });
      })
      .catch((error) => {
        if (error?.name === "AbortError" || signal.aborted) {
          return;
        }

        console.error("Failed to check build compatibility:", error);
        /* Drop any previous rule results: they belong to an earlier slot
           configuration and must not read as a verdict for the current one. */
        setCompatibility({
          state: "UNKNOWN",
          ruleResults: [],
          error: "Compatibility check is unavailable right now.",
          isLoading: false,
        });
      });

    return () => controller.abort();
  }, [buildSlotIdsKey, buildHasSelection]);

  const selectedComparisonType = compareList[0]?.type || null;
  const isGpuComparison = selectedComparisonType === "GPU";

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

  const loadBenchmarks = (hardwareId) => {
    const requestId = (benchmarkRequestIdsRef.current[hardwareId] || 0) + 1;
    benchmarkRequestIdsRef.current = {
      ...benchmarkRequestIdsRef.current,
      [hardwareId]: requestId,
    };

    setBenchmarkStates((prev) => setBenchmarkLoading(prev, hardwareId));

    fetch(apiUrl(`/hardware/${hardwareId}/benchmarks`))
      .then((response) => {
        return assertSuccessfulResponse(response).json();
      })
      .then((data) => {
        validateBenchmarkPayload(data);

        if (benchmarkRequestIdsRef.current[hardwareId] !== requestId) {
          return;
        }

        setBenchmarkStates((prev) => setBenchmarkSuccess(prev, hardwareId, data));
      })
      .catch((error) => {
        if (benchmarkRequestIdsRef.current[hardwareId] !== requestId) {
          return;
        }

        console.error("Failed to load benchmark data:", error);
        setBenchmarkStates((prev) =>
          setBenchmarkError(prev, hardwareId, "Benchmark data could not be loaded."),
        );
      });
  };

  const loadSpecProvenance = (hardwareId) => {
    fetch(apiUrl(`/hardware/${hardwareId}/provenance`))
      .then((response) => {
        return assertSuccessfulResponse(response).json();
      })
      .then((data) => {
        setSpecProvenanceById((prev) => ({
          ...prev,
          [hardwareId]: data,
        }));
      })
      .catch((error) => {
        // Provenance is supplementary: a failure must never block the
        // specification view, it only means no source is shown.
        console.error("Failed to load source provenance:", error);
      });
  };

  const showHardwareDetail = (id) => {
    const requestId = detailGuardRef.current.begin();
    chatGuardRef.current.invalidate();
    setHardwareChatState(createHardwareChatState());
    const detailState = startDetailNavigation({
      selected: selectedHardware,
      view: detailView,
      loading: detailLoading,
      error: detailError,
    });
    setDetailLoading(detailState.loading);
    setDetailError(detailState.error);
    setSelectedHardware(detailState.selected);
    setDetailView(detailState.view);
    loadBenchmarks(id);
    loadSpecProvenance(id);

    requestHardwareDetail(id)
      .then((data) => {
        if (!detailGuardRef.current.isCurrent(requestId)) {
          return;
        }

        const detailState = completeDetailNavigation(
          { ...createDetailNavigationState(), view: true },
          data,
        );
        setSelectedHardware(detailState.selected);
        setDetailLoading(detailState.loading);
        setDetailError(detailState.error);
      })
      .catch((error) => {
        if (!detailGuardRef.current.isCurrent(requestId)) {
          return;
        }

        console.error("Failed to load hardware detail:", error);
        const detailState = failDetailNavigation(
          { ...createDetailNavigationState(), view: true },
          "Failed to load hardware details.",
        );
        setDetailError(detailState.error);
        setDetailLoading(detailState.loading);
      })
      .finally(() => {
        if (detailGuardRef.current.isCurrent(requestId)) {
          setDetailLoading(false);
        }
      });
  };

  const loadComparisonDetail = (item) => {
    const requestId = comparisonRequestIdRef.current + 1;
    comparisonRequestIdRef.current = requestId;
    setComparisonDetailState((prev) =>
      startComparisonDetailRequest(prev, item.id, requestId),
    );

    loadSpecProvenance(item.id);

    fetch(apiUrl(`/hardware/${item.id}`))
      .then((response) => {
        return assertSuccessfulResponse(response).json();
      })
      .then((data) => {
        validateComparisonDetailPayload(data, item.id);

        setComparisonDetailState((prev) =>
          completeComparisonDetailRequest(prev, item.id, requestId, data),
        );
      })
      .catch((error) => {
        console.error("Failed to load comparison data:", error);
        setComparisonDetailState((prev) =>
          failComparisonDetailRequest(prev, item.id, requestId),
        );
      });
  };

  const addToCompare = (item) => {
    const conflict = getComparisonTypeConflict(compareList, item);

    if (conflict) {
      setComparisonSelectionNotice(conflict);
      return;
    }

    const nextCompareList = addComparisonSelection(compareList, item);
    if (nextCompareList === compareList) {
      return;
    }

    setComparisonSelectionNotice("");
    setAiAnalysis({ status: AI_ANALYSIS_STATUS.idle, explanation: "" });
    setCompareList(nextCompareList);
    loadBenchmarks(item.id);
    loadComparisonDetail(item);
  };

  const removeFromCompare = (id) => {
    setComparisonSelectionNotice("");
    setAiAnalysis({ status: AI_ANALYSIS_STATUS.idle, explanation: "" });
    setCompareList((prev) => removeComparisonSelection(prev, id));

    setComparisonDetailState((prev) =>
      removeComparisonDetail(prev, id),
    );

    benchmarkRequestIdsRef.current = {
      ...benchmarkRequestIdsRef.current,
      [id]: (benchmarkRequestIdsRef.current[id] || 0) + 1,
    };

    setBenchmarkStates((prev) => {
      return removeBenchmarkState(prev, id);
    });
  };

  const clearComparison = () => {
    setComparisonSelectionNotice("");
    setAiAnalysis({ status: AI_ANALYSIS_STATUS.idle, explanation: "" });
    setCompareList(clearComparisonSelection());
    setComparisonDetailState(createComparisonDetailState());

    benchmarkRequestIdsRef.current = Object.fromEntries(
      Object.entries(benchmarkRequestIdsRef.current).map(([id, requestId]) => [
        id,
        requestId + 1,
      ]),
    );
    setBenchmarkStates({});
  };

  const loadBuildConversation = (requestToken, cpuId, gpuId) => {
    if (
      typeof cpuId !== "number" ||
      typeof gpuId !== "number" ||
      cpuId <= 0 ||
      gpuId <= 0
    ) {
      return;
    }

    const requestId = buildConversationGuardRef.current.begin();

    setBuildChatState((prev) =>
      startBuildChatConversationLoad(prev, requestToken)
    );

    requestBuildConversation(cpuId, gpuId)
      .then((conversation) =>
        requestBuildConversationMessages(conversation.id).then((messages) => ({
          conversation,
          messages,
        }))
      )
      .then(({ conversation, messages }) => {
        if (!buildConversationGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        buildConversationIdRef.current = conversation.id;
        setBuildChatState((prev) =>
          completeBuildChatConversationLoad(
            prev,
            conversation.id,
            messages,
            requestToken
          )
        );
      })
      .catch((error) => {
        if (!buildConversationGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        console.error("Failed to load the build conversation:", error);
        setBuildChatState((prev) =>
          failBuildChatConversationLoad(prev, error, requestToken)
        );
      });
  };

  const restoreBuildConversationForSlot = (type, detail) => {
    /* The build chat conversation is a CPU+GPU feature (M1). The four M2
       slots must not enter it: the 2-slot pairing would otherwise post the
       wrong detail as the GPU.

       M2.5 Task 6 (F6): read the live ref mirror, not the render-scope
       buildDetailState, so a slot that resolves after its partner committed
       pairs against the current detail instead of a stale snapshot. */
    const restore = resolveBuildChatRestore(
      buildDetailStateRef.current,
      type,
      detail,
      buildUserContext,
    );

    if (!restore) {
      return;
    }

    loadBuildConversation(restore.token, restore.cpuId, restore.gpuId);
  };

  const getBuildGuard = (type) => {
    if (type === "GPU") {
      return buildGpuGuardRef.current;
    }

    if (type === "RAM") {
      return buildRamGuardRef.current;
    }

    if (type === "STORAGE") {
      return buildStorageGuardRef.current;
    }

    if (type === "MOTHERBOARD") {
      return buildMotherboardGuardRef.current;
    }

    if (type === "PSU") {
      return buildPsuGuardRef.current;
    }

    return buildCpuGuardRef.current;
  };

  const loadBuildSlotDetail = (type, hardwareId) => {
    const guard = getBuildGuard(type);
    const requestId = guard.begin();

    applyBuildDetailState(
      startBuildDetailRequest(buildDetailStateRef.current, type, requestId),
    );

    requestHardwareDetail(hardwareId)
      .then((data) => {
        if (!guard.isCurrent(requestId)) {
          return;
        }

        applyBuildDetailState(
          completeBuildDetailRequest(
            buildDetailStateRef.current,
            type,
            requestId,
            data,
          ),
        );

        restoreBuildConversationForSlot(type, data);
      })
      .catch((error) => {
        if (!guard.isCurrent(requestId)) {
          return;
        }

        console.error("Failed to load build hardware detail:", error);
        applyBuildDetailState(
          failBuildDetailRequest(
            buildDetailStateRef.current,
            type,
            requestId,
            `Failed to load ${type} details for the build configuration.`,
          ),
        );
      });
  };

  const getNextBuildChatToken = (changes = {}) =>
    getBuildChatToken({
      ...buildChatSnapshot,
      ...changes,
    });

  const resetBuildChat = (nextBuildToken) => {
    buildChatGuardRef.current.invalidate();
    buildConversationGuardRef.current.invalidate();
    buildConversationIdRef.current = null;
    setBuildChatState(createBuildChatState(nextBuildToken));
  };

  const addToBuild = (hardware) => {
    if (!BUILD_SLOTS.includes(hardware?.type)) {
      return;
    }

    const alreadySelected =
      getBuildSelection(buildConfig, hardware.type)?.id === hardware.id;

    if (!alreadySelected) {
      /* Only CPU/GPU changes belong to the chat token; other slots must
         not map onto gpuId (would wipe the conversation and collide). */
      const chatSlotKey = getBuildChatSlotKey(hardware.type);
      if (chatSlotKey) {
        resetBuildChat(
          getNextBuildChatToken({
            [chatSlotKey]: hardware.id,
          })
        );
      }
    }

    setBuildConfig((prev) => setBuildComponent(prev, hardware));

    if (!alreadySelected) {
      loadBuildSlotDetail(hardware.type, hardware.id);
    }
  };

  /* M5: Apply in the optimizer panel. Full addToBuild parity (chat token
     reset + setBuildConfig + loadBuildSlotDetail). The suggested id may not
     be in any loaded catalog slice: look it up in already-loaded state
     (build details, catalog page), else fetch the detail by id. Detail
     payloads carry uppercase types ("CPU"/"GPU") satisfying setBuildComponent. */
  const handleApplySwap = (slotKey, hardwareId) => {
    const type = slotKey === "cpu" ? "CPU" : slotKey === "gpu" ? "GPU" : null;
    if (!type || hardwareId == null) {
      return;
    }
    setApplyError(null);

    const loaded =
      getBuildSlotDetail(buildDetailState, type)?.id === hardwareId
        ? getBuildSlotDetail(buildDetailState, type)
        : hardware.find((item) => item.id === hardwareId && item.type === type);

    if (loaded) {
      addToBuild(loaded);
    } else {
      requestHardwareDetail(hardwareId)
        .then((data) => {
          if (data) {
            addToBuild(data);
          } else {
            setApplyError("Could not load details for the suggested part. Try again.");
          }
        })
        .catch(() => {
          setApplyError("Could not load details for the suggested part. Try again.");
        });
    }
  };

  const retryBuildSlot = (type) => {
    const selection = getBuildSelection(buildConfig, type);

    if (!selection) {
      return;
    }

    loadBuildSlotDetail(type, selection.id);
  };

  const clearBuildSlot = (type) => {
    getBuildGuard(type).invalidate();
    /* CPU/GPU clears reset the chat token; the four M2 slots must not
       touch it (getBuildChatSlotKey returns null for them). */
    const chatSlotKey = getBuildChatSlotKey(type);
    if (chatSlotKey) {
      resetBuildChat(
        getNextBuildChatToken({
          [chatSlotKey]: null,
        })
      );
    }

    setBuildConfig((prev) => clearBuildComponent(prev, type));
    applyBuildDetailState(clearBuildSlotDetail(buildDetailStateRef.current, type));
  };

  const changeBuildUseCase = (value) => {
    if (value === buildUserContext.useCase) {
      return;
    }

    const next = setBuildUseCase(buildUserContext, value);

    if (next === buildUserContext) {
      return;
    }

    resetBuildChat(
      getNextBuildChatToken({
        useCase: next.useCase,
        resolution: next.resolution,
      })
    );
    setBuildUserContext(next);
  };

  const changeBuildResolution = (value) => {
    if (value === buildUserContext.resolution) {
      return;
    }

    const next = setBuildResolution(buildUserContext, value);

    if (next === buildUserContext) {
      return;
    }

    resetBuildChat(
      getNextBuildChatToken({
        useCase: next.useCase,
        resolution: next.resolution,
      })
    );
    setBuildUserContext(next);
  };

  const browseForBuildType = (type) => {
    setManufacturerFilter("All");
    setSearch("");
    changeHardwareTypeFilter(type);

    scrollToSection("explore-top");
  };

  const returnToCatalog = () => {
    detailGuardRef.current.invalidate();
    chatGuardRef.current.invalidate();
    const catalogState = returnToCatalogState({
      selected: selectedHardware,
      view: detailView,
      loading: detailLoading,
      error: detailError,
    });
    setSelectedHardware(catalogState.selected);
    setDetailError(catalogState.error);
    setDetailLoading(catalogState.loading);
    setDetailView(catalogState.view);

    scrollToSection("explore-top");
  };

  const compareSelectedHardware = () => {
    if (!selectedHardware) {
      return;
    }

    const comparisonAction = getDetailComparisonAction(
      compareList,
      selectedHardware.id
    );

    if (comparisonAction.alreadySelected || comparisonAction.comparisonFull) {
      return;
    }

    addToCompare(selectedHardware);

    if (comparisonAction.shouldNavigateToComparison) {
      chatGuardRef.current.invalidate();
      setSelectedHardware(null);
      setDetailView(false);
      scrollToSection("compare");
    }
  };

  const loadHardwareCatalog = (type) => {
    const requestId = catalogGuardRef.current.begin();

    requestHardwareCatalog(type)
      .then((items) => {
        if (!catalogGuardRef.current.isCurrent(requestId)) {
          return;
        }

        setHardware(items);
        setHardwareLoading(false);
      })
      .catch((error) => {
        if (!catalogGuardRef.current.isCurrent(requestId)) {
          return;
        }

        console.error("Failed to load hardware catalog:", error);
        setHardwareError("Hardware catalog could not be loaded.");
        setHardwareLoading(false);
      });
  };

  /* M2.5 Task 2: when the category changes, the previous manufacturer
     selection may not exist in the new category's vendor set. A stale
     selection would silently produce an empty catalog, so it resets to
     "All" unless it is still a live option. The fetch effects below depend
     on manufacturerFilter, so this reset re-issues the narrowed query. */
  const changeHardwareTypeFilter = (type) => {
    setHardwareTypeFilter(type);
    setManufacturerFilter((current) =>
      getNextManufacturerFilter(
        current,
        deriveManufacturerOptions(hardwareFacets?.manufacturers)
      )
    );
    setHardwareLoading(true);
    setHardwareError("");
    setCardSpecsById({});
    cardSpecRequestIdsRef.current = {};
    loadHardwareCatalog(type);
  };

  useEffect(() => {
    loadHardwareCatalog("All");
  }, []);

  /* Server-driven catalog pages (1.3): keep the total accurate and load facet
     counts whenever the filter set changes. The effect follows the established
     AbortController idiom — a stale response can never overwrite a newer one,
     and cleanup aborts the in-flight request. The base list still flows through
     loadHardwareCatalog so the card grid behaves exactly as before; these fetch
     only the metadata that page needs (total + facet counts). */
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    requestHardwareCatalogPage(
      hardwareTypeFilter,
      {
        q: search,
        manufacturer: manufacturerFilter,
        verified: verifiedOnlyFilter ? 1 : 0,
      },
      (url, options) => fetch(url, { ...options, signal })
    )
      .then(({ totalCount }) => {
        setHardwareTotalCount(totalCount);
      })
      .catch(() => {
        // The whole-catalog default load above still covers the grid; a lost
        // total only degrades the readout, never the page.
      });

    requestHardwareFacets(
      {
        type: hardwareTypeFilter,
        q: search,
        manufacturer: manufacturerFilter,
        verified: verifiedOnlyFilter ? 1 : 0,
      },
      (url, options) => fetch(url, { ...options, signal })
    )
      .then((facets) => {
        setHardwareFacets(facets);
        /* Merge, don't overwrite: the endpoint scopes `types` to the active
           type filter, so a GPU-filtered response would otherwise erase the
           CPU count (and vice versa) that the hero quick-paths display. */
        setTypeFacetCounts((prev) => mergeTypeFacetCounts(prev, facets.types));
      })
      .catch(() => {});

    return () => controller.abort();
  }, [hardwareTypeFilter, search, manufacturerFilter, verifiedOnlyFilter]);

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

  useEffect(() => {
    fetch(apiUrl("/sources"))
      .then((response) => assertSuccessfulResponse(response).json())
      .then((sources) => {
        if (!Array.isArray(sources)) {
          return;
        }

        const byId = {};
        sources.forEach((source) => {
          const normalized = normalizeSource(source);
          if (normalized?.id != null) {
            byId[normalized.id] = normalized;
          }
        });
        setSourcesById(byId);
      })
      .catch((error) => {
        // The registry only enriches attribution; its absence is not fatal.
        console.error("Failed to load source registry:", error);
      });
  }, []);

  useEffect(() => {
    if (!selectedHardware) {
      return;
    }

    const detail = document.querySelector(".hardware-detail");
    detail?.scrollIntoView({
      behavior: getScrollBehavior(),
      block: "start",
    });
    detail?.querySelector("h2")?.focus({ preventScroll: true });
  }, [selectedHardware]);

  useEffect(() => {
    setVisibleCount(12);
  }, [search, manufacturerFilter, hardwareTypeFilter, catalogSort]);

  const normalizeSearch = (text) => {
    return text
      .toLowerCase()
      .replace(/[-_]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  };

  const filteredHardware = hardware.filter((item) => {
    const matchesSearch = normalizeSearch(item.name).includes(
      normalizeSearch(search)
    );

    const matchesManufacturer =
      manufacturerFilter === "All" ||
      item.manufacturer === manufacturerFilter;

    return matchesSearch && matchesManufacturer;
  });

  /* Ordering is a pure view concern on the already-filtered client set (see
     catalogSort.js); the backend still owns filtering and totals. */
  const sortedHardware = sortCatalogItems(filteredHardware, catalogSort);

  /* Server-provided total for the active filters, degraded gracefully to the
     client-visible set so the readout never shows a larger number than we can
     render. The server total is authoritative when present. */
  const catalogTotalCount =
    hardwareTotalCount > 0 ? hardwareTotalCount : filteredHardware.length;
  const catalogResultSummary = getCatalogResultSummary({
    loading: hardwareLoading,
    error: hardwareError,
    visibleCount,
    totalCount: catalogTotalCount,
    manufacturerFilter,
    typeFilter: hardwareTypeFilter,
  });

  const catalogReadout = getCatalogReadout({
    totalCount: catalogTotalCount,
    manufacturerFilter,
    typeFilter: hardwareTypeFilter,
  });

  const comparisonSummary = getComparisonSelectionSummary(compareList);

  /* Facet counts from the backend for the current filter set, keyed by value
     so the manufacturer buttons can show what each filter would find next.
     Type counts come from merged state (see the facets effect): the endpoint
     scopes `types` to the active filter, so overwriting would blank the
     other type's count in the hero quick-paths. */
  const manufacturerFacetCounts = {};
  if (hardwareFacets?.manufacturers) {
    hardwareFacets.manufacturers.forEach((facet) => {
      manufacturerFacetCounts[facet.value] = facet.count;
    });
  }

  /* M2.5 Task 2: manufacturer options come from the live facet data for the
     active category (the backend counts each facet without its own filter,
     so the list stays complete while a vendor is selected). No vendor name
     is ever invented here. */
  const manufacturerOptions = deriveManufacturerOptions(
    hardwareFacets?.manufacturers
  );

  const typeFacetCounts = typeFacetCountsState;

  useEffect(() => {
    const visibleCards = sortedHardware.slice(0, visibleCount);

    visibleCards.forEach((item) => {
      if (item.type !== "GPU") {
        return;
      }

      if (cardSpecsById[item.id] !== undefined) {
        return;
      }

      if (cardSpecRequestIdsRef.current[item.id]) {
        return;
      }

      const requestId =
        (cardSpecRequestIdsRef.current[item.id] || 0) + 1;
      cardSpecRequestIdsRef.current = {
        ...cardSpecRequestIdsRef.current,
        [item.id]: requestId,
      };

      fetch(apiUrl(`/hardware/${item.id}`))
        .then((response) => {
          return assertSuccessfulResponse(response).json();
        })
        .then((data) => {
          validateHardwareDetailPayload(data, item.id);

          if (cardSpecRequestIdsRef.current[item.id] !== requestId) {
            return;
          }

          setCardSpecsById((prev) => ({
            ...prev,
            [item.id]: data.specifications || {},
          }));
        })
        .catch((error) => {
          if (cardSpecRequestIdsRef.current[item.id] !== requestId) {
            return;
          }

          console.error("Failed to load card specifications:", error);
          setCardSpecsById((prev) => ({
            ...prev,
            [item.id]: null,
          }));
        });
    });
  }, [sortedHardware, visibleCount, cardSpecsById]);

  const comparisonInsights = isGpuComparison
    ? buildGpuInsightsFromStatus(
        gpuComparisonStatus,
        gpuComparisonPayload,
        compareDetails,
        GPU_METRICS,
      )
    : calculateComparisonInsights(
        compareDetails,
        benchmarkStates,
      );
  const benchmarkComparison = getBenchmarkComparisonData(
    compareDetails,
    benchmarkStates,
  );
  const comparisonFacts = buildComparisonFacts(
    compareDetails,
    benchmarkStates,
  );
  const decisionSummary = buildComparisonDecisionSummary(
    compareDetails,
    benchmarkStates,
  );

  const comparisonSourceSummaries = compareDetails.map((hardware) => ({
    hardwareId: hardware.id,
    name: hardware.name,
    ...summarizeHardwareSources(specProvenanceById[hardware.id]),
  }));

  const generateAiAnalysis = () => {
    if (!comparisonFacts) {
      return;
    }

    setAiAnalysis({ status: AI_ANALYSIS_STATUS.loading, explanation: "" });
    requestComparisonExplanation(comparisonFacts)
      .then((explanation) => {
        setAiAnalysis({ status: AI_ANALYSIS_STATUS.success, explanation });
      })
      .catch((error) => {
        console.error("Failed to generate AI analysis:", error);
        setAiAnalysis({ status: AI_ANALYSIS_STATUS.error, explanation: "" });
      });
  };

  const askHardwareChat = (question) => {
    const trimmedQuestion = (question ?? "").trim();
    if (!trimmedQuestion || !selectedHardware) {
      return;
    }

    const requestId = chatGuardRef.current.begin();
    const context = buildHardwareChatContext(
      selectedHardware,
      benchmarkStates[selectedHardware.id]?.results ?? []
    );

    setHardwareChatState((prev) =>
      startHardwareChatRequest(prev, trimmedQuestion)
    );

    requestHardwareChatAnswer(context, trimmedQuestion)
      .then((answer) => {
        if (!chatGuardRef.current.isCurrent(requestId)) {
          return;
        }

        setHardwareChatState((prev) =>
          completeHardwareChatRequest(prev, answer)
        );
      })
      .catch((error) => {
        if (!chatGuardRef.current.isCurrent(requestId)) {
          return;
        }

        console.error("Failed to get hardware chat answer:", error);
        setHardwareChatState((prev) =>
          failHardwareChatRequest(prev, error)
        );
      });
  };

  const saveBuildChatTurn = (requestToken, question, result) => {
    const cpuId = buildCpuDetail?.id ?? null;
    const gpuId = buildGpuDetail?.id ?? null;
    const requestId = buildConversationGuardRef.current.begin();

    let turn;

    try {
      turn = buildBuildTurnPayload(question, result);
    } catch (error) {
      console.error("Failed to save the build conversation:", error);
      setBuildChatState((prev) =>
        failBuildChatConversationSave(prev, error, requestToken)
      );
      return;
    }

    ensureBuildConversation(buildConversationIdRef.current, cpuId, gpuId)
      .then((conversationId) => {
        buildConversationIdRef.current = conversationId;
        return appendBuildConversationTurn(conversationId, turn);
      })
      .then(() => {
        if (!buildConversationGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        setBuildChatState((prev) =>
          completeBuildChatConversationSave(
            prev,
            buildConversationIdRef.current,
            requestToken
          )
        );
      })
      .catch((error) => {
        if (!buildConversationGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        console.error("Failed to save the build conversation:", error);
        setBuildChatState((prev) =>
          failBuildChatConversationSave(prev, error, requestToken)
        );
      });
  };

  const askBuildChat = (question) => {
    if (!buildChatReady || isBuildChatBusy(buildChatState)) {
      return;
    }

    let payload;

    try {
      payload = buildChatPayload(
        buildCpuDetail,
        buildGpuDetail,
        buildUserContext,
        question,
        getBuildBenchmarksBySlot(),
        buildChatState.messages,
        buildBuildChatCompatibilityDigest(buildCompatibility, buildSlotIds),
      );
    } catch (error) {
      setBuildChatState((prev) =>
        failBuildChatRequest(prev, error, prev.buildToken)
      );
      return;
    }

    const requestId = buildChatGuardRef.current.begin();
    const requestToken = buildChatToken;

    setBuildChatState((prev) =>
      startBuildChatRequest(prev, payload.question, requestToken),
    );

    requestBuildChatAnswer(payload)
      .then((result) => {
        if (!buildChatGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        setBuildChatState((prev) =>
          completeBuildChatRequest(
            prev,
            result.answer,
            requestToken,
            result.evidence,
            result.analysis
          )
        );

        saveBuildChatTurn(requestToken, payload.question, result);
      })
      .catch((error) => {
        if (!buildChatGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        console.error("Failed to get build chat answer:", error);
        setBuildChatState((prev) =>
          failBuildChatRequest(prev, error, requestToken)
        );
      });
  };

  const retryBuildChat = () => {
    askBuildChat(buildChatState.pendingQuestion);
  };

  const clearStoredBuildConversation = (requestToken) => {
    const conversationId = buildConversationIdRef.current;

    if (conversationId === null) {
      return;
    }

    const requestId = buildConversationGuardRef.current.begin();

    resetBuildConversationMessages(conversationId)
      .then(() => {
        if (!buildConversationGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        setBuildChatState((prev) =>
          completeBuildChatConversationSave(prev, conversationId, requestToken)
        );
      })
      .catch((error) => {
        if (!buildConversationGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        console.error("Failed to start a new build conversation:", error);
        setBuildChatState((prev) =>
          failBuildChatConversationReset(prev, error, requestToken)
        );
      });
  };

  const retryBuildConversation = () => {
    const conversationError = getBuildChatConversationError(buildChatState);

    if (
      conversationError?.kind ===
      BUILD_CHAT_CONVERSATION_ERROR_KIND.save
    ) {
      const turn = getLastBuildChatTurn(buildChatState);

      if (turn) {
        saveBuildChatTurn(buildChatToken, turn.question, turn);
      }

      return;
    }

    if (
      conversationError?.kind ===
      BUILD_CHAT_CONVERSATION_ERROR_KIND.reset
    ) {
      clearStoredBuildConversation(buildChatToken);
      return;
    }

    loadBuildConversation(buildChatToken);
  };

  const startNewBuildChat = () => {
    const requestToken = buildChatToken;

    buildChatGuardRef.current.invalidate();
    buildConversationGuardRef.current.invalidate();
    setBuildChatState((prev) => resetBuildChatConversation(prev));
    clearStoredBuildConversation(requestToken);
  };

  const comparisonSpecRows = buildComparisonSpecRows(compareDetails);

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <nav className="navbar" aria-label="Primary">
        <div className="logo">SPECTRA</div>

        <div className="nav-links">
          <a href="#explore" className="nav-link" onClick={() => setIntelligenceView(false)}>
            Explore
          </a>

          <a href="#compare" className="nav-link" onClick={() => setIntelligenceView(false)}>
            Compare
          </a>

          <a href="#build" className="nav-link" onClick={() => setIntelligenceView(false)}>
            Build
          </a>

          <button
            type="button"
            className="nav-link nav-link-button"
            aria-pressed={intelligenceView}
            onClick={() => setIntelligenceView(true)}
          >
            Intelligence
          </button>

          <a href="#about" className="nav-link" onClick={() => setIntelligenceView(false)}>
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
              onClick={() => setIntelligenceView(false)}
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

      <section id="explore" className="hardware-section">
        <div className="section-head" id="explore-top-wrap">
          <div className="section-head-text">
            <p className="eyebrow">CATALOG</p>

            <h2 id="explore-top" tabIndex={-1} className={detailView || intelligenceView ? "detail-hidden" : ""}>
              Explore Hardware
            </h2>
          </div>

          <p className="section-head-meta" role="status">
            {hardwareLoading ? "Updating" : "Live"}
          </p>
        </div>

        <div className="catalog-command">
          <div
            className="filter-buttons filter-buttons-type"
            role="group"
            aria-label="Filter hardware by type"
          >
            {HARDWARE_TYPES.map((type) => {
              const filterState = getCatalogFilterState(
                type,
                hardwareTypeFilter
              );

              const facetCount =
                type === "All" ? null : typeFacetCounts[type];

              return (
                <button
                  type="button"
                  key={type}
                  className={filterState.className}
                  aria-pressed={filterState.pressed}
                  onClick={() => changeHardwareTypeFilter(type)}
                >
                  {type === "All" ? "All hardware" : type}
                  {facetCount != null && (
                    <span className="filter-facet-count" aria-hidden="true">
                      {facetCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div
            className="filter-buttons"
            role="group"
            aria-label="Filter hardware by manufacturer"
          >
            {manufacturerOptions.map((manufacturer) => {
              const filterState = getCatalogFilterState(
                manufacturer,
                manufacturerFilter
              );

              const facetCount =
                manufacturer === "All"
                  ? null
                  : manufacturerFacetCounts[manufacturer];

              return (
                <button
                  type="button"
                  key={manufacturer}
                  className={filterState.className}
                  aria-pressed={filterState.pressed}
                  onClick={() => setManufacturerFilter(manufacturer)}
                >
                  {manufacturer}
                  {facetCount != null && (
                    <span className="filter-facet-count" aria-hidden="true">
                      {facetCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* M3.2 Task 5: the verified toggle is a cross-cutting lifecycle
              filter, not a facet dimension, so it sits outside the
              manufacturer group and carries no facet count. */}
          <div
            className="filter-buttons filter-buttons-verified"
            role="group"
            aria-label="Filter hardware by verification status"
          >
            <button
              type="button"
              className={
                verifiedOnlyFilter
                  ? "filter-button active"
                  : "filter-button"
              }
              aria-pressed={verifiedOnlyFilter}
              onClick={() => setVerifiedOnlyFilter((current) => !current)}
            >
              Verified only
            </button>
          </div>

          <div className="catalog-command-sort">
            <label className="catalog-sort-label" htmlFor="catalog-sort">
              Sort
            </label>

            <select
              id="catalog-sort"
              className="catalog-sort-select"
              value={catalogSort}
              aria-describedby="catalog-sort-scope"
              onChange={(event) => setCatalogSort(event.target.value)}
            >
              {CATALOG_SORTS.map((sort) => (
                <option key={sort.key} value={sort.key}>
                  {sort.label}
                </option>
              ))}
            </select>
            <span className="sr-only" id="catalog-sort-scope">
              Applies to the records currently shown on this page. The server
              decides which records are listed.
            </span>
          </div>
        </div>

        <div className="catalog-readout" aria-live="polite" id="catalog-count">
          <div className="catalog-readout-figure">
            <span className="catalog-readout-value">
              {formatSignalCount(catalogReadout.value)}
            </span>
            <span className="catalog-readout-label">{catalogReadout.label}</span>
          </div>

          <span className="catalog-readout-meta">
            {catalogReadout.meta ? `${catalogReadout.meta} · ` : ""}
            {catalogResultSummary}
          </span>
        </div>

        <div
          className={detailView || intelligenceView ? "catalog-content detail-hidden" : "catalog-content"}
          aria-busy={hardwareLoading}
        >
          {hardwareLoading ? (
            <div
              className="hardware-grid hardware-grid-skeleton"
              role="status"
              aria-live="polite"
            >
              <span className="sr-only">
                Loading the catalog: fetching verified hardware records.
              </span>

              {Array.from({ length: 6 }, (_, index) => (
                <div
                  className="skeleton-row"
                  key={index}
                  aria-hidden="true"
                >
                  <span className="skeleton-block" />
                  <span className="skeleton-block skeleton-block-title" />
                  <span className="skeleton-block" />
                </div>
              ))}
            </div>
          ) : hardwareError ? (
            <div className="catalog-state catalog-state-error" role="alert">
              <h3>Catalog unavailable</h3>
              <p>{hardwareError}</p>
              <button
                type="button"
                className="secondary-button"
                onClick={() => window.location.reload()}
              >
                Try Again
              </button>
            </div>
          ) : sortedHardware.length === 0 ? (
            <div className="hardware-empty">
              <span className="hardware-empty-icon" aria-hidden="true">
                ◈
              </span>

              <h3>No hardware found</h3>

              <p>
                Try another search term or change your filter.
              </p>

              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setSearch("");
                  setManufacturerFilter("All");
                  setHardwareTypeFilter("All");
                }}
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="hardware-grid">
              {sortedHardware
                .slice(0, visibleCount)
                .map((item) => {
                  const buildAction = getBuildComponentAction(buildConfig, item);
                  const inComparison = compareList.some(
                    (hardware) => hardware.id === item.id
                  );
                  const comparisonFull = !inComparison && compareList.length >= 2;

                  /* Spec-strip state (Phase E3): the cache holds undefined
                     (fetch in flight), null (fetch failed) or the specs
                     object (loaded, possibly empty). Each state renders
                     honestly: pending shows the skeleton, a failed fetch
                     offers a retry, loaded-but-empty says so. CPUs carry
                     catalog-identity data instead of a fabricated strip. */
                  const specState =
                    item.type === "GPU"
                      ? cardSpecsById[item.id] === undefined
                        ? "pending"
                        : cardSpecsById[item.id] === null
                          ? "failed"
                          : "loaded"
                      : "catalog-only";
                  const cardSpecRows =
                    specState === "loaded"
                      ? getCatalogRowSpecs(
                          item.type,
                          cardSpecsById[item.id],
                          item
                        )
                      : [];
                  const specEmpty =
                    specState === "loaded" && cardSpecRows.length === 0;
                  /* M3.2: the chip mirrors the verified contract; absent on
                     legacy rows without lifecycle columns. */
                  const verifiedChip = getVerifiedChip(item);

                  return (
                    <article
                      className={`hardware-card ${
                        inComparison ? "in-comparison" : ""
                      }`}
                      key={item.id}
                    >
                      <button
                        type="button"
                        className="hardware-card-main"
                        onClick={() => showHardwareDetail(item.id)}
                      >
                        <span className="hardware-card-kicker">
                          {item.type || "CPU"}
                          {/* M3.2: verified-published rows carry the chip;
                              the helper mirrors the server contract and
                              earns nothing on half-verified rows. */}
                          {verifiedChip && (
                            <span className="hardware-card-verified-chip">
                              {verifiedChip}
                            </span>
                          )}
                        </span>
                        <h3>{item.name}</h3>
                        <span className="hardware-card-manufacturer">
                          {item.manufacturer}
                        </span>

                        {specState === "loaded" && cardSpecRows.length > 0 ? (
                          <div className="hardware-card-specs">
                            {cardSpecRows.map((row) => (
                              <span key={row.label}>
                                <em>{row.label}</em>
                                <strong>{row.value}</strong>
                              </span>
                            ))}
                          </div>
                        ) : specState === "pending" ? (
                          <div className="hardware-card-specs hardware-card-specs-pending">
                            <span>
                              <em>Specs</em>
                              <strong aria-hidden="true">····</strong>
                              <span className="sr-only">Loading specifications</span>
                            </span>
                          </div>
                        ) : specState === "failed" ? (
                          <div className="hardware-card-specs hardware-card-specs-failed">
                            <span>
                              <em>Specs</em>
                              <strong>Unavailable</strong>
                            </span>
                          </div>
                        ) : specEmpty ? (
                          <div className="hardware-card-specs hardware-card-specs-identity">
                            <span>
                              <em>Specs</em>
                              <strong>Not listed</strong>
                            </span>
                          </div>
                        ) : (
                          <div className="hardware-card-specs hardware-card-specs-identity">
                            <span>
                              <em>Class</em>
                              <strong>{item.type || "CPU"}</strong>
                            </span>
                            <span>
                              <em>Maker</em>
                              <strong>{item.manufacturer}</strong>
                            </span>
                          </div>
                        )}

                        <span className="hardware-card-action">
                          View specifications <span aria-hidden="true">→</span>
                        </span>
                      </button>

                      <div className="hardware-card-actions">
                        {isComparisonSupported(item.type) && (
                          <button
                            type="button"
                            className={`compare-button ${inComparison ? "added" : ""}`}
                            aria-pressed={inComparison}
                            aria-label={
                              inComparison
                                ? `Remove ${item.name} from comparison`
                                : `Add ${item.name} to comparison`
                            }
                            onClick={(event) => {
                              event.stopPropagation();
                              if (inComparison) {
                                removeFromCompare(item.id);
                                return;
                              }
                              addToCompare(item);
                            }}
                            disabled={comparisonFull}
                          >
                            {inComparison
                              ? "✓ In Comparison"
                              : comparisonFull
                                ? "Comparison Full"
                                : "Compare"}
                          </button>
                        )}

                        {buildAction.isBuildSlot && (
                          <button
                            type="button"
                            className={`build-button ${
                              buildAction.alreadySelected ? "added" : ""
                            }`}
                            aria-pressed={buildAction.alreadySelected}
                            aria-label={
                              buildAction.alreadySelected
                                ? `${item.name} is selected in the build`
                                : `Add ${item.name} to the build`
                            }
                            onClick={(event) => {
                              event.stopPropagation();
                              addToBuild(item);
                            }}
                          >
                            {buildAction.actionLabel}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
            </div>
          )}
        </div>

        {!detailView && visibleCount < sortedHardware.length && (
          <div className="load-more-container">
            <button
              type="button"
              className="secondary-button load-more-button"
              onClick={() =>
                setVisibleCount((prev) =>
                  Math.min(prev + 12, sortedHardware.length)
                )
              }
            >
              Load more hardware
            </button>
          </div>
        )}

        {!detailView && detailLoading && (
          <p className="detail-status" role="status" aria-live="polite">
            Loading hardware details...
          </p>
        )}

        {!detailView && detailError && (
          <p className="detail-error" role="alert">
            {detailError}
          </p>
        )}

        {detailView && detailLoading && (
          <div className="detail-state" role="status" aria-live="polite">
            <span className="state-spinner" aria-hidden="true" />
            <strong>Loading hardware details</strong>
            <span>Fetching verified specifications and benchmark data.</span>
          </div>
        )}

        {detailView && detailError && !selectedHardware && (
          <div className="detail-state detail-state-error" role="alert">
            <strong>Hardware details unavailable</strong>
            <span>{detailError}</span>
            <button
              type="button"
              className="secondary-button"
              onClick={returnToCatalog}
            >
              Back to catalog
            </button>
          </div>
        )}

        {detailView && selectedHardware && (
          selectedHardware.type === "GPU" ? (
            <GpuHardwareDetail
              hardware={selectedHardware}
              buildAction={getBuildComponentAction(buildConfig, selectedHardware)}
              onBack={returnToCatalog}
              onAddToBuild={() => addToBuild(selectedHardware)}
              onOpenFit={() => setShowFit(true)}
              provenance={specProvenanceById[selectedHardware.id]}
            />
          ) : selectedHardware.type === "RAM" ||
            selectedHardware.type === "STORAGE" ||
            selectedHardware.type === "MOTHERBOARD" ||
            selectedHardware.type === "PSU" ? (
            <GenericCategoryDetailView
              hardware={selectedHardware}
              buildAction={getBuildComponentAction(buildConfig, selectedHardware)}
              onBack={returnToCatalog}
              onAddToBuild={() => addToBuild(selectedHardware)}
              onOpenFit={() => setShowFit(true)}
              provenance={specProvenanceById[selectedHardware.id]}
            />
          ) : (
            <CpuDetailView
              hardware={selectedHardware}
              benchmarkState={benchmarkStates[selectedHardware.id]}
              compareList={compareList}
              buildAction={getBuildComponentAction(buildConfig, selectedHardware)}
              onBack={returnToCatalog}
              onCompare={compareSelectedHardware}
              onAddToBuild={() => addToBuild(selectedHardware)}
              onOpenFit={() => setShowFit(true)}
              detailError={detailError}
              chatState={hardwareChatState}
              onAskQuestion={askHardwareChat}
              provenance={specProvenanceById[selectedHardware.id]}
              sourcesById={sourcesById}
            />
          )
        )}

        {showFit && selectedHardware && (
          <HardwareFitModal
            hardwareId={selectedHardware.id}
            hardwareName={selectedHardware.name}
            hardwareType={selectedHardware.type}
            onClose={() => setShowFit(false)}
          />
        )}

        <BuildConfigurationSection
          buildConfig={buildConfig}
          buildDetailState={buildDetailState}
          buildBenchmarkStates={buildBenchmarkStates}
          buildUserContext={buildUserContext}
          buildChatReady={buildChatReady}
          buildChatState={buildChatState}
          buildChatContextSummary={buildChatContextSummary}
          compatibility={buildCompatibility}
          onSelectType={browseForBuildType}
          onClearSlot={clearBuildSlot}
          onRetrySlot={retryBuildSlot}
          onUseCaseChange={changeBuildUseCase}
          onResolutionChange={changeBuildResolution}
          onAskBuildQuestion={askBuildChat}
          onRetryBuildChat={retryBuildChat}
          onNewBuildChat={startNewBuildChat}
          onRetryBuildConversation={retryBuildConversation}
        />

        <section
          id="compare"
          className={`comparison-section ${detailView || intelligenceView ? "detail-hidden" : ""}`}
          aria-labelledby="compare-title"
        >
          <div className="section-head">
            <div className="section-head-text">
              <p className="eyebrow">HARDWARE COMPARISON</p>

              <h2 id="compare-title">{comparisonSummary.heading}</h2>
            </div>

            <p className="section-head-status" role="status">
              {comparisonSummary.status}
            </p>
          </div>

          {compareList.length === 0 ? (
            <div className="comparison-empty" data-testid="comparison-empty">
              <div className="comparison-slots" role="list">
                <div className="comparison-slot" role="listitem">
                  <div className="comparison-slot-head">
                    <span className="comparison-slot-index">01</span>
                    <span className="comparison-slot-status">Empty</span>
                  </div>
                  <HardwareSlotVisual kind="cpu" />
                  <div className="comparison-slot-copy">
                    <strong>Slot A</strong>
                    <span>Choose a CPU or GPU from Explore Hardware.</span>
                  </div>
                  <a className="comparison-slot-action" href="#explore">
                    Browse catalog <span aria-hidden="true">→</span>
                  </a>
                </div>

                <div className="comparison-slot" role="listitem">
                  <div className="comparison-slot-head">
                    <span className="comparison-slot-index">02</span>
                    <span className="comparison-slot-status">Empty</span>
                  </div>
                  <HardwareSlotVisual kind="gpu" />
                  <div className="comparison-slot-copy">
                    <strong>Slot B</strong>
                    <span>The second selection completes the pair.</span>
                  </div>
                  <a className="comparison-slot-action" href="#explore">
                    Browse catalog <span aria-hidden="true">→</span>
                  </a>
                </div>
              </div>

              <p className="comparison-empty-note">
                Selected hardware appears here with verified specs and benchmark
                results.
              </p>
            </div>
          ) : (
            <div className="comparison-content">
              {comparisonSummary.needsSecondItem && (
                <p className="comparison-instruction">
                  Select another {selectedComparisonType || "CPU"} to start
                  comparing hardware.
                </p>
              )}

              <button
                type="button"
                className="clear-compare-button"
                onClick={clearComparison}
              >
                Clear Comparison
              </button>

              {compareDetails.length === 2 && (
                <div
                  className="comparison-legend"
                  aria-label="Comparison guidance"
                >
                  <span className="comparison-legend-title">
                    <span
                      className="comparison-legend-swatch"
                      aria-hidden="true"
                    />
                    Highlighted value is better
                  </span>

                  <span>
                    Higher is better:{" "}
                    {isGpuComparison
                      ? "VRAM, Memory Bandwidth, Core Clock, Boost Clock."
                      : "Cores, Threads, Base Clock, Boost Clock."}
                  </span>

                  <span>
                    Lower is better:{" "}
                    {isGpuComparison ? "TDP, Length." : "TDP."}
                  </span>
                </div>
              )}

              {compareDetails.length === 2 && (
                <p className="comparison-scroll-hint">
                  <span aria-hidden="true">↔</span> Scroll horizontally to
                  view the full comparison on smaller screens.
                </p>
              )}

              <div className="comparison-performance">
                {compareList.map((item, index) => {
                  const requestState =
                    comparisonDetailState.requestStatesById[item.id];
                  const detail = comparisonDetailState.detailsById[item.id];
                  // A and B, not the slot label: the pair should read as a
                  // relation. The type is already carried by the section label
                  // and the table headers.
                  const slotLetter = COMPARISON_SLOT_LETTERS[index] || "";

                  if (requestState?.status === "error") {
                    return (
                      <section
                        className="comparison-performance-card comparison-detail-error"
                        key={item.id}
                        role="alert"
                        data-slot={slotLetter}
                      >
                        <p className="detail-section-label">
                          {item.type === "GPU" ? "GPU DETAIL" : "CPU DETAIL"}
                        </p>
                        <h3>{item.name}</h3>
                        <p>
                          Unable to load{" "}
                          {item.type === "GPU" ? "GPU" : "CPU"} details.
                        </p>
                        <div className="comparison-detail-actions">
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() => loadComparisonDetail(item)}
                          >
                            Retry
                          </button>
                          <button
                            type="button"
                            className="remove-compare-button"
                            onClick={() => removeFromCompare(item.id)}
                          >
                            Remove
                          </button>
                        </div>
                      </section>
                    );
                  }

                  if (!detail || requestState?.status === "loading") {
                    return (
                      <section
                        className="comparison-performance-card"
                        key={item.id}
                        aria-busy={true}
                        role="status"
                        data-slot={slotLetter}
                      >
                        <p className="detail-section-label">
                          {item.type === "GPU" ? "GPU DETAIL" : "CPU DETAIL"}
                        </p>
                        <h3>{item.name}</h3>
                        <div className="comparison-loading">
                          <span className="state-spinner" aria-hidden="true" />
                          Loading selected{" "}
                          {item.type === "GPU" ? "GPU" : "CPU"} details...
                        </div>
                      </section>
                    );
                  }

                  return (
                    <section
                      className="comparison-performance-card"
                      key={item.id}
                      data-slot={slotLetter}
                    >
                      <p className="detail-section-label">PERFORMANCE</p>
                      <h3>{detail.name}</h3>
                      <PerformanceSection
                        benchmarkState={benchmarkStates[detail.id]}
                        hardwareType={item.type || "CPU"}
                        titleId={`comparison-performance-${detail.id}`}
                        sourcesById={sourcesById}
                      />
                    </section>
                  );
                })}
              </div>


              {compareDetails.length === 2 && (
                <ComparisonDecisionSupport
                  summary={decisionSummary}
                  compareDetails={compareDetails}
                  sourceSummaries={comparisonSourceSummaries}
                />
              )}

              {compareDetails.length === 2 && !isGpuComparison && (
                <BenchmarkComparison
                  comparisonData={benchmarkComparison}
                  compareDetails={compareDetails}
                  benchmarkStates={benchmarkStates}
                  sourcesById={sourcesById}
                />
              )}

               {compareDetails.length === 2 && isGpuComparison && (
                 <section
                   className="benchmark-comparison"
                   aria-labelledby="gpu-benchmark-comparison-title"
                 >
                   <div className="benchmark-comparison-header">
                     <div>
                       <p className="detail-section-label">GPU BENCHMARKS</p>
                       <h3 id="gpu-benchmark-comparison-title">
                         No GPU benchmark data
                       </h3>
                     </div>
                     <span className="performance-status">NO DATA</span>
                   </div>
                   <p className="benchmark-comparison-notice">
                     No verified GPU benchmark results are available for these
                     GPUs yet.
                   </p>
                 </section>
               )}

              {compareDetails.length === 2 && (
                <ComparisonInsights
                  insights={comparisonInsights}
                  compareDetails={compareDetails}
                />
              )}

              {compareDetails.length === 2 && !isGpuComparison && (
                <AiAnalysis
                  analysis={aiAnalysis}
                  onGenerate={generateAiAnalysis}
                />
              )}

              {compareDetails.length === 2 && (
                <div className="comparison-table-wrapper" tabIndex={0} role="group" aria-label={`${isGpuComparison ? "GPU" : "CPU"} specification table, scrollable horizontally`}>
                  <table className="comparison-table">
                    <caption className="sr-only">
                      Side-by-side{" "}
                      {isGpuComparison ? "GPU" : "CPU"} specification comparison
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Specification</th>

                        {compareDetails.map((item) => (
                          <th scope="col" key={item.id}>
                            <div className="comparison-header">
                              <span
                                className="comparison-header-type"
                                aria-hidden="true"
                              >
                                {item.type}
                              </span>
                              <span>{item.name}</span>

                              <button
                                type="button"
                                className="remove-compare-button"
                                aria-label={`Remove ${item.name} from comparison`}
                                onClick={() =>
                                  removeFromCompare(item.id)
                                }
                              >
                                Remove
                              </button>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {comparisonSpecRows.map((row) => (
                        <tr key={row.key}>
                          <th scope="row">
                            <span className="comparison-row-label">
                              {row.label}
                            </span>

                            {row.direction && (
                              <span className="comparison-row-direction">
                                {row.direction === "lower"
                                  ? "Lower is better"
                                  : "Higher is better"}
                              </span>
                            )}

                            <span className="comparison-row-summary">
                              {row.summary}
                            </span>
                          </th>

                          {row.cells.map((cell) => (
                            <td key={cell.side} className={cell.className}>
                              <span className="comparison-cell-value">
                                {cell.display}
                              </span>

                              {cell.marker && (
                                <span className="comparison-cell-marker">
                                  {cell.marker}
                                </span>
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {compareDetails.length === 2 && (
                <SuitabilityComparisonSection compareDetails={compareDetails} />
              )}
            </div>
          )}
        </section>

        <section id="about" className="about-section" aria-labelledby="about-title">
          <p className="eyebrow">ABOUT SPECTRA</p>
          <h2 id="about-title" className="sr-only">
            About SPECTRA
          </h2>
          <p>
            A focused way to inspect hardware specifications and compare verified
            performance data without filling gaps with estimates.
          </p>
        </section>
      </section>
    </div>
  );
}

export default App;

