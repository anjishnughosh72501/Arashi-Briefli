import { useState } from 'react';
import type { ProjectDomain } from '../../engine/types';
import {
  runJudgeSandboxEvaluation,
  type SandboxConfig,
  type SandboxEvaluationReport,
} from '../../services/judgeSandbox';
import type { ProfileRow } from '../../types/database';
import { Badge, Button, Surface } from '../ui';
import { SaasWorkspace } from './SaasWorkspace';

interface JudgeSandboxViewProps {
  onNotify: (msg: string) => void;
}

export function JudgeSandboxView({ onNotify }: JudgeSandboxViewProps) {
  const [seed, setSeed] = useState<number>(20261222);
  const [domain, setDomain] = useState<ProjectDomain | 'random'>('random');
  const [ambiguity, setAmbiguity] = useState<'low' | 'medium' | 'high'>('medium');
  const [includeConflicts, setIncludeConflicts] = useState(true);
  const [missingDeadline, setMissingDeadline] = useState(false);
  const [missingBudget, setMissingBudget] = useState(true);
  const [customRequest, setCustomRequest] = useState('');
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<SandboxEvaluationReport | null>(null);
  const [activeUser, setActiveUser] = useState<ProfileRow | null>(null);
  const [perspective, setPerspective] = useState<'freelancer' | 'client'>('freelancer');

  const handleRun = async (overrideSeed?: number) => {
    const activeSeed = overrideSeed ?? seed;
    const config: SandboxConfig = {
      seed: activeSeed,
      domain,
      ambiguity,
      includeConflicts,
      missingDeadline,
      missingBudget,
      customRequest: customRequest.trim() || undefined,
    };
    try {
      setRunning(true);
      const res = await runJudgeSandboxEvaluation(config);
      setReport(res);
      const user = await res.backend.getCurrentUser();
      setActiveUser(user);
      setPerspective('freelancer');
      onNotify(`Sandbox evaluation complete (seed ${activeSeed}).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Sandbox run failed.');
    } finally {
      setRunning(false);
    }
  };

  const handleSwitchPerspective = async (next: 'freelancer' | 'client') => {
    if (!report) return;
    const bundle = await report.backend.getProjectBundle(report.projectId);
    const targetMember = bundle.members.find((m) => m.role === next);
    if (targetMember?.profile) {
      report.backend.impersonateUser(targetMember.user_id);
      setActiveUser(targetMember.profile);
      setPerspective(next);
    }
  };

  return (
    <main className="shell-container sandbox-shell">
      <div className="sandbox-notice-bar" role="region" aria-label="Simulation notice">
        <div className="sandbox-notice-copy">
          <Badge variant="unclear">SIMULATION</Badge>
          <strong>Randomized Judge Sandbox</strong>
          <span className="muted-copy">
            Isolated in-memory workspace running real domain &amp; analysis services. Never
            touches production user data.
          </span>
        </div>
        {report && activeUser && (
          <div className="header-actions">
            <span className="field-label" style={{ margin: 0 }}>
              Inspect as:
            </span>
            <Button
              variant={perspective === 'freelancer' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => handleSwitchPerspective('freelancer')}
            >
              Freelancer
            </Button>
            <Button
              variant={perspective === 'client' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => handleSwitchPerspective('client')}
            >
              Client
            </Button>
          </div>
        )}
      </div>

      <Surface padding="lg">
        <div className="panel-header">
          <h1 className="dashboard-project-title">Configure &amp; Run Sandbox Evaluation</h1>
        </div>

        <div className="sandbox-controls-grid">
          <div className="form-field">
            <label htmlFor="sandbox-seed" className="field-label">
              Reproducible seed
            </label>
            <input
              id="sandbox-seed"
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 1)}
              className="field-input"
            />
          </div>
          <div className="form-field">
            <label htmlFor="sandbox-domain" className="field-label">
              Project domain
            </label>
            <select
              id="sandbox-domain"
              value={domain}
              onChange={(e) => setDomain(e.target.value as ProjectDomain | 'random')}
              className="scenario-select"
            >
              <option value="random">Random domain</option>
              <option value="website">Website</option>
              <option value="ecommerce">Ecommerce</option>
              <option value="mobile_app">Mobile App</option>
              <option value="branding">Branding</option>
              <option value="marketing">Marketing</option>
              <option value="backend_api">Backend / API</option>
              <option value="desktop_app">Desktop App</option>
              <option value="mixed">Mixed</option>
              <option value="general">General</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="sandbox-ambiguity" className="field-label">
              Ambiguity level
            </label>
            <select
              id="sandbox-ambiguity"
              value={ambiguity}
              onChange={(e) => setAmbiguity(e.target.value as 'low' | 'medium' | 'high')}
              className="scenario-select"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        <div className="sandbox-checkboxes">
          <label className="ai-toggle-label">
            <input
              type="checkbox"
              checked={includeConflicts}
              onChange={(e) => setIncludeConflicts(e.target.checked)}
            />
            <span>Inject contradictory requirements / dates</span>
          </label>
          <label className="ai-toggle-label">
            <input
              type="checkbox"
              checked={missingDeadline}
              onChange={(e) => setMissingDeadline(e.target.checked)}
            />
            <span>Omit deadline</span>
          </label>
          <label className="ai-toggle-label">
            <input
              type="checkbox"
              checked={missingBudget}
              onChange={(e) => setMissingBudget(e.target.checked)}
            />
            <span>Omit budget</span>
          </label>
        </div>

        <div className="form-field" style={{ marginTop: 'var(--space-3)' }}>
          <label htmlFor="sandbox-custom" className="field-label">
            Custom pasted request (optional — overrides random generator)
          </label>
          <textarea
            id="sandbox-custom"
            rows={3}
            value={customRequest}
            onChange={(e) => setCustomRequest(e.target.value)}
            placeholder="Paste any arbitrary request text to evaluate..."
            className="field-textarea"
          />
        </div>

        <div className="form-actions" style={{ marginTop: 'var(--space-4)' }}>
          <Button variant="primary" onClick={() => handleRun()} loading={running}>
            {running ? 'Running simulation...' : 'Run evaluation & workflow'}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              const nextSeed = Math.floor(Math.random() * 9_000_000) + 1_000_000;
              setSeed(nextSeed);
              void handleRun(nextSeed);
            }}
            disabled={running}
          >
            Randomize seed &amp; run
          </Button>
          {report && (
            <Button
              variant="ghost"
              onClick={() => {
                setReport(null);
                setActiveUser(null);
              }}
            >
              Reset sandbox
            </Button>
          )}
        </div>
      </Surface>

      {report && (
        <Surface padding="lg">
          <div className="panel-header">
            <h2 className="panel-title">Evaluation Report (Seed #{report.seed})</h2>
            <Badge variant={report.failedChecks.length === 0 ? 'confirmed' : 'unclear'}>
              {report.failedChecks.length === 0
                ? 'ALL CHECKS PASSED'
                : `${report.failedChecks.length} CHECK(S) FAILED`}
            </Badge>
          </div>

          <div className="preview-input-box">
            <div className="field-label">Generated input ({report.domain})</div>
            <p className="sandbox-input-text">{report.input}</p>
          </div>

          <div className="saas-stats-grid" style={{ marginTop: 'var(--space-4)' }}>
            <div className="saas-stat-card">
              <span className="summary-card-label">Confirmed</span>
              <strong className="summary-card-value">{report.confirmedCount}</strong>
            </div>
            <div className="saas-stat-card">
              <span className="summary-card-label">Unclear</span>
              <strong className="summary-card-value">{report.unclearCount}</strong>
            </div>
            <div className="saas-stat-card">
              <span className="summary-card-label">Missing</span>
              <strong className="summary-card-value">{report.missingCount}</strong>
            </div>
            <div className="saas-stat-card">
              <span className="summary-card-label">Conflicts</span>
              <strong className="summary-card-value">{report.conflictCount}</strong>
            </div>
            <div className="saas-stat-card">
              <span className="summary-card-label">Evidence verified</span>
              <strong className="summary-card-value">
                {report.evidenceChecks.passedInvariant} /{' '}
                {report.evidenceChecks.totalWithEvidence}
              </strong>
            </div>
          </div>

          <div className="sandbox-report-cols">
            <div>
              <h3 className="item-group-title">Checks &amp; expected vs actual</h3>
              <ul className="item-list">
                {report.allChecks.map((chk) => (
                  <li key={chk.name} className="item-card">
                    <strong>
                      {chk.passed ? '✓' : '✗'} {chk.name}
                    </strong>
                    <div className="item-reason">{chk.detail}</div>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="item-group-title">Workflow operations completed</h3>
              <ol className="sandbox-ops-list">
                {report.workflowOperationsCompleted.map((op) => (
                  <li key={op}>{op}</li>
                ))}
              </ol>
              {report.conflictsDetected.length > 0 && (
                <div className="alert-banner alert-banner--warning" style={{ marginTop: 'var(--space-3)' }}>
                  <strong>Conflicts:</strong> {report.conflictsDetected.join(' | ')}
                </div>
              )}
            </div>
          </div>
        </Surface>
      )}

      {report && activeUser && (
        <SaasWorkspace
          backend={report.backend}
          user={activeUser}
          initialProjectId={report.projectId}
          onUserUpdated={setActiveUser}
          onLoggedOut={() => {}}
          onNotify={onNotify}
        />
      )}
    </main>
  );
}
