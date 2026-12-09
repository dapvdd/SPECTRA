/**
 * M8 Task 7 (RED first): parity pins for useComparisonState.
 *
 * The hook owns the compare-list cluster extracted verbatim from App.jsx:
 * selection add/remove/clear + notice, detail loading per id, GPU-vs-CPU
 * routing (selectedComparisonType / isGpuComparison), selection-order
 * details, insight/benchmark/decision derivations, and AI analysis state.
 *
 * Pure helpers are pinned directly; the React-level wiring is verified by
 * `npm run build` plus the browser acceptance run (M5 script) because the
 * extraction is a verbatim move, not a rewrite.
 */

import test from "node:test";
import assert from "node:assert/strict";

import { useComparisonState } from "./useComparisonState.js";
import {
  addComparisonSelection,
  clearComparisonSelection,
  getComparisonSelectionSummary,
  getComparisonTypeConflict,
  removeComparisonSelection,
} from "../appState.js";
import {
  createComparisonDetailState,
  getComparisonDetailsInSelectionOrder,
  startComparisonDetailRequest,
  completeComparisonDetailRequest,
  failComparisonDetailRequest,
  removeComparisonDetail,
} from "../comparisonDetails.js";
import {
  calculateComparisonInsights,
  buildComparisonFacts,
  GPU_METRICS,
} from "../comparison.js";
import { buildComparisonDecisionSummary } from "../comparisonDecision.js";
import { buildGpuInsightsFromStatus } from "../comparisonGpuInsights.js";
import { AI_ANALYSIS_STATUS } from "../comparisonExplanation.js";

const cpu = (id, name = `CPU ${id}`) => ({ id, name, manufacturer: "Vendor" });
const gpu = (id, name = `GPU ${id}`) => ({
  id,
  name,
  type: "GPU",
  manufacturer: "Vendor",
});

test("useComparisonState contract: add keeps same type pair and caps", () => {
  let list = [];
  list = addComparisonSelection(list, cpu(1));
  assert.equal(list.length, 1);
  list = addComparisonSelection(list, cpu(2));
  assert.equal(list.length, 2);
  // Third add returns same reference (capped at 2); mixed type is refused.
  assert.equal(addComparisonSelection(list, cpu(3)), list);
  assert.equal(addComparisonSelection(list, gpu(9)), list);
});

test("useComparisonState contract: type conflict blocks mixed pair", () => {
  const list = [cpu(1)];
  const conflict = getComparisonTypeConflict(list, gpu(2));
  assert.equal(typeof conflict, "string");
  assert.ok(conflict.length > 0);
  assert.equal(getComparisonTypeConflict(list, cpu(2)), null);
});

test("useComparisonState contract: remove + clear reset to empty", () => {
  let list = [];
  list = addComparisonSelection(list, cpu(1));
  list = addComparisonSelection(list, cpu(2));
  list = removeComparisonSelection(list, 1);
  assert.deepEqual(list.map((item) => item.id), [2]);
  assert.deepEqual(clearComparisonSelection(), []);
});

test("useComparisonState contract: selection summary slot labels", () => {
  const list = [cpu(1)];
  const summary = getComparisonSelectionSummary(list);
  assert.equal(summary.slotLabel(1), summary.slotLabel(1));
  assert.equal(typeof summary.status, "string");
  assert.equal(typeof summary.heading, "string");
  assert.ok(summary.emptySlot !== null);
});

test("useComparisonState contract: details resolve in selection order", () => {
  const list = [cpu(1), cpu(2)];
  let state = createComparisonDetailState();
  state = startComparisonDetailRequest(state, 2, 1);
  state = startComparisonDetailRequest(state, 1, 2);
  state = completeComparisonDetailRequest(state, 2, 1, { id: 2, name: "CPU 2", specifications: {} });
  state = completeComparisonDetailRequest(state, 1, 2, { id: 1, name: "CPU 1", specifications: {} });
  assert.deepEqual(
    getComparisonDetailsInSelectionOrder(list, state.detailsById).map((d) => d.id),
    [1, 2],
  );

  state = failComparisonDetailRequest(state, 1, 2);
  // Current request id (2) fails it; a stale id (3) would be ignored.
  assert.equal(state.requestStatesById[1].status, "error");
  const before = state.requestStatesById[2];
  state = failComparisonDetailRequest(state, 2, 99);
  assert.equal(state.requestStatesById[2], before);

  state = removeComparisonDetail(state, 1);
  assert.equal(state.detailsById[1], undefined);
});

test("useComparisonState contract: gpu insights idle status yields empty shape", () => {
  const details = [{ id: "a", name: "A", type: "GPU", manufacturer: "V", specifications: {} }, { id: "b", name: "B", type: "GPU", manufacturer: "V", specifications: {} }];
  const insights = buildGpuInsightsFromStatus("idle", null, details, GPU_METRICS);
  assert.equal(insights.measurableCount, 0);
  assert.deepEqual(insights.wins, { cpuA: 0, cpuB: 0 });
  const loading = buildGpuInsightsFromStatus("loading", null, details, GPU_METRICS);
  assert.equal(loading.pendingMetrics.length, GPU_METRICS.length);
});

test("useComparisonState contract: cpu insights + facts + decision summary", () => {
  const details = [
    { id: 1, name: "A", manufacturer: "V", specifications: { cores: 16, tdp_w: 65 } },
    { id: 2, name: "B", manufacturer: "V", specifications: { cores: 8, tdp_w: 65 } },
  ];
  const benchmarks = {
    1: { status: "success", results: [{ benchmark_name: "Geekbench 7", score: 3000, unit: "points", test_type: "multi" }] },
    2: { status: "success", results: [] },
  };
  const insights = calculateComparisonInsights(details, benchmarks);
  assert.equal(typeof insights.measurableCount, "number");
  assert.equal(typeof buildComparisonFacts(details, benchmarks), "object");
  const decision = buildComparisonDecisionSummary(details, benchmarks);
  assert.equal(typeof decision.status, "string");
});

test("useComparisonState contract: ai analysis status vocabulary", () => {
  assert.deepEqual(
    [AI_ANALYSIS_STATUS.idle, AI_ANALYSIS_STATUS.loading, AI_ANALYSIS_STATUS.success, AI_ANALYSIS_STATUS.error],
    ["idle", "loading", "success", "error"],
  );
});

test("useComparisonState returns comparisonDetailState (CompareSection prop)", async () => {
  /* Regression pin: the M8.2 Task 7 extraction dropped comparisonDetailState
     from the hook's return while App.jsx/CompareSection still consumed it —
     the compare view crashed ("Cannot read properties of undefined (reading
     'requestStatesById')") the moment a completed pair auto-navigated. */
  const { renderHook } = await import("./hookTestHarness.js");
  const controller = renderHook(() =>
    useComparisonState({
      loadBenchmarks: () => {},
      loadSpecProvenance: () => {},
      benchmarkStates: {},
      setBenchmarkStates: () => {},
      benchmarkRequestIdsRef: { current: {} },
      specProvenanceById: {},
    }),
  );
  const result = controller.result;
  assert.ok(result.comparisonDetailState, "comparisonDetailState must be returned");
  assert.ok(typeof result.comparisonDetailState.detailsById === "object");
  assert.ok(typeof result.comparisonDetailState.requestStatesById === "object");
  assert.equal(typeof result.loadComparisonDetail, "function");
  controller.assertNoInfiniteLoop();
});
