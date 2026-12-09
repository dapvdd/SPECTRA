import { useRef, useEffect } from "react";
import { AiChatSection } from "../ChatView.jsx";
import { MarkdownContent } from "../Markdown.jsx";
import {
  BUILD_CHAT_CONVERSATION_ERROR_KIND,
  BUILD_CHAT_CONVERSATION_STATUS,
  BUILD_CHAT_MESSAGE_ROLE,
  BUILD_CHAT_SUGGESTED_QUESTIONS,
  CHAT_STATUS,
  getBuildChatEvidenceSections,
  getBuildChatAnalysisSections,
  isBuildChatRestoringConversation,
} from "../../buildChat.js";
export function BuildChatEvidence({ evidence }) {
  const sections = getBuildChatEvidenceSections(evidence).filter(
    (section) => section.items.length > 0
  );

  if (sections.length === 0) {
    return null;
  }

  return (
    <div className="build-chat-evidence">
      {sections.map((section) => (
        <section className="build-chat-evidence-section" key={section.key}>
          <h4 className="build-chat-evidence-label">{section.label}</h4>
          <ul className="build-chat-evidence-list">
            {section.items.map((item, index) => (
              <li
                className="build-chat-evidence-item"
                key={`${section.key}-${index}`}
              >
                {item}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function BuildChatAnalysis({ analysis }) {
  const sections = getBuildChatAnalysisSections(analysis).filter(
    (section) => section.items.length > 0
  );

  if (sections.length === 0) {
    return null;
  }

  return (
    <div className="build-chat-analysis">
      <h4 className="build-chat-analysis-title">Build analysis</h4>
      {sections.map((section) => (
        <section className="build-chat-analysis-section" key={section.key}>
          <h5 className="build-chat-analysis-label">{section.label}</h5>
          <ul className="build-chat-analysis-list">
            {section.items.map((item, index) => (
              <li
                className="build-chat-analysis-item"
                key={`${section.key}-${index}`}
              >
                {item}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function BuildChatTranscript({ messages }) {
  const endOfTranscriptRef = useRef(null);
  const messageCount = messages.length;

  useEffect(() => {
    endOfTranscriptRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }, [messageCount]);

  if (messageCount === 0) {
    return null;
  }

  return (
    <>
      <ol
        className="build-chat-transcript"
        aria-label="Build conversation"
        aria-live="polite"
        role="log"
      >
        {messages.map((message) =>
          message.role === BUILD_CHAT_MESSAGE_ROLE.user ? (
            <li className="build-chat-message build-chat-message-user" key={message.id}>
              <span className="build-chat-message-label">You</span>
              <span className="build-chat-message-text">{message.content}</span>
            </li>
          ) : (
            <li
              className="build-chat-message build-chat-message-assistant"
              key={message.id}
            >
              <span className="build-chat-message-label">SPECTRA</span>
              <div className="build-chat-message-text">
                <MarkdownContent markdown={message.content} headingOffset={2} />
              </div>
              <BuildChatEvidence evidence={message.evidence} />
              <BuildChatAnalysis analysis={message.analysis} />
            </li>
          )
        )}
      </ol>
      <div
        aria-hidden="true"
        className="build-chat-transcript-end"
        ref={endOfTranscriptRef}
      />
    </>
  );
}

const BUILD_CONVERSATION_ERROR_COPY = {
  [BUILD_CHAT_CONVERSATION_ERROR_KIND.load]: {
    title: "Saved conversation unavailable",
    message:
      "The stored conversation for this build could not be loaded, so no previous messages are shown. You can retry or ask a new question.",
  },
  [BUILD_CHAT_CONVERSATION_ERROR_KIND.save]: {
    title: "Answer not saved",
    message:
      "This exchange is shown here but was not stored, so it may be missing after a reload.",
  },
  [BUILD_CHAT_CONVERSATION_ERROR_KIND.reset]: {
    title: "New conversation not started",
    message:
      "The previous messages are still stored for this build and may reappear after a reload.",
  },
};

export function BuildConversationNotice({ conversation, onRetry }) {
  if (isBuildChatRestoringConversation({ conversation })) {
    return (
      <p className="build-conversation-status" role="status">
        <span className="state-spinner" aria-hidden="true" />
        Loading the saved conversation for this build...
      </p>
    );
  }

  if (conversation?.status !== BUILD_CHAT_CONVERSATION_STATUS.error) {
    return null;
  }

  const copy =
    BUILD_CONVERSATION_ERROR_COPY[conversation.error?.kind] ??
    BUILD_CONVERSATION_ERROR_COPY[BUILD_CHAT_CONVERSATION_ERROR_KIND.load];

  return (
    <div className="build-conversation-notice" role="alert">
      <strong>{copy.title}</strong>
      <span>{conversation.error?.message || copy.message}</span>
      <button
        type="button"
        className="build-conversation-retry"
        onClick={onRetry}
      >
        Retry
      </button>
    </div>
  );
}

export function BuildChatSection({
  contextSummary,
  chatState,
  onAsk,
  onRetry,
  onReset,
  onRetryConversation,
}) {
  const started = chatState.messages.length > 0;
  const finished = started || chatState.status !== CHAT_STATUS.idle;

  return (
    <div className="build-chat">
      <div className="build-chat-context">
        <span className="build-chat-context-label">CURRENT BUILD</span>
        <strong>{contextSummary.cpuName}</strong>
        <span className="build-chat-context-join" aria-hidden="true">
          +
        </span>
        <strong>{contextSummary.gpuName}</strong>
        <span className="build-chat-context-values">
          {contextSummary.contextLabel}
        </span>
        {finished && (
          <button
            type="button"
            className="build-chat-reset"
            onClick={onReset}
          >
            New conversation
          </button>
        )}
      </div>

      <BuildConversationNotice
        conversation={chatState.conversation}
        onRetry={onRetryConversation}
      />

      <AiChatSection
        id="build-chat-title"
        eyebrow="ASK ABOUT THIS BUILD"
        title="Ask SPECTRA about this build"
        intro="Ask a question about the selected CPU and GPU together. SPECTRA answers only from the stored specifications and benchmark records in this build context."
        loadingMessage="Asking SPECTRA about this build..."
        loadingDetail={chatState.pendingQuestion}
        composerLabel="Ask about this build"
        composerPlaceholder="Ask a follow-up..."
        submitLabel="Ask SPECTRA"
        prompts={BUILD_CHAT_SUGGESTED_QUESTIONS}
        promptsLabel="Suggested questions about this build"
        promptsSecondary={started}
        transcript={<BuildChatTranscript messages={chatState.messages} />}
        chatState={chatState}
        onAsk={onAsk}
        onRetry={onRetry}
      />
    </div>
  );
}

/* PHASE F3 — BUILD HARDWARE SLOT
   A slot is a workspace surface, not a form card: the slot's hardware class
   leads, the illustration carries identity, and the state (empty / loading /
   error / ready) is visible at a glance via data-state. All names, specs and
   statuses come from the existing build-detail pipeline — nothing invented. */
