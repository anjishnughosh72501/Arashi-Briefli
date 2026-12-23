import { useState } from 'react';
import type { DemoReply } from '../demo/types';
import type { ReplyProposal, VersionEntry } from '../engine/reply';
import type { Item } from '../engine/types';
import { RewriteDiff } from './reactbits/RewriteDiff';

interface ReplyLoopPanelProps {
  replyText: string;
  onReplyTextChange: (text: string) => void;
  analysisItems?: Item[];
  incomingReplies?: DemoReply[];
  onLoadIncomingReply?: (reply: DemoReply) => void;
  proposals: ReplyProposal[];
  hasSearched?: boolean;
  versionHistory: VersionEntry[];
  onFindProposals: () => void;
  onAcceptProposal: (proposal: ReplyProposal) => void;
  onRejectProposal: (proposalId: string) => void;
}

export function ReplyLoopPanel({
  replyText,
  onReplyTextChange,
  analysisItems = [],
  incomingReplies = [],
  onLoadIncomingReply,
  proposals,
  hasSearched = false,
  versionHistory,
  onFindProposals,
  onAcceptProposal,
  onRejectProposal,
}: ReplyLoopPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [diffDecisions, setDiffDecisions] = useState<
    Record<string, { resolvedText: string; remaining: number }>
  >({});
  const pendingCount = incomingReplies.filter((r) => r.status === 'pending').length;

  const handleLoadReply = (reply: DemoReply) => {
    setIsOpen(true);
    if (onLoadIncomingReply) {
      onLoadIncomingReply(reply);
    } else {
      onReplyTextChange(reply.text);
    }
  };

  return (
    <section className="panel reply-loop-panel" aria-labelledby="reply-loop-heading">
      <div className="reply-loop-header">
        <div>
          <div className="dashboard-title-row">
            <h2 id="reply-loop-heading" className="panel-title">
              Incoming replies &amp; reply loop
            </h2>
            {pendingCount > 0 && (
              <span className="status-badge status-unclear">
                {pendingCount} pending review
              </span>
            )}
          </div>
          <p className="reply-loop-subtitle">
            Review client responses or paste a reply to propose verified resolutions
            (never auto-accepted)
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

      {incomingReplies.length > 0 && (
        <div className="incoming-replies-box" aria-label="Incoming client replies">
          <div className="field-label">
            Incoming client replies ({incomingReplies.length})
          </div>
          <ul className="item-list">
            {incomingReplies.map((reply) => (
              <li key={reply.id} className="item-card">
                <div className="item-card-top">
                  <span
                    className={`status-badge ${
                      reply.status === 'pending' ? 'status-unclear' : 'status-confirmed'
                    }`}
                  >
                    {reply.status === 'pending' ? 'Pending review' : 'Reviewed'}
                  </span>
                  <span className="feedback-time">
                    {new Date(reply.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="feedback-body-text">“{reply.text}”</p>
                <div style={{ marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleLoadReply(reply)}
                  >
                    Inspect &amp; match resolutions
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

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

          {hasSearched && proposals.length === 0 && (
            <div className="empty-state" style={{ marginTop: '0.75rem' }} role="status">
              No matching clarifications found in this reply. Try including concrete
              pages, features, a deadline, or a budget.
            </div>
          )}

          {proposals.length > 0 && (
            <div className="reply-proposals">
              <h3 className="item-group-title">
                Proposed resolutions ({proposals.length})
              </h3>
              <ul className="item-list">
                {proposals.map((prop) => {
                  const matchedItem = analysisItems.find((i) => i.id === prop.itemId);
                  const currentWording =
                    matchedItem?.status === 'unclear' && matchedItem.evidence?.text
                      ? matchedItem.evidence.text
                      : matchedItem?.detail || 'To be confirmed';
                  const diffState = diffDecisions[prop.id];
                  const allEditsSkipped =
                    diffState !== undefined &&
                    diffState.remaining === 0 &&
                    diffState.resolvedText === currentWording;

                  return (
                    <li key={prop.id} className="item-card">
                      <div className="item-card-top">
                        <span className="item-title">{prop.itemTitle}</span>
                        <div className="header-actions">
                          {prop.decisionKey && (
                            <span className="status-badge status-pill--neutral">
                              {prop.decisionKey}
                            </span>
                          )}
                          <span className="status-badge status-badge--unclear">
                            PROPOSED
                          </span>
                        </div>
                      </div>
                      <div className="item-quote">
                        Reply quote: “{prop.evidence.text}”
                      </div>

                      <div style={{ marginTop: '0.75rem' }}>
                        <RewriteDiff
                          original={currentWording}
                          suggestion={prop.proposedDetail}
                          title="Compare current vs. client resolution"
                          onChange={(resolvedText, remaining) => {
                            setDiffDecisions((prev) => ({
                              ...prev,
                              [prop.id]: { resolvedText, remaining },
                            }));
                          }}
                        />
                      </div>

                      {allEditsSkipped && (
                        <p className="item-reason" role="status">
                          All wording changes were skipped in the diff preview. Click{' '}
                          <strong>Undo diff</strong> to restore, or{' '}
                          <strong>Reject</strong> to discard this proposal.
                        </p>
                      )}

                      <div className="header-actions" style={{ marginTop: '0.75rem' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={allEditsSkipped}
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
                  );
                })}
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
