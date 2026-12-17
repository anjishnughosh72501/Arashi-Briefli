import { useState } from 'react';
import type { BriefReviewReport } from '../demo/reviewEngine';

interface QualityReviewPanelProps {
  report: BriefReviewReport | null;
  isRunning?: boolean;
  onRunReview: () => void;
  onJumpToItem: (itemId: string) => void;
}

const STATUS_CLASS: Record<string, string> = {
  Pass: 'status-confirmed',
  Warning: 'status-unclear',
  'Needs attention': 'status-missing',
};

export function QualityReviewPanel({
  report,
  isRunning = false,
  onRunReview,
  onJumpToItem,
}: QualityReviewPanelProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleFinding = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section className="panel" aria-labelledby="quality-review-heading">
      <div className="panel-header">
        <div>
          <h2 id="quality-review-heading" className="panel-title">
            Briefli Quality Review
          </h2>
          <p className="reply-loop-subtitle">
            Deterministic drafting QA — independent from Quote Readiness
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onRunReview}
          disabled={isRunning}
        >
          {isRunning ? 'Running review...' : report ? 'Review again' : 'Run review'}
        </button>
      </div>

      {!report ? (
        <div className="empty-state">
          Click <strong>Run review</strong> to evaluate evidence integrity, scope
          completeness, ambiguous requirements, responsibilities, and quote blockers.
        </div>
      ) : (
        <div className="qa-body">
          <div className="qa-score-strip">
            <div className="qa-score-main">
              <strong>QA Checks Passed: {report.qaScore}%</strong> ({report.passCount}/
              {report.findings.length})
            </div>
            <div className="qa-counts">
              <span className="status-badge status-confirmed">
                Pass: {report.passCount}
              </span>
              <span className="status-badge status-unclear">
                Warning: {report.warningCount}
              </span>
              <span className="status-badge status-missing">
                Needs attention: {report.needsAttentionCount}
              </span>
            </div>
          </div>

          <p className="qa-formula-note">{report.qaFormula}</p>

          <ul className="item-list">
            {report.findings.map((finding) => {
              const isExpanded = Boolean(expandedIds[finding.id]);
              return (
                <li key={finding.id} className="item-card qa-finding-card">
                  <div className="item-card-top">
                    <span className="item-title">{finding.category}</span>
                    <div className="header-actions">
                      <span className="status-badge status-pill--neutral">
                        {finding.severity}
                      </span>
                      <span
                        className={`status-badge ${STATUS_CLASS[finding.status] ?? ''}`}
                      >
                        {finding.status}
                      </span>
                    </div>
                  </div>
                  <p className="qa-finding-explanation">{finding.explanation}</p>

                  <div className="qa-finding-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      aria-expanded={isExpanded}
                      onClick={() => toggleFinding(finding.id)}
                    >
                      {isExpanded ? 'Hide action' : 'Expand finding'}
                    </button>
                    {finding.relatedItemId && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onJumpToItem(finding.relatedItemId!)}
                      >
                        Jump to related evidence
                      </button>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="qa-recommendation">
                      <strong>Recommended action:</strong> {finding.recommendedAction}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <p className="qa-disclaimer" role="note">
            {report.disclaimer}
          </p>
        </div>
      )}
    </section>
  );
}
