import { useMemo, useRef, useState } from 'react';
import { deriveProjectStatus } from '../demo/projectStatus';
import { getScenarioById } from '../demo/scenarios';
import type {
  DemoFeedback,
  DemoProject,
  TicketKind,
} from '../demo/types';
import { ROUTES } from '../navigation/routes';
import { FoldSend } from './reactbits/FoldSend';
import { GhostComplete } from './reactbits/GhostComplete';
import { TicketTrackerPanel } from './TicketTrackerPanel';

interface ClientPortalProps {
  project: DemoProject;
  onSubmitReply: (text: string) => boolean | void | Promise<boolean | void>;
  onSubmitFeedback: (
    type: DemoFeedback['type'],
    text: string,
    isSimulated?: boolean
  ) => void;
  onCreateTicket: (
    kind: TicketKind,
    subject: string,
    message: string,
    isSimulated?: boolean
  ) => void;
  onNavigate: (path: string) => void;
  onResetDemo: () => void;
}

type SimulatorPresetKey = 'complete' | 'partial' | 'changeRequest' | 'custom';

function buildLocalReplySuggestions(
  questions: Array<{ text: string }>,
  completeExample: string
): string[] {
  const dynamic: string[] = [];
  const joined = questions.map((q) => q.text.toLowerCase()).join(' ');

  if (/\bpages?|screens?\b/.test(joined)) {
    dynamic.push(
      'We need 5 pages (Home, About, Services, Case Studies, Contact) with a contact form.'
    );
  }
  if (/\bdeadline|launch|date|timeframe\b/.test(joined)) {
    dynamic.push(
      'The proposed deadline works for me — let us target 15 March once remaining questions are settled.'
    );
  }
  if (/\bbudget|pricing\b/.test(joined)) {
    dynamic.push(
      'Our budget range is $3,500 for the core scope, with 2 rounds of revisions included.'
    );
  }
  if (/\bcontent|copy|images?\b/.test(joined)) {
    dynamic.push(
      'Our team will supply final copy and images before the build phase begins.'
    );
  }
  if (completeExample.trim()) {
    dynamic.push(completeExample.trim());
  }

  return [
    ...dynamic,
    'I can confirm that all listed deliverables match our scope, and our team will provide final copy and assets.',
    'Could you clarify whether hosting, analytics, and post-launch maintenance are included in this estimate?',
    'I would prefer to change the timeline and add a design review checkpoint before development starts.',
    'I have one additional requirement: please include mobile responsiveness and accessibility checks.',
  ];
}

