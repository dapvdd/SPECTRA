/**
 * M5 Task 5: optimizer panel pins — request-body nesting (extra="forbid"
 * wire contract), empty-build honest state, swap row rendering inputs, and
 * the Apply fetch-or-lookup resolution.
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  buildOptimizeRequestBody,
  resolveSwapTarget,
} from "./optimizerLogic.js";

test("buildOptimizeRequestBody nests slot ids under components", () => {
  assert.deepEqual(
    buildOptimizeRequestBody({
      components: { cpu: { id: 5 }, gpu: 300 },
      profileKey: "esports_gaming",
      powerLimitW: 500,
    }),
    { components: { cpu: 5, gpu: 300 }, profile_key: "esports_gaming", power_limit_w: 500 },
  );
});

test("buildOptimizeRequestBody drops null profile and power fields", () => {
  assert.deepEqual(
    buildOptimizeRequestBody({ components: { cpu: 5 }, profileKey: null, powerLimitW: null }),
    { components: { cpu: 5 } },
  );
});

test("resolveSwapTarget reuses loaded catalog entry when present", () => {
  const result = resolveSwapTarget(
    { suggestId: 112 },
    { 112: { id: 112, name: "RTX", type: "GPU" } },
  );
  assert.deepEqual(result, { id: 112, needsFetch: false });
});

test("resolveSwapTarget flags fetch when id missing from index", () => {
  const result = resolveSwapTarget({ suggestId: 112 }, {});
  assert.deepEqual(result, { id: 112, needsFetch: true });
});
