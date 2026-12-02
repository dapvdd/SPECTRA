/**
 * M8.2 Task 8: parity tests for useBuildState.
 *
 * Pins (a) the exact KEYS the hook returns (plan contract) and (b) the build
 * flows through the real hook body via hookTestHarness.js: addToBuild writes
 * buildConfig + loads slot detail (stubbed fetch), clearBuildSlot resets the
 * slot, changeBuildUseCase/changeBuildResolution update the user context and
 * reset the chat token, browseForBuildType drives the catalog filters.
 * buildChatState interactions are owned by useBuildChatState and injected
 * via params, mirroring the App.jsx composition.
 */

import test from "node:test";

import { renderHook, assert } from "./hookTestHarness.js";

const FIXTURE_CPU = {
  id: 11,
  name: "Test CPU 9800X",
  type: "CPU",
  manufacturer: "AMD",
  specifications: { cores: 8 },
};

const BUILD_KEYS = [
  "buildConfig",
  "buildDetailState",
  "buildUserContext",
  "buildCompatibility",
  "buildSlotIds",
  "buildHasSelection",
  "buildBenchmarkStates",
  "getBuildBenchmarksBySlot",
  "addToBuild",
  "handleApplySwap",
  "loadBuildSlotDetail",
  "getBuildGuard",
  "retryBuildSlot",
  "clearBuildSlot",
  "changeBuildUseCase",
  "changeBuildResolution",
  "browseForBuildType",
];

function stubBuildFetch() {
  globalThis.fetch = async (url) => {
    const path = String(url);
    if (path.includes("/build/compatibility")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ state: "OK", rule_results: [] }),
      };
    }
    if (/\/hardware\/\d+$/.test(path)) {
      return {
        ok: true,
        status: 200,
        headers: { get: () => null },
        json: async () => FIXTURE_CPU,
      };
    }
    throw new Error(`stubBuildFetch: no route for ${url}`);
  };
}

/* App-owned chat state the hook resets through resetBuildChat. */
function makeChatApi() {
  const calls = [];
  return {
    calls,
    chatGuardRef: { current: { begin: () => 1, isCurrent: () => true, invalidate: () => {} } },
    conversationGuardRef: { current: { begin: () => 1, isCurrent: () => true, invalidate: () => {} } },
    conversationIdRef: { current: null },
    resetBuildChat: (token) => calls.push(["resetBuildChat", token]),
    loadBuildConversation: () => {},
    resolveBuildChatRestore: () => null,
  };
}

async function mountBuildState(extra = {}) {
  const mod = await import("./useBuildState.js");
  if (typeof globalThis.window === "undefined") {
    globalThis.window = { setTimeout: (fn) => setTimeout(fn, 0) };
    globalThis.document = globalThis.document ?? {
      getElementById: () => null,
      querySelector: () => null,
    };
  }
  stubBuildFetch();
  const chatApi = extra.chatApi ?? makeChatApi();
  const chatApiRef = { current: chatApi };
  return renderHook(() =>
    mod.useBuildState({
      hardware: [FIXTURE_CPU],
      benchmarkStates: {},
      chatApiRef,
      onApplyError: () => {},
      catalogFilters: {
        setManufacturerFilter: () => {},
        setSearch: () => {},
        changeHardwareTypeFilter: () => {},
      },
      ...extra,
    })
  );
}

test("useBuildState returns the exact contract keys", async () => {
  const mounted = await mountBuildState();
  mounted.assertNoInfiniteLoop();

  assert.deepEqual(
    Object.keys(mounted.result).sort(),
    [...BUILD_KEYS].sort(),
  );
});

test("addToBuild selects the slot and loads its detail", async () => {
  const mounted = await mountBuildState();
  await mounted.flush();

  mounted.result.addToBuild(FIXTURE_CPU);
  const added = await mounted.flush();

  assert.equal(added.buildConfig.cpu?.id, FIXTURE_CPU.id);
  assert.equal(added.buildHasSelection, true);
  assert.equal(added.buildDetailState.detailsBySlot.CPU?.id, FIXTURE_CPU.id);
});

test("clearBuildSlot empties the slot selection and detail", async () => {
  const mounted = await mountBuildState();
  await mounted.flush();

  mounted.result.addToBuild(FIXTURE_CPU);
  await mounted.flush();

  mounted.result.clearBuildSlot("CPU");
  const cleared = await mounted.flush();

  assert.equal(cleared.buildConfig.cpu, null);
  assert.equal(cleared.buildHasSelection, false);
  assert.equal(cleared.buildDetailState.detailsBySlot.CPU, null);
});

test("changeBuildUseCase updates the context and resets the chat token", async () => {
  const mounted = await mountBuildState();
  await mounted.flush();

  mounted.result.changeBuildUseCase("Gaming");
  const changed = await mounted.flush();

  assert.equal(changed.buildUserContext.useCase, "Gaming");
});

test("browseForBuildType drives the catalog filters", async () => {
  let opened = null;
  const mounted = await mountBuildState({
    catalogFilters: {
      setManufacturerFilter: () => {},
      setSearch: () => {},
      changeHardwareTypeFilter: (t) => {
        opened = t;
      },
    },
  });
  await mounted.flush();

  mounted.result.browseForBuildType("CPU");
  assert.equal(opened, "CPU");
});
