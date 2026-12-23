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
    <div style={{ maxWidth: 1200, margin: '24px auto', padding: '0 16px', display: 'grid', gap: 16 }}>
      {/* Obvious SIMULATION Banner */}
      <div
        role="region"
        aria-label="Simulation notice"
        style={{
          padding: '12px 16px',
          borderRadius: 10,
          background: 'var(--surface-2)',
          border: '2px dashed var(--accent)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Badge variant="unclear">SIMULATION</Badge>
          <strong>Randomized Judge Sandbox</strong>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Isolated in-memory workspace using real domain & analysis services. Never touches
            production user data.
          </span>
        </div>
        {report && activeUser && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Inspect as:</span>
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

      {/* Generator Controls */}
      <Surface padding="lg">
        <h1 style={{ marginTop: 0, fontSize: '1.45rem' }}>Configure & Run Sandbox Evaluation</h1>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Reproducible Seed</span>
            <input
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 1)}
              className="input-field"
            />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Project Domain</span>
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value as ProjectDomain | 'random')}
              className="input-field"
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
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Ambiguity Level</span>
            <select
              value={ambiguity}
              onChange={(e) => setAmbiguity(e.target.value as 'low' | 'medium' | 'high')}
              className="input-field"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
        </div>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 12, fontSize: '0.9rem' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <input
              type="checkbox"
              checked={includeConflicts}
              onChange={(e) => setIncludeConflicts(e.target.checked)}
            />
            Inject contradictory requirements / dates
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <input
              type="checkbox"
              checked={missingDeadline}
              onChange={(e) => setMissingDeadline(e.target.checked)}
            />
            Omit deadline
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <input
              type="checkbox"
              checked={missingBudget}
              onChange={(e) => setMissingBudget(e.target.checked)}
            />
            Omit budget
          </label>
        </div>

        <label style={{ display: 'grid', gap: 4, marginTop: 12 }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
            Custom Pasted Request (optional — overrides random generator)
          </span>
          <textarea
            rows={3}
            value={customRequest}
            onChange={(e) => setCustomRequest(e.target.value)}
            placeholder="Paste any arbitrary request text to evaluate..."
            className="input-field"
          />
        </label>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
          <Button variant="primary" onClick={() => handleRun()} disabled={running}>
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
            Randomize seed & run
          </Button>
          {report && (
            <Button
              variant="secondary"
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

      {/* Evaluation Report */}
      {report && (
        <Surface padding="lg">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h2 style={{ margin: 0 }}>Evaluation Report (Seed #{report.seed})</h2>
            <Badge variant={report.failedChecks.length === 0 ? 'confirmed' : 'unclear'}>
              {report.failedChecks.length === 0
                ? 'ALL CHECKS PASSED'
                : `${report.failedChecks.length} CHECK(S) FAILED`}
            </Badge>
          </div>

          <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: 'var(--surface-2)', fontSize: '0.9rem' }}>
            <strong>Input ({report.domain}):</strong>
            <p style={{ margin: '6px 0 0' }}>{report.input}</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginTop: 12 }}>
            <div style={{ padding: 10, borderRadius: 8, background: 'var(--surface-2)' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Confirmed</div>
              <strong>{report.confirmedCount}</strong>
            </div>
            <div style={{ padding: 10, borderRadius: 8, background: 'var(--surface-2)' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Unclear</div>
              <strong>{report.unclearCount}</strong>
            </div>
            <div style={{ padding: 10, borderRadius: 8, background: 'var(--surface-2)' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Missing</div>
              <strong>{report.missingCount}</strong>
            </div>
            <div style={{ padding: 10, borderRadius: 8, background: 'var(--surface-2)' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Conflicts</div>
              <strong>{report.conflictCount}</strong>
            </div>
            <div style={{ padding: 10, borderRadius: 8, background: 'var(--surface-2)' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Evidence Verified</div>
              <strong>
                {report.evidenceChecks.passedInvariant} / {report.evidenceChecks.totalWithEvidence}
              </strong>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12, marginTop: 14 }}>
            <div>
              <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Checks & Expected vs Actual</h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6, fontSize: '0.88rem' }}>
                {report.allChecks.map((chk) => (
                  <li key={chk.name} style={{ padding: 8, borderRadius: 6, background: 'var(--surface-2)' }}>
                    <strong>{chk.passed ? '✓' : '✗'} {chk.name}</strong>
                    <div style={{ color: 'var(--text-muted)' }}>{chk.detail}</div>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Workflow Operations Completed</h3>
              <ol style={{ margin: 0, paddingLeft: 18, fontSize: '0.88rem', display: 'grid', gap: 4 }}>
                {report.workflowOperationsCompleted.map((op) => (
                  <li key={op}>{op}</li>
                ))}
              </ol>
              {report.conflictsDetected.length > 0 && (
                <div style={{ marginTop: 10, fontSize: '0.88rem' }}>
                  <strong>Conflicts:</strong> {report.conflictsDetected.join(' | ')}
                </div>
              )}
            </div>
          </div>
        </Surface>
      )}

      {/* Embedded Live Simulated Workspace */}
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
    </div>
  );
}
