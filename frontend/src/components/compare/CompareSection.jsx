import { HardwareSlotVisual } from "../HardwareVisual.jsx";
import {
  PerformanceSection,
  ComparisonDecisionSupport,
  BenchmarkComparison,
  ComparisonInsights,
  AiAnalysis,
  SuitabilityComparisonSection,
} from "../comparison/index.js";

/* Verbatim from the pre-extraction App.jsx monolith: A/B slot labels for the
   comparison performance cards. Lost in the M8.2 Task 8 move; restored after
   the compare-flow crash review. */
const COMPARISON_SLOT_LETTERS = ["A", "B"];

/* M8.2 Task 8: the #compare section lifted verbatim from App.jsx so the App
   composition drops below the plan's < 800-line gate. Every prop is the
   App-scope value the block read before extraction; behavior-identical. */
export function CompareSection({
  detailView,
  intelligenceView,
  comparisonSummary,
  selectedComparisonType,
  clearComparison,
  compareList,
  compareDetails,
  isGpuComparison,
  comparisonDetailState,
  loadComparisonDetail,
  benchmarkStates,
  sourcesById,
  decisionSummary,
  comparisonSourceSummaries,
  benchmarkComparison,
  comparisonInsights,
  aiAnalysis,
  generateAiAnalysis,
  removeFromCompare,
  comparisonSpecRows,
}) {
  return (
          <section
            id="compare"
            className={`comparison-section ${detailView || intelligenceView ? "detail-hidden" : ""}`}
            aria-labelledby="compare-title"
          >
            <div className="section-head">
              <div className="section-head-text">
                <p className="eyebrow">HARDWARE COMPARISON</p>

                <h2 id="compare-title">{comparisonSummary.heading}</h2>
              </div>

              <p className="section-head-status" role="status">
                {comparisonSummary.status}
              </p>
            </div>

            {compareList.length === 0 ? (
              <div className="comparison-empty" data-testid="comparison-empty">
                <div className="comparison-slots" role="list">
                  <div className="comparison-slot" role="listitem">
                    <div className="comparison-slot-head">
                      <span className="comparison-slot-index">01</span>
                      <span className="comparison-slot-status">Empty</span>
                    </div>
                    <HardwareSlotVisual kind="cpu" />
                    <div className="comparison-slot-copy">
                      <strong>Slot A</strong>
                      <span>Choose a CPU or GPU from Explore Hardware.</span>
                    </div>
                    <a className="comparison-slot-action" href="#explore">
                      Browse catalog <span aria-hidden="true">→</span>
                    </a>
                  </div>

                  <div className="comparison-slot" role="listitem">
                    <div className="comparison-slot-head">
                      <span className="comparison-slot-index">02</span>
                      <span className="comparison-slot-status">Empty</span>
                    </div>
                    <HardwareSlotVisual kind="gpu" />
                    <div className="comparison-slot-copy">
                      <strong>Slot B</strong>
                      <span>The second selection completes the pair.</span>
                    </div>
                    <a className="comparison-slot-action" href="#explore">
                      Browse catalog <span aria-hidden="true">→</span>
                    </a>
                  </div>
                </div>

                <p className="comparison-empty-note">
                  Selected hardware appears here with verified specs and benchmark
                  results.
                </p>
              </div>
            ) : (
              <div className="comparison-content">
                {comparisonSummary.needsSecondItem && (
                  <p className="comparison-instruction">
                    Select another {selectedComparisonType || "CPU"} to start
                    comparing hardware.
                  </p>
                )}

                <button
                  type="button"
                  className="clear-compare-button"
                  onClick={clearComparison}
                >
                  Clear Comparison
                </button>

                {compareDetails.length === 2 && (
                  <div
                    className="comparison-legend"
                    aria-label="Comparison guidance"
                  >
                    <span className="comparison-legend-title">
                      <span
                        className="comparison-legend-swatch"
                        aria-hidden="true"
                      />
                      Highlighted value is better
                    </span>

                    <span>
                      Higher is better:{" "}
                      {isGpuComparison
                        ? "VRAM, Memory Bandwidth, Core Clock, Boost Clock."
                        : "Cores, Threads, Base Clock, Boost Clock."}
                    </span>

                    <span>
                      Lower is better:{" "}
                      {isGpuComparison ? "TDP, Length." : "TDP."}
                    </span>
                  </div>
                )}

                {compareDetails.length === 2 && (
                  <p className="comparison-scroll-hint">
                    <span aria-hidden="true">↔</span> Scroll horizontally to
                    view the full comparison on smaller screens.
                  </p>
                )}

                <div className="comparison-performance">
                  {compareList.map((item, index) => {
                    const requestState =
                      comparisonDetailState.requestStatesById[item.id];
                    const detail = comparisonDetailState.detailsById[item.id];
                    // A and B, not the slot label: the pair should read as a
                    // relation. The type is already carried by the section label
                    // and the table headers.
                    const slotLetter = COMPARISON_SLOT_LETTERS[index] || "";

                    if (requestState?.status === "error") {
                      return (
                        <section
                          className="comparison-performance-card comparison-detail-error"
                          key={item.id}
                          role="alert"
                          data-slot={slotLetter}
                        >
                          <p className="detail-section-label">
                            {item.type === "GPU" ? "GPU DETAIL" : "CPU DETAIL"}
                          </p>
                          <h3>{item.name}</h3>
                          <p>
                            Unable to load{" "}
                            {item.type === "GPU" ? "GPU" : "CPU"} details.
                          </p>
                          <div className="comparison-detail-actions">
                            <button
                              type="button"
                              className="secondary-button"
                              onClick={() => loadComparisonDetail(item)}
                            >
                              Retry
                            </button>
                            <button
                              type="button"
                              className="remove-compare-button"
                              onClick={() => removeFromCompare(item.id)}
                            >
                              Remove
                            </button>
                          </div>
                        </section>
                      );
                    }

                    if (!detail || requestState?.status === "loading") {
                      return (
                        <section
                          className="comparison-performance-card"
                          key={item.id}
                          aria-busy={true}
                          role="status"
                          data-slot={slotLetter}
                        >
                          <p className="detail-section-label">
                            {item.type === "GPU" ? "GPU DETAIL" : "CPU DETAIL"}
                          </p>
                          <h3>{item.name}</h3>
                          <div className="comparison-loading">
                            <span className="state-spinner" aria-hidden="true" />
                            Loading selected{" "}
                            {item.type === "GPU" ? "GPU" : "CPU"} details...
                          </div>
                        </section>
                      );
                    }

                    return (
                      <section
                        className="comparison-performance-card"
                        key={item.id}
                        data-slot={slotLetter}
                      >
                        <p className="detail-section-label">PERFORMANCE</p>
                        <h3>{detail.name}</h3>
                        <PerformanceSection
                          benchmarkState={benchmarkStates[detail.id]}
                          hardwareType={item.type || "CPU"}
                          titleId={`comparison-performance-${detail.id}`}
                          sourcesById={sourcesById}
                        />
                      </section>
                    );
                  })}
                </div>


                {compareDetails.length === 2 && (
                  <ComparisonDecisionSupport
                    summary={decisionSummary}
                    compareDetails={compareDetails}
                    sourceSummaries={comparisonSourceSummaries}
                  />
                )}

                {compareDetails.length === 2 && !isGpuComparison && (
                  <BenchmarkComparison
                    comparisonData={benchmarkComparison}
                    compareDetails={compareDetails}
                    benchmarkStates={benchmarkStates}
                    sourcesById={sourcesById}
                  />
                )}

                 {compareDetails.length === 2 && isGpuComparison && (
                   <section
                     className="benchmark-comparison"
                     aria-labelledby="gpu-benchmark-comparison-title"
                   >
                     <div className="benchmark-comparison-header">
                       <div>
                         <p className="detail-section-label">GPU BENCHMARKS</p>
                         <h3 id="gpu-benchmark-comparison-title">
                           No GPU benchmark data
                         </h3>
                       </div>
                       <span className="performance-status">NO DATA</span>
                     </div>
                     <p className="benchmark-comparison-notice">
                       No verified GPU benchmark results are available for these
                       GPUs yet.
                     </p>
                   </section>
                 )}

                {compareDetails.length === 2 && (
                  <ComparisonInsights
                    insights={comparisonInsights}
                    compareDetails={compareDetails}
                  />
                )}

                {compareDetails.length === 2 && !isGpuComparison && (
                  <AiAnalysis
                    analysis={aiAnalysis}
                    onGenerate={generateAiAnalysis}
                  />
                )}

                {compareDetails.length === 2 && (
                  <div className="comparison-table-wrapper" tabIndex={0} role="group" aria-label={`${isGpuComparison ? "GPU" : "CPU"} specification table, scrollable horizontally`}>
                    <table className="comparison-table">
                      <caption className="sr-only">
                        Side-by-side{" "}
                        {isGpuComparison ? "GPU" : "CPU"} specification comparison
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">Specification</th>

                          {compareDetails.map((item) => (
                            <th scope="col" key={item.id}>
                              <div className="comparison-header">
                                <span
                                  className="comparison-header-type"
                                  aria-hidden="true"
                                >
                                  {item.type}
                                </span>
                                <span>{item.name}</span>

                                <button
                                  type="button"
                                  className="remove-compare-button"
                                  aria-label={`Remove ${item.name} from comparison`}
                                  onClick={() =>
                                    removeFromCompare(item.id)
                                  }
                                >
                                  Remove
                                </button>
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {comparisonSpecRows.map((row) => (
                          <tr key={row.key}>
                            <th scope="row">
                              <span className="comparison-row-label">
                                {row.label}
                              </span>

                              {row.direction && (
                                <span className="comparison-row-direction">
                                  {row.direction === "lower"
                                    ? "Lower is better"
                                    : "Higher is better"}
                                </span>
                              )}

                              <span className="comparison-row-summary">
                                {row.summary}
                              </span>
                            </th>

                            {row.cells.map((cell) => (
                              <td key={cell.side} className={cell.className}>
                                <span className="comparison-cell-value">
                                  {cell.display}
                                </span>

                                {cell.marker && (
                                  <span className="comparison-cell-marker">
                                    {cell.marker}
                                  </span>
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {compareDetails.length === 2 && (
                  <SuitabilityComparisonSection compareDetails={compareDetails} />
                )}
              </div>
            )}
          </section>
  );
}
