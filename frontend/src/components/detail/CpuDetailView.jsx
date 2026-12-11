import { getDetailBackLabel, getDetailComparisonAction } from "../../detail";
import { buildSpecSourceItems } from "../../provenance";
import { getCpuDetailViewModel } from "../../detail.js";
import {
  DetailReadoutStrip,
  DetailSpecGrid,
  SourceTransparencyFooter,
} from "./detailShared.jsx";
import { ScenarioRatingsSection } from "./ScenarioRatingsSection.jsx";
import { PerformanceSection } from "../comparison/PerformanceSection.jsx";
import { HardwareChatSection } from "../ChatView.jsx";
export function CpuDetailView({
  hardware,
  benchmarkState,
  compareList,
  buildAction,
  onBack,
  onCompare,
  onAddToBuild,
  onOpenFit,
  detailError,
  chatState,
  onAskQuestion,
  provenance,
  sourcesById,
}) {
  const viewModel = getCpuDetailViewModel(hardware);
  const overview = buildSpecSourceItems(viewModel.overview, "CPU", provenance);
  const keySpecifications = buildSpecSourceItems(
    viewModel.keySpecifications,
    "CPU",
    provenance,
  );
  const technicalSpecifications = buildSpecSourceItems(
    viewModel.technicalSpecifications,
    "CPU",
    provenance,
  );
  const comparisonAction = getDetailComparisonAction(compareList, hardware.id);
  const backLabel = getDetailBackLabel("CPU");

  return (
    <section className="hardware-detail" aria-labelledby="cpu-detail-title">
      <button
        type="button"
        className="back-button"
        onClick={onBack}
        aria-label={`${backLabel} and close this detail view`}
      >
        <span aria-hidden="true">←</span> {backLabel}
      </button>

      {detailError && (
        <div className="detail-state detail-state-error" role="alert">
          <strong>CPU details unavailable</strong>
          <span>{detailError}</span>
        </div>
      )}

      <div className="hardware-detail-header">
        <div>
          <p className="eyebrow detail-type">CPU DETAIL</p>
          <h2 id="cpu-detail-title" tabIndex={-1}>
            {viewModel.name}
          </h2>
          <p className="hardware-meta detail-meta-line">
            <span className="manufacturer-mark" aria-hidden="true">
              {viewModel.manufacturer.slice(0, 1)}
            </span>
            {viewModel.manufacturer} · {viewModel.type}
          </p>

          <DetailReadoutStrip items={keySpecifications} />
        </div>

        <div className="detail-header-actions">
          <button
            type="button"
            className={`detail-compare-button detail-actions-compare spectra-btn-primary ${
              comparisonAction.alreadySelected ? "added" : ""
            }`}
            onClick={onCompare}
            disabled={comparisonAction.comparisonFull}
            aria-pressed={comparisonAction.alreadySelected}
          >
            {comparisonAction.alreadySelected
              ? `✓ CPU ${comparisonAction.comparisonSlot} selected`
              : comparisonAction.comparisonFull
                ? "Comparison Full"
                : "Compare CPU"}
          </button>

          <button
            type="button"
            className={`detail-build-button spectra-btn-ghost ${
              buildAction.alreadySelected ? "added" : ""
            }`}
            onClick={onAddToBuild}
            aria-pressed={buildAction.alreadySelected}
          >
            {buildAction.actionLabel}
          </button>

          <button
            type="button"
            className="detail-compare-button hardware-fit-btn spectra-btn-ghost"
            onClick={onOpenFit}
          >
            Hardware Fit
          </button>
        </div>
      </div>

      <div className="detail-specifications">
        <p className="detail-section-label">OVERVIEW</p>
        <DetailSpecGrid items={overview} />

        <p className="detail-section-label technical-label">
          KEY SPECIFICATIONS
        </p>
        <DetailSpecGrid items={keySpecifications} />

        <p className="detail-section-label technical-label">
          TECHNICAL SPECIFICATIONS
        </p>
        <DetailSpecGrid items={technicalSpecifications} />
      </div>

      <SourceTransparencyFooter provenance={provenance} />

      <ScenarioRatingsSection hardwareId={hardware.id} />

      <PerformanceSection
        benchmarkState={benchmarkState}
        titleId="cpu-performance-title"
        sourcesById={sourcesById}
      />

      <HardwareChatSection chatState={chatState} onAsk={onAskQuestion} />
    </section>
  );
}
