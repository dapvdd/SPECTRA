import { getDetailBackLabel } from "../../detail";
import { buildSpecSourceItems } from "../../provenance";
import { getGpuDetailViewModel } from "../../hardwareCard.js";
import {
  DetailReadoutStrip,
  DetailSpecGrid,
  SourceTransparencyFooter,
} from "./detailShared.jsx";
import { ScenarioRatingsSection } from "./ScenarioRatingsSection.jsx";
function GpuDetailSection({ label, items }) {
  return (
    <section className="gpu-detail-section">
      <p className="detail-section-label">{label}</p>
      <DetailSpecGrid items={items} />
    </section>
  );
}

export function GpuHardwareDetail({
  hardware,
  buildAction,
  onBack,
  onAddToBuild,
  onOpenFit,
  provenance,
}) {
  const viewModel = getGpuDetailViewModel(hardware);
  const overview = buildSpecSourceItems(viewModel.overview, "GPU", provenance);
  const memory = buildSpecSourceItems(viewModel.memory, "GPU", provenance);
  const clocks = buildSpecSourceItems(viewModel.clocks, "GPU", provenance);
  const powerPhysical = buildSpecSourceItems(
    viewModel.powerPhysical,
    "GPU",
    provenance,
  );
  const interfaceItems = buildSpecSourceItems(
    viewModel.interface,
    "GPU",
    provenance,
  );
  const backLabel = getDetailBackLabel("GPU");

  return (
    <section className="hardware-detail gpu-detail" aria-labelledby="gpu-detail-title">
      <button
        type="button"
        className="back-button"
        onClick={onBack}
        aria-label={`${backLabel} and close this detail view`}
      >
        <span aria-hidden="true">←</span> {backLabel}
      </button>

      <div className="hardware-detail-header">
        <div>
          <p className="eyebrow detail-type">GPU DETAIL</p>
          <h2 id="gpu-detail-title" tabIndex={-1}>
            {viewModel.name}
          </h2>
          <p className="hardware-meta detail-meta-line">
            <span className="manufacturer-mark" aria-hidden="true">
              {viewModel.manufacturer.slice(0, 1)}
            </span>
            {viewModel.manufacturer} · {viewModel.type}
          </p>

          <DetailReadoutStrip items={viewModel.memory} />
        </div>

        <div className="detail-header-actions">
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

      <div className="gpu-detail-sections">
        <GpuDetailSection label="OVERVIEW" items={overview} />
        <GpuDetailSection label="MEMORY" items={memory} />
        <GpuDetailSection label="CLOCK SPEEDS" items={clocks} />
        <GpuDetailSection label="POWER & PHYSICAL" items={powerPhysical} />
        <GpuDetailSection label="INTERFACE" items={interfaceItems} />
      </div>

      <SourceTransparencyFooter provenance={provenance} />

      <ScenarioRatingsSection hardwareId={hardware.id} />
    </section>
  );
}

/* M4 Task 7: scenario ratings section (M4-SCORING-v2.0). Loads the
   four-scenario payload for one hardware record and renders it faithfully —
   UNKNOWN scenarios show their named gap, spec-based scores are labeled,
   and the reference population is disclosed. Renders nothing on error. */
