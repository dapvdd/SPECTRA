import { getBenchmarkSources, getHardwareSourceMeta, getLicenseStatusLabel, getProvenanceStatusLabel } from "../../provenance";
export function EvidenceGroup({ group, compareDetails }) {
  if (!group || group.measurableCount === 0) {
    return (
      <div className="comparison-decision-block">
        <h4>{group?.label ?? "Evidence"}</h4>
        <p className="comparison-decision-note">No data</p>
      </div>
    );
  }

  const names = {
    cpuA: compareDetails?.[0]?.name ?? "CPU A",
    cpuB: compareDetails?.[1]?.name ?? "CPU B",
  };

  return (
    <div className="comparison-decision-block">
      <h4>{group.label}</h4>

      {group.wins.cpuA > 0 && (
        <p className="comparison-decision-note">
          <strong>{names.cpuA}</strong> leads in {group.wins.cpuA} of{" "}
          {group.measurableCount} measurable {group.label.toLowerCase()}.
        </p>
      )}
      {group.wins.cpuB > 0 && (
        <p className="comparison-decision-note">
          <strong>{names.cpuB}</strong> leads in {group.wins.cpuB} of{" "}
          {group.measurableCount} measurable {group.label.toLowerCase()}.
        </p>
      )}
      {group.wins.cpuA === 0 && group.wins.cpuB === 0 && group.ties > 0 && (
        <p className="comparison-decision-note">
          All {group.measurableCount} measurable {group.label.toLowerCase()} are
          tied.
        </p>
      )}

      {group.metrics.length > 0 && (
        <ul className="decision-lead-list">
          {group.metrics.map((metric) => (
            <li className="decision-lead-group" key={metric.key}>
              <div className="decision-lead-heading">
                <strong>{metric.winnerName}</strong>
                <span>
                  leads {group.wins[metric.winner]} of {group.measurableCount}
                </span>
              </div>
              <ul className="decision-lead-metrics">
                <li key={metric.key}>
                  <span>{metric.label}</span>
                  <span>
                    {metric.direction === "lower" ? "" : "+"}
                    {metric.differencePercent.toFixed(1)}%{" "}
                    {metric.direction === "lower" ? "lower" : "higher"}
                  </span>
                </li>
              </ul>
            </li>
          ))}
        </ul>
      )}

      {group.tieDetails.length > 0 && (
        <ul className="decision-tie-list">
          {group.tieDetails.map((tie) => (
            <li key={tie.key}>
              <span>{tie.label}</span>
              <span>
                tie at{" "}
                {tie.format === "integer"
                  ? tie.value.toLocaleString()
                  : tie.value.toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}
                {tie.unit ? ` ${tie.unit}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}

      {group.coverage && group.coverage.isPartial && (
        <p className="comparison-decision-note">
          Benchmark data is available for {group.coverage.withData} of{" "}
          {group.coverage.total} sides.
        </p>
      )}
    </div>
  );
}


export function SourceRecordItem({ record }) {
  return (
    <li className="source-record">
      <span className="source-record-name">
        {record.sourceName || "Source not recorded"}
      </span>

      {record.publisher && (
        <span className="source-record-publisher">{record.publisher}</span>
      )}

      <span className="source-record-status">
        {getProvenanceStatusLabel(record.evidenceStatus)}
      </span>

      {record.licenseStatus && (
        <span className="source-license-tag">
          {getLicenseStatusLabel(record.licenseStatus)}
        </span>
      )}

      {record.evidencedValue ? (
        <span className="source-record-value">
          Evidence: {record.evidencedValue}
        </span>
      ) : null}

      {record.accessDate && (
        <span className="source-record-date">
          Retrieved {record.accessDate}
        </span>
      )}

      {record.sourceUrl && (
        <a
          className="source-record-link"
          href={record.sourceUrl}
          target="_blank"
          rel="noreferrer noopener"
        >
          View source
        </a>
      )}
    </li>
  );
}
export function SourceDisclosure({ source }) {
  if (!source) {
    return null;
  }

  if (source.records.length === 0) {
    return (
      <span className="spec-source spec-source-empty">
        No source recorded
      </span>
    );
  }

  return (
    <details className="spec-source">
      <summary>
        {source.records.length === 1
          ? "Source"
          : `Sources (${source.records.length})`}
      </summary>
      <ul className="source-record-list">
        {source.records.map((record) => (
          <SourceRecordItem key={record.id ?? record.fieldName} record={record} />
        ))}
      </ul>
    </details>
  );
}
export function DetailSpecGrid({ items }) {
  return (
    <div className="spec-grid">
      {items.map((item) => (
        <div key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
          <SourceDisclosure source={item.source} />
        </div>
      ))}
    </div>
  );
}

/* M3 source-transparency footer for the Build Planner category detail
   views: completeness readout, most recent human verification date and the
   standing attribution notice. Degrades to nothing when provenance failed
   to load — it never blocks the specification view. */
export function SourceTransparencyFooter({ provenance }) {
  const meta = getHardwareSourceMeta(provenance);

  if (!meta.hasProvenance) {
    return null;
  }

  const completeness =
    meta.totalFields > 0
      ? Math.round((meta.verifiedFields / meta.totalFields) * 100)
      : 0;

  return (
    <div className="source-transparency-footer">
      <p className="detail-section-label">SOURCE TRANSPARENCY</p>
      <ul className="source-attribution-list">
        <li className="source-attribution-item">
          <span className="source-attribution-metric">Verified fields</span>
          <span className="source-attribution-link">
            {meta.verifiedFields} of {meta.totalFields} shown fields carry a
            recorded source ({completeness}%)
          </span>
        </li>
        <li className="source-attribution-item">
          <span className="source-attribution-metric">Last verified</span>
          <span className="source-attribution-link">
            {meta.lastVerifiedOn ?? "Not recorded"}
          </span>
        </li>
        <li className="source-attribution-item">
          <span className="source-attribution-metric">Attribution</span>
          <span className="source-attribution-link">{meta.attribution}</span>
        </li>
      </ul>
    </div>
  );
}

/* Key specifications as a readout strip under the detail name: the first
   instrument row of the masthead. Values come straight from the detail view
   model; nothing here re-derives or estimates. Unavailable values render the
   honest N/A from formatDetailValue. */
export function DetailReadoutStrip({ items, limit = 4 }) {
  const readouts = items
    .filter((item) => item.value !== "N/A")
    .slice(0, limit);

  if (readouts.length === 0) {
    return null;
  }

  return (
    <dl className="detail-readout-strip">
      {readouts.map((item) => (
        <div className="detail-readout" key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function BenchmarkSourceFootnotes({ benchmarkState, sourcesById, label }) {
  const sources = getBenchmarkSources(benchmarkState);

  if (sources.length === 0) {
    return null;
  }

  return (
    <div className="benchmark-sources">
      <p className="detail-section-label">{label || "BENCHMARK SOURCES"}</p>
      <ul className="source-attribution-list">
        {sources.map((entry) => {
          const licenseStatus =
            entry.source?.licenseStatus ||
            (entry.source ? sourcesById?.[entry.source.id]?.licenseStatus : null) ||
            null;
          const metricLabel = [entry.benchmarkName, entry.testType, entry.unit]
            .filter(Boolean)
            .join(" · ");

          return (
            <li key={entry.key} className="source-attribution-item">
              <span className="source-attribution-metric">{metricLabel}</span>

              {entry.source?.url ? (
                <a
                  className="source-attribution-link"
                  href={entry.source.url}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  {entry.source.name || "Source"}
                </a>
              ) : (
                <span className="source-attribution-link">
                  Source not recorded
                </span>
              )}

              {licenseStatus && (
                <span className="source-license-tag">
                  {getLicenseStatusLabel(licenseStatus)}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
