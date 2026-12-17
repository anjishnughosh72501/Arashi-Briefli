import { useState } from 'react';
import { deriveProjectStatus } from '../demo/projectStatus';
import type { DemoFeedback, DemoProject } from '../demo/types';
import { ROUTES } from '../navigation/routes';

interface ClientPortalProps {
  project: DemoProject;
  onSubmitReply: (text: string) => void;
  onSubmitFeedback: (type: DemoFeedback['type'], text: string) => void;
  onNavigate: (path: string) => void;
  onResetDemo: () => void;
}

export function ClientPortal({
  project,
  onSubmitReply,
  onSubmitFeedback,
  onNavigate,
  onResetDemo,
}: ClientPortalProps) {
  const [replyDraft, setReplyDraft] = useState('');
  const [feedbackDraft, setFeedbackDraft] = useState('');
  const [replyConfirmation, setReplyConfirmation] = useState<string | null>(null);
  const [feedbackConfirmation, setFeedbackConfirmation] = useState<string | null>(null);

  const status = deriveProjectStatus(project);
  const latestActivity = project.activityLog[0];
  const brief = project.brief;

  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyDraft.trim()) return;
    onSubmitReply(replyDraft.trim());
    setReplyDraft('');
    setReplyConfirmation('Your response has been sent to the freelancer for review.');
  };

  const handleFeedbackAction = (type: DemoFeedback['type'], defaultText: string) => {
    const text = feedbackDraft.trim() || defaultText;
    onSubmitFeedback(type, text);
    setFeedbackDraft('');
    setFeedbackConfirmation(
      'Feedback recorded. Your freelancer will review it in their workspace.'
    );
  };

  return (
    <main className="shell-container client-portal">
      {/* Client Project Overview */}
      <section
        className="panel client-overview-bar"
        aria-labelledby="client-project-title"
      >
        <div>
          <div className="dashboard-title-row">
            <h1 id="client-project-title" className="dashboard-project-title">
              {project.name}
            </h1>
            <span className={`status-badge status-pill--${status.tone}`}>
              {status.label}
            </span>
          </div>
          <p className="dashboard-client-meta">
            Freelancer: <strong>{project.freelancerName}</strong> · Client:{' '}
            <strong>{project.clientName}</strong>
          </p>
          {latestActivity && (
            <p className="client-activity-line">
              Last activity: {latestActivity.summary} (
              {new Date(latestActivity.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
              )
            </p>
          )}
        </div>

        <div className="dashboard-controls">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate(ROUTES.freelancer)}
          >
            Open Freelancer view
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onResetDemo}
          >
            Reset demo
          </button>
        </div>
      </section>

      <div className="client-grid">
        {/* Left Column: Original Request & Proposed Brief */}
        <div className="client-column">
          <section className="panel" aria-labelledby="client-original-heading">
            <h2 id="client-original-heading" className="panel-title">
              Your original project request
            </h2>
            <div className="client-original-box">{project.originalRequest}</div>
          </section>

          <section className="panel" aria-labelledby="client-brief-heading">
            <div className="panel-header">
              <h2 id="client-brief-heading" className="panel-title">
                Proposed project brief
              </h2>
              {project.publishedToClient ? (
                <span className="status-badge status-confirmed">
                  Published for review
                </span>
              ) : (
                <span className="status-badge status-unclear">
                  Awaiting freelancer publish
                </span>
              )}
            </div>

            {!project.publishedToClient || !brief ? (
              <div className="empty-state">
                Your freelancer is currently preparing the proposed brief. Switch to the{' '}
                <strong>Freelancer</strong> view, analyse the request, and click{' '}
                <strong>Publish to Client Portal</strong> to review it here.
              </div>
            ) : (
              <div className="client-brief-sections">
                {brief.sections
                  .filter((s) => s.id !== 'definition_of_done')
                  .map((section) => {
                    const labelMap: Record<string, string> = {
                      overview: 'Overview',
                      deliverables: 'Proposed deliverables',
                      features: 'Proposed features',
                      constraints: 'Constraints',
                      dates: 'Timeline',
                      responsibilities: 'Responsibilities',
                    };
                    const content =
                      section.content === 'To be confirmed'
                        ? 'Awaiting clarification (To be confirmed)'
                        : section.content;
                    return (
                      <div key={section.id} className="client-brief-block">
                        <h3>{labelMap[section.id] ?? section.title}</h3>
                        <p>{content}</p>
                      </div>
                    );
                  })}
                <div className="client-brief-block client-brief-block--outstanding">
                  <h3>Outstanding decisions</h3>
                  {project.questions.length === 0 ? (
                    <p>No outstanding decisions remaining.</p>
                  ) : (
                    <p>
                      {project.questions.length} item(s) are currently{' '}
                      <strong>Awaiting clarification</strong> /{' '}
                      <code>To be confirmed</code>.
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Questions, Response Form & Review Actions */}
        <div className="client-column">
          <section className="panel" aria-labelledby="client-questions-heading">
            <h2 id="client-questions-heading" className="panel-title">
              Questions from your freelancer
            </h2>

            {!project.publishedToClient ? (
              <div className="empty-state" style={{ marginTop: '0.75rem' }}>
                No questions published yet.
              </div>
            ) : project.questions.length === 0 ? (
              <div className="empty-state" style={{ marginTop: '0.75rem' }}>
                All project questions have been clarified.
              </div>
            ) : (
              <ol className="client-question-list">
                {project.questions.slice(0, 8).map((q, idx) => (
                  <li key={q.id} className="client-question-item">
                    <span className="question-number">Q{idx + 1}.</span> {q.text}
                  </li>
                ))}
              </ol>
            )}

            <form onSubmit={handleReplySubmit} className="client-reply-form">
              <label htmlFor="client-portal-reply" className="field-label">
                Your clarification response
              </label>
              <textarea
                id="client-portal-reply"
                className="request-textarea"
                rows={4}
                style={{ minHeight: '110px' }}
                placeholder="Type your answers to the questions above (e.g. pages, features, timeline, budget)..."
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value)}
              />
              <div className="client-form-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!replyDraft.trim()}
                >
                  Submit response
                </button>
              </div>
              {replyConfirmation && (
                <div
                  className="ai-notice-banner"
                  role="status"
                  style={{ marginTop: '0.75rem' }}
                >
                  {replyConfirmation}
                </div>
              )}
            </form>
          </section>

          <section className="panel" aria-labelledby="client-feedback-heading">
            <h2 id="client-feedback-heading" className="panel-title">
              Draft review actions
            </h2>
            <p className="client-feedback-note">
              Let your freelancer know if the current draft looks good or needs changes.
              Approving a draft records your feedback — unsettled items still require
              explicit answers.
            </p>

            <label htmlFor="client-feedback-input" className="field-label">
              Optional comment or change details
            </label>
            <textarea
              id="client-feedback-input"
              className="brief-textarea"
              rows={2}
              placeholder="Add any comments or requested changes..."
              value={feedbackDraft}
              onChange={(e) => setFeedbackDraft(e.target.value)}
            />

            <div className="client-feedback-buttons">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleFeedbackAction('approved', 'Looks good!')}
              >
                Looks good
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  handleFeedbackAction(
                    'approved',
                    'Approved current draft for next steps.'
                  )
                }
              >
                Approve current draft
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  handleFeedbackAction(
                    'changes_requested',
                    'Requested changes to the proposed brief.'
                  )
                }
              >
                Request changes
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  handleFeedbackAction(
                    'comment',
                    'Added a comment on the proposed brief.'
                  )
                }
              >
                Add comment
              </button>
            </div>

            {feedbackConfirmation && (
              <div
                className="ai-notice-banner"
                role="status"
                style={{ marginTop: '0.75rem' }}
              >
                {feedbackConfirmation}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
