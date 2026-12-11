/**
 * useBuildState (M8.2 Task 8)
 *
 * Owns the build-configuration cluster lifted verbatim from App.jsx:
 * buildConfig/buildDetailState/buildUserContext, the six slot guards, the
 * compatibility POST effect, slot detail loading, addToBuild/handleApplySwap/
 * retry/clear, use-case + resolution changes, browseForBuildType, and the
 * slot benchmarks derivations. Behavior-identical to the pre-extraction
 * App.jsx code.
 *
 * Shared state stays App-owned and is passed in, keeping hook mount order
 * acyclic (the build chat hook consumes this hook's outputs):
 * - benchmarkStates come from useDetailState (App passes them through);
 *   getBuildBenchmarksBySlot/buildBenchmarkStates read them per slot.
 * - chatApi is the App-owned build-chat surface (guards + resetBuildChat)
 *   that addToBuild/clearBuildSlot/use-case changes reset through.
 * - catalogFilters are useCatalogState's setters consumed by
 *   browseForBuildType.
 */

import { useEffect, useRef, useState } from "react";
import { apiUrl } from "../api.js";
import {
  BUILD_SLOTS,
  clearBuildComponent,
  clearBuildSlotDetail,
  completeBuildDetailRequest,
  createBuildConfig,
  createBuildDetailState,
  createBuildUserContext,
  failBuildDetailRequest,
  getBuildChatSlotKey,
  getBuildChatSnapshot,
  getBuildSelection,
  getBuildSlotDetail,
  hasSelectedBuildComponent,
  setBuildComponent,
  setBuildResolution,
  setBuildUseCase,
  startBuildDetailRequest,
} from "../buildConfig.js";
import { createDetailRequestGuard, requestHardwareDetail } from "../detailRequest.js";
import { assertSuccessfulResponse } from "../apiValidation.js";
import { getBuildChatToken } from "../buildChat.js";
import { scrollToSection } from "../uiShared.js";
import { EMPTY_BUILD_COMPATIBILITY } from "../components/build/compatibilityMeta.js";

