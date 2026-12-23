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
type RightAccordionKey = 'questions' | 'review' | 'tickets';

function AccordionChevron() {
  return (
    <svg
      className="client-accordion-chevron"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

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
  const [openAccordions, setOpenAccordions] = useState<Record<RightAccordionKey, boolean>>({
    questions: true,
    review: false,
    tickets: false,
  });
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
  const tickets = project.tickets ?? [];
  const openTicketsCount = tickets.filter((t) => t.status !== 'resolved').length;

  const replySuggestions = useMemo(
    () => buildLocalReplySuggestions(publishedQuestions, scenario.replies.complete),
    [publishedQuestions, scenario.replies.complete]
  );

  const presetTextMap: Record<Exclude<SimulatorPresetKey, 'custom'>, string> = {
    complete: scenario.replies.complete,
    partial: scenario.replies.partial,
    changeRequest: scenario.replies.changeRequest,
  };

  const toggleAccordion = (key: RightAccordionKey) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const jumpToRightSection = (key: RightAccordionKey, id: string) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: true }));
    window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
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
    if (textToSend === undefined || finalText === replyDraft.trim()) {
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
      {/* Client Project Summary Header */}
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
            Prepared by <strong>{project.freelancerName}</strong> for{' '}
            <strong>{project.clientName}</strong>
          </p>
          {latestActivity && (
            <p className="client-activity-line">
              Latest update: {latestActivity.summary}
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
            className="btn btn-ghost btn-sm"
            onClick={onResetDemo}
          >
            Reset demo
          </button>
        </div>
      </section>

      <nav className="panel workflow-step-nav no-print" aria-label="Client portal sections">
        <div className="workflow-step-links">
          <a className="workflow-step-pill" href="#client-brief">
            Project brief
          </a>
          <button
            type="button"
            className="workflow-step-pill"
            onClick={() => jumpToRightSection('questions', 'client-questions')}
          >
            Questions ({publishedQuestions.length})
          </button>
          <button
            type="button"
            className="workflow-step-pill"
            onClick={() => jumpToRightSection('review', 'client-review')}
          >
            Approval &amp; changes
          </button>
          <button
            type="button"
            className="workflow-step-pill"
            onClick={() => jumpToRightSection('tickets', 'client-tickets')}
          >
            Tickets ({tickets.length})
          </button>
          <a className="workflow-step-pill" href="#client-request">
            Original request
          </a>
        </div>
      </nav>

      <div className="client-grid">
        {/* Left Column: Published Brief & Transparent Original Request */}
        <div className="client-column">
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
                Your freelancer is preparing the project brief. Switch to the{' '}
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
                    const isUnsettled = section.content === 'To be confirmed';
                    return (
                      <div
                        key={section.id}
                        className={`client-brief-block${
                          isUnsettled ? ' client-brief-block--pending' : ''
                        }`}
                      >
                        <h3>{labelMap[section.id] ?? section.title}</h3>
                        <p>
                          {isUnsettled
                            ? 'Pending your confirmation'
                            : section.content}
                        </p>
                      </div>
                    );
                  })}
                <div className="client-brief-block client-brief-block--outstanding">
                  <h3>Outstanding questions</h3>
                  {publishedQuestions.length === 0 ? (
                    <p>Everything in this scope is settled.</p>
                  ) : (
                    <p>
                      {publishedQuestions.length} item(s) still need your confirmation in
                      the questions panel.
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>

          <section
            id="client-request"
            className="panel"
            aria-labelledby="client-original-heading"
          >
            <details open>
              <summary className="demo-tools-summary">
                <h2 id="client-original-heading" className="panel-title">
                  Your original project request
                </h2>
                <span className="status-badge status-pill--neutral">Source record</span>
              </summary>
              <div className="client-original-box">{publishedOriginal}</div>
            </details>
          </section>
        </div>

        {/* Right Column: Compact Collapsible Dropdowns (First Open by Default) */}
        <div className="client-column">
          {/* 1. Questions & Clarification Response (Open by Default) */}
          <section
            id="client-questions"
            className="panel client-accordion"
            aria-labelledby="client-questions-heading"
          >
            <button
              type="button"
              className="client-accordion-trigger"
              aria-expanded={openAccordions.questions}
              aria-controls="client-questions-body"
              onClick={() => toggleAccordion('questions')}
            >
              <span className="client-accordion-title-group">
                <h2 id="client-questions-heading" className="panel-title">
                  Questions from your freelancer
                </h2>
                <span
                  className={`status-badge ${
                    publishedQuestions.length > 0 ? 'status-unclear' : 'status-pill--neutral'
                  }`}
                >
                  {project.publishedToClient
                    ? `${publishedQuestions.length} open`
                    : 'Not published'}
                </span>
              </span>
              <AccordionChevron />
            </button>

            {openAccordions.questions && (
              <div id="client-questions-body" className="client-accordion-body">
                {!project.publishedToClient ? (
                  <div className="empty-state">No questions published yet.</div>
                ) : publishedQuestions.length === 0 ? (
                  <div className="empty-state">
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

                {/* Demo response simulator (collapsed by default) */}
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
                      Select a sample client reply for this scenario or write your own custom
                      response.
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
              </div>
            )}
          </section>

          {/* 2. Approve or Request Changes (Collapsed by Default) */}
          <section
            id="client-review"
            className="panel client-accordion"
            aria-labelledby="client-feedback-heading"
          >
            <button
              type="button"
              className="client-accordion-trigger"
              aria-expanded={openAccordions.review}
              aria-controls="client-review-body"
              onClick={() => toggleAccordion('review')}
            >
              <span className="client-accordion-title-group">
                <h2 id="client-feedback-heading" className="panel-title">
                  Approve or request changes
                </h2>
                <span className="status-badge status-pill--neutral">
                  {project.feedback.length > 0
                    ? `${project.feedback.length} submitted`
                    : 'Draft review'}
                </span>
              </span>
              <AccordionChevron />
            </button>

            {openAccordions.review && (
              <div id="client-review-body" className="client-accordion-body">
                <p className="client-feedback-note" style={{ marginTop: 0 }}>
                  Let your freelancer know whether this draft matches your expectations.
                </p>

                <div className="form-field">
                  <label htmlFor="client-feedback-input" className="field-label">
                    Comment or change details (optional)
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
                    onClick={() => handleFeedbackAction('approved', 'Looks good!')}
                  >
                    Looks good
                  </button>
                  <button
                    type="button"
                    className="btn btn-warning-outline"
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
                    className="btn btn-ghost"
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
              </div>
            )}
          </section>

          {/* 3. Complaint & Review Tickets (Collapsed by Default) */}
          <section
            id="client-tickets"
            className="panel client-accordion"
            aria-labelledby="ticket-tracker-heading"
          >
            <button
              type="button"
              className="client-accordion-trigger"
              aria-expanded={openAccordions.tickets}
              aria-controls="client-tickets-body"
              onClick={() => toggleAccordion('tickets')}
            >
              <span className="client-accordion-title-group">
                <h2 id="ticket-tracker-heading" className="panel-title">
                  Complaint &amp; review tickets ({tickets.length})
                </h2>
                <span
                  className={`status-badge ${
                    openTicketsCount > 0 ? 'status-unclear' : 'status-pill--neutral'
                  }`}
                >
                  {openTicketsCount} open
                </span>
              </span>
              <AccordionChevron />
            </button>

            {openAccordions.tickets && (
              <div id="client-tickets-body" className="client-accordion-body">
                <TicketTrackerPanel
                  role="client"
                  embedded
                  tickets={tickets}
                  onCreateTicket={onCreateTicket}
                />
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
