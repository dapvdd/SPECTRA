import { BUILD_DETAIL_STATUS, getBuildComponentSpecs, getBuildComponentSummary, getBuildSlotDisplayName } from "../../buildConfig.js";
import { HardwareSlotVisual } from "../HardwareVisual.jsx";
export function BuildComponentCard({
  type,
  selection,
  detail,
  requestState,
  onChange,
  onClear,
  onRetry,
}) {
  const summary = getBuildComponentSummary(detail || selection);
  const specs = getBuildComponentSpecs(detail);
  const busy = requestState.status === BUILD_DETAIL_STATUS.loading;
  const errored = requestState.status === BUILD_DETAIL_STATUS.error;
  const state = !selection
    ? "empty"
    : busy
      ? "loading"
      : errored
        ? "error"
        : "ready";
  const displayName = getBuildSlotDisplayName(type);

  return (
    <section
      className="build-component-card"
      aria-labelledby={`build-slot-${type}`}
      data-state={state}
    >
      <div className="build-component-slot-head">
        <span
          className="build-component-slot-class spectra-badge"
          aria-hidden="true"
          id={`build-slot-${type}`}
        >
          {displayName}
        </span>
        <span className="build-component-slot-status">
          {!selection
            ? "Empty slot"
            : busy
              ? "Loading details"
              : errored
                ? "Details unavailable"
                : "Selected"}
        </span>
      </div>

      <HardwareSlotVisual
        kind={
          type === "GPU" ? "gpu"
            : type === "CPU" ? "cpu"
              : type === "RAM" ? "ram"
                : type === "STORAGE" ? "storage"
                  : type === "MOTHERBOARD" ? "motherboard"
                    : "psu"
        }
      />

      {!selection ? (
        <div className="build-component-empty">
          <strong>Select a {displayName}</strong>
          <span>
            Use Explore Hardware or a hardware detail page to choose one.
          </span>
          <button
            type="button"
            className="build-component-select-button"
            onClick={onChange}
          >
            Browse {displayName} catalog
          </button>
        </div>
      ) : (
        <>
          <div className="build-component-head">
            <h3>{summary.name}</h3>
            <span className="build-component-manufacturer">
              {summary.manufacturer}
            </span>
            {summary.subtitle && (
              <span className="build-component-subtitle">{summary.subtitle}</span>
            )}
          </div>

          {busy && (
            <p className="build-component-status" role="status" aria-live="polite">
              <span className="state-spinner" aria-hidden="true" />
              Loading {displayName} details...
            </p>
          )}

          {errored && (
            <div className="build-component-error" role="alert">
              <strong>{displayName} details unavailable</strong>
              <span>{requestState.message}</span>
              <button
                type="button"
                className="build-retry-button"
                onClick={onRetry}
              >
                Retry
              </button>
            </div>
          )}

          {!busy && !errored && specs.length > 0 && (
            <div className="spec-grid build-component-specs spectra-inset">
              {specs.map((item) => (
                <div key={item.label}>
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          )}

          <div className="build-component-actions">
            <button
              type="button"
              className="build-action-button"
              onClick={onChange}
            >
              Change {displayName}
            </button>

            <button
              type="button"
              className="build-clear-button"
              onClick={onClear}
            >
              Clear
            </button>
          </div>
        </>
      )}
    </section>
  );
}