export function useBuildState({
  hardware,
  benchmarkStates,
  chatApiRef,
  catalogFilters,
  onApplyError, // eslint-disable-line no-unused-vars -- read below
}) {
  const [buildConfig, setBuildConfig] = useState(createBuildConfig);
  const [buildDetailState, setBuildDetailState] = useState(
    createBuildDetailState,
  );
  /* M2.5 Task 6 (F6): a live mirror of buildDetailState. The chat restore must
     read the state committed by the just-resolved slot request, not the
     render-scope snapshot captured when that request started. Every write goes
     through applyBuildDetailState so the mirror is never a render behind. */
  const buildDetailStateRef = useRef(buildDetailState);
  const applyBuildDetailState = (next) => {
    buildDetailStateRef.current = next;
    setBuildDetailState(next);
  };
  const [buildUserContext, setBuildUserContext] = useState(createBuildUserContext);
  const [compatibility, setCompatibility] = useState({
    state: "UNKNOWN",
    ruleResults: [],
    error: "",
    isLoading: false,
  });
  const buildCpuGuardRef = useRef(createDetailRequestGuard());
  const buildGpuGuardRef = useRef(createDetailRequestGuard());
  const buildRamGuardRef = useRef(createDetailRequestGuard());
  const buildStorageGuardRef = useRef(createDetailRequestGuard());
  const buildMotherboardGuardRef = useRef(createDetailRequestGuard());
  const buildPsuGuardRef = useRef(createDetailRequestGuard());

  const buildCpuDetail = getBuildSlotDetail(buildDetailState, "CPU");
  const buildGpuDetail = getBuildSlotDetail(buildDetailState, "GPU");
  /* Chat-context derivations live in useBuildChatState (App-owned state);
     this hook keeps only the snapshot needed by getNextBuildChatToken. */
  const buildChatSnapshot = getBuildChatSnapshot(
    buildCpuDetail,
    buildGpuDetail,
    buildUserContext
  );

  const getBuildBenchmarksBySlot = () => ({
    CPU: buildCpuDetail
      ? benchmarkStates[buildCpuDetail.id]?.results ?? []
      : [],
    GPU: buildGpuDetail
      ? benchmarkStates[buildGpuDetail.id]?.results ?? []
      : [],
  });

  const buildBenchmarkStates = {
    CPU: buildCpuDetail ? (benchmarkStates[buildCpuDetail.id] ?? null) : null,
    GPU: buildGpuDetail ? (benchmarkStates[buildGpuDetail.id] ?? null) : null,
  };

  /* M2: compatibility check refreshes whenever a slot selection changes.
     The request idiom follows the catalog page fetch: AbortController,
     stale responses can never overwrite newer ones. */
  const buildSlotIds = {
    cpu: buildConfig.cpu?.id ?? null,
    gpu: buildConfig.gpu?.id ?? null,
    ram: buildConfig.ram?.id ?? null,
    storage: buildConfig.storage?.id ?? null,
    motherboard: buildConfig.motherboard?.id ?? null,
    psu: buildConfig.psu?.id ?? null,
  };
  const buildSlotIdsKey = JSON.stringify(buildSlotIds);
  const buildHasSelection = hasSelectedBuildComponent(buildSlotIds);
  /* Derived in render: an empty build reads as the honest empty verdict, so
     neither the panel nor the chat digest can surface stale rule results. */
  const buildCompatibility = buildHasSelection
    ? compatibility
    : EMPTY_BUILD_COMPATIBILITY;

  useEffect(() => {
    /* M2.5 Task 6 (F7): an empty build proves nothing, so skip the POST
       entirely instead of spending a round trip on it. */
    if (!buildHasSelection) {
      return undefined;
    }

    const controller = new AbortController();
    const { signal } = controller;

    /* Verbatim pre-extraction idiom (matches the 7 shipped set-state-in-effect
       warnings; fixing it here would change behavior and break parity). */
    /* eslint-disable-next-line */
    setCompatibility((prev) => ({ ...prev, isLoading: true, error: "" }));

    fetch(apiUrl("/build/compatibility/check"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: buildSlotIdsKey,
      signal,
    })
      .then((response) => {
        return assertSuccessfulResponse(response).json();
      })
      .then((data) => {
        if (signal.aborted) {
          return;
        }

        setCompatibility({
          state: data.state ?? "UNKNOWN",
          ruleResults: Array.isArray(data.rule_results) ? data.rule_results : [],
          error: "",
          isLoading: false,
        });
      })
      .catch((error) => {
        if (error?.name === "AbortError" || signal.aborted) {
          return;
        }

        console.error("Failed to check build compatibility:", error);
        /* Drop any previous rule results: they belong to an earlier slot
           configuration and must not read as a verdict for the current one. */
        setCompatibility({
          state: "UNKNOWN",
          ruleResults: [],
          error: "Compatibility check is unavailable right now.",
          isLoading: false,
        });
      });

    return () => controller.abort();
  }, [buildSlotIdsKey, buildHasSelection]);

  const loadBuildConversation = (requestToken, cpuId, gpuId) => {
    chatApiRef.current.loadBuildConversation(requestToken, cpuId, gpuId);
  };

  const restoreBuildConversationForSlot = (type, detail) => {
    /* The build chat conversation is a CPU+GPU feature (M1). The four M2
       slots must not enter it: the 2-slot pairing would otherwise post the
       wrong detail as the GPU.

       M2.5 Task 6 (F6): read the live ref mirror, not the render-scope
       buildDetailState, so a slot that resolves after its partner committed
       pairs against the current detail instead of a stale snapshot. */
    const restore = chatApiRef.current.resolveBuildChatRestore(
      buildDetailStateRef.current,
      type,
      detail,
      buildUserContext,
    );

    if (!restore) {
      return;
    }

    loadBuildConversation(restore.token, restore.cpuId, restore.gpuId);
  };

  const getBuildGuard = (type) => {
    if (type === "GPU") {
      return buildGpuGuardRef.current;
    }

    if (type === "RAM") {
      return buildRamGuardRef.current;
    }

    if (type === "STORAGE") {
      return buildStorageGuardRef.current;
    }

    if (type === "MOTHERBOARD") {
      return buildMotherboardGuardRef.current;
    }

    if (type === "PSU") {
      return buildPsuGuardRef.current;
    }

    return buildCpuGuardRef.current;
  };

  const loadBuildSlotDetail = (type, hardwareId) => {
    const guard = getBuildGuard(type);
    const requestId = guard.begin();

    applyBuildDetailState(
      startBuildDetailRequest(buildDetailStateRef.current, type, requestId),
    );

    requestHardwareDetail(hardwareId)
      .then((data) => {
        if (!guard.isCurrent(requestId)) {
          return;
        }

        applyBuildDetailState(
          completeBuildDetailRequest(
            buildDetailStateRef.current,
            type,
            requestId,
            data,
          ),
        );

        restoreBuildConversationForSlot(type, data);
      })
      .catch((error) => {
        if (!guard.isCurrent(requestId)) {
          return;
        }

        console.error("Failed to load build hardware detail:", error);
        applyBuildDetailState(
          failBuildDetailRequest(
            buildDetailStateRef.current,
            type,
            requestId,
            `Failed to load ${type} details for the build configuration.`,
          ),
        );
      });
  };

  const getNextBuildChatToken = (changes = {}) =>
    getBuildChatToken({
      ...buildChatSnapshot,
      ...changes,
    });

  const resetBuildChat = (nextBuildToken) => {
    chatApiRef.current.resetBuildChat(nextBuildToken);
  };

  const addToBuild = (hardware) => {
    if (!BUILD_SLOTS.includes(hardware?.type)) {
      return;
    }

    const alreadySelected =
      getBuildSelection(buildConfig, hardware.type)?.id === hardware.id;

    if (!alreadySelected) {
      /* Only CPU/GPU changes belong to the chat token; other slots must
         not map onto gpuId (would wipe the conversation and collide). */
      const chatSlotKey = getBuildChatSlotKey(hardware.type);
      if (chatSlotKey) {
        resetBuildChat(
          getNextBuildChatToken({
            [chatSlotKey]: hardware.id,
          })
        );
      }
    }

    setBuildConfig((prev) => setBuildComponent(prev, hardware));

    if (!alreadySelected) {
      loadBuildSlotDetail(hardware.type, hardware.id);
    }
  };

  /* M5: Apply in the optimizer panel. Full addToBuild parity (chat token
     reset + setBuildConfig + loadBuildSlotDetail). The suggested id may not
     be in any loaded catalog slice: look it up in already-loaded state
     (build details, catalog page), else fetch the detail by id. Detail
     payloads carry uppercase types ("CPU"/"GPU") satisfying setBuildComponent. */
  const handleApplySwap = (slotKey, hardwareId) => {
    const type = slotKey === "cpu" ? "CPU" : slotKey === "gpu" ? "GPU" : null;
    if (!type || hardwareId == null) {
      return;
    }
    onApplyError(null);

    const loaded =
      getBuildSlotDetail(buildDetailState, type)?.id === hardwareId
        ? getBuildSlotDetail(buildDetailState, type)
        : hardware.find((item) => item.id === hardwareId && item.type === type);

    if (loaded) {
      addToBuild(loaded);
    } else {
      requestHardwareDetail(hardwareId)
        .then((data) => {
          if (data) {
            addToBuild(data);
          } else {
            onApplyError("Could not load details for the suggested part. Try again.");
          }
        })
        .catch(() => {
          onApplyError("Could not load details for the suggested part. Try again.");
        });
    }
  };

  const retryBuildSlot = (type) => {
    const selection = getBuildSelection(buildConfig, type);

    if (!selection) {
      return;
    }

    loadBuildSlotDetail(type, selection.id);
  };

  const clearBuildSlot = (type) => {
    getBuildGuard(type).invalidate();
    /* CPU/GPU clears reset the chat token; the four M2 slots must not
       touch it (getBuildChatSlotKey returns null for them). */
    const chatSlotKey = getBuildChatSlotKey(type);
    if (chatSlotKey) {
      resetBuildChat(
        getNextBuildChatToken({
          [chatSlotKey]: null,
        })
      );
    }

    setBuildConfig((prev) => clearBuildComponent(prev, type));
    applyBuildDetailState(clearBuildSlotDetail(buildDetailStateRef.current, type));
  };

  const changeBuildUseCase = (value) => {
    if (value === buildUserContext.useCase) {
      return;
    }

    const next = setBuildUseCase(buildUserContext, value);

    if (next === buildUserContext) {
      return;
    }

    resetBuildChat(
      getNextBuildChatToken({
        useCase: next.useCase,
        resolution: next.resolution,
      })
    );
    setBuildUserContext(next);
  };

  const changeBuildResolution = (value) => {
    if (value === buildUserContext.resolution) {
      return;
    }

    const next = setBuildResolution(buildUserContext, value);

    if (next === buildUserContext) {
      return;
    }

    resetBuildChat(
      getNextBuildChatToken({
        useCase: next.useCase,
        resolution: next.resolution,
      })
    );
    setBuildUserContext(next);
  };

  const browseForBuildType = (type) => {
    catalogFilters.setManufacturerFilter("All");
    catalogFilters.setSearch("");
    catalogFilters.changeHardwareTypeFilter(type);

    scrollToSection("explore-top");
  };

  return {
    buildConfig,
    buildDetailState,
    buildUserContext,
    buildCompatibility,
    buildSlotIds,
    buildHasSelection,
    buildBenchmarkStates,
    getBuildBenchmarksBySlot,
    addToBuild,
    handleApplySwap,
    loadBuildSlotDetail,
    getBuildGuard,
    retryBuildSlot,
    clearBuildSlot,
    changeBuildUseCase,
    changeBuildResolution,
    browseForBuildType,
  };
}
