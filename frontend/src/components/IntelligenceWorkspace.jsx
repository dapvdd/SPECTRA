/**
 * M5 Task 4: Intelligence workspace — candidates column (density B2).
 * Profile/type chips, candidate cards (rank + name + stars + bar), the
 * 4-scenario micro-strip on the TOP candidate only; others expand on click.
 *
 * UNKNOWN first-class: a null effective score or null scenario score
 * renders an em-dash, never 0.
 */

import { useState } from "react";
import {
  WORKLOAD_PROFILE_KEYS,
  formatProfileLabel,
} from "../intelligenceDisplay.js";
import { formatRecommendationV2Candidate } from "../recommendationV2.js";
import { useRecommendationV2 } from "../hooks/useRecommendationV2.js";
import { candidateBarWidth, topCandidateStrip } from "../intelligenceWorkspace.js";
import { OptimizerPanel } from "./OptimizerPanel.jsx";

const RESOLUTIONS = ["1080p", "1440p", "4k"];

export function IntelligenceWorkspace({ onApplySwap, buildComponents, applyError }) {
  const [hardwareType, setHardwareType] = useState("CPU");
  const [profileKey, setProfileKey] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  const { data, loading, error } = useRecommendationV2({
    hardwareType,
    profileKey,
    limit: 10,
  });

  const candidates = (data?.candidates || []).map(formatRecommendationV2Candidate);

  return (
    <section
      className="intelligence-workspace"
      aria-label="Intelligence workspace"
    >
      <div className="intelligence-main">
      <div className="intelligence-chips" role="group" aria-label="Filters">
        {["CPU", "GPU"].map((type) => (
          <button
            key={type}
            type="button"
            className={`intelligence-chip${hardwareType === type ? " is-active" : ""}`}
            onClick={() => setHardwareType(type)}
          >
            {type}
          </button>
        ))}
        {WORKLOAD_PROFILE_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            className={`intelligence-chip${profileKey === key ? " is-active" : ""}`}
            onClick={() => setProfileKey(profileKey === key ? null : key)}
          >
            {formatProfileLabel(key)}
          </button>
        ))}
        <span
          className="intelligence-chip is-disabled"
          title="no price data"
          aria-disabled="true"
        >
          Budget
        </span>
        {RESOLUTIONS.map((r) => (
          <span
            key={r}
            className="intelligence-chip is-disabled"
            title="advisory only"
          >
            {r}
          </span>
        ))}
      </div>

      {loading && (
        <p className="intelligence-status">Loading candidates…</p>
      )}
      {error && (
        <p className="intelligence-status is-error">
          Recommendations unavailable ({error.message})
        </p>
      )}
      {!loading && !error && candidates.length === 0 && (
        <p className="intelligence-status">No candidates for this filter set.</p>
      )}

      <ol className="intelligence-candidates">
        {candidates.map((candidate, index) => {
          const isTop = index === 0;
          const barWidth = candidateBarWidth(candidate.effectiveScore);
          const expanded = isTop || expandedId === candidate.hardwareId;
          return (
            <li
              key={candidate.hardwareId ?? index}
              className="intelligence-card"
            >
              <button
                type="button"
                className="intelligence-card-head"
                onClick={() =>
                  setExpandedId(expanded && !isTop ? null : candidate.hardwareId)
                }
                aria-expanded={expanded}
              >
                <span className="intelligence-rank spectra-rank">
                  #{candidate.rank ?? index + 1}
                </span>
                <span className="intelligence-name">{candidate.name}</span>
                <span
                  className="intelligence-stars"
                  aria-label={`${candidate.stars} out of 5 stars`}
                >
                  {candidate.stars > 0 ? "★".repeat(candidate.stars) : "—"}
                </span>
                {barWidth === null ? (
                  <span
                    className="intelligence-bar is-unknown spectra-progress is-unknown"
                    title="score unknown"
                  >
                    —
                  </span>
                ) : (
                  <>
                    <span
                      className="intelligence-score spectra-score"
                      aria-hidden="true"
                    >
                      {candidate.effectiveScore} / 5
                    </span>
                    <span
                      className="intelligence-bar spectra-progress"
                      aria-hidden="true"
                    >
                      <span
                        className="intelligence-bar-fill spectra-progress-fill"
                        style={{ width: `${barWidth}%` }}
                      />
                    </span>
                  </>
                )}
                {isTop && (
                  <span className={`intelligence-badge is-${candidate.confidence}`}>
                    {candidate.confidence}
                  </span>
                )}
              </button>

              {isTop && (
                <div className="intelligence-strip">
                  {topCandidateStrip(candidate).map((cell) => (
                    <span key={cell.key} className="intelligence-strip-cell">
                      <span className="intelligence-strip-label">{cell.label}</span>
                      <span className="intelligence-strip-score">{cell.scoreText}</span>
                    </span>
                  ))}
                </div>
              )}

              {expanded && (
                <div className="intelligence-expand">
                  <ul className="intelligence-explanation">
                    {candidate.explanation.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                  <ul className="intelligence-tradeoffs">
                    {candidate.tradeOffs.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      </div>

      <OptimizerPanel
        components={buildComponents}
        profileKey={profileKey}
        applyError={applyError}
        onApplySwap={onApplySwap}
      />
    </section>
  );
}

export default IntelligenceWorkspace;
