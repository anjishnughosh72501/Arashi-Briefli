import { DEMO_SCENARIOS } from '../demo/scenarios';
import { deriveProjectStatus } from '../demo/projectStatus';
import type { DemoProject } from '../demo/types';

interface FreelancerDashboardHeaderProps {
  project: DemoProject;
  onSelectScenario: (scenarioId: string) => void;
  onPublishToClient: () => void;
  onOpenSendPack: () => void;
  onResetDemo: () => void;
}

export function FreelancerDashboardHeader({
  project,
  onSelectScenario,
  onPublishToClient,
  onOpenSendPack,
  onResetDemo,
}: FreelancerDashboardHeaderProps) {
  const status = deriveProjectStatus(project);
  const items = project.analysis?.items ?? [];
  const confirmedCount = items.filter((i) => i.status === 'confirmed').length;
  const unclearCount = items.filter((i) => i.status === 'unclear').length;
  const missingCount = items.filter((i) => i.status === 'missing').length;
  const pendingRepliesCount = project.replies.filter(
    (r) => r.status === 'pending'
  ).length;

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
            disabled={!project.analysis || !project.brief}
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
            onClick={onResetDemo}
          >
            Reset demo
          </button>
        </div>
      </div>

      <div className="summary-cards-grid" aria-label="Project metrics">
        <div className="panel summary-card">
          <span className="summary-card-label">Project requests</span>
          <strong className="summary-card-value">1</strong>
        </div>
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
    </section>
  );
}
