import { HardwareFitModal } from "../HardwareFitModal.jsx";
import {
  CATALOG_SORTS,
} from "../../catalogSort.js";
import {
  HARDWARE_TYPES,
  getCatalogFilterState,
} from "../../catalog.js";
import {
  getCatalogRowSpecs,
  getVerifiedChip,
} from "../../hardwareCard.js";
import {
  isComparisonSupported,
} from "../../comparisonDecision.js";
import { formatSignalCount } from "../../signalProfile.js";
import { CompareSection } from "../compare/CompareSection.jsx";
import { BuildConfigurationSection } from "../build/index.js";
import { CpuDetailView } from "../detail/CpuDetailView.jsx";
import { GenericCategoryDetailView } from "../detail/GenericCategoryDetailView.jsx";
import { GpuHardwareDetail } from "../detail/GpuHardwareDetail.jsx";

/* M8.2 Task 8: the #explore section lifted verbatim from App.jsx (including
   the detail/fit rendering App nested inside it) so the App composition drops
   below the plan's < 800-line gate. Every prop is the App-scope value the
   block read before extraction; behavior-identical. */
export function CatalogSection({
  hardwareLoading,
  hardwareError,
  retryLoad,
  sortedHardware,
  visibleCount,
  setVisibleCount,
  hardwareTypeFilter,
  manufacturerFilter,
  manufacturerOptions,
  typeFacetCounts,
  manufacturerFacetCounts,
  verifiedOnlyFilter,
  setVerifiedOnlyFilter,
  setSearch,
  setManufacturerFilter,
  setHardwareTypeFilter,
  changeHardwareTypeFilter,
  catalogSort,
  setCatalogSort,
  catalogReadout,
  catalogResultSummary,
  detailView,
  intelligenceView,
  compareList,
  removeFromCompare,
  addToCompare,
  buildConfig,
  addToBuild,
  getBuildComponentAction,
  cardSpecsById,
  specProvenanceById,
  sourcesById,
  benchmarkStates,
  selectedHardware,
  detailLoading,  detailError,
  showFit,
  setShowFit,
  returnToCatalog,
  compareSelectedHardware,
  showHardwareDetail,
  hardwareChatState,
  askHardwareChat,
  retryBuildSlot,
  clearBuildSlot,
  changeBuildUseCase,
  changeBuildResolution,
  browseForBuildType,
  askBuildChat,
  retryBuildChat,
  startNewBuildChat,
  retryBuildConversation,
  buildDetailState,
  buildBenchmarkStates,
  buildChatReady,
  buildChatState,
  buildChatContextSummary,
  buildCompatibility,
  buildUserContext,
  comparisonSummary,
  selectedComparisonType,
  clearComparison,
  compareDetails,
  isGpuComparison,
  comparisonDetailState,
  decisionSummary,
  comparisonSourceSummaries,
  benchmarkComparison,
  comparisonInsights,
  aiAnalysis,
  generateAiAnalysis,
  comparisonSpecRows,
}) {
  return (
        <section id="explore" className="hardware-section">
          <div className="section-head" id="explore-top-wrap">
            <div className="section-head-text">
              <p className="eyebrow">CATALOG</p>

              <h2 id="explore-top" tabIndex={-1} className={detailView || intelligenceView ? "detail-hidden" : ""}>
                Explore Hardware
              </h2>
            </div>

            <p className="section-head-meta" role="status">
              {hardwareLoading ? "Updating" : "Live"}
            </p>
          </div>

          <div className="catalog-command">
            <div
              className="filter-buttons filter-buttons-type spectra-seg"
              role="group"
              aria-label="Filter hardware by type"
            >
              {HARDWARE_TYPES.map((type) => {
                const filterState = getCatalogFilterState(
                  type,
                  hardwareTypeFilter
                );

                const facetCount =
                  type === "All" ? null : typeFacetCounts[type];

                return (
                  <button
                    type="button"
                    key={type}
                    className={filterState.className}
                    aria-pressed={filterState.pressed}
                    onClick={() => changeHardwareTypeFilter(type)}
                  >
                    {type === "All" ? "All hardware" : type}
                    {facetCount != null && (
                      <span className="filter-facet-count" aria-hidden="true">
                        {facetCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div
              className="filter-buttons"
              role="group"
              aria-label="Filter hardware by manufacturer"
            >
              {manufacturerOptions.map((manufacturer) => {
                const filterState = getCatalogFilterState(
                  manufacturer,
                  manufacturerFilter
                );

                const facetCount =
                  manufacturer === "All"
                    ? null
                    : manufacturerFacetCounts[manufacturer];

                return (
                  <button
                    type="button"
                    key={manufacturer}
                    className={filterState.className}
                    aria-pressed={filterState.pressed}
                    onClick={() => setManufacturerFilter(manufacturer)}
                  >
                    {manufacturer}
                    {facetCount != null && (
                      <span className="filter-facet-count" aria-hidden="true">
                        {facetCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* M3.2 Task 5: the verified toggle is a cross-cutting lifecycle
                filter, not a facet dimension, so it sits outside the
                manufacturer group and carries no facet count. */}
            <div
              className="filter-buttons filter-buttons-verified"
              role="group"
              aria-label="Filter hardware by verification status"
            >
              <button
                type="button"
                className={
                  verifiedOnlyFilter
                    ? "filter-button active"
                    : "filter-button"
                }
                aria-pressed={verifiedOnlyFilter}
                onClick={() => setVerifiedOnlyFilter((current) => !current)}
              >
                Verified only
              </button>
            </div>

            <div className="catalog-command-sort">
              <label className="catalog-sort-label" htmlFor="catalog-sort">
                Sort
              </label>

              <select
                id="catalog-sort"
                className="catalog-sort-select"
                value={catalogSort}
                aria-describedby="catalog-sort-scope"
                onChange={(event) => setCatalogSort(event.target.value)}
              >
                {CATALOG_SORTS.map((sort) => (
                  <option key={sort.key} value={sort.key}>
                    {sort.label}
                  </option>
                ))}
              </select>
              <span className="sr-only" id="catalog-sort-scope">
                Applies to the records currently shown on this page. The server
                decides which records are listed.
              </span>
            </div>
          </div>

          <div className="catalog-readout" aria-live="polite" id="catalog-count">
            <div className="catalog-readout-figure">
              <span className="catalog-readout-value">
                {formatSignalCount(catalogReadout.value)}
              </span>
              <span className="catalog-readout-label">{catalogReadout.label}</span>
            </div>

            <span className="catalog-readout-meta">
              {catalogReadout.meta ? `${catalogReadout.meta} · ` : ""}
              {catalogResultSummary}
            </span>
          </div>

          <div
            className={detailView || intelligenceView ? "catalog-content detail-hidden" : "catalog-content"}
            aria-busy={hardwareLoading}
          >
            {hardwareLoading ? (
              <div
                className="hardware-grid hardware-grid-skeleton"
                role="status"
                aria-live="polite"
              >
                <span className="sr-only">
                  Loading the catalog: fetching verified hardware records.
                </span>

                {Array.from({ length: 6 }, (_, index) => (
                  <div
                    className="skeleton-row"
                    key={index}
                    aria-hidden="true"
                  >
                    <span className="skeleton-block" />
                    <span className="skeleton-block skeleton-block-title" />
                    <span className="skeleton-block" />
                  </div>
                ))}
              </div>
            ) : hardwareError ? (
              <div className="catalog-state catalog-state-error" role="alert">
                <h3>Catalog unavailable</h3>
                <p>{hardwareError}</p>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={retryLoad}
                >
                  Try Again
                </button>
              </div>
            ) : sortedHardware.length === 0 ? (
              <div className="hardware-empty">
                <span className="hardware-empty-icon" aria-hidden="true">
                  ◈
                </span>

                <h3>No hardware found</h3>

                <p>
                  Try another search term or change your filter.
                </p>

                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setSearch("");
                    setManufacturerFilter("All");
                    setHardwareTypeFilter("All");
                  }}
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <div className="hardware-grid">
                {sortedHardware
                  .slice(0, visibleCount)
                  .map((item) => {
                    const buildAction = getBuildComponentAction(buildConfig, item);
                    const inComparison = compareList.some(
                      (hardware) => hardware.id === item.id
                    );
                    const comparisonFull = !inComparison && compareList.length >= 2;

                    /* Spec-strip state (Phase E3): the cache holds undefined
                       (fetch in flight), null (fetch failed) or the specs
                       object (loaded, possibly empty). Each state renders
                       honestly: pending shows the skeleton, a failed fetch
                       offers a retry, loaded-but-empty says so. CPUs carry
                       catalog-identity data instead of a fabricated strip. */
                    const specState =
                      item.type === "GPU"
                        ? cardSpecsById[item.id] === undefined
                          ? "pending"
                          : cardSpecsById[item.id] === null
                            ? "failed"
                            : "loaded"
                        : "catalog-only";
                    const cardSpecRows =
                      specState === "loaded"
                        ? getCatalogRowSpecs(
                            item.type,
                            cardSpecsById[item.id],
                            item
                          )
                        : [];
                    const specEmpty =
                      specState === "loaded" && cardSpecRows.length === 0;
                    /* M3.2: the chip mirrors the verified contract; absent on
                       legacy rows without lifecycle columns. */
                    const verifiedChip = getVerifiedChip(item);

                    return (
                      <article
                        className={`hardware-card ${
                          inComparison ? "in-comparison" : ""
                        }`}
                        key={item.id}
                      >
                        <button
                          type="button"
                          className="hardware-card-main"
                          onClick={() => showHardwareDetail(item.id)}
                        >
                          <span className="hardware-card-kicker spectra-badge">
                            {item.type || "CPU"}
                            {/* M3.2: verified-published rows carry the chip;
                                the helper mirrors the server contract and
                                earns nothing on half-verified rows. M8.4:
                                chip adopts the gold badge primitive. */}
                            {verifiedChip && (
                              <span className="hardware-card-verified-chip spectra-badge-gold">
                                {verifiedChip}
                              </span>
                            )}
                          </span>
                          <h3>{item.name}</h3>
                          <span className="hardware-card-manufacturer">
                            {item.manufacturer}
                          </span>

                          {specState === "loaded" && cardSpecRows.length > 0 ? (
                            <div className="hardware-card-specs spectra-inset">
                              {cardSpecRows.map((row) => (
                                <span key={row.label}>
                                  <em>{row.label}</em>
                                  <strong>{row.value}</strong>
                                </span>
                              ))}
                            </div>
                          ) : specState === "pending" ? (
                            <div className="hardware-card-specs hardware-card-specs-pending">
                              <span>
                                <em>Specs</em>
                                <strong aria-hidden="true">····</strong>
                                <span className="sr-only">Loading specifications</span>
                              </span>
                            </div>
                          ) : specState === "failed" ? (
                            <div className="hardware-card-specs hardware-card-specs-failed">
                              <span>
                                <em>Specs</em>
                                <strong>Unavailable</strong>
                              </span>
                            </div>
                          ) : specEmpty ? (
                            <div className="hardware-card-specs hardware-card-specs-identity">
                              <span>
                                <em>Specs</em>
                                <strong>Not listed</strong>
                              </span>
                            </div>
                          ) : (
                            <div className="hardware-card-specs hardware-card-specs-identity">
                              <span>
                                <em>Class</em>
                                <strong>{item.type || "CPU"}</strong>
                              </span>
                              <span>
                                <em>Maker</em>
                                <strong>{item.manufacturer}</strong>
                              </span>
                            </div>
                          )}

                          <span className="hardware-card-action">
                            View specifications <span aria-hidden="true">→</span>
                          </span>
                        </button>

                        <div className="hardware-card-actions">
                          {isComparisonSupported(item.type) && (
                            <button
                              type="button"
                              className={`compare-button ${inComparison ? "added" : ""}`}
                              aria-pressed={inComparison}
                              aria-label={
                                inComparison
                                  ? `Remove ${item.name} from comparison`
                                  : `Add ${item.name} to comparison`
                              }
                              onClick={(event) => {
                                event.stopPropagation();
                                if (inComparison) {
                                  removeFromCompare(item.id);
                                  return;
                                }
                                addToCompare(item);
                              }}
                              disabled={comparisonFull}
                            >
                              {inComparison
                                ? "✓ In Comparison"
                                : comparisonFull
                                  ? "Comparison Full"
                                  : "Compare"}
                            </button>
                          )}

                          {buildAction.isBuildSlot && (
                            <button
                              type="button"
                              className={`build-button ${
                                buildAction.alreadySelected ? "added" : ""
                              }`}
                              aria-pressed={buildAction.alreadySelected}
                              aria-label={
                                buildAction.alreadySelected
                                  ? `${item.name} is selected in the build`
                                  : `Add ${item.name} to the build`
                              }
                              onClick={(event) => {
                                event.stopPropagation();
                                addToBuild(item);
                              }}
                            >
                              {buildAction.actionLabel}
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
              </div>
            )}
          </div>

          {!detailView && visibleCount < sortedHardware.length && (
            <div className="load-more-container">
              <button
                type="button"
                className="secondary-button load-more-button"
                onClick={() =>
                  setVisibleCount((prev) =>
                    Math.min(prev + 12, sortedHardware.length)
                  )
                }
              >
                Load more hardware
              </button>
            </div>
          )}

          {!detailView && detailLoading && (
            <p className="detail-status" role="status" aria-live="polite">
              Loading hardware details...
            </p>
          )}

          {!detailView && detailError && (
            <p className="detail-error" role="alert">
              {detailError}
            </p>
          )}

          {detailView && detailLoading && (
            <div className="detail-state" role="status" aria-live="polite">
              <span className="state-spinner" aria-hidden="true" />
              <strong>Loading hardware details</strong>
              <span>Fetching verified specifications and benchmark data.</span>
            </div>
          )}

          {detailView && detailError && !selectedHardware && (
            <div className="detail-state detail-state-error" role="alert">
              <strong>Hardware details unavailable</strong>
              <span>{detailError}</span>
              <button
                type="button"
                className="secondary-button"
                onClick={returnToCatalog}
              >
                Back to catalog
              </button>
            </div>
          )}

          {detailView && selectedHardware && (
            selectedHardware.type === "GPU" ? (
              <GpuHardwareDetail
                hardware={selectedHardware}
                buildAction={getBuildComponentAction(buildConfig, selectedHardware)}
                onBack={returnToCatalog}
                onAddToBuild={() => addToBuild(selectedHardware)}
                onOpenFit={() => setShowFit(true)}
                provenance={specProvenanceById[selectedHardware.id]}
              />
            ) : selectedHardware.type === "RAM" ||
              selectedHardware.type === "STORAGE" ||
              selectedHardware.type === "MOTHERBOARD" ||
              selectedHardware.type === "PSU" ? (
              <GenericCategoryDetailView
                hardware={selectedHardware}
                buildAction={getBuildComponentAction(buildConfig, selectedHardware)}
                onBack={returnToCatalog}
                onAddToBuild={() => addToBuild(selectedHardware)}
                onOpenFit={() => setShowFit(true)}
                provenance={specProvenanceById[selectedHardware.id]}
              />
            ) : (
              <CpuDetailView
                hardware={selectedHardware}
                benchmarkState={benchmarkStates[selectedHardware.id]}
                compareList={compareList}
                buildAction={getBuildComponentAction(buildConfig, selectedHardware)}
                onBack={returnToCatalog}
                onCompare={compareSelectedHardware}
                onAddToBuild={() => addToBuild(selectedHardware)}
                onOpenFit={() => setShowFit(true)}
                detailError={detailError}
                chatState={hardwareChatState}
                onAskQuestion={askHardwareChat}
                provenance={specProvenanceById[selectedHardware.id]}
                sourcesById={sourcesById}
              />
            )
          )}

          {showFit && selectedHardware && (
            <HardwareFitModal
              hardwareId={selectedHardware.id}
              hardwareName={selectedHardware.name}
              hardwareType={selectedHardware.type}
              onClose={() => setShowFit(false)}
            />
          )}

          <BuildConfigurationSection
            buildConfig={buildConfig}
            buildDetailState={buildDetailState}
            buildBenchmarkStates={buildBenchmarkStates}
            buildUserContext={buildUserContext}
            buildChatReady={buildChatReady}
            buildChatState={buildChatState}
            buildChatContextSummary={buildChatContextSummary}
            compatibility={buildCompatibility}
            onSelectType={browseForBuildType}
            onClearSlot={clearBuildSlot}
            onRetrySlot={retryBuildSlot}
            onUseCaseChange={changeBuildUseCase}
            onResolutionChange={changeBuildResolution}
            onAskBuildQuestion={askBuildChat}
            onRetryBuildChat={retryBuildChat}
            onNewBuildChat={startNewBuildChat}
            onRetryBuildConversation={retryBuildConversation}
          />

          <CompareSection
            detailView={detailView}
            intelligenceView={intelligenceView}
            comparisonSummary={comparisonSummary}
            selectedComparisonType={selectedComparisonType}
            clearComparison={clearComparison}
            compareList={compareList}
            compareDetails={compareDetails}
            isGpuComparison={isGpuComparison}
            comparisonDetailState={comparisonDetailState}
            benchmarkStates={benchmarkStates}
            sourcesById={sourcesById}
            decisionSummary={decisionSummary}
            comparisonSourceSummaries={comparisonSourceSummaries}
            benchmarkComparison={benchmarkComparison}
            comparisonInsights={comparisonInsights}
            aiAnalysis={aiAnalysis}
            generateAiAnalysis={generateAiAnalysis}
            removeFromCompare={removeFromCompare}
            comparisonSpecRows={comparisonSpecRows}
          />

          <section id="about" className="about-section" aria-labelledby="about-title">
            <p className="eyebrow">ABOUT SPECTRA</p>
            <h2 id="about-title" className="sr-only">
              About SPECTRA
            </h2>
            <p>
              A focused way to inspect hardware specifications and compare verified
              performance data without filling gaps with estimates.
            </p>
          </section>
        </section>
  );
}
