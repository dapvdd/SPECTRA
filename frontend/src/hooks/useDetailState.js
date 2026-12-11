/**
 * useDetailState (M8.2 Task 6)
 *
 * Owns the detail cluster lifted verbatim from App.jsx: detail navigation
 * state (selectedHardware/detailView/loading/error + showFit), benchmark
 * and provenance fetchers, the sources registry effect, showHardwareDetail,
 * returnToCatalog, compareSelectedHardware, and the scroll-to-detail effect.
 * Behavior-identical to the pre-extraction App.jsx code (same fetches, same
 * guards, same state machines from appState.js/detailRequest.js).
 *
 * Shared state stays App-owned and is passed in, keeping hook mount order
 * acyclic: benchmarkStates/benchmarkRequestIdsRef also serve the build chat
 * and useComparisonState; specProvenanceById/sourcesById feed comparison
 * source summaries and provenance chips; chatGuardRef/resetChat are owned by
 * App (chatGuardRef created in App, hardwareChatState via useState in App)
 * so useHardwareChatState and this hook can mount in either order.
 */

import { useEffect, useRef, useState } from "react";
import { apiUrl } from "../api.js";
import {
  completeDetailNavigation,
  createDetailNavigationState,
  failDetailNavigation,
  returnToCatalogState,
  setBenchmarkError,
  setBenchmarkLoading,
  setBenchmarkSuccess,
  startDetailNavigation,
} from "../appState.js";
import {
  createDetailRequestGuard,
  requestHardwareDetail,
} from "../detailRequest.js";
import {
  assertSuccessfulResponse,
  validateBenchmarkPayload,
} from "../apiValidation.js";
import { getDetailComparisonAction } from "../detail.js";
import { normalizeSource } from "../provenance.js";
import { getScrollBehavior, scrollToSection } from "../uiShared.js";

export function useDetailState({
  compareList,
  addToCompare,
  benchmarkStates,
  setBenchmarkStates,
  benchmarkRequestIdsRef,
  chatGuardRef,
  resetChat,
  specProvenanceById,
  setSpecProvenanceById,
  sourcesById,
  setSourcesById,
}) {
  const [selectedHardware, setSelectedHardware] = useState(null);
  const [detailView, setDetailView] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [showFit, setShowFit] = useState(false);
  const detailGuardRef = useRef(createDetailRequestGuard());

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
    resetChat();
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
    /* eslint-disable-next-line react-hooks/exhaustive-deps -- App-owned
       setter, stable identity (useState); mount-once semantics. */
  }, []);

  useEffect(() => {
    if (!selectedHardware) {
      return;
    }
    if (typeof document === "undefined") {
      return;
    }

    const detail = document.querySelector(".hardware-detail");
    detail?.scrollIntoView({
      behavior: getScrollBehavior(),
      block: "start",
    });
    detail?.querySelector("h2")?.focus({ preventScroll: true });
  }, [selectedHardware]);

  return {
    selectedHardware,
    detailView,
    setDetailView,
    detailLoading,
    detailError,
    showFit,
    setShowFit,
    benchmarkStates,
    specProvenanceById,
    sourcesById,
    showHardwareDetail,
    returnToCatalog,
    loadBenchmarks,
    loadSpecProvenance,
    compareSelectedHardware,
  };
}
