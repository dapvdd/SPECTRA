import { MarkdownContent } from "../Markdown.jsx";
import { AI_ANALYSIS_STATUS } from "../../comparisonExplanation.js";

export function AiAnalysis({ analysis, onGenerate }) {
  const isLoading = analysis.status === AI_ANALYSIS_STATUS.loading;

  return (
    <section className="ai-analysis" aria-labelledby="ai-analysis-title">
      <div className="ai-analysis-header">
        <div>
          <p className="detail-section-label">AI ANALYSIS</p>
          <h3 id="ai-analysis-title">A concise explanation of the comparison</h3>
        </div>
        <span className="ai-analysis-mark" aria-hidden="true">AI</span>
      </div>

      {analysis.status === AI_ANALYSIS_STATUS.idle && (
        <div className="ai-analysis-empty">
          <p>
            SPECTRA can summarise this comparison in plain language, using only
            the verified values shown above.
          </p>
          <button type="button" className="ai-analysis-button" onClick={onGenerate}>
            Generate Analysis
          </button>
        </div>
      )}

      {isLoading && (
        <div className="ai-analysis-message" role="status">
          <span className="state-spinner" aria-hidden="true" />
          <span>Analyzing comparison...</span>
        </div>
      )}

      {analysis.status === AI_ANALYSIS_STATUS.success && (
        <div className="ai-analysis-result">
          <MarkdownContent markdown={analysis.explanation} headingOffset={2} />
          <button
            type="button"
            className="ai-analysis-button"
            onClick={onGenerate}
          >
            Regenerate Analysis
          </button>
        </div>
      )}

      {analysis.status === AI_ANALYSIS_STATUS.error && (
        <div className="ai-analysis-error" role="alert">
          <p>Unable to generate analysis.</p>
          <p className="ai-analysis-error-hint">
            The comparison itself is unaffected. Try again in a moment.
          </p>
          <button type="button" className="ai-analysis-button" onClick={onGenerate}>
            Try Again
          </button>
        </div>
      )}
    </section>
  );
}

