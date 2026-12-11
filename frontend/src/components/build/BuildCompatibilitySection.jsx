import { BUILD_SLOTS } from "../../buildConfig.js";
import { COMPATIBILITY_STATUS_LABELS, COMPATIBILITY_STATUS_CLASS } from "./compatibilityMeta.js";




/* M2.5 Task 6 (F7): the honest verdict for an empty build. Derived during
   render so an emptied build can never display — or send to the assistant —
   rule results that belong to a previous slot configuration. */



export function BuildCompatibilitySection({ buildConfig, compatibility }) {
  const selectedCount = BUILD_SLOTS.filter(
    (type) => buildConfig[type.toLowerCase()],
  ).length;
  const state = compatibility?.state ?? "UNKNOWN";
  const isLoading = compatibility?.isLoading ?? false;

  return (
    <section
      className="build-compatibility"
      aria-labelledby="build-compatibility-title"
      aria-busy={isLoading}
    >
      <div className="build-compatibility-head">
        <div>
          <p className="detail-section-label">COMPATIBILITY CHECK</p>
          <h3 id="build-compatibility-title">What the build rules verify</h3>
        </div>

        <span
          className={`performance-status ${COMPATIBILITY_STATUS_CLASS[state] ?? "performance-status-partial"}`}
          role="status"
        >
          {isLoading ? "Checking…" : (COMPATIBILITY_STATUS_LABELS[state] ?? "Compatibility unknown")}
        </span>
      </div>

      <p className="build-compatibility-note">
        Rules run server-side from stored specifications with provenance.
        Missing data is reported as unknown — it is never treated as proof of
        compatibility. {selectedCount} of {BUILD_SLOTS.length} slots filled.
      </p>

      {compatibility?.ruleResults?.length > 0 && (
        <ul className="build-compatibility-rules">
          {compatibility.ruleResults.map((rule) => (
            <li
              key={rule.rule_id}
              className={`build-compatibility-rule build-compatibility-rule-${rule.state.toLowerCase()}`}
            >
              <div className="build-compatibility-rule-head">
                <span
                  className={`spectra-status-icon is-${rule.state.toLowerCase()}`}
                  aria-hidden="true"
                >
                  {rule.state.toLowerCase() === "pass" ? "✓" : "!"}
                </span>
                <strong>{rule.rule_id}</strong>
                <span
                  className={`performance-status ${COMPATIBILITY_STATUS_CLASS[rule.state] ?? ""}`}
                >
                  {COMPATIBILITY_STATUS_LABELS[rule.state] ?? rule.state}
                </span>
              </div>
              {/* M3.2: the machine-readable reason code is shown when the
                  payload carries one — same vocabulary the rules engine
                  emits, never invented client-side. */}
              {rule.reason_code && (
                <p className="build-compatibility-reason-code">
                  <code>{rule.reason_code}</code>
                </p>
              )}
              <p>{rule.explanation}</p>
              {rule.missing_information.length > 0 && (
                <p className="build-compatibility-missing">
                  Missing: {rule.missing_information.join(", ")}
                </p>
              )}
              {rule.provenance.length > 0 && (
                <p className="build-compatibility-provenance">
                  {rule.provenance.length} provenance record
                  {rule.provenance.length === 1 ? "" : "s"} referenced.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {compatibility?.error && (
        <p className="build-compatibility-error" role="alert">
          {compatibility.error}
        </p>
      )}
    </section>
  );
}
