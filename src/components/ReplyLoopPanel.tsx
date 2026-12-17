import { useState } from 'react';
import type { ReplyProposal, VersionEntry } from '../engine/reply';

interface ReplyLoopPanelProps {
  replyText: string;
  onReplyTextChange: (text: string) => void;
  proposals: ReplyProposal[];
  versionHistory: VersionEntry[];
  onFindProposals: () => void;
  onAcceptProposal: (proposal: ReplyProposal) => void;
  onRejectProposal: (proposalId: string) => void;
}

export function ReplyLoopPanel({
  replyText,
  onReplyTextChange,
  proposals,
  versionHistory,
  onFindProposals,
  onAcceptProposal,
  onRejectProposal,
}: ReplyLoopPanelProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section className="panel reply-loop-panel" aria-labelledby="reply-loop-heading">
      <div className="reply-loop-header">
        <div>
          <h2 id="reply-loop-heading" className="panel-title">
            Client reply loop
          </h2>
          <p className="reply-loop-subtitle">
            Paste a client reply to propose resolutions (never auto-accepted)
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          aria-expanded={isOpen}
          aria-controls="reply-loop-body"
          onClick={() => setIsOpen((prev) => !prev)}
        >
          {isOpen ? 'Hide reply loop' : 'Paste client reply'}
        </button>
      </div>

      {isOpen && (
        <div id="reply-loop-body" className="reply-loop-body">
          <label htmlFor="client-reply-input" className="field-label">
            Client reply text
          </label>
          <textarea
            id="client-reply-input"
            className="brief-textarea"
            rows={4}
            value={replyText}
            onChange={(e) => onReplyTextChange(e.target.value)}
            placeholder="e.g. We need 5 pages including Home and Contact. Launch by 20 March, budget is $2,500."
          />
          <div style={{ marginTop: '0.75rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onFindProposals}
              disabled={!replyText.trim()}
            >
              Find resolutions
            </button>
          </div>

          {proposals.length > 0 && (
            <div className="reply-proposals">
              <h3 className="item-group-title">
                Proposed resolutions ({proposals.length})
              </h3>
              <ul className="item-list">
                {proposals.map((prop) => (
                  <li key={prop.id} className="item-card">
                    <div className="item-card-top">
                      <span className="item-title">{prop.itemTitle}</span>
                      <span className="status-badge status-badge--unclear">PROPOSED</span>
                    </div>
                    <div className="item-quote">Reply quote: “{prop.evidence.text}”</div>
                    <div className="header-actions" style={{ marginTop: '0.75rem' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onAcceptProposal(prop)}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onRejectProposal(prop.id)}
                      >
                        Reject
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {versionHistory.length > 0 && (
            <div className="version-history">
              <h3 className="item-group-title">
                Version history ({versionHistory.length})
              </h3>
              <ul className="item-list">
                {versionHistory.map((entry) => (
                  <li key={entry.id} className="version-item">
                    <strong>{entry.itemTitle}</strong>: {entry.previousStatus} →{' '}
                    <strong>{entry.newStatus}</strong> (“{entry.quote}”)
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
