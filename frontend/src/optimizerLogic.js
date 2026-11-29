/**
 * M5 Task 5: pure helpers for the optimizer panel. Free of React so it runs
 * under `node --test`. The request-body pin (extra="forbid" wire contract)
 * lives here — the consumer of `buildOptimizeRequestBody`.
 */

import {
  buildIntelligenceRequestBody,
  BUILD_OPTIMIZE_ENDPOINT,
} from "./recommendationV2.js";

/**
 * Optimizer request body: slot ids nested under `components` (backend
 * `extra="forbid"` — no extra keys allowed at the top level), profile and
 * power limit dropped entirely when null.
 */
export const buildOptimizeRequestBody = ({
  components,
  profileKey,
  powerLimitW,
} = {}) => {
  const body = { components: buildIntelligenceRequestBody(components) };
  if (profileKey != null) {
    body.profile_key = profileKey;
  }
  if (powerLimitW != null) {
    body.power_limit_w = powerLimitW;
  }
  return body;
};

/**
 * Resolve the Apply target for one swap: if the suggested hardware is
 * already present in a loaded catalog/detail index, reuse it; otherwise the
 * App handler must fetch the detail by id first (`needsFetch: true`).
 */
export const resolveSwapTarget = (swap, catalogIndex = {}) => {
  const id = swap?.suggestId ?? null;
  if (id == null) {
    return { id: null, needsFetch: false };
  }
  return { id, needsFetch: !catalogIndex[id] };
};

export { BUILD_OPTIMIZE_ENDPOINT };
