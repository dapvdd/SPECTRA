/**
 * useHardwareChatState (M8.2 Task 6)
 *
 * Owns the hardware-detail chat cluster lifted verbatim from App.jsx:
 * askHardwareChat (guard begin, context build, start/complete/fail through
 * hardwareChat.js). Behavior-identical to the pre-extraction App.jsx code.
 * Shared detail-cluster state stays App-owned and is passed in
 * (selectedHardware/benchmarkStates/chatGuardRef/setHardwareChatState) so
 * mount order stays acyclic with useDetailState.
 */

import {
  buildHardwareChatContext,
  completeHardwareChatRequest,
  failHardwareChatRequest,
  requestHardwareChatAnswer,
  startHardwareChatRequest,
} from "../hardwareChat.js";

export function useHardwareChatState({
  selectedHardware,
  benchmarkStates,
  chatGuardRef,
  setHardwareChatState,
}) {
  const askHardwareChat = (question) => {
    const trimmedQuestion = (question ?? "").trim();
    if (!trimmedQuestion || !selectedHardware) {
      return;
    }

    const requestId = chatGuardRef.current.begin();
    const context = buildHardwareChatContext(
      selectedHardware,
      benchmarkStates[selectedHardware.id]?.results ?? []
    );

    setHardwareChatState((prev) =>
      startHardwareChatRequest(prev, trimmedQuestion)
    );

    requestHardwareChatAnswer(context, trimmedQuestion)
      .then((answer) => {
        if (!chatGuardRef.current.isCurrent(requestId)) {
          return;
        }

        setHardwareChatState((prev) =>
          completeHardwareChatRequest(prev, answer)
        );
      })
      .catch((error) => {
        if (!chatGuardRef.current.isCurrent(requestId)) {
          return;
        }

        console.error("Failed to get hardware chat answer:", error);
        setHardwareChatState((prev) =>
          failHardwareChatRequest(prev, error)
        );
      });
  };

  return {
    askHardwareChat,
  };
}
