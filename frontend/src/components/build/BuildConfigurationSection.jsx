import { BUILD_RESOLUTIONS, BUILD_SLOTS, BUILD_USE_CASES, calculateListedTdpSum, getBuildFacts, getBuildSlotChecklistItem, getBuildSlotDetail, getBuildSlotDisplayName, getBuildSlotRequestState, getBuildSummary } from "../../buildConfig.js";
import { buildBuildIntelligence } from "../../buildIntelligence.js";
import { useBuildIntelligence } from "../../hooks/useBuildIntelligence.js";
import { BuildComponentCard } from "./BuildComponentCard.jsx";
import { BuildChatSection } from "../buildChat/BuildChatSection.jsx";
import { BuildIntelligenceSection } from "./BuildIntelligenceSection.jsx";
import { BuildCompatibilitySection } from "./BuildCompatibilitySection.jsx";
import { BuildIntelligencePanel } from "../BuildIntelligencePanel.jsx";
export function BuildConfigurationSection({
  buildConfig,
  buildDetailState,
  buildBenchmarkStates,
  buildUserContext,
  buildChatReady,
  buildChatState,
  buildChatContextSummary,
  compatibility,
  onSelectType,
  onClearSlot,
  onRetrySlot,
  onUseCaseChange,
  onResolutionChange,
  onAskBuildQuestion,
  onRetryBuildChat,
  onNewBuildChat,
  onRetryBuildConversation,
}) {
  const summary = getBuildSummary(buildConfig);
  const cpuDetail = getBuildSlotDetail(buildDetailState, "CPU");
  const gpuDetail = getBuildSlotDetail(buildDetailState, "GPU");
  const cpuRequestState = getBuildSlotRequestState(buildDetailState, "CPU");
  const gpuRequestState = getBuildSlotRequestState(buildDetailState, "GPU");
  const facts = getBuildFacts(cpuDetail, gpuDetail);
  const tdpSum = calculateListedTdpSum(cpuDetail, gpuDetail);
  const buildChatChecklist = ["CPU", "GPU"].map((type) =>
    getBuildSlotChecklistItem(
      type,
      type === "CPU" ? buildConfig.cpu : buildConfig.gpu,
      type === "CPU" ? cpuRequestState : gpuRequestState
    )
  );
  const buildIntelligence = buildBuildIntelligence(cpuDetail, gpuDetail, {
    cpuSelected: buildConfig.cpu,
    gpuSelected: buildConfig.gpu,
    cpuRequestStatus: cpuRequestState.status,
    gpuRequestStatus: gpuRequestState.status,
    cpuBenchmarkState: buildBenchmarkStates.CPU,
    gpuBenchmarkState: buildBenchmarkStates.GPU,
    /* M2.5 Task 4: six-slot state so the platform gap names only the slots
       that are actually empty. */
    platformSlots: [
      { type: "MOTHERBOARD", isSelected: Boolean(buildConfig.motherboard) },
      { type: "PSU", isSelected: Boolean(buildConfig.psu) },
    ],
  });

  /* M4 Task 7: server-side build intelligence (M4-BUILD-v1.0). Additive to
     the client-side signal list above; renders only when at least one slot
     is selected, and names gaps (balance unknown, missing slots) rather
     than estimating them. */
  const m4Intelligence = useBuildIntelligence({
    cpu: buildConfig.cpu ?? null,
    gpu: buildConfig.gpu ?? null,
    motherboard: buildConfig.motherboard ?? null,
    ram: buildConfig.ram ?? null,
    storage: buildConfig.storage ?? null,
    psu: buildConfig.psu ?? null,
  });

  return (
    <section id="build" className="build-section" aria-labelledby="build-title">
      <header className="build-head">
        <p className="eyebrow">BUILD CONFIGURATION</p>

        <h2 id="build-title">Build Configuration</h2>

        <p className="build-relationship">
          <strong>{summary.relationshipLabel}</strong>
          <span>
            SPECTRA lists stored specifications for the selected components.
            Compatibility evaluation runs from the Compatibility Check panel;
            cooling and case fit are not assessed.
          </span>
        </p>
      </header>

      {/* Reading order is the build hierarchy: what the build is, whether it
          is compatible, what it is configured with, the listed detail, the
          live intelligence, then the assistant. DOM order matches that order,
          so keyboard and screen-reader traversal follow the same path as the
          eye. */}
      <BuildCompatibilitySection
        buildConfig={buildConfig}
        compatibility={compatibility}
      />

      <div className="build-configuration">
        <div className="build-summary">
          {BUILD_SLOTS.map((type) => {
            const slotKey = type.toLowerCase();
            const slotSummary = summary[slotKey];

            return (
              <div className="build-summary-item" key={type}>
                <span className="build-summary-label">
                  {getBuildSlotDisplayName(type)}
                </span>
                <strong>{slotSummary.name}</strong>
                {slotSummary.isSelected ? (
                  <span>{slotSummary.manufacturer}</span>
                ) : (
                  <span className="build-summary-empty">Empty slot</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="build-components">
          {BUILD_SLOTS.map((type) => {
            const slotKey = type.toLowerCase();
            const slotDetail = getBuildSlotDetail(buildDetailState, type);
            const requestState = getBuildSlotRequestState(buildDetailState, type);

            return (
              <BuildComponentCard
                key={type}
                type={type}
                selection={buildConfig[slotKey]}
                detail={slotDetail}
                requestState={requestState}
                onChange={() => onSelectType(type)}
                onClear={() => onClearSlot(type)}
                onRetry={() => onRetrySlot(type)}
              />
            );
          })}
        </div>

        <div className="build-context">
          <p className="detail-section-label">CONTEXT</p>

          <p className="build-context-note" id="build-context-note">
            Context is recorded for your own reference. SPECTRA does not generate
            frame rate or performance estimates from it.
          </p>

          <div className="build-context-fields">
            <label htmlFor="build-use-case">
              <span>Use case</span>
              <select
                id="build-use-case"
                value={buildUserContext.useCase}
                onChange={(event) => onUseCaseChange(event.target.value)}
              >
                {BUILD_USE_CASES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="build-resolution">
              <span>Resolution</span>
              <select
                id="build-resolution"
                value={buildUserContext.resolution}
                onChange={(event) => onResolutionChange(event.target.value)}
              >
                {BUILD_RESOLUTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="build-facts">
        <p className="detail-section-label">BUILD FACTS</p>

        {facts.length === 0 ? (
          <p className="build-facts-empty">
            {summary.isComplete
              ? "No listed specification values are available for these components."
              : "Select a CPU and a GPU to list their stored specification values."}
          </p>
        ) : (
          <div className="build-facts-list">
            {facts.map((fact) => (
              <div
                key={fact.id}
                className={`build-fact spectra-readout-row${
                  fact.id === "listed-tdp-sum" ? " build-fact-highlight" : ""
                }`}
              >
                <span>{fact.label}</span>
                <strong>{fact.value}</strong>
              </div>
            ))}
          </div>
        )}

        {tdpSum !== null && (
          <p className="build-facts-note">
            Listed component TDP values ({`${tdpSum} W`}) are summed for reference
            only. This is not a measurement of system power draw and is not a
            power supply requirement.
          </p>
        )}
      </div>

      <div className="build-column-intelligence">
        <BuildIntelligenceSection
          intelligence={buildIntelligence}
          buildSummary={summary}
        />
        {m4Intelligence.data && (
          <BuildIntelligencePanel intelligence={m4Intelligence.data} />
        )}
      </div>

      {buildChatReady ? (
        <div className="build-conversation">
          <BuildChatSection
            contextSummary={buildChatContextSummary}
            chatState={buildChatState}
            onAsk={onAskBuildQuestion}
            onRetry={onRetryBuildChat}
            onReset={onNewBuildChat}
            onRetryConversation={onRetryBuildConversation}
          />
        </div>
      ) : (
        <div className="build-conversation">
          <div className="build-ai-note">
            <p className="detail-section-label">ASK ABOUT THIS BUILD</p>
            <h3 className="build-ai-note-title">
              Build AI Chat unlocks when both slots are ready
            </h3>
            <ul className="build-ai-note-list">
              {buildChatChecklist.map((item) => (
                <li
                  className={`build-ai-note-item build-ai-note-item-${item.state}`}
                  key={item.type}
                >
                  <span className="build-ai-note-slot">{item.type}</span>
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
            <p className="build-ai-note-hint">
              SPECTRA answers only from the stored specifications and benchmark
              records of the selected components.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

/* ---- M2: Compatibility Check panel -------------------------------------- */
/* Renders the backend verdict for the current build. States are honest:
   INCOMPATIBLE warns, UNKNOWN explains what is unresolved, COMPATIBLE
   confirms only applicable checks passed. An empty build never shows green. */
