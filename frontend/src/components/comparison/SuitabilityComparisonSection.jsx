import { useState } from "react";
import { CATEGORIES } from "../../suitabilityDisplay.js";
import { useSuitability } from "../../hooks/useSuitability.js";
import { SuitabilityCard } from "../SuitabilityCard.jsx";
export function SuitabilitySide({ hardwareId, hardwareName, workload }) {
  const { data, loading, error } = useSuitability(hardwareId);
  const rating = data?.ratings?.find((r) => r.category === workload);

  return (
    <div className="suitability-comparison-side">
      <h4>{hardwareName}</h4>
      {loading && <p className="hardware-fit-loading">Loading…</p>}
      {error && <p className="hardware-fit-error">{String(error)}</p>}
      {!loading && !error && rating && <SuitabilityCard rating={rating} />}
      {!loading && !error && !rating && (
        <p className="hardware-fit-empty">No suitability data.</p>
      )}
    </div>
  );
}

export function SuitabilityComparisonSection({ compareDetails }) {
  const [workload, setWorkload] = useState("gaming");

  return (
    <section
      className="suitability-comparison"
      aria-labelledby="suitability-comparison-title"
    >
      <div className="suitability-comparison-header">
        <div>
          <p className="detail-section-label">HARDWARE FIT</p>
          <h3 id="suitability-comparison-title">
            Suitability by workload
          </h3>
        </div>
        <label className="suitability-comparison-workload">
          Workload
          <select
            value={workload}
            onChange={(event) => setWorkload(event.target.value)}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat.replace("_", " ")}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="suitability-comparison-grid">
        {compareDetails.map((item) => (
          <SuitabilitySide
            key={item.id}
            hardwareId={item.id}
            hardwareName={item.name}
            workload={workload}
          />
        ))}
      </div>
    </section>
  );
}

