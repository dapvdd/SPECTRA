/**
 * M5 Task 4: pure display logic for the Intelligence workspace candidates
 * column (density B2). Free of React so it runs under `node --test`
 * (hardwareCard.js pattern).
 *
 * UNKNOWN first-class: a null effective score or null scenario score
 * renders an em-dash, never 0.
 */

import { SCENARIO_ORDER, SCENARIO_LABELS } from "./recommendationV2.js";

/**
 * Bar width percentage from the effective score (0-5 scale), or null when
 * the score is unknown — the bar is omitted rather than drawn at 0%.
 */
export const candidateBarWidth = (effectiveScore) => {
  if (typeof effectiveScore !== "number" || !Number.isFinite(effectiveScore)) {
    return null;
  }
  const pct = (effectiveScore / 5) * 100;
  return Math.max(0, Math.min(100, pct));
};

/**
 * The top candidate's 4-scenario micro-strip, in canonical SCENARIO_ORDER.
 * Unknown scenario (score null) renders scoreText "—", never "0".
 * Measured cells trim a trailing ".0".
 */
export const topCandidateStrip = (formattedCandidate) => {
  const byKey = new Map(
    (formattedCandidate?.scenarios || []).map((s) => [s.key, s]),
  );
  return SCENARIO_ORDER.map((key) => {
    const entry = byKey.get(key) || null;
    const unknown = !entry || entry.score === null || entry.score === undefined;
    const trimmed =
      typeof entry?.score === "number"
        ? String(entry.score).replace(/\.0$/, "")
        : null;
    return {
      key,
      label: SCENARIO_LABELS[key] || key,
      scoreText: unknown ? "—" : trimmed,
    };
  });
};
