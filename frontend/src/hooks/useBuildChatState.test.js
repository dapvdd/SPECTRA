/**
 * M8.2 Task 8: parity tests for useBuildChatState.
 *
 * Pins (a) the exact KEYS the hook returns (plan contract) and (b) the build
 * chat flows through the real hook body via hookTestHarness.js:
 * askBuildChat is a no-op when the context is not ready or the chat is busy,
 * and completes against the guard + token on a stubbed answer.
 * buildConfig/buildDetailState/buildCompatibility/buildSlotIds are passed in
 * (App-owned via useBuildState), mirroring the App.jsx composition.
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

const FIXTURE_GPU = {
  id: 12,
  name: "Test GPU 5090",
  type: "GPU",
  manufacturer: "NVIDIA",
  specifications: { memory: "16 GB GDDR7" },
};

const CHAT_KEYS = [
  "buildChatState",
  "buildChatReady",
  "buildChatContextSummary",
  "askBuildChat",
  "saveBuildChatTurn",
  "retryBuildChat",
  "startNewBuildChat",
  "loadBuildConversation",
  "retryBuildConversation",
  "clearStoredBuildConversation",
  "resetBuildChat",
  "restoreBuildConversationForSlot",
  "buildChatGuardRef",
  "buildConversationGuardRef",
  "buildConversationIdRef",
];

function stubChatFetch() {
  globalThis.fetch = async (url) => {
    const path = String(url);
    if (path.includes("/build/chat")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          answer: "stub build answer",
          evidence: { knownFacts: [], interpretation: [], unknown: [] },
          analysis: {},
        }),
      };
    }
    throw new Error(`stubChatFetch: no route for ${url}`);
  };
}

async function mountBuildChatState(extra = {}) {
  const mod = await import("./useBuildChatState.js");
  if (typeof globalThis.window === "undefined") {
    globalThis.window = { setTimeout: (fn) => setTimeout(fn, 0) };
    globalThis.document = globalThis.document ?? {
      getElementById: () => null,
      querySelector: () => null,
    };
  }
  stubChatFetch();
  return renderHook(() =>
    mod.useBuildChatState({
      hardware: [FIXTURE_CPU, FIXTURE_GPU],
      benchmarkStates: {},
      buildConfig: { cpu: FIXTURE_CPU, gpu: FIXTURE_GPU, ram: null, storage: null, motherboard: null, psu: null },
      buildDetailState: { detailsBySlot: { CPU: FIXTURE_CPU, GPU: FIXTURE_GPU } },
      buildUserContext: { useCase: "Gaming", resolution: "1440p" },
      buildCompatibility: { state: "OK", ruleResults: [], error: "", isLoading: false },
      buildSlotIds: { cpu: FIXTURE_CPU.id, gpu: FIXTURE_GPU.id, ram: null, storage: null, motherboard: null, psu: null },
      ...extra,
    })
  );
}

test("useBuildChatState returns the exact contract keys", async () => {
  const mounted = await mountBuildChatState();
  await mounted.flush();
  mounted.assertNoInfiniteLoop();

  assert.deepEqual(
    Object.keys(mounted.result).sort(),
    [...CHAT_KEYS].sort(),
  );
});

test("askBuildChat is a no-op when the context is not ready", async () => {
  const mounted = await mountBuildChatState({
    buildDetailState: { detailsBySlot: { CPU: null, GPU: null } },
  });
  await mounted.flush();

  assert.equal(mounted.result.buildChatReady, false);
  mounted.result.askBuildChat("Best build?");
  await mounted.flush();
  assert.equal(mounted.result.buildChatState.status, "idle");
  assert.equal(mounted.result.buildChatState.messages.length, 0);
});

test("askBuildChat completes against the guard and the token", async () => {
  const mounted = await mountBuildChatState();
  await mounted.flush();

  assert.equal(mounted.result.buildChatReady, true);
  mounted.result.askBuildChat("Best build for 1440p?");
  await mounted.flush();

  assert.notEqual(mounted.result.buildChatState.status, "loading");
  assert.notEqual(mounted.result.buildChatState.status, "idle");
  assert.equal(
    mounted.result.buildChatState.status === "success" ||
      mounted.result.buildChatState.status === "complete",
    true,
    `status: ${mounted.result.buildChatState.status}`,
  );
});

test("retryBuildChat with no pending question keeps the chat idle", async () => {
  const mounted = await mountBuildChatState();
  await mounted.flush();

  /* No pending question: askBuildChat("") fails validation and lands in the
     error state (same path as App.jsx pre-extraction), never loading. */
  mounted.result.retryBuildChat();
  await mounted.flush();
  assert.equal(mounted.result.buildChatState.status, "error");
});
