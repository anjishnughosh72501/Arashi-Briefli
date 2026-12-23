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

  // Debounced autosave for draft edits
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
  }, [draftTitle, draftSections, isEditable, selectedVersion, backend, projectId, onRefresh, onNotify]);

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
      onNotify(`Created draft v${created.version_number} from v${selectedVersion.version_number}.`);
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
        <h2 style={{ marginTop: 0 }}>Structured Brief</h2>
        <p style={{ color: 'var(--text-muted)' }}>
          {role === 'freelancer'
            ? 'Run an analysis on the client request to generate the 10-section structured brief.'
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
    <div style={{ display: 'grid', gap: 16 }}>
      <Surface padding="md">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Version:</span>
              <select
                value={selectedVersion.id}
                onChange={(e) => setSelectedId(e.target.value)}
                className="input-field"
              >
                {briefVersions.map((v) => (
                  <option key={v.id} value={v.id}>
                    v{v.version_number} ({v.status})
                  </option>
                ))}
              </select>
            </label>
            <Badge variant={selectedVersion.status === 'approved' ? 'confirmed' : selectedVersion.status === 'published' ? 'neutral' : 'unclear'}>
              {selectedVersion.status.toUpperCase()}
            </Badge>
            <code style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              hash: {selectedVersion.content_hash.slice(0, 12)}
            </code>
            {saving && <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Saving...</span>}
            {!saving && lastSavedAt && isEditable && (
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Autosaved at {lastSavedAt}</span>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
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
          <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Compare against:</span>
              <select
                value={compareId || briefVersions.find((b) => b.id !== selectedVersion.id)?.id || ''}
                onChange={(e) => setCompareId(e.target.value)}
                className="input-field"
              >
                {briefVersions
                  .filter((b) => b.id !== selectedVersion.id)
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      v{b.version_number} ({b.status})
                    </option>
                  ))}
              </select>
            </label>
            {(() => {
              const target =
                compareVersion ?? briefVersions.find((b) => b.id !== selectedVersion.id);
              if (!target) return null;
              return (
                <div style={{ display: 'grid', gap: 8 }}>
                  {selectedVersion.sections.map((sec) => {
                    const prev = target.sections.find((s) => s.id === sec.id);
                    const changed = prev?.content !== sec.content;
                    if (!changed) return null;
                    return (
                      <div key={sec.id} style={{ padding: 10, borderRadius: 6, background: 'var(--surface-2)', fontSize: '0.88rem' }}>
                        <strong>{sec.title}</strong>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 6 }}>
                          <div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>v{target.version_number}</div>
                            <pre style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{prev?.content || '—'}</pre>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>v{selectedVersion.version_number}</div>
                            <pre style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{sec.content || '—'}</pre>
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

      {/* 10-section structured brief */}
      <Surface padding="lg">
        <div style={{ display: 'grid', gap: 16 }}>
          {draftSections.map((section, idx) => (
            <div key={section.id} style={{ display: 'grid', gap: 6 }}>
              <label htmlFor={`sec-${section.id}`} style={{ fontWeight: 700, fontSize: '0.98rem' }}>
                {idx + 1}. {section.title}
              </label>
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
                  className="input-field"
                  style={{ fontFamily: 'inherit', resize: 'vertical' }}
                />
              ) : (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: 'var(--surface-2)',
                    whiteSpace: 'pre-wrap',
                    fontSize: '0.94rem',
                  }}
                >
                  {section.content || 'To be confirmed'}
                </div>
              )}
            </div>
          ))}
        </div>
      </Surface>

      {/* Client Approval & History */}
      <Surface padding="md">
        <h3 style={{ marginTop: 0 }}>Approval Status & History (v{selectedVersion.version_number})</h3>
        {versionApprovals.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            No approval or change-request recorded for v{selectedVersion.version_number} yet.
          </p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 12px', display: 'grid', gap: 8 }}>
            {versionApprovals.map((app) => (
              <li key={app.id} style={{ padding: 10, borderRadius: 6, background: 'var(--surface-2)', fontSize: '0.9rem' }}>
                <strong>{app.decision === 'approved' ? 'Approved' : 'Changes requested'}</strong> ·{' '}
                <code>{app.version_content_hash.slice(0, 10)}</code> ·{' '}
                <span style={{ color: 'var(--text-muted)' }}>
                  {new Date(app.created_at).toLocaleString()}
                </span>
                {app.comment && <p style={{ margin: '4px 0 0' }}>{app.comment}</p>}
              </li>
            ))}
          </ul>
        )}

        {role === 'client' && selectedVersion.status === 'published' && (
          <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
            <textarea
              rows={2}
              value={approvalComment}
              onChange={(e) => setApprovalComment(e.target.value)}
              placeholder="Optional approval note or requested changes..."
              className="input-field"
            />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Button variant="primary" size="sm" onClick={() => handleApproval('approved')}>
                Approve v{selectedVersion.version_number}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => handleApproval('changes_requested')}>
                Request changes
              </Button>
            </div>
          </div>
        )}
      </Surface>

      {/* Comments */}
      <Surface padding="md">
        <h3 style={{ marginTop: 0 }}>Comments on v{selectedVersion.version_number}</h3>
        <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
          {versionComments.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>No comments yet.</p>
          ) : (
            versionComments.map((c) => (
              <div key={c.id} style={{ padding: 10, borderRadius: 6, background: 'var(--surface-2)', fontSize: '0.9rem' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {new Date(c.created_at).toLocaleString()}
                </div>
                <div>{c.body}</div>
              </div>
            ))
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Add a comment on this brief version..."
            className="input-field"
            style={{ flex: 1 }}
          />
          <Button variant="secondary" size="sm" onClick={handleAddComment}>
            Comment
          </Button>
        </div>
      </Surface>
    </div>
  );
}
