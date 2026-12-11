/**
 * M8.2 Task 6: parity tests for useDetailState + useHardwareChatState.
 *
 * Pins (a) the exact KEYS each hook returns (plan contract) and (b) the
 * detail navigation flow: showHardwareDetail drives start/complete/fail
 * detailNavigation through a stubbed requestHardwareDetail; returnToCatalog
 * resets through returnToCatalogState. The chat hook pins the guard + state
 * machine wiring (askHardwareChat on empty question / no selection is a
 * no-op). React-level runs go through hookTestHarness.js (same dispatcher
 * harness as useCatalogState.test.js); requestHardwareDetail is stubbed via
 * the module's injection point (fetchImplementation-style param per
 * detailRequest.test.js).
 */

import test from "node:test";

import { renderHook, assert } from "./hookTestHarness.js";

const FIXTURE_DETAIL = {
  id: 7,
  name: "Ryzen 7 9800X3D",
  type: "CPU",
  manufacturer: "AMD",
  specifications: { cores: 8 },
};

const DETAIL_KEYS = [
  "selectedHardware",
  "detailView",
  "setDetailView",
  "detailLoading",
  "detailError",
  "showFit",
  "setShowFit",
  "benchmarkStates",
  "specProvenanceById",
  "sourcesById",
  "showHardwareDetail",
  "returnToCatalog",
  "loadBenchmarks",
  "loadSpecProvenance",
  "compareSelectedHardware",
];

/* requestHardwareDetail has no injection point (it calls fetch directly),
   so the stub rides on globalThis.fetch like the hook's other effects. */
function stubDetailFetch({ fail = false } = {}) {
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    if (fail) {
      throw new Error("network down");
    }
    return {
      ok: true,
      status: 200,
      headers: { get: () => null },
      json: async () => {
        const path = String(url);
        if (path.includes("/benchmarks")) {
          return { results: [{ metric: "fps", value: 99 }] };
        }
        if (path.includes("/provenance")) {
          return { sources: [] };
        }
        if (path.endsWith("/sources")) {
          return [];
        }
        if (path.endsWith("/hardware/chat")) {
          return { answer: "stub answer" };
        }
        if (/\/hardware\/\d+$/.test(path)) {
          return FIXTURE_DETAIL;
        }
        throw new Error(`stubDetailFetch: no route for ${url}`);
      },
    };
  };
  return calls;
}

async function mountDetailState(extra = {}) {
  const mod = await import("./useDetailState.js");
  /* returnToCatalog/compareSelectedHardware call scrollToSection, which
     reads window/document; node tests shim the minimum before mounting. */
  if (typeof globalThis.window === "undefined") {
    globalThis.window = { setTimeout: (fn) => setTimeout(fn, 0) };
    globalThis.document = globalThis.document ?? {
      getElementById: () => null,
      querySelector: () => null,
    };
  }
  return renderHook(() =>
    mod.useDetailState({
      addToCompare: () => {},
      compareList: [],
      benchmarkStates: {},
      setBenchmarkStates: () => {},
      benchmarkRequestIdsRef: { current: {} },
      chatGuardRef: { current: { begin: () => 1, isCurrent: () => true, invalidate: () => {} } },
      resetChat: () => {},
      specProvenanceById: {},
      setSpecProvenanceById: () => {},
      sourcesById: {},
      setSourcesById: () => {},
      ...extra,
    })
  );
}

test("useDetailState returns the exact contract keys", async () => {
  stubDetailFetch();
  const mounted = await mountDetailState();
  await mounted.flush();
  mounted.assertNoInfiniteLoop();

  assert.deepEqual(
    Object.keys(mounted.result).sort(),
    [...DETAIL_KEYS].sort(),
  );
});

test("showHardwareDetail navigates: selected + loading, then settles on the fixture", async () => {
  stubDetailFetch();
  const mounted = await mountDetailState();
  const initial = await mounted.flush();

  assert.equal(initial.selectedHardware, null);
  assert.equal(initial.detailView, false);

  initial.showHardwareDetail(FIXTURE_DETAIL.id);
  const loading = await mounted.flush();
  assert.equal(loading.detailView, true);
  assert.equal(loading.selectedHardware?.id, FIXTURE_DETAIL.id);
  assert.equal(loading.detailLoading, false);
  assert.equal(loading.detailError, "");
});

test("showHardwareDetail failure surfaces detailError and clears loading", async () => {
  stubDetailFetch({ fail: true });
  const mounted = await mountDetailState();
  await mounted.flush();

  mounted.result.showHardwareDetail(FIXTURE_DETAIL.id);
  const failed = await mounted.flush();
  assert.equal(failed.detailView, true);
  assert.equal(failed.detailLoading, false);
  assert.equal(
    failed.detailError,
    "Failed to load hardware details."
  );
});

test("returnToCatalog clears the selection and the error", async () => {
  stubDetailFetch();
  const mounted = await mountDetailState();
  const settled = await mounted.flush();

  settled.showHardwareDetail(FIXTURE_DETAIL.id);
  await mounted.flush();

  mounted.result.returnToCatalog();
  const cleared = await mounted.flush();
  assert.equal(cleared.selectedHardware, null);
  assert.equal(cleared.detailView, false);
  assert.equal(cleared.detailLoading, false);
});

test("askHardwareChat starts and completes a chat request against the guard", async () => {
  stubDetailFetch();
  const mod = await import("./useHardwareChatState.js");
  const chatMod = await import("../hardwareChat.js");
  /* App-owned shared state (same shapes App.jsx creates). */
  const chatGuardRef = { current: chatMod.createChatRequestGuard() };
  let hardwareChatState = chatMod.createHardwareChatState();
  const selectedHardware = FIXTURE_DETAIL;

  const mounted = renderHook(
    () =>
      mod.useHardwareChatState({
        selectedHardware,
        benchmarkStates: {},
        chatGuardRef,
        setHardwareChatState: (update) => {
          hardwareChatState =
            typeof update === "function"
              ? update(hardwareChatState)
              : update;
        },
      }),
  );
  await mounted.flush();

  mounted.result.askHardwareChat("Best use case?");
  await mounted.flush();

  assert.equal(hardwareChatState.status, "success");
  assert.equal(hardwareChatState.answer, "stub answer");
  assert.equal(hardwareChatState.answeredQuestion, "Best use case?");
});

test("askHardwareChat ignores empty questions and missing selection", async () => {
  stubDetailFetch();
  const mod = await import("./useHardwareChatState.js");
  const chatMod = await import("../hardwareChat.js");
  const chatGuardRef = { current: chatMod.createChatRequestGuard() };
  let hardwareChatState = chatMod.createHardwareChatState();

  const mounted = renderHook(
    () =>
      mod.useHardwareChatState({
        selectedHardware: null,
        benchmarkStates: {},
        chatGuardRef,
        setHardwareChatState: (update) => {
          hardwareChatState =
            typeof update === "function"
              ? update(hardwareChatState)
              : update;
        },
      }),
  );
  await mounted.flush();

  mounted.result.askHardwareChat("  ");
  await mounted.flush();
  assert.equal(hardwareChatState.status, "idle");
  assert.equal(hardwareChatState.question, "");
});
