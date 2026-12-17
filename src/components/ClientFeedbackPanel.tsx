import type { DemoFeedback } from '../demo/types';

interface ClientFeedbackPanelProps {
  feedback: DemoFeedback[];
  onUseFeedbackAsReply?: (text: string) => void;
}

const FEEDBACK_LABEL: Record<DemoFeedback['type'], string> = {
  approved: 'Draft approved',
  changes_requested: 'Changes requested',
  comment: 'General comment',
};

const FEEDBACK_BADGE_CLASS: Record<DemoFeedback['type'], string> = {
  approved: 'status-confirmed',
  changes_requested: 'status-unclear',
  comment: 'status-pill--neutral',
};

export function ClientFeedbackPanel({
  feedback,
  onUseFeedbackAsReply,
}: ClientFeedbackPanelProps) {
  return (
    <section className="panel" aria-labelledby="client-feedback-panel-heading">
      <div className="panel-header">
        <h2 id="client-feedback-panel-heading" className="panel-title">
          Client feedback ({feedback.length})
        </h2>
      </div>

      {feedback.length === 0 ? (
        <div className="empty-state">
          No client feedback yet. Switch to the Client Portal to approve a draft, request
          changes, or leave a simulated comment.
        </div>
      ) : (
        <ul className="item-list">
          {feedback.map((entry) => (
            <li key={entry.id} className="item-card">
              <div className="item-card-top">
                <span className={`status-badge ${FEEDBACK_BADGE_CLASS[entry.type]}`}>
                  {FEEDBACK_LABEL[entry.type]}
                </span>
                <div className="header-actions">
                  {entry.isSimulated && (
                    <span className="status-badge status-pill--yellow">
                      DEMO SIMULATION
                    </span>
                  )}
                  <span className="feedback-time">
                    {new Date(entry.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
              <p className="feedback-body-text">{entry.text}</p>
              {entry.type === 'changes_requested' && onUseFeedbackAsReply && (
                <div style={{ marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onUseFeedbackAsReply(entry.text)}
                  >
                    Review in reply matcher
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
