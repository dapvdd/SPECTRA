/**
 * M5 Task 3: fetches the v2 intelligent recommendation payload from
 * `GET /hardware/recommend/v2`. Thin mirror of useRecommendation: loading/
 * error/data triad, cancellation flag, error surfaced with status.
 * GET-only — every parameter is a query param.
 */

import { useEffect, useState } from "react";
import { apiUrl } from "../api.js";
import { getRecommendationV2Endpoint } from "../recommendationV2.js";

export function useRecommendationV2({ hardwareType, profileKey, limit }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isCancelled = false;

    if (!hardwareType) {
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setError(null);

    const endpoint = getRecommendationV2Endpoint({ hardwareType, profileKey, limit });

    fetch(apiUrl(endpoint))
      .then((response) => {
        if (!response.ok) {
          throw new Error(`recommendation v2 request failed (${response.status})`);
        }
        return response.json();
      })
      .then((json) => {
        if (!isCancelled) {
          setData(json);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!isCancelled) {
          setError(err);
          setLoading(false);
        }
      });

    return () => {
      isCancelled = true;
      setLoading(false);
    };
  }, [hardwareType, profileKey, limit]);

  return { data, loading, error };
}

export default useRecommendationV2;
