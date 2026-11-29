/**
 * M5 Task 5: POSTs the build context to /build/optimize and exposes the
 * formatted swap list. Mirrors useBuildIntelligence: skips the request when
 * the build has neither a cpu nor a gpu id (`skipped: true`) — an empty
 * build must never hit the optimizer endpoint.
 */

import { useEffect, useState } from "react";
import { apiUrl } from "../api.js";
import { BUILD_OPTIMIZE_ENDPOINT } from "../recommendationV2.js";
import {
  buildOptimizeRequestBody,
} from "../optimizerLogic.js";
import { formatOptimizationResponse } from "../recommendationV2.js";

const hasOptimizableSlot = (components) => {
  const parsed = components || {};
  return Boolean(parsed.cpu || parsed.gpu);
};

export { hasOptimizableSlot };

export function useBuildOptimizer(components, { profileKey, powerLimitW } = {}) {
  const [swaps, setSwaps] = useState([]);
  const [meta, setMeta] = useState({ optimizerVersion: null, profile: null, constraintsEcho: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const serialized = JSON.stringify(components || {});
  const optionsKey = JSON.stringify({ profileKey, powerLimitW });
  const skipped = !hasOptimizableSlot(JSON.parse(serialized));

  useEffect(() => {
    let isCancelled = false;
    const parsed = JSON.parse(serialized);

    if (!hasOptimizableSlot(parsed)) {
      setSwaps([]);
      setMeta({ optimizerVersion: null, profile: null, constraintsEcho: [] });
      setLoading(false);
      setError(null);
      return undefined;
    }

    setLoading(true);
    setError(null);

    const body = JSON.stringify(buildOptimizeRequestBody({
      components: parsed,
      ...JSON.parse(optionsKey),
    }));

    fetch(apiUrl(BUILD_OPTIMIZE_ENDPOINT), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`build optimize request failed (${response.status})`);
        }
        return response.json();
      })
      .then((json) => {
        if (isCancelled) {
          return;
        }
        const formatted = formatOptimizationResponse(json);
        setSwaps(formatted.swaps);
        setMeta({
          optimizerVersion: formatted.optimizerVersion,
          profile: formatted.profile,
          constraintsEcho: formatted.constraintsEcho,
        });
        setLoading(false);
      })
      .catch((err) => {
        if (!isCancelled) {
          setError(err);
          setLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [serialized, optionsKey]);

  return { swaps, ...meta, loading, error, skipped };
}

export default useBuildOptimizer;
