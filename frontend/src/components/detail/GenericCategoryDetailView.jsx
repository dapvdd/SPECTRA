import { getDetailBackLabel } from "../../detail";
import { buildSpecSourceItems } from "../../provenance";
import { getCategoryDetailViewModel } from "../../detail.js";
import {
  DetailSpecGrid,
  SourceTransparencyFooter,
} from "./detailShared.jsx";
export function GenericCategoryDetailView({
  hardware,
  buildAction,
  onBack,
  onAddToBuild,
  onOpenFit,
  provenance,
}) {
  const viewModel = getCategoryDetailViewModel(hardware);
  const type = hardware?.type || "HARDWARE";
  const overview = buildSpecSourceItems(viewModel.overview, type, provenance);
  const keySpecifications = buildSpecSourceItems(
    viewModel.keySpecifications,
    type,
    provenance,
  );
  const technicalSpecifications = buildSpecSourceItems(
    viewModel.technicalSpecifications,
    type,
    provenance,
  );
  const backLabel = getDetailBackLabel(type);

  return (
    <section className="hardware-detail" aria-labelledby="generic-detail-title">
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
          <p className="eyebrow detail-type">{type} DETAIL</p>
          <h2 id="generic-detail-title" tabIndex={-1}>
            {viewModel.name}
          </h2>
          <p className="hardware-meta detail-meta-line">
            <span className="manufacturer-mark" aria-hidden="true">
              {viewModel.manufacturer.slice(0, 1)}
            </span>
            {viewModel.manufacturer} · {viewModel.type}
          </p>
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
    </section>
  );
}
