import { useState } from 'react';
import type { WorkspaceBackend } from '../../services/workspaceBackend';
import type {
  ChangeRequestRow,
  DeliverableRow,
  DeliverableStatus,
  MilestoneRow,
  RequirementRow,
  UserRole,
} from '../../types/database';
import { Badge, Button, Surface } from '../ui';

interface ExecutionPanelProps {
  backend: WorkspaceBackend;
  projectId: string;
  role: UserRole;
  section: 'deliverables' | 'milestones' | 'changes';
  milestones: MilestoneRow[];
  deliverables: DeliverableRow[];
  changeRequests: ChangeRequestRow[];
  requirements: RequirementRow[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function ExecutionPanel({
  backend,
  projectId,
  role,
  section,
  milestones,
  deliverables,
  changeRequests,
  requirements,
  onRefresh,
  onNotify,
}: ExecutionPanelProps) {
  const [delName, setDelName] = useState('');
  const [delDesc, setDelDesc] = useState('');
  const [delDue, setDelDue] = useState('');
  const [delCriteria, setDelCriteria] = useState('');
  const [delMilestoneId, setDelMilestoneId] = useState('');
  const [delNotes, setDelNotes] = useState<Record<string, string>>({});

  const [msTitle, setMsTitle] = useState('');
  const [msDesc, setMsDesc] = useState('');
  const [msStart, setMsStart] = useState('');
  const [msDue, setMsDue] = useState('');

  const [crTitle, setCrTitle] = useState('');
  const [crDesc, setCrDesc] = useState('');
  const [crReqId, setCrReqId] = useState('');
  const [crProposed, setCrProposed] = useState('');
  const [crScope, setCrScope] = useState('');
  const [crDeadline, setCrDeadline] = useState('');
  const [crBudget, setCrBudget] = useState('');
  const [crNotes, setCrNotes] = useState<Record<string, string>>({});

  const acceptedCount = deliverables.filter((d) => d.status === 'accepted').length;
  const executionPct =
    deliverables.length > 0 ? Math.round((acceptedCount / deliverables.length) * 100) : 0;

  if (section === 'milestones') {
    return (
      <div className="stack-md">
        {role === 'freelancer' && (
          <Surface padding="md">
            <div className="panel-header">
              <h2 className="panel-title">Add milestone</h2>
            </div>
            <div className="form-stack">
              <input
                type="text"
                value={msTitle}
                onChange={(e) => setMsTitle(e.target.value)}
                placeholder="Milestone title (e.g., Phase 1: Design Sign-off)"
                className="field-input"
              />
              <input
                type="text"
                value={msDesc}
                onChange={(e) => setMsDesc(e.target.value)}
                placeholder="Description"
                className="field-input"
              />
              <div className="form-inline-row">
                <label className="field-label" style={{ margin: 0 }}>
                  Start
                  <input
                    type="date"
                    value={msStart}
                    onChange={(e) => setMsStart(e.target.value)}
                    className="field-input"
                  />
                </label>
                <label className="field-label" style={{ margin: 0 }}>
                  Due
                  <input
                    type="date"
                    value={msDue}
                    onChange={(e) => setMsDue(e.target.value)}
                    className="field-input"
                  />
                </label>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={async () => {
                    if (!msTitle.trim()) return;
                    await backend.createMilestone(projectId, {
                      title: msTitle,
                      description: msDesc,
                      startDate: msStart || null,
                      dueDate: msDue || null,
                    });
                    setMsTitle('');
                    setMsDesc('');
                    onNotify('Milestone created.');
                    await onRefresh();
                  }}
                >
                  Create milestone
                </Button>
              </div>
            </div>
          </Surface>
        )}

        {milestones.length === 0 ? (
          <Surface padding="lg">
            <p className="muted-copy">No milestones defined yet.</p>
          </Surface>
        ) : (
          milestones.map((m) => {
            const linked = deliverables.filter((d) => d.milestone_id === m.id);
            return (
              <Surface key={m.id} padding="md">
                <div className="item-card-top">
                  <div>
                    <strong className="item-title">{m.title}</strong>
                    <div className="muted-copy">
                      {m.start_date || '—'} → {m.due_date || '—'} · {linked.length}{' '}
                      deliverable(s)
                    </div>
                  </div>
                  <div className="header-actions">
                    <Badge variant={m.status === 'completed' ? 'confirmed' : 'neutral'}>
                      {m.status.replace('_', ' ').toUpperCase()}
                    </Badge>
                    {role === 'freelancer' && m.status !== 'completed' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={async () => {
                          await backend.updateMilestone(m.id, {
                            status: m.status === 'planned' ? 'in_progress' : 'completed',
                          });
                          await onRefresh();
                        }}
                      >
                        {m.status === 'planned' ? 'Start' : 'Mark completed'}
                      </Button>
                    )}
                  </div>
                </div>
                {m.description && <p className="feedback-body-text">{m.description}</p>}
              </Surface>
            );
          })
        )}
      </div>
    );
  }

  if (section === 'changes') {
    return (
      <div className="stack-md">
        <Surface padding="md">
          <div className="panel-header">
            <h2 className="panel-title">Submit scope change request</h2>
          </div>
          <p className="muted-copy" style={{ marginBottom: 'var(--space-3)' }}>
            After brief approval, log and decide new requirements or scope changes here rather
            than silently overwriting approved scope.
          </p>
          <div className="form-stack">
            <input
              type="text"
              value={crTitle}
              onChange={(e) => setCrTitle(e.target.value)}
              placeholder="Change title"
              className="field-input"
            />
            <textarea
              rows={2}
              value={crDesc}
              onChange={(e) => setCrDesc(e.target.value)}
              placeholder="Why is this change needed?"
              className="field-textarea"
            />
            <input
              type="text"
              value={crProposed}
              onChange={(e) => setCrProposed(e.target.value)}
              placeholder="Proposed new requirement"
              className="field-input"
            />
            <div className="saas-grid-auto">
              <select
                value={crReqId}
                onChange={(e) => setCrReqId(e.target.value)}
                className="scenario-select"
              >
                <option value="">Related requirement (optional)</option>
                {requirements.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={crScope}
                onChange={(e) => setCrScope(e.target.value)}
                placeholder="Scope impact (e.g., +2 pages)"
                className="field-input"
              />
              <input
                type="text"
                value={crDeadline}
                onChange={(e) => setCrDeadline(e.target.value)}
                placeholder="Deadline impact (e.g., +5 days)"
                className="field-input"
              />
              <input
                type="text"
                value={crBudget}
                onChange={(e) => setCrBudget(e.target.value)}
                placeholder="Budget impact (e.g., +$600)"
                className="field-input"
              />
            </div>
            <div>
              <Button
                variant="primary"
                size="sm"
                onClick={async () => {
                  if (!crTitle.trim() || !crProposed.trim()) return;
                  await backend.createChangeRequest(projectId, {
                    relatedRequirementId: crReqId || null,
                    title: crTitle,
                    description: crDesc,
                    proposedRequirement: crProposed,
                    scopeImpact: crScope,
                    deadlineImpact: crDeadline,
                    budgetImpact: crBudget,
                  });
                  setCrTitle('');
                  setCrDesc('');
                  setCrProposed('');
                  setCrScope('');
                  setCrDeadline('');
                  setCrBudget('');
                  onNotify('Change request submitted.');
                  await onRefresh();
                }}
              >
                Submit change request
              </Button>
            </div>
          </div>
        </Surface>

        {changeRequests.map((cr) => (
          <Surface key={cr.id} padding="md">
            <div className="item-card-top">
              <strong className="item-title">{cr.title}</strong>
              <Badge
                variant={
                  cr.decision === 'approved'
                    ? 'confirmed'
                    : cr.decision === 'rejected'
                      ? 'unclear'
                      : 'neutral'
                }
              >
                {cr.decision.toUpperCase()}
              </Badge>
            </div>
            <p className="feedback-body-text">{cr.description}</p>
            <div className="muted-copy" style={{ marginTop: 'var(--space-2)' }}>
              <strong>Proposed:</strong> {cr.proposed_requirement} · <strong>Scope:</strong>{' '}
              {cr.scope_impact || '—'} · <strong>Deadline:</strong> {cr.deadline_impact || '—'}{' '}
              · <strong>Budget:</strong> {cr.budget_impact || '—'}
            </div>
            {cr.decision_note && (
              <div className="muted-copy" style={{ marginTop: 'var(--space-2)' }}>
                Decision note: {cr.decision_note}
              </div>
            )}
            {role === 'freelancer' && cr.decision === 'pending' && (
              <div className="saas-inline-form" style={{ marginTop: 'var(--space-3)' }}>
                <input
                  type="text"
                  value={crNotes[cr.id] ?? ''}
                  onChange={(e) => setCrNotes((p) => ({ ...p, [cr.id]: e.target.value }))}
                  placeholder="Decision rationale..."
                  className="field-input"
                />
                <Button
                  variant="primary"
                  size="sm"
                  onClick={async () => {
                    await backend.decideChangeRequest(cr.id, 'approved', crNotes[cr.id] ?? '');
                    onNotify('Change request approved.');
                    await onRefresh();
                  }}
                >
                  Approve
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    await backend.decideChangeRequest(cr.id, 'rejected', crNotes[cr.id] ?? '');
                    onNotify('Change request rejected.');
                    await onRefresh();
                  }}
                >
                  Reject
                </Button>
              </div>
            )}
          </Surface>
        ))}
      </div>
    );
  }

