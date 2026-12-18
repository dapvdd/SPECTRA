import { BUILD_INTELLIGENCE_STATUS, BUILD_LIST_SECTIONS, BUILD_SIGNAL_CATEGORY_LABELS, BUILD_SIGNAL_CATEGORY_ORDER } from "../../buildIntelligence.js";
import { BUILD_INTELLIGENCE_STATUS_CLASS } from "./intelligenceMeta.js";
import { HardwareSlotVisual } from "../HardwareVisual.jsx";


export function BuildIntelligenceSignalList({ signals, titleId }) {
  return (
    <ul className="build-intelligence-signals" aria-labelledby={titleId}>
      {signals.map((signal) => (
        <li
          key={signal.key}
          className={`build-intelligence-signal build-intelligence-signal-${signal.state}`}
        >
          <span className="build-intelligence-signal-label">{signal.label}</span>
          <strong className="build-intelligence-signal-value">
            {signal.display}
          </strong>
          <span className="build-intelligence-signal-state">
            {signal.stateLabel}
          </span>
          <span className="build-intelligence-signal-detail">{signal.detail}</span>
        </li>
      ))}
    </ul>
  );
}

export function BuildIntelligenceSection({ intelligence, buildSummary }) {
  const { overview, power, completeness, benchmarkCoverage } = intelligence;
  const isEmpty = intelligence.status === BUILD_INTELLIGENCE_STATUS.empty;

  return (
    <section
      className="build-intelligence"
      aria-labelledby="build-intelligence-title"
      aria-busy={intelligence.isLoading}
    >
      <div className="build-intelligence-header">
        <div>
          <p className="detail-section-label">BUILD INTELLIGENCE</p>
          <h3 id="build-intelligence-title">What SPECTRA can verify</h3>
          <p className="build-intelligence-headline">{overview.headline}</p>
          <p className="build-intelligence-slot">{overview.slotLabel}</p>
        </div>

        <span
          className={`performance-status ${
            BUILD_INTELLIGENCE_STATUS_CLASS[intelligence.status]
          }`}
        >
          {intelligence.statusLabel}
        </span>
      </div>

      <p className="build-intelligence-boundary">
        Build Intelligence reports only stored specifications and benchmark
        records for the selected components. It does not estimate frame rate,
        component balance, thermals, or measured power.
      </p>

      {isEmpty ? (
        <div className="build-intelligence-empty">
          <HardwareSlotVisual kind="cpu" className="build-intelligence-empty-art" />
          <p>
            Select components to build verified intelligence for this build.
            Performance evidence covers the CPU and GPU slots.
          </p>
        </div>
      ) : (
        <>
          <dl className="build-intelligence-facts">
            <div className="build-intelligence-fact">
              <dt>Reportable signals</dt>
              <dd>
                {completeness.availableCount} of {completeness.expectedCount}
              </dd>
            </div>

            <div className="build-intelligence-fact">
              <dt>Verified benchmark metrics</dt>
              <dd>
                {benchmarkCoverage.totalExpectedCount === 0
                  ? "Not collected"
                  : `${benchmarkCoverage.totalAvailableCount} of ${benchmarkCoverage.totalExpectedCount}`}
              </dd>
            </div>

            <div className="build-intelligence-fact">
              <dt>Components selected</dt>
              <dd>
                {buildSummary.selectedCount} of {buildSummary.totalSlotCount}
              </dd>
            </div>

            <div className="build-intelligence-fact">
              <dt>{power.label}</dt>
              <dd>
                {power.listedComponentTdp === null
                  ? "Not available"
                  : `${power.listedComponentTdp} W`}
              </dd>
            </div>
          </dl>

          {intelligence.isLoading && (
            <p className="build-intelligence-status" role="status">
              <span className="state-spinner" aria-hidden="true" />
              Waiting for stored component data before reporting build signals.
            </p>
          )}

          {BUILD_SIGNAL_CATEGORY_ORDER.map((category) => (
            <section
              className="build-intelligence-group"
              key={category}
              aria-labelledby={`build-intelligence-group-${category}`}
            >
              <h4
                className="detail-section-label"
                id={`build-intelligence-group-${category}`}
              >
                {BUILD_SIGNAL_CATEGORY_LABELS[category]}
              </h4>

              <BuildIntelligenceSignalList
                signals={intelligence.signals[category]}
                titleId={`build-intelligence-group-${category}`}
              />
            </section>
          ))}

          <p className="build-intelligence-notice">{power.notice}</p>

          <div className="build-intelligence-block">
            <h4>What the available data shows</h4>
            <ul className="build-intelligence-list">
              {intelligence.interpretations.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>

          {intelligence.known.length > 0 && (
            <div className="build-intelligence-block">
              <h4>Known</h4>
              <ul className="build-intelligence-list">
                {intelligence.known.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}

          {BUILD_LIST_SECTIONS.map((section) => (
            <div className="build-intelligence-block" key={section.key}>
              <h4>{section.label}</h4>
              <ul className="build-intelligence-list">
                {intelligence[section.key].map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
