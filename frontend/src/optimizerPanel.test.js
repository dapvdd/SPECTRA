/**
 * M5 Task 5: optimizer panel pins — request-body nesting (extra="forbid"
 * wire contract), empty-build honest state, swap row rendering inputs, and
 * the Apply fetch-or-lookup resolution.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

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

test("empty build never POSTs the optimizer endpoint", async () => {
  const { useBuildOptimizer, hasOptimizableSlot } = await import(
    "./hooks/useBuildOptimizer.js"
  );
  assert.equal(typeof useBuildOptimizer, "function");
  // The fetch guard: empty build -> skip (hook returns before any fetch);
  // cpu or gpu present -> optimizable.
  assert.equal(hasOptimizableSlot({}), false);
  assert.equal(hasOptimizableSlot({ cpu: 5 }), true);
  assert.equal(hasOptimizableSlot({ gpu: 300 }), true);
  assert.equal(hasOptimizableSlot({ ram: 9 }), false);
});

test("applyError surfaces in the optimizer panel, silent catch removed", () => {
  const appSource = readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
  assert.ok(appSource.includes("setApplyError"), "App must track apply errors");
  assert.ok(
    !/catch\s*\(\s*\)\s*=>\s*\{\s*\}/.test(appSource),
    "silent empty catch must be gone",
  );
  const panelSource = readFileSync(
    new URL("./components/OptimizerPanel.jsx", import.meta.url), "utf8",
  );
  assert.ok(panelSource.includes("applyError"), "panel must render applyError");
});

test("nav anchors close the intelligence workspace", () => {
  const appSource = readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
  const navBlock = appSource.slice(
    appSource.indexOf('className="nav-links"'),
    appSource.indexOf("</nav>"),
  );
  const anchorCount = (navBlock.match(/<a\b/g) || []).length;
  /* M8.3: anchors close via leaveIntelligence() (close + hash write); the
     literal setter remains the intelligence button's own close path. */
  const closeCalls = (navBlock.match(/leaveIntelligence\(\)|setIntelligenceView\(false\)/g) || []).length;
  assert.ok(
    closeCalls >= anchorCount,
    "every nav anchor must close the workspace onClick",
  );
});