  return (
    <div className="stack-md">
      <Surface padding="md">
        <div className="saas-toolbar-row">
          <div>
            <h2 className="panel-title">Execution progress</h2>
            <p className="muted-copy">
              {acceptedCount} of {deliverables.length} deliverables accepted ({executionPct}%)
            </p>
          </div>
          <Badge variant={executionPct === 100 && deliverables.length > 0 ? 'confirmed' : 'neutral'}>
            {executionPct}% Complete
          </Badge>
        </div>
      </Surface>

      {role === 'freelancer' && (
        <Surface padding="md">
          <div className="panel-header">
            <h3 className="panel-title">Add deliverable</h3>
          </div>
          <div className="form-stack">
            <div className="saas-inline-form">
              <input
                type="text"
                value={delName}
                onChange={(e) => setDelName(e.target.value)}
                placeholder="Deliverable name"
                className="field-input"
              />
              <select
                value={delMilestoneId}
                onChange={(e) => setDelMilestoneId(e.target.value)}
                className="scenario-select"
              >
                <option value="">No milestone</option>
                {milestones.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={delDue}
                onChange={(e) => setDelDue(e.target.value)}
                className="field-input"
              />
            </div>
            <input
              type="text"
              value={delDesc}
              onChange={(e) => setDelDesc(e.target.value)}
              placeholder="Description"
              className="field-input"
            />
            <input
              type="text"
              value={delCriteria}
              onChange={(e) => setDelCriteria(e.target.value)}
              placeholder="Acceptance criteria"
              className="field-input"
            />
            <div>
              <Button
                variant="primary"
                size="sm"
                onClick={async () => {
                  if (!delName.trim()) return;
                  await backend.createDeliverable(projectId, {
                    milestoneId: delMilestoneId || null,
                    name: delName,
                    description: delDesc,
                    dueDate: delDue || null,
                    acceptanceCriteria: delCriteria,
                  });
                  setDelName('');
                  setDelDesc('');
                  setDelCriteria('');
                  onNotify('Deliverable added.');
                  await onRefresh();
                }}
              >
                Create deliverable
              </Button>
            </div>
          </div>
        </Surface>
      )}

      {deliverables.length === 0 ? (
        <Surface padding="lg">
          <p className="muted-copy">No deliverables created yet.</p>
        </Surface>
      ) : (
        deliverables.map((d) => {
          const nextFreelancerActions: Array<{ label: string; status: DeliverableStatus }> =
            d.status === 'not_started'
              ? [{ label: 'Start work', status: 'in_progress' }]
              : d.status === 'in_progress' || d.status === 'changes_requested'
                ? [{ label: 'Submit for review', status: 'submitted' }]
                : [];

          return (
            <Surface key={d.id} padding="md">
              <div className="item-card-top">
                <div>
                  <strong className="item-title">{d.name}</strong>
                  <div className="muted-copy">
                    Due: {d.due_date || 'TBD'} · Criteria: {d.acceptance_criteria || 'Standard'}
                  </div>
                </div>
                <Badge
                  variant={
                    d.status === 'accepted'
                      ? 'confirmed'
                      : d.status === 'changes_requested'
                        ? 'unclear'
                        : 'neutral'
                  }
                >
                  {d.status.replace('_', ' ').toUpperCase()}
                </Badge>
              </div>
              {d.description && <p className="feedback-body-text">{d.description}</p>}
              {d.submission_note && (
                <div className="muted-copy">Submission note: {d.submission_note}</div>
              )}
              {d.review_note && <div className="muted-copy">Review note: {d.review_note}</div>}

              <div className="form-actions" style={{ marginTop: 'var(--space-3)' }}>
                {role === 'freelancer' &&
                  nextFreelancerActions.map((act) => (
                    <div key={act.status} className="saas-inline-form" style={{ flex: 1 }}>
                      {act.status === 'submitted' && (
                        <input
                          type="text"
                          value={delNotes[d.id] ?? ''}
                          onChange={(e) =>
                            setDelNotes((p) => ({ ...p, [d.id]: e.target.value }))
                          }
                          placeholder="Submission note..."
                          className="field-input"
                        />
                      )}
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={async () => {
                          await backend.updateDeliverableStatus(d.id, act.status, {
                            submissionNote: delNotes[d.id],
                            expectedConcurrencyVersion: d.concurrency_version,
                          });
                          onNotify(`Deliverable updated to ${act.status.replace('_', ' ')}.`);
                          await onRefresh();
                        }}
                      >
                        {act.label}
                      </Button>
                    </div>
                  ))}

                {role === 'client' && (d.status === 'submitted' || d.status === 'under_review') && (
                  <div className="saas-inline-form" style={{ flex: 1 }}>
                    <input
                      type="text"
                      value={delNotes[d.id] ?? ''}
                      onChange={(e) =>
                        setDelNotes((p) => ({ ...p, [d.id]: e.target.value }))
                      }
                      placeholder="Review feedback..."
                      className="field-input"
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={async () => {
                        await backend.updateDeliverableStatus(d.id, 'accepted', {
                          reviewNote: delNotes[d.id],
                          expectedConcurrencyVersion: d.concurrency_version,
                        });
                        onNotify('Deliverable accepted.');
                        await onRefresh();
                      }}
                    >
                      Accept
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        await backend.updateDeliverableStatus(d.id, 'changes_requested', {
                          reviewNote: delNotes[d.id],
                          expectedConcurrencyVersion: d.concurrency_version,
                        });
                        onNotify('Requested changes on deliverable.');
                        await onRefresh();
                      }}
                    >
                      Request changes
                    </Button>
                  </div>
                )}
              </div>
            </Surface>
          );
        })
      )}
    </div>
  );
}
