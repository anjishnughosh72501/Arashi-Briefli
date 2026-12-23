import { useState } from 'react';
import { DEMO_SCENARIOS } from '../demo/scenarios';
import { deriveProjectStatus } from '../demo/projectStatus';
import type { DemoProject } from '../demo/types';
import { Dialog } from './ui/Dialog';

interface FreelancerDashboardHeaderProps {
  project: DemoProject;
  isAnalysisStale?: boolean;
  onSelectScenario: (scenarioId: string) => void;
  onPublishToClient: () => void;
  onOpenSendPack: () => void;
  onResetDemo: () => void;
  onDeleteMyData?: () => void;
}

export function FreelancerDashboardHeader({
  project,
  isAnalysisStale = false,
  onSelectScenario,
  onPublishToClient,
  onOpenSendPack,
  onResetDemo,
  onDeleteMyData,
}: FreelancerDashboardHeaderProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const status = deriveProjectStatus(project);
  const items = project.analysis?.items ?? [];
  const confirmedCount = items.filter((i) => i.status === 'confirmed').length;
  const unclearCount = items.filter((i) => i.status === 'unclear').length;
  const missingCount = items.filter((i) => i.status === 'missing').length;
  const pendingRepliesCount = project.replies.filter(
    (r) => r.status === 'pending'
  ).length;

  const nextStep = !project.analysis
    ? '1. Paste the client request and click Analyse request.'
    : isAnalysisStale
      ? 'Request changed — click Analyse request again before publishing.'
      : pendingRepliesCount > 0
        ? '2. Review the incoming client reply and accept or reject proposed updates.'
        : !project.publishedToClient
          ? '2. Review extracted items, edit the brief, then click Publish to Client Portal.'
          : '3. Copy the Send-ready pack or questions to send to your client.';

  return (
    <section className="dashboard-top no-print" aria-label="Project summary header">
      <div className="panel dashboard-meta-bar">
        <div className="dashboard-project-info">
          <div className="dashboard-title-row">
            <h1 className="dashboard-project-title">{project.name}</h1>
            <span className={`status-badge status-pill--${status.tone}`}>
              {status.label}
            </span>
            {project.publishedToClient && (
              <span className="status-badge status-confirmed">
                Published to Client Portal
              </span>
            )}
          </div>
          <p className="dashboard-client-meta">
            Client: <strong>{project.clientName}</strong> · Freelancer:{' '}
            <strong>{project.freelancerName}</strong>
          </p>
        </div>

        <div className="dashboard-controls">
          <div className="scenario-picker">
            <label htmlFor="scenario-select" className="field-label">
              Demo scenario
            </label>
            <select
              id="scenario-select"
              className="scenario-select"
              value={project.scenarioId}
              onChange={(e) => onSelectScenario(e.target.value)}
            >
              {DEMO_SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!project.analysis || !project.brief || isAnalysisStale}
            onClick={onPublishToClient}
          >
            {project.publishedToClient
              ? 'Update Client Portal'
              : 'Publish to Client Portal'}
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!project.analysis || !project.brief}
            onClick={onOpenSendPack}
          >
            Send-ready pack
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setConfirmResetOpen(true)}
          >
            Reset demo
          </button>

          {onDeleteMyData && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onDeleteMyData}
            >
              Delete my data
            </button>
          )}
        </div>
      </div>

      <div className="panel workflow-step-nav" role="navigation" aria-label="Workspace steps">
        <div className="next-step-bar" style={{ padding: 0 }} role="status" aria-label="Recommended next step">
          <strong>Next step:</strong> <span>{nextStep}</span>
        </div>
        <div className="workflow-step-links">
          <a
            className={`workflow-step-pill${!project.analysis ? ' workflow-step-pill--active' : ''}`}
            href="#step-paste"
          >
            1. Paste
          </a>
          <a
            className={`workflow-step-pill${project.analysis && !project.publishedToClient ? ' workflow-step-pill--active' : ''}`}
            href="#step-review"
          >
            2. Review &amp; brief
          </a>
          <a
            className={`workflow-step-pill${project.publishedToClient ? ' workflow-step-pill--active' : ''}`}
            href="#step-reply"
          >
            3. Replies &amp; send
          </a>
        </div>
      </div>

      <Dialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        labelledBy="confirm-reset-title"
      >
        <h2 id="confirm-reset-title" style={{ fontSize: '1.25rem' }}>
          Reset demo to initial state?
        </h2>
        <p style={{ color: 'var(--ink-secondary)', marginTop: 'var(--space-2)' }}>
          This restores the selected scenario&apos;s starting request and clears
          your current edits, replies, and feedback.
        </p>
        <div className="header-actions" style={{ marginTop: 'var(--space-4)' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setConfirmResetOpen(false);
              onResetDemo();
            }}
          >
            Confirm reset
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setConfirmResetOpen(false)}
          >
            Cancel
          </button>
        </div>
      </Dialog>

      <div className="summary-cards-grid" aria-label="Project metrics">
        <div className="panel summary-card summary-card--confirmed">
          <span className="summary-card-label">Confirmed</span>
          <strong className="summary-card-value">{confirmedCount}</strong>
        </div>
        <div className="panel summary-card summary-card--unclear">
          <span className="summary-card-label">Unclear</span>
          <strong className="summary-card-value">{unclearCount}</strong>
        </div>
        <div className="panel summary-card summary-card--missing">
          <span className="summary-card-label">Missing decisions</span>
          <strong className="summary-card-value">{missingCount}</strong>
        </div>
        <div className="panel summary-card summary-card--replies">
          <span className="summary-card-label">Client replies</span>
          <strong className="summary-card-value">
            {project.replies.length}
            {pendingRepliesCount > 0 ? ` (${pendingRepliesCount} new)` : ''}
          </strong>
        </div>
      </div>

      {project.activityLog.length > 0 && (
        <div className="panel activity-strip" aria-label="Recent project activity">
          <strong>Recent activity:</strong>
          {project.activityLog.slice(0, 2).map((entry) => (
            <span key={entry.id}>
              •{' '}
              {entry.actor === 'client'
                ? 'Client'
                : entry.actor === 'freelancer'
                  ? 'Freelancer'
                  : 'System'}
              : {entry.summary}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
