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
  // Deliverable creation
  const [delName, setDelName] = useState('');
  const [delDesc, setDelDesc] = useState('');
  const [delDue, setDelDue] = useState('');
  const [delCriteria, setDelCriteria] = useState('');
  const [delMilestoneId, setDelMilestoneId] = useState('');
  const [delNotes, setDelNotes] = useState<Record<string, string>>({});

  // Milestone creation
  const [msTitle, setMsTitle] = useState('');
  const [msDesc, setMsDesc] = useState('');
  const [msStart, setMsStart] = useState('');
  const [msDue, setMsDue] = useState('');

  // Change request creation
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
      <div style={{ display: 'grid', gap: 16 }}>
        {role === 'freelancer' && (
          <Surface padding="md">
            <h3 style={{ marginTop: 0 }}>Add Milestone</h3>
            <div style={{ display: 'grid', gap: 8 }}>
              <input
                type="text"
                value={msTitle}
                onChange={(e) => setMsTitle(e.target.value)}
                placeholder="Milestone title (e.g., Phase 1: Design Sign-off)"
                className="input-field"
              />
              <input
                type="text"
                value={msDesc}
                onChange={(e) => setMsDesc(e.target.value)}
                placeholder="Description"
                className="input-field"
              />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <label style={{ fontSize: '0.85rem' }}>
                  Start:{' '}
                  <input
                    type="date"
                    value={msStart}
                    onChange={(e) => setMsStart(e.target.value)}
                    className="input-field"
                  />
                </label>
                <label style={{ fontSize: '0.85rem' }}>
                  Due:{' '}
                  <input
                    type="date"
                    value={msDue}
                    onChange={(e) => setMsDue(e.target.value)}
                    className="input-field"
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
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>No milestones defined yet.</p>
          </Surface>
        ) : (
          milestones.map((m) => {
            const linked = deliverables.filter((d) => d.milestone_id === m.id);
            return (
              <Surface key={m.id} padding="md">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div>
                    <strong>{m.title}</strong>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {m.start_date || '—'} → {m.due_date || '—'} · {linked.length} deliverable(s)
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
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
                {m.description && <p style={{ margin: '8px 0 0', fontSize: '0.9rem' }}>{m.description}</p>}
              </Surface>
            );
          })
        )}
      </div>
    );
  }

  if (section === 'changes') {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <Surface padding="md">
          <h3 style={{ marginTop: 0 }}>Submit Scope Change Request</h3>
          <p style={{ marginTop: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            After brief approval, all new requirements or scope changes must be logged and
            decided here rather than silently overwriting approved scope.
          </p>
          <div style={{ display: 'grid', gap: 8 }}>
            <input
              type="text"
              value={crTitle}
              onChange={(e) => setCrTitle(e.target.value)}
              placeholder="Change title"
              className="input-field"
            />
            <textarea
              rows={2}
              value={crDesc}
              onChange={(e) => setCrDesc(e.target.value)}
              placeholder="Why is this change needed?"
              className="input-field"
            />
            <input
              type="text"
              value={crProposed}
              onChange={(e) => setCrProposed(e.target.value)}
              placeholder="Proposed new requirement"
              className="input-field"
            />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8 }}>
              <select
                value={crReqId}
                onChange={(e) => setCrReqId(e.target.value)}
                className="input-field"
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
                className="input-field"
              />
              <input
                type="text"
                value={crDeadline}
                onChange={(e) => setCrDeadline(e.target.value)}
                placeholder="Deadline impact (e.g., +5 days)"
                className="input-field"
              />
              <input
                type="text"
                value={crBudget}
                onChange={(e) => setCrBudget(e.target.value)}
                placeholder="Budget impact (e.g., +$600)"
                className="input-field"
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <strong>{cr.title}</strong>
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
            <p style={{ margin: '6px 0', fontSize: '0.9rem' }}>{cr.description}</p>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              <strong>Proposed:</strong> {cr.proposed_requirement} · <strong>Scope:</strong>{' '}
              {cr.scope_impact || '—'} · <strong>Deadline:</strong> {cr.deadline_impact || '—'} ·{' '}
              <strong>Budget:</strong> {cr.budget_impact || '—'}
            </div>
            {cr.decision_note && (
              <div style={{ marginTop: 6, fontSize: '0.88rem' }}>Decision note: {cr.decision_note}</div>
            )}
            {role === 'freelancer' && cr.decision === 'pending' && (
              <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  value={crNotes[cr.id] ?? ''}
                  onChange={(e) => setCrNotes((p) => ({ ...p, [cr.id]: e.target.value }))}
                  placeholder="Decision rationale..."
                  className="input-field"
                  style={{ flex: 1, minWidth: 180 }}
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

  // Deliverables view
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <Surface padding="md">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ margin: 0 }}>Execution Progress (Separate from Brief Readiness)</h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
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
          <h3 style={{ marginTop: 0 }}>Add Deliverable</h3>
          <div style={{ display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="text"
                value={delName}
                onChange={(e) => setDelName(e.target.value)}
                placeholder="Deliverable name"
                className="input-field"
                style={{ flex: 1, minWidth: 200 }}
              />
              <select
                value={delMilestoneId}
                onChange={(e) => setDelMilestoneId(e.target.value)}
                className="input-field"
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
                className="input-field"
              />
            </div>
            <input
              type="text"
              value={delDesc}
              onChange={(e) => setDelDesc(e.target.value)}
              placeholder="Description"
              className="input-field"
            />
            <input
              type="text"
              value={delCriteria}
              onChange={(e) => setDelCriteria(e.target.value)}
              placeholder="Acceptance criteria"
              className="input-field"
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
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>No deliverables created yet.</p>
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <strong>{d.name}</strong>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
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
              {d.description && <p style={{ margin: '6px 0', fontSize: '0.9rem' }}>{d.description}</p>}
              {d.submission_note && (
                <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  Submission note: {d.submission_note}
                </div>
              )}
              {d.review_note && (
                <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  Review note: {d.review_note}
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                {role === 'freelancer' &&
                  nextFreelancerActions.map((act) => (
                    <div key={act.status} style={{ display: 'flex', gap: 8, flex: 1, flexWrap: 'wrap' }}>
                      {act.status === 'submitted' && (
                        <input
                          type="text"
                          value={delNotes[d.id] ?? ''}
                          onChange={(e) => setDelNotes((p) => ({ ...p, [d.id]: e.target.value }))}
                          placeholder="Submission note..."
                          className="input-field"
                          style={{ flex: 1, minWidth: 180 }}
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
                  <div style={{ display: 'flex', gap: 8, flex: 1, flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      value={delNotes[d.id] ?? ''}
                      onChange={(e) => setDelNotes((p) => ({ ...p, [d.id]: e.target.value }))}
                      placeholder="Review feedback..."
                      className="input-field"
                      style={{ flex: 1, minWidth: 180 }}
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
