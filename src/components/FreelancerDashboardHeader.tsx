import { useEffect, useRef, useState } from 'react';
import { DEMO_SCENARIOS } from '../demo/scenarios';
import { deriveProjectStatus } from '../demo/projectStatus';
import type { DemoProject } from '../demo/types';
import { calculateReadiness } from '../engine/readiness';
import { Dialog } from './ui/Dialog';

export type WorkspaceStage = 'request' | 'analysis' | 'brief' | 'questions' | 'collaboration';

interface FreelancerDashboardHeaderProps {
  project: DemoProject;
  activeStage?: WorkspaceStage;
  isAnalysisStale?: boolean;
  onSelectStage?: (stage: WorkspaceStage) => void;
  onSelectScenario: (scenarioId: string) => void;
  onPublishToClient: () => void;
  onOpenSendPack: () => void;
  onResetDemo: () => void;
  onDeleteMyData?: () => void;
}

export function FreelancerDashboardHeader({
  project,
  activeStage = 'analysis',
  isAnalysisStale = false,
  onSelectStage,
  onSelectScenario,
  onPublishToClient,
  onOpenSendPack,
  onResetDemo,
  onDeleteMyData,
}: FreelancerDashboardHeaderProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointer = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', handlePointer);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handlePointer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  const status = deriveProjectStatus(project);
  const items = project.analysis?.items ?? [];
  const confirmedCount = items.filter((i) => i.status === 'confirmed').length;
  const unclearCount = items.filter((i) => i.status === 'unclear').length;
  const missingCount = items.filter((i) => i.status === 'missing').length;
  const pendingRepliesCount = project.replies.filter((r) => r.status === 'pending').length;
  const readiness = project.analysis ? calculateReadiness(project.analysis) : null;

  const nextStep = !project.analysis
    ? 'Paste the client request and click Analyse request.'
    : isAnalysisStale
      ? 'Request changed — re-analyse before publishing.'
      : pendingRepliesCount > 0
        ? 'Review the incoming client reply and accept or reject proposed updates.'
        : !project.publishedToClient
          ? 'Review extracted items, edit the brief, then publish to the Client Portal.'
          : 'Share the Send-ready pack or follow up on open questions.';

  const stages: Array<{ id: WorkspaceStage; label: string; href: string }> = [
    { id: 'request', label: 'Request', href: '#step-paste' },
    { id: 'analysis', label: 'Analysis', href: '#step-review' },
    { id: 'brief', label: 'Brief', href: '#step-review' },
    { id: 'questions', label: 'Questions', href: '#step-review' },
    { id: 'collaboration', label: 'Collaboration', href: '#step-reply' },
  ];

  return (
    <section className="dashboard-top no-print" aria-label="Project summary header">
      <div className="panel dashboard-meta-bar">
        <div className="dashboard-project-info">
          <div className="dashboard-title-row">
            <h1 className="dashboard-project-title">{project.name}</h1>
            <span className={`status-badge status-pill--${status.tone}`}>
              {status.label}
            </span>
            {readiness && (
              <span
                className={`status-badge ${
                  readiness.readyToQuote ? 'status-confirmed' : 'status-pill--neutral'
                }`}
              >
                Readiness {readiness.score}%
              </span>
            )}
            {project.publishedToClient && (
              <span className="status-badge status-confirmed">Published</span>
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
              Scenario
            </label>
            <select
              id="scenario-select"
              aria-label="Demo scenario"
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
            className="btn btn-secondary btn-sm"
            disabled={!project.analysis || !project.brief}
            onClick={onOpenSendPack}
          >
            Send-ready pack
          </button>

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

          <div className="workspace-menu-wrap" ref={menuRef}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              More
            </button>
            {menuOpen && (
              <div className="workspace-menu-popover" role="menu" aria-label="Workspace actions">
                <button
                  type="button"
                  role="menuitem"
                  className="workspace-menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmResetOpen(true);
                  }}
                >
                  Reset demo
                </button>
                {onDeleteMyData && (
                  <button
                    type="button"
                    role="menuitem"
                    className="workspace-menu-item workspace-menu-item--danger"
                    onClick={() => {
                      setMenuOpen(false);
                      onDeleteMyData();
                    }}
                  >
                    Delete my data
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="panel workflow-step-nav" role="navigation" aria-label="Workspace workflow">
        <div className="workflow-step-links">
          {stages.map((st) => {
            const isActive = activeStage === st.id;
            return (
              <button
                key={st.id}
                type="button"
                className={`workflow-step-pill${isActive ? ' workflow-step-pill--active' : ''}`}
                aria-current={isActive ? 'step' : undefined}
                onClick={() => {
                  onSelectStage?.(st.id);
                  const target = document.querySelector(st.href);
                  if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
              >
                {st.label}
              </button>
            );
          })}
        </div>

        <div className="workspace-metrics-strip" aria-label="Project metrics">
          <span className="workspace-metric-chip workspace-metric-chip--confirmed">
            <strong>{confirmedCount}</strong> Confirmed
          </span>
          <span className="workspace-metric-chip workspace-metric-chip--unclear">
            <strong>{unclearCount}</strong> Unclear
          </span>
          <span className="workspace-metric-chip workspace-metric-chip--missing">
            <strong>{missingCount}</strong> Missing
          </span>
          <span className="workspace-metric-chip">
            <strong>{project.replies.length}</strong> Replies
            {pendingRepliesCount > 0 ? ` (${pendingRepliesCount} new)` : ''}
          </span>
        </div>
      </div>

      <div className="workspace-guidance-strip" role="status" aria-label="Recommended next step">
        <span className="workspace-guidance-label">Next step:</span>
        <span>{nextStep}</span>
        {project.activityLog.length > 0 && (
          <span className="workspace-guidance-activity">
            · Latest: {project.activityLog[0]!.summary}
          </span>
        )}
      </div>

      <Dialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        labelledBy="confirm-reset-title"
      >
        <h2 id="confirm-reset-title" className="dialog-heading">
          Reset demo to initial state?
        </h2>
        <p className="dialog-copy">
          This restores the selected scenario&apos;s starting request and clears your current
          edits, replies, and feedback.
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
    </section>
  );
}
