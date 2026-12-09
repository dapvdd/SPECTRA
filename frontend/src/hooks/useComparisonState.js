/**
 * useComparisonState (M8.2 Task 7): the comparison cluster lifted verbatim
 * from App.jsx — selection add/remove/clear + notice, per-id detail requests,
 * the GPU verdict POST effect, insight/benchmark/decision derivations, and
 * the AI analysis state. Cross-cluster deps stay in App and are passed in:
 * loadBenchmarks/loadSpecProvenance are shared with showHardwareDetail;
 * benchmarkStates/benchmarkRequestIdsRef also serve the build chat.
 */

import { useEffect, useRef, useState } from "react";
import { apiUrl } from "../api.js";
import {
  addComparisonSelection,
  clearComparisonSelection,
  getComparisonSelectionSummary,
  getComparisonTypeConflict,
  removeBenchmarkState,
  removeComparisonSelection,
} from "../appState.js";
import {
  completeComparisonDetailRequest,
  createComparisonDetailState,
  failComparisonDetailRequest,
  getComparisonDetailsInSelectionOrder,
  removeComparisonDetail,
  startComparisonDetailRequest,
} from "../comparisonDetails.js";
import {
  assertSuccessfulResponse,
  validateComparisonDetailPayload,
} from "../apiValidation.js";
import {
  calculateComparisonInsights,
  buildComparisonFacts,
  GPU_METRICS,
} from "../comparison.js";
import {
  buildComparisonDecisionSummary,
  buildComparisonSpecRows,
} from "../comparisonDecision.js";
import {
  AI_ANALYSIS_STATUS,
  requestComparisonExplanation,
} from "../comparisonExplanation.js";
import { requestGpuComparison } from "../comparisonGpu.js";
import { buildGpuInsightsFromStatus } from "../comparisonGpuInsights.js";
import { getBenchmarkComparisonData } from "../performance.js";
import { summarizeHardwareSources } from "../provenance.js";

export function useComparisonState({
  loadBenchmarks,
  loadSpecProvenance,
  benchmarkStates,
  setBenchmarkStates,
  benchmarkRequestIdsRef,
  specProvenanceById,
}) {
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
  const [aiAnalysis, setAiAnalysis] = useState({
    status: AI_ANALYSIS_STATUS.idle,
    explanation: "",
  });
  const comparisonRequestIdRef = useRef(0);

  const compareDetails = getComparisonDetailsInSelectionOrder(
    compareList,
    comparisonDetailState.detailsById,
  );

  /* The backend owns GPU comparison verdicts: a fully loaded GPU pair POSTs
     to /comparison/gpu. Loading status is derived in render (gpuComparisonStatus)
     so the effect never writes pending state; AbortController drops stale
     responses so only the current request can settle. */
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

    /* The requestId bump invalidates any in-flight benchmark fetch for the
       removed item (same idiom the App-side caller used pre-extraction). */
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

  const comparisonSummary = getComparisonSelectionSummary(compareList);

  const selectedComparisonType = compareList[0]?.type || null;
  const isGpuComparison = selectedComparisonType === "GPU";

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

  const comparisonSpecRows = buildComparisonSpecRows(compareDetails);

  return {
    compareList,
    addToCompare,
    removeFromCompare,
    clearComparison,
    comparisonSelectionNotice,
    compareDetails,
    comparisonSummary,
    comparisonInsights,
    benchmarkComparison,
    comparisonFacts,
    decisionSummary,
    comparisonSpecRows,
    comparisonSourceSummaries,
    gpuComparisonPayload,
    gpuComparisonError,
    gpuComparisonInstalledFor,
    isGpuComparison,
    selectedComparisonType,
    loadComparisonDetail,
    comparisonDetailState,
    comparisonRequestIdRef,
    aiAnalysis,
    generateAiAnalysis,
  };
}
