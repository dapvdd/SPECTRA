/**
 * useBuildChatState (M8.2 Task 8)
 *
 * Owns the build-chat cluster lifted verbatim from App.jsx: buildChatState,
 * the token mirror (buildChatTokenRef effect), buildChatGuardRef +
 * buildConversationGuardRef + buildConversationIdRef, and the conversation
 * handlers (askBuildChat, saveBuildChatTurn, loadBuildConversation,
 * clearStoredBuildConversation, retryBuildConversation, startNewBuildChat,
 * resetBuildChat, restoreBuildConversationForSlot).
 * Behavior-identical to the pre-extraction App.jsx code.
 *
 * Build-cluster state stays App-owned (via useBuildState) and is passed in:
 * buildConfig/buildDetailState/buildUserContext/buildCompatibility/
 * buildSlotIds/benchmarkStates. Mount order stays acyclic: the chat hook
 * consumes useBuildState's outputs; useBuildState reaches back into this
 * cluster only through the App-owned chatApiRef (resetBuildChat,
 * resolveBuildChatRestore, loadBuildConversation, setApplyError).
 */

import { useEffect, useRef, useState } from "react";
import {
  getBuildSlotDetail,
  isBuildChatContextReady,
  getBuildChatSnapshot,
  getBuildChatContextSummary,
} from "../buildConfig.js";
import {
  BUILD_CHAT_CONVERSATION_ERROR_KIND,
  buildBuildChatCompatibilityDigest,
  buildChatPayload,
  completeBuildChatConversationLoad,
  completeBuildChatConversationSave,
  completeBuildChatRequest,
  createBuildChatState,
  failBuildChatConversationLoad,
  failBuildChatConversationReset,
  failBuildChatConversationSave,
  failBuildChatRequest,
  getBuildChatConversationError,
  getBuildChatToken,
  getLastBuildChatTurn,
  isBuildChatBusy,
  isSameBuildChatToken,
  requestBuildChatAnswer,
  resetBuildChatConversation,
  resolveBuildChatRestore,
  startBuildChatConversationLoad,
  startBuildChatRequest,
} from "../buildChat.js";
import {
  appendBuildConversationTurn,
  buildBuildTurnPayload,
  ensureBuildConversation,
  requestBuildConversation,
  requestBuildConversationMessages,
  resetBuildConversationMessages,
} from "../buildConversation.js";
import { createChatRequestGuard } from "../hardwareChat.js";