export function ClientPortal({
  project,
  onSubmitReply,
  onSubmitFeedback,
  onCreateTicket,
  onNavigate,
  onResetDemo,
}: ClientPortalProps) {
  const scenario = getScenarioById(project.scenarioId);
  const [selectedPreset, setSelectedPreset] = useState<SimulatorPresetKey>('complete');
  const [replyDraft, setReplyDraft] = useState('');
  const [feedbackDraft, setFeedbackDraft] = useState('');
  const [replyConfirmation, setReplyConfirmation] = useState<string | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [feedbackConfirmation, setFeedbackConfirmation] = useState<string | null>(null);
  const replyInputRef = useRef<HTMLTextAreaElement | null>(null);

  const status = deriveProjectStatus(project);
  const latestActivity = project.activityLog[0];
  const snapshot = project.publishedSnapshot;
  const brief = snapshot?.brief ?? project.brief;
  const publishedQuestions = useMemo(
    () => (snapshot?.questions ?? project.questions).filter((q) => !q.resolved),
    [snapshot?.questions, project.questions]
  );
  const publishedOriginal = snapshot?.originalRequest ?? project.originalRequest;

  const replySuggestions = useMemo(
    () => buildLocalReplySuggestions(publishedQuestions, scenario.replies.complete),
    [publishedQuestions, scenario.replies.complete]
  );

  const presetTextMap: Record<Exclude<SimulatorPresetKey, 'custom'>, string> = {
    complete: scenario.replies.complete,
    partial: scenario.replies.partial,
    changeRequest: scenario.replies.changeRequest,
  };

  const handleUseResponse = () => {
    if (selectedPreset === 'custom') {
      setReplyDraft('');
      replyInputRef.current?.focus();
      return;
    }
    setReplyDraft(presetTextMap[selectedPreset]);
    setReplyConfirmation(null);
    setReplyError(null);
  };

  const handleEditResponse = () => {
    if (selectedPreset !== 'custom' && !replyDraft.trim()) {
      setReplyDraft(presetTextMap[selectedPreset]);
    }
    replyInputRef.current?.focus();
  };

  const handleSendResponse = async (textToSend?: string): Promise<boolean> => {
    const finalText = (textToSend ?? replyDraft).trim();
    if (!finalText) return false;
    setReplyError(null);
    const result = await onSubmitReply(finalText);
    if (result === false) {
      setReplyError(
        'Could not save your response. Your draft is preserved — click Retry save to try again.'
      );
      return false;
    }
    if (textToSend === undefined) {
      setReplyDraft('');
    } else if (finalText === replyDraft.trim()) {
      setReplyDraft('');
    }
    setReplyConfirmation('Response received and queued as pending freelancer review.');
    return true;
  };

  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSendResponse().catch(() => {
      setReplyError(
        'Could not save your response. Your draft is preserved — click Retry save to try again.'
      );
    });
  };

  const handleFeedbackAction = (
    type: DemoFeedback['type'],
    defaultText: string,
    isSimulated = false
  ) => {
    const text = isSimulated ? defaultText : feedbackDraft.trim() || defaultText;
    onSubmitFeedback(type, text, isSimulated);
    if (!isSimulated) {
      setFeedbackDraft('');
    }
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

      <nav className="panel workflow-step-nav no-print" aria-label="Client portal sections">
        <span className="field-label" style={{ margin: 0 }}>
          Jump to
        </span>
        <div className="workflow-step-links">
          <a className="workflow-step-pill" href="#client-request">
            Original request
          </a>
          <a className="workflow-step-pill" href="#client-brief">
            Proposed brief
          </a>
          <a className="workflow-step-pill" href="#client-questions">
            Questions ({publishedQuestions.length})
          </a>
          <a className="workflow-step-pill" href="#client-review">
            Draft review
          </a>
          <a className="workflow-step-pill" href="#client-tickets">
            Tickets ({(project.tickets ?? []).length})
          </a>
        </div>
      </nav>

      <div className="client-grid">
        {/* Left Column: Original Request & Proposed Brief */}
        <div className="client-column">
          <section
            id="client-request"
            className="panel"
            aria-labelledby="client-original-heading"
          >
            <h2 id="client-original-heading" className="panel-title">
              Your original project request
            </h2>
            <div className="client-original-box">{publishedOriginal}</div>
          </section>

          <section
            id="client-brief"
            className="panel"
            aria-labelledby="client-brief-heading"
          >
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
                  {publishedQuestions.length === 0 ? (
                    <p>No outstanding decisions remaining.</p>
                  ) : (
                    <p>
                      {publishedQuestions.length} item(s) are currently{' '}
                      <strong>Awaiting clarification</strong> /{' '}
                      <code>To be confirmed</code>.
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Questions, Ghost Complete + Fold Send Composer, & Review Actions */}
        <div className="client-column">
          <section
            id="client-questions"
            className="panel"
            aria-labelledby="client-questions-heading"
          >
            <h2 id="client-questions-heading" className="panel-title">
              Questions from your freelancer
            </h2>

            {!project.publishedToClient ? (
              <div className="empty-state" style={{ marginTop: '0.75rem' }}>
                No questions published yet.
              </div>
            ) : publishedQuestions.length === 0 ? (
              <div className="empty-state" style={{ marginTop: '0.75rem' }}>
                All project questions have been clarified.
              </div>
            ) : (
              <>
                <ol className="client-question-list">
                  {publishedQuestions.slice(0, 5).map((q, idx) => (
                    <li key={q.id} className="client-question-item">
                      <span className="question-number">Q{idx + 1}.</span> {q.text}
                    </li>
                  ))}
                </ol>
                {publishedQuestions.length > 5 && (
                  <details
                    className="demo-tools-disclosure"
                    style={{ marginTop: '0.5rem' }}
                  >
                    <summary className="demo-tools-summary">
                      <span>Show {publishedQuestions.length - 5} more questions</span>
                    </summary>
                    <ol className="client-question-list" start={6}>
                      {publishedQuestions.slice(5).map((q, idx) => (
                        <li key={q.id} className="client-question-item">
                          <span className="question-number">Q{idx + 6}.</span> {q.text}
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
              </>
            )}

            <form onSubmit={handleReplySubmit} className="client-reply-form form-stack">
              <div className="form-field">
                <label htmlFor="client-portal-reply" className="field-label">
                  Your clarification response
                </label>
                <GhostComplete
                  id="client-portal-reply"
                  inputRef={replyInputRef}
                  value={replyDraft}
                  onChange={(val) => {
                    setReplyDraft(val);
                    if (replyError) setReplyError(null);
                  }}
                  suggestions={replySuggestions}
                  recipient={project.freelancerName}
                  ariaLabel="Your clarification response"
                  placeholder="Type your answers to the questions above (e.g. pages, features, timeline, budget)..."
                />
              </div>

              <div className="form-actions">
                <FoldSend
                  label="Send response"
                  pendingLabel="Saving"
                  successLabel="Response saved"
                  retryLabel="Retry save"
                  disabled={!replyDraft.trim()}
                  onSend={() => handleSendResponse()}
                  onError={() => {
                    setReplyError(
                      'Could not save your response. Your draft is preserved — click Retry save to try again.'
                    );
                  }}
                />
              </div>

              {replyError && (
                <div className="alert-banner" role="alert">
                  {replyError}
                </div>
              )}
              {replyConfirmation && !replyError && (
                <div
                  className="ai-notice-banner"
                  role="status"
                  style={{ marginTop: '0.75rem' }}
                >
                  {replyConfirmation}
                </div>
              )}
            </form>

            {/* Demo response simulator (collapsed by default for clean client view) */}
            <details className="demo-tools-disclosure">
              <summary className="demo-tools-summary">
                <span>Demo tools — simulate a client reply</span>
                <span className="status-badge status-pill--neutral">Optional</span>
              </summary>
              <div className="simulator-box" aria-labelledby="demo-response-title">
                <div className="simulator-header">
                  <h3 id="demo-response-title" className="simulator-title">
                    Try a demo response
                  </h3>
                </div>
                <p className="simulator-hint">
                  Select a predefined client reply for this scenario or write your own
                  custom response.
                </p>

                <div
                  className="simulator-presets"
                  role="group"
                  aria-label="Response presets"
                >
                  {(
                    [
                      ['complete', 'Complete response'],
                      ['partial', 'Partial response'],
                      ['changeRequest', 'Change request'],
                      ['custom', 'Custom response'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={`btn btn-sm ${
                        selectedPreset === key ? 'btn-primary' : 'btn-secondary'
                      }`}
                      onClick={() => {
                        setSelectedPreset(key);
                        if (key === 'custom') {
                          setReplyDraft('');
                        } else {
                          setReplyDraft(presetTextMap[key]);
                        }
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {selectedPreset !== 'custom' && (
                  <div className="simulator-preview">
                    <div className="field-label">Preset preview</div>
                    <p className="simulator-preview-text">
                      {presetTextMap[selectedPreset]}
                    </p>
                  </div>
                )}

                <div className="simulator-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleUseResponse}
                  >
                    Use response
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleEditResponse}
                  >
                    Edit response
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={selectedPreset === 'custom' && !replyDraft.trim()}
                    onClick={() =>
                      void handleSendResponse(
                        replyDraft.trim() ||
                          (selectedPreset !== 'custom'
                            ? presetTextMap[selectedPreset]
                            : '')
                      )
                    }
                  >
                    Send response
                  </button>
                </div>
              </div>
            </details>
          </section>

          <section
            id="client-review"
            className="panel"
            aria-labelledby="client-feedback-heading"
          >
            <h2 id="client-feedback-heading" className="panel-title">
              Draft review actions
            </h2>
            <p className="client-feedback-note">
              Let your freelancer know if the current draft looks good or needs changes.
              Approving a draft records your feedback — unsettled items still require
              explicit answers.
            </p>

            <div className="form-field">
              <label htmlFor="client-feedback-input" className="field-label">
                Optional comment or change details
              </label>
              <textarea
                id="client-feedback-input"
                className="field-textarea"
                rows={2}
                placeholder="Add any comments or requested changes..."
                value={feedbackDraft}
                onChange={(e) => setFeedbackDraft(e.target.value)}
              />
            </div>

            <div className="client-feedback-buttons">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleFeedbackAction('approved', 'Looks good!')}
              >
                Looks good
              </button>
              <button
                type="button"
                className="btn btn-secondary"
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
                className="btn btn-secondary"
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
                className="btn btn-secondary"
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

            <details className="demo-tools-disclosure">
              <summary className="demo-tools-summary">
                <span>Demo simulation feedback presets</span>
                <span className="status-badge status-pill--neutral">Optional</span>
              </summary>
              <div className="client-feedback-buttons">
                {scenario.feedbackFixtures.map((fix) => (
                  <button
                    key={fix.id}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleFeedbackAction(fix.type, fix.text, true)}
                  >
                    {fix.label}
                  </button>
                ))}
              </div>
            </details>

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

          <div id="client-tickets">
            <TicketTrackerPanel
              role="client"
              tickets={project.tickets ?? []}
              onCreateTicket={onCreateTicket}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
