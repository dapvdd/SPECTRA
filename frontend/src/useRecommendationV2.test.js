/**
 * M5 Task 3: contract pins for the workspace data layer. These pin the
 * existing `getRecommendationV2Endpoint` behavior the hook consumes; the
 * hook itself is a thin mirror of useRecommendation.js (verified by the
 * browser acceptance run in Task 7).
 */

import test from "node:test";
import assert from "node:assert/strict";

import { getRecommendationV2Endpoint } from "./recommendationV2.js";

test("getRecommendationV2Endpoint builds workspace params", () => {
  assert.equal(
    getRecommendationV2Endpoint({
      hardwareType: "CPU",
      profileKey: "software_development",
      limit: 10,
    }),
    "/hardware/recommend/v2?type=CPU&profile_key=software_development&limit=10",
  );
});

test("endpoint omits null params", () => {
  const endpoint = getRecommendationV2Endpoint({
    hardwareType: "GPU",
    profileKey: null,
    limit: null,
  });
  assert.ok(!endpoint.includes("profile_key"));
  assert.ok(!endpoint.includes("limit"));
});
