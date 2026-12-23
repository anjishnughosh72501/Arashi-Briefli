import { useEffect, useMemo, useState } from 'react';
import type { WorkspaceBackend } from '../../services/workspaceBackend';
import type {
  BriefApprovalRow,
  BriefVersionRow,
  CommentRow,
  StructuredBriefSection,
  UserRole,
} from '../../types/database';
import { Badge, Button, Surface } from '../ui';

interface BriefEditorPanelProps {
  backend: WorkspaceBackend;
  projectId: string;
  role: UserRole;
  briefVersions: BriefVersionRow[];
  briefApprovals: BriefApprovalRow[];
  comments: CommentRow[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function BriefEditorPanel({
  backend,
  projectId,
  role,
  briefVersions,
  briefApprovals,
  comments,
  onRefresh,
  onNotify,
}: BriefEditorPanelProps) {
  const [selectedId, setSelectedId] = useState<string>(briefVersions[0]?.id ?? '');
  const [compareId, setCompareId] = useState<string>('');
  const [showDiff, setShowDiff] = useState(false);

  const selectedVersion = useMemo(
    () => briefVersions.find((b) => b.id === selectedId) ?? briefVersions[0] ?? null,
    [briefVersions, selectedId]
  );

  const [draftTitle, setDraftTitle] = useState(selectedVersion?.title ?? 'Project Brief');
  const [draftSections, setDraftSections] = useState<StructuredBriefSection[]>(
    selectedVersion?.sections ?? []
  );
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [approvalComment, setApprovalComment] = useState('');

  useEffect(() => {
    if (selectedVersion) {
      setDraftTitle(selectedVersion.title);
      setDraftSections(selectedVersion.sections);
    }
  }, [selectedVersion]);

  const isEditable = role === 'freelancer' && selectedVersion?.status === 'draft';

  useEffect(() => {
    if (!isEditable || !selectedVersion) return;
    const changed =
      draftTitle !== selectedVersion.title ||
      JSON.stringify(draftSections) !== JSON.stringify(selectedVersion.sections);
    if (!changed) return;

    const timer = window.setTimeout(async () => {
      try {
        setSaving(true);
        await backend.saveBriefDraft(
          projectId,
          selectedVersion.id,
          {
            title: draftTitle,
            sections: draftSections,
            checklist: selectedVersion.checklist,
          },
          selectedVersion.concurrency_version
        );
        setLastSavedAt(new Date().toLocaleTimeString());
        await onRefresh();
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Autosave failed');
      } finally {
        setSaving(false);
      }
    }, 900);

    return () => window.clearTimeout(timer);
  }, [
    draftTitle,
    draftSections,
    isEditable,
    selectedVersion,
    backend,
    projectId,
    onRefresh,
    onNotify,
  ]);

  const handlePublish = async () => {
    if (!selectedVersion) return;
    try {
      setSaving(true);
      await backend.publishBriefVersion(selectedVersion.id);
      onNotify(`Published brief v${selectedVersion.version_number}.`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to publish brief.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreAsNewDraft = async () => {
    if (!selectedVersion) return;
    try {
      const created = await backend.createDraftFromBriefVersion(projectId, selectedVersion.id);
      setSelectedId(created.id);
      onNotify(
        `Created draft v${created.version_number} from v${selectedVersion.version_number}.`
      );
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to restore version.');
    }
  };

  const handleApproval = async (decision: 'approved' | 'changes_requested') => {
    if (!selectedVersion) return;
    try {
      await backend.submitBriefApproval(
        selectedVersion.id,
        decision,
        approvalComment,
        selectedVersion.content_hash
      );
      setApprovalComment('');
      onNotify(
        decision === 'approved'
          ? `Approved brief v${selectedVersion.version_number}.`
          : `Requested changes on brief v${selectedVersion.version_number}.`
      );
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to submit approval.');
    }
  };

  const handleAddComment = async () => {
    if (!selectedVersion || !commentText.trim()) return;
    try {
      await backend.addComment(projectId, 'brief_version', selectedVersion.id, commentText);
      setCommentText('');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to post comment.');
    }
  };

  if (!selectedVersion) {
    return (
      <Surface padding="lg">
        <h2 className="panel-title">Structured Brief</h2>
        <p className="muted-copy" style={{ marginTop: 'var(--space-2)' }}>
          {role === 'freelancer'
            ? 'Run an analysis on the client request to generate the structured brief.'
            : 'No published brief version is available yet. Your freelancer will publish one shortly.'}
        </p>
      </Surface>
    );
  }

  const versionApprovals = briefApprovals.filter(
    (a) => a.brief_version_id === selectedVersion.id
  );
  const versionComments = comments.filter(
    (c) => c.target_type === 'brief_version' && c.target_id === selectedVersion.id
  );
  const compareVersion = briefVersions.find((b) => b.id === compareId) ?? null;

  return (
    <div className="stack-md">
      <Surface padding="md">
        <div className="saas-toolbar-row">
          <div className="header-actions">
            <label htmlFor="brief-version-select" className="field-label" style={{ margin: 0 }}>
              Version
            </label>
            <select
              id="brief-version-select"
              value={selectedVersion.id}
              onChange={(e) => setSelectedId(e.target.value)}
              className="scenario-select"
            >
              {briefVersions.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.version_number} ({v.status})
                </option>
              ))}
            </select>
            <Badge
              variant={
                selectedVersion.status === 'approved'
                  ? 'confirmed'
                  : selectedVersion.status === 'published'
                    ? 'neutral'
                    : 'unclear'
              }
            >
              {selectedVersion.status.toUpperCase()}
            </Badge>
            <code className="offset-tag">{selectedVersion.content_hash.slice(0, 12)}</code>
            {saving && <span className="muted-copy">Saving...</span>}
            {!saving && lastSavedAt && isEditable && (
              <span className="muted-copy">Autosaved at {lastSavedAt}</span>
            )}
          </div>

          <div className="header-actions">
            {briefVersions.length > 1 && (
              <Button variant="secondary" size="sm" onClick={() => setShowDiff((s) => !s)}>
                {showDiff ? 'Hide comparison' : 'Compare versions'}
              </Button>
            )}
            {role === 'freelancer' && selectedVersion.status !== 'draft' && (
              <Button variant="secondary" size="sm" onClick={handleRestoreAsNewDraft}>
                Restore as new draft
              </Button>
            )}
            {isEditable && (
              <Button variant="primary" size="sm" onClick={handlePublish} disabled={saving}>
                Publish v{selectedVersion.version_number}
              </Button>
            )}
          </div>
        </div>

        {showDiff && briefVersions.length > 1 && (
          <div className="saas-diff-box">
            <div className="form-inline-row" style={{ marginBottom: 'var(--space-3)' }}>
              <label htmlFor="brief-compare-select" className="field-label" style={{ margin: 0 }}>
                Compare against
              </label>
              <select
                id="brief-compare-select"
                value={
                  compareId ||
                  briefVersions.find((b) => b.id !== selectedVersion.id)?.id ||
                  ''
                }
                onChange={(e) => setCompareId(e.target.value)}
                className="scenario-select"
              >
                {briefVersions
                  .filter((b) => b.id !== selectedVersion.id)
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      v{b.version_number} ({b.status})
                    </option>
                  ))}
              </select>
            </div>
            {(() => {
              const target =
                compareVersion ?? briefVersions.find((b) => b.id !== selectedVersion.id);
              if (!target) return null;
              return (
                <div className="stack-sm">
                  {selectedVersion.sections.map((sec) => {
                    const prev = target.sections.find((s) => s.id === sec.id);
                    if (prev?.content === sec.content) return null;
                    return (
                      <div key={sec.id} className="item-card">
                        <strong>{sec.title}</strong>
                        <div className="saas-diff-cols">
                          <div>
                            <div className="field-label">v{target.version_number}</div>
                            <pre className="question-preview-pre">{prev?.content || '—'}</pre>
                          </div>
                          <div>
                            <div className="field-label">v{selectedVersion.version_number}</div>
                            <pre className="question-preview-pre">{sec.content || '—'}</pre>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}
      </Surface>

      <Surface padding="lg">
        <div className="stack-md">
          {draftSections.map((section, idx) => (
            <div key={section.id} className="brief-section-card">
              <div className="brief-section-top">
                <label htmlFor={`sec-${section.id}`} className="brief-section-title">
                  {idx + 1}. {section.title}
                </label>
              </div>
              {isEditable ? (
                <textarea
                  id={`sec-${section.id}`}
                  rows={3}
                  value={section.content}
                  onChange={(e) => {
                    const next = [...draftSections];
                    next[idx] = { ...section, content: e.target.value };
                    setDraftSections(next);
                  }}
                  className="brief-textarea"
                />
              ) : (
                <div className="client-brief-block">
                  <p>{section.content || 'To be confirmed'}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </Surface>

      <Surface padding="md">
        <div className="panel-header">
          <h3 className="panel-title">
            Approval status &amp; history (v{selectedVersion.version_number})
          </h3>
        </div>
        {versionApprovals.length === 0 ? (
          <p className="muted-copy">
            No approval or change-request recorded for v{selectedVersion.version_number} yet.
          </p>
        ) : (
          <ul className="item-list" style={{ marginBottom: 'var(--space-3)' }}>
            {versionApprovals.map((app) => (
              <li key={app.id} className="item-card">
                <div className="item-card-top">
                  <strong>
                    {app.decision === 'approved' ? 'Approved' : 'Changes requested'}
                  </strong>
                  <span className="feedback-time">
                    {new Date(app.created_at).toLocaleString()}
                  </span>
                </div>
                <code className="offset-tag">{app.version_content_hash.slice(0, 10)}</code>
                {app.comment && <p className="feedback-body-text">{app.comment}</p>}
              </li>
            ))}
          </ul>
        )}

        {role === 'client' && selectedVersion.status === 'published' && (
          <div className="form-stack" style={{ marginTop: 'var(--space-3)' }}>
            <textarea
              rows={2}
              value={approvalComment}
              onChange={(e) => setApprovalComment(e.target.value)}
              placeholder="Optional approval note or requested changes..."
              className="field-textarea"
            />
            <div className="form-actions">
              <Button variant="primary" size="sm" onClick={() => handleApproval('approved')}>
                Approve v{selectedVersion.version_number}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleApproval('changes_requested')}
              >
                Request changes
              </Button>
            </div>
          </div>
        )}
      </Surface>

      <Surface padding="md">
        <div className="panel-header">
          <h3 className="panel-title">Comments on v{selectedVersion.version_number}</h3>
        </div>
        <div className="stack-sm" style={{ marginBottom: 'var(--space-3)' }}>
          {versionComments.length === 0 ? (
            <p className="muted-copy">No comments yet.</p>
          ) : (
            versionComments.map((c) => (
              <div key={c.id} className="item-card">
                <div className="feedback-time">
                  {new Date(c.created_at).toLocaleString()}
                </div>
                <div style={{ marginTop: 4 }}>{c.body}</div>
              </div>
            ))
          )}
        </div>
        <div className="saas-inline-form">
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Add a comment on this brief version..."
            className="field-input"
          />
          <Button variant="secondary" size="sm" onClick={handleAddComment}>
            Comment
          </Button>
        </div>
      </Surface>
    </div>
  );
}
