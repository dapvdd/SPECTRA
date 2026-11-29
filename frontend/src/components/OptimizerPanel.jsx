/**
 * M5 Task 5: Optimizer panel (right rail of the Intelligence workspace).
 * Renders swap cards (from → to, improvement, evidence basis, rationale,
 * trade-offs) with an Apply button routed to the App-provided handler for
 * full addToBuild parity. Honest empty states, one line each.
 */

import { useBuildOptimizer } from "../hooks/useBuildOptimizer.js";

const SLOT_LABELS = { cpu: "CPU", gpu: "GPU" };

export function OptimizerPanel({ components, profileKey, powerLimitW, applyError, onApplySwap }) {
  const { swaps, optimizerVersion, constraintsEcho, loading, error } =
    useBuildOptimizer(components, { profileKey, powerLimitW });

  const hasSlot = Boolean(components?.cpu || components?.gpu);

  if (!hasSlot) {
    return (
      <aside className="optimizer-panel" aria-label="Build optimizer">
        <h3 className="optimizer-title">Optimizer</h3>
        <p className="optimizer-empty">Add CPU/GPU to optimize.</p>
      </aside>
    );
  }

  return (
    <aside className="optimizer-panel" aria-label="Build optimizer">
      <h3 className="optimizer-title">
        Optimizer
        {optimizerVersion && (
          <span className="optimizer-version">{optimizerVersion}</span>
        )}
      </h3>

      {applyError && (
        <p className="optimizer-status is-error" role="alert">{applyError}</p>
      )}

      {loading && <p className="optimizer-status">Optimizing…</p>}
      {error && (
        <p className="optimizer-status is-error">
          Optimizer unavailable ({error.message})
        </p>
      )}
      {!loading && !error && swaps.length === 0 && (
        <p className="optimizer-empty">No swaps suggested for this build.</p>
      )}

      <ul className="optimizer-swaps">
        {swaps.map((swap, i) => (
          <li key={`${swap.slot}-${swap.suggestId ?? i}`} className="optimizer-swap">
            <p className="optimizer-swap-slot">
              {SLOT_LABELS[swap.slot] || swap.slot}
            </p>
            <p className="optimizer-swap-line">
              {swap.removeName} → {swap.suggestName}
            </p>
            {typeof swap.improvement === "number" && (
              <p className="optimizer-swap-gain">
                +{swap.improvement}
              </p>
            )}
            {swap.evidenceBasis && (
              <p className="optimizer-swap-basis">basis: {swap.evidenceBasis}</p>
            )}
            {swap.rationale && (
              <p className="optimizer-swap-rationale">{swap.rationale}</p>
            )}
            {swap.tradeOffs.length > 0 && (
              <ul className="optimizer-swap-tradeoffs">
                {swap.tradeOffs.map((t, j) => (
                  <li key={j}>{t}</li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className="optimizer-apply"
              onClick={() => onApplySwap?.(swap.slot, swap.suggestId)}
            >
              Apply
            </button>
          </li>
        ))}
      </ul>

      {constraintsEcho.length > 0 && (
        <div className="optimizer-constraints">
          {constraintsEcho.map((c) => (
            <p key={c.name} className="optimizer-constraint">
              {c.name}: {c.value === null ? "—" : String(c.value)} ({c.classification})
            </p>
          ))}
        </div>
      )}
    </aside>
  );
}

export default OptimizerPanel;