export function useBuildChatState({
  benchmarkStates,
  buildDetailState,
  buildUserContext,
  buildCompatibility,
  buildSlotIds,
}) {
  const buildCpuDetail = getBuildSlotDetail(buildDetailState, "CPU");
  const buildGpuDetail = getBuildSlotDetail(buildDetailState, "GPU");
  const buildChatReady = isBuildChatContextReady(
    buildCpuDetail,
    buildGpuDetail
  );
  const buildChatSnapshot = getBuildChatSnapshot(
    buildCpuDetail,
    buildGpuDetail,
    buildUserContext
  );
  const buildChatToken = getBuildChatToken(buildChatSnapshot);
  const buildChatContextSummary = getBuildChatContextSummary(
    buildCpuDetail,
    buildGpuDetail,
    buildUserContext
  );
  const buildChatTokenRef = useRef(buildChatToken);
  const [buildChatState, setBuildChatState] = useState(() =>
    createBuildChatState(buildChatToken)
  );
  const buildChatGuardRef = useRef(createChatRequestGuard());
  const buildConversationGuardRef = useRef(createChatRequestGuard());
  const buildConversationIdRef = useRef(null);

  useEffect(() => {
    buildChatTokenRef.current = buildChatToken;
  });

  const getBuildBenchmarksBySlot = () => ({
    CPU: buildCpuDetail
      ? benchmarkStates[buildCpuDetail.id]?.results ?? []
      : [],
    GPU: buildGpuDetail
      ? benchmarkStates[buildGpuDetail.id]?.results ?? []
      : [],
  });

  const loadBuildConversation = (requestToken, cpuId, gpuId) => {
    if (
      typeof cpuId !== "number" ||
      typeof gpuId !== "number" ||
      cpuId <= 0 ||
      gpuId <= 0
    ) {
      return;
    }

    const requestId = buildConversationGuardRef.current.begin();

    setBuildChatState((prev) =>
      startBuildChatConversationLoad(prev, requestToken)
    );

    requestBuildConversation(cpuId, gpuId)
      .then((conversation) =>
        requestBuildConversationMessages(conversation.id).then((messages) => ({
          conversation,
          messages,
        }))
      )
      .then(({ conversation, messages }) => {
        if (!buildConversationGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        buildConversationIdRef.current = conversation.id;
        setBuildChatState((prev) =>
          completeBuildChatConversationLoad(
            prev,
            conversation.id,
            messages,
            requestToken
          )
        );
      })
      .catch((error) => {
        if (!buildConversationGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        console.error("Failed to load the build conversation:", error);
        setBuildChatState((prev) =>
          failBuildChatConversationLoad(prev, error, requestToken)
        );
      });
  };

  const restoreBuildConversationForSlot = (type, detail, detailState) => {
    /* The build chat conversation is a CPU+GPU feature (M1). The four M2
       slots must not enter it: the 2-slot pairing would otherwise post the
       wrong detail as the GPU.

       M2.5 Task 6 (F6): read the live ref mirror, not the render-scope
       buildDetailState, so a slot that resolves after its partner committed
       pairs against the current detail instead of a stale snapshot. */
    const restore = resolveBuildChatRestore(
      detailState,
      type,
      detail,
      buildUserContext,
    );

    if (!restore) {
      return;
    }

    loadBuildConversation(restore.token, restore.cpuId, restore.gpuId);
  };

  const resetBuildChat = (nextBuildToken) => {
    buildChatGuardRef.current.invalidate();
    buildConversationGuardRef.current.invalidate();
    buildConversationIdRef.current = null;
    setBuildChatState(createBuildChatState(nextBuildToken));
  };

  const saveBuildChatTurn = (requestToken, question, result) => {
    const cpuId = buildCpuDetail?.id ?? null;
    const gpuId = buildGpuDetail?.id ?? null;
    const requestId = buildConversationGuardRef.current.begin();

    let turn;

    try {
      turn = buildBuildTurnPayload(question, result);
    } catch (error) {
      console.error("Failed to save the build conversation:", error);
      setBuildChatState((prev) =>
        failBuildChatConversationSave(prev, error, requestToken)
      );
      return;
    }

    ensureBuildConversation(buildConversationIdRef.current, cpuId, gpuId)
      .then((conversationId) => {
        buildConversationIdRef.current = conversationId;
        return appendBuildConversationTurn(conversationId, turn);
      })
      .then(() => {
        if (!buildConversationGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        setBuildChatState((prev) =>
          completeBuildChatConversationSave(
            prev,
            buildConversationIdRef.current,
            requestToken
          )
        );
      })
      .catch((error) => {
        if (!buildConversationGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        console.error("Failed to save the build conversation:", error);
        setBuildChatState((prev) =>
          failBuildChatConversationSave(prev, error, requestToken)
        );
      });
  };

  const askBuildChat = (question) => {
    if (!buildChatReady || isBuildChatBusy(buildChatState)) {
      return;
    }

    let payload;

    try {
      payload = buildChatPayload(
        buildCpuDetail,
        buildGpuDetail,
        buildUserContext,
        question,
        getBuildBenchmarksBySlot(),
        buildChatState.messages,
        buildBuildChatCompatibilityDigest(buildCompatibility, buildSlotIds),
      );
    } catch (error) {
      setBuildChatState((prev) =>
        failBuildChatRequest(prev, error, prev.buildToken)
      );
      return;
    }

    const requestId = buildChatGuardRef.current.begin();
    const requestToken = buildChatToken;

    setBuildChatState((prev) =>
      startBuildChatRequest(prev, payload.question, requestToken),
    );

    requestBuildChatAnswer(payload)
      .then((result) => {
        if (!buildChatGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        setBuildChatState((prev) =>
          completeBuildChatRequest(
            prev,
            result.answer,
            requestToken,
            result.evidence,
            result.analysis
          )
        );

        saveBuildChatTurn(requestToken, payload.question, result);
      })
      .catch((error) => {
        if (!buildChatGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        console.error("Failed to get build chat answer:", error);
        setBuildChatState((prev) =>
          failBuildChatRequest(prev, error, requestToken)
        );
      });
  };

  const retryBuildChat = () => {
    askBuildChat(buildChatState.pendingQuestion);
  };

  const clearStoredBuildConversation = (requestToken) => {
    const conversationId = buildConversationIdRef.current;

    if (conversationId === null) {
      return;
    }

    const requestId = buildConversationGuardRef.current.begin();

    resetBuildConversationMessages(conversationId)
      .then(() => {
        if (!buildConversationGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        setBuildChatState((prev) =>
          completeBuildChatConversationSave(prev, conversationId, requestToken)
        );
      })
      .catch((error) => {
        if (!buildConversationGuardRef.current.isCurrent(requestId)) {
          return;
        }

        if (!isSameBuildChatToken(buildChatTokenRef.current, requestToken)) {
          return;
        }

        console.error("Failed to start a new build conversation:", error);
        setBuildChatState((prev) =>
          failBuildChatConversationReset(prev, error, requestToken)
        );
      });
  };

  const retryBuildConversation = () => {
    const conversationError = getBuildChatConversationError(buildChatState);

    if (
      conversationError?.kind ===
      BUILD_CHAT_CONVERSATION_ERROR_KIND.save
    ) {
      const turn = getLastBuildChatTurn(buildChatState);

      if (turn) {
        saveBuildChatTurn(buildChatToken, turn.question, turn);
      }

      return;
    }

    if (
      conversationError?.kind ===
      BUILD_CHAT_CONVERSATION_ERROR_KIND.reset
    ) {
      clearStoredBuildConversation(buildChatToken);
      return;
    }

    loadBuildConversation(buildChatToken);
  };

  const startNewBuildChat = () => {
    const requestToken = buildChatToken;

    buildChatGuardRef.current.invalidate();
    buildConversationGuardRef.current.invalidate();
    setBuildChatState((prev) => resetBuildChatConversation(prev));
    clearStoredBuildConversation(requestToken);
  };

  return {
    buildChatState,
    buildChatReady,
    buildChatContextSummary,
    askBuildChat,
    saveBuildChatTurn,
    retryBuildChat,
    startNewBuildChat,
    loadBuildConversation,
    retryBuildConversation,
    clearStoredBuildConversation,
    resetBuildChat,
    restoreBuildConversationForSlot,
    buildChatGuardRef,
    buildConversationGuardRef,
    buildConversationIdRef,
  };
}
