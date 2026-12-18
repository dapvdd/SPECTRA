import { DECISION_COMPLETENESS_CLASS } from "./decisionMeta.js";
import { EvidenceGroup } from "../detail/detailShared.jsx";
import { DECISION_STATUS } from "../../comparisonDecision.js";
import { getLicenseStatusLabel } from "../../provenance";


export function ComparisonDecisionSupport({ summary, compareDetails, sourceSummaries }) {
  if (summary.status === DECISION_STATUS.empty) {
    return null;
  }

  const { availability, benchmarkSupport, lead, overview } = summary;
  const isLoading = summary.status === DECISION_STATUS.loading;

  return (
    <section
      className="comparison-decision"
      aria-labelledby="decision-support-title"
      aria-busy={isLoading}
    >
      <div className="comparison-decision-header">
        <div>
          <p className="detail-section-label">DECISION SUPPORT</p>
          <h3 id="decision-support-title">What this comparison covers</h3>
          <p className="comparison-decision-subhead">{overview.headline}</p>
        </div>

        <span
          className={`performance-status ${
            DECISION_COMPLETENESS_CLASS[availability.completeness]
          }`}
        >
          {availability.statusLabel}
        </span>
      </div>

      <div className="comparison-overview">
        {overview.participants.map((participant, index) => (
          <div className="comparison-overview-side" key={participant.side}>
            <span className="comparison-overview-slot spectra-badge">
              {overview.noun} {String(index + 1).padStart(2, "0")}
            </span>
            <strong>{participant.name}</strong>
            <span className="comparison-overview-meta">
              {participant.manufacturer} · {participant.type}
            </span>
          </div>
        ))}
      </div>

      <dl className="decision-facts">
        <div className="decision-fact">
          <dt>Measurable metrics</dt>
          <dd>
            {summary.measurableCount} of {availability.totalCount}
          </dd>
        </div>

        <div className="decision-fact">
          <dt>Tied metrics</dt>
          <dd>{summary.tieCount}</dd>
        </div>

        <div className="decision-fact">
          <dt>Unavailable metrics</dt>
          <dd>{summary.unavailableCount}</dd>
        </div>

        <div className="decision-fact">
          <dt>Benchmark support</dt>
          <dd>{benchmarkSupport.label}</dd>
        </div>
      </dl>

      {summary.evidence && (
        <>
          <EvidenceGroup group={summary.evidence.benchmark} compareDetails={compareDetails} />
          <EvidenceGroup group={summary.evidence.specification} compareDetails={compareDetails} />
        </>
      )}

      <div className="comparison-decision-block">
        <h4>Where each side leads</h4>

        {isLoading ? (
          <p className="comparison-decision-note" role="status">
            <span className="state-spinner" aria-hidden="true" />
            Waiting for verified benchmark data before any lead is reported.
          </p>
        ) : summary.canCompare ? (
          <>
            {summary.leadLines.map((line, index) => (
              <p className="comparison-decision-note" key={`${index}-${line}`}>
                {line}
              </p>
            ))}

            <ul className="decision-lead-list">
              {lead.groups.map((group) => (
                <li className="decision-lead-group" key={group.winner}>
                  <div className="decision-lead-heading">
                    <strong>{group.winnerName}</strong>
                    <span>
                      leads {group.count} of {summary.measurableCount} measurable
                      metrics
                    </span>
                  </div>

                  <ul className="decision-lead-metrics">
                    {group.metrics.map((metric) => (
                      <li key={metric.key}>
                        <span>{metric.label}</span>
                        <span>{metric.differenceLabel}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="comparison-decision-note">
            No verified value is available on both sides yet, so no lead can be
            reported for this comparison.
          </p>
        )}
      </div>

      {lead.tieCount > 0 && (
        <div className="comparison-decision-block">
          <h4>Tied metrics</h4>

          <ul className="decision-tie-list">
            {lead.ties.map((tie) => (
              <li key={tie.key}>
                <span>{tie.label}</span>
                <span>tie at {tie.valueLabel}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="comparison-decision-block">
        <h4>Data availability</h4>

        <ul className="decision-limitation-list">
          {summary.limitations.map((limitation) => (
            <li key={limitation}>{limitation}</li>
          ))}
        </ul>
      </div>

      {Array.isArray(sourceSummaries) && sourceSummaries.length > 0 && (
        <div className="comparison-decision-block">
          <h4>Evidence sources</h4>

          {sourceSummaries.map((side) => (
            <div className="comparison-source-side" key={side.hardwareId}>
              <p className="comparison-source-side-name">{side.name}</p>

              {!side.hasProvenance ? (
                <p className="comparison-decision-note">
                  No source information was returned for this hardware.
                </p>
              ) : side.specSources.length === 0 &&
                side.benchmarkSources.length === 0 ? (
                <p className="comparison-decision-note">
                  No source is recorded for the displayed specifications.
                </p>
              ) : (
                <ul className="source-attribution-list">
                  {side.specSources.map((source) => (
                    <li
                      className="source-attribution-item"
                      key={`spec-${source.sourceId ?? source.name}`}
                    >
                      <span className="source-attribution-metric">
                        Specifications
                      </span>
                      {source.sourceUrl ? (
                        <a
                          className="source-attribution-link"
                          href={source.sourceUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                        >
                          {source.name || "Source"}
                        </a>
                      ) : (
                        <span className="source-attribution-link">
                          {source.name || "Source not recorded"}
                        </span>
                      )}
                      {source.licenseStatus && (
                        <span className="source-license-tag">
                          {getLicenseStatusLabel(source.licenseStatus)}
                        </span>
                      )}
                    </li>
                  ))}

                  {side.benchmarkSources.map((source) => (
                    <li
                      className="source-attribution-item"
                      key={`bench-${source.benchmarkName}-${source.testType}-${source.name}`}
                    >
                      <span className="source-attribution-metric">
                        {[source.benchmarkName, source.testType]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      {source.sourceUrl ? (
                        <a
                          className="source-attribution-link"
                          href={source.sourceUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                        >
                          {source.name || "Source"}
                        </a>
                      ) : (
                        <span className="source-attribution-link">
                          {source.name || "Source not recorded"}
                        </span>
                      )}
                      {source.licenseStatus && (
                        <span className="source-license-tag">
                          {getLicenseStatusLabel(source.licenseStatus)}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {side.unattributedFields > 0 && (
                <p className="comparison-decision-note">
                  {side.unattributedFields} displayed specification value
                  {side.unattributedFields === 1 ? "" : "s"} have no recorded
                  source.
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

