import { useState } from 'react';
import type { WorkspaceBackend } from '../../services/workspaceBackend';
import type {
  AttachmentRow,
  ClarificationQuestionRow,
  ClarificationResponseRow,
  UserRole,
} from '../../types/database';
import { Badge, Button, Surface } from '../ui';

interface ClarificationPanelProps {
  backend: WorkspaceBackend;
  projectId: string;
  role: UserRole;
  questions: ClarificationQuestionRow[];
  responses: ClarificationResponseRow[];
  attachments: AttachmentRow[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function ClarificationPanel({
  backend,
  projectId,
  role,
  questions,
  responses,
  attachments,
  onRefresh,
  onNotify,
}: ClarificationPanelProps) {
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newPriority, setNewPriority] = useState<1 | 2 | 3>(1);
  const [publishNow, setPublishNow] = useState(true);

  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [draftExplanations, setDraftExplanations] = useState<Record<string, string>>({});
  const [isUnknownMap, setIsUnknownMap] = useState<Record<string, boolean>>({});
  const [needsClarifMap, setNeedsClarifMap] = useState<Record<string, boolean>>({});
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const handleCreateQuestion = async () => {
    if (!newQuestionText.trim()) return;
    try {
      await backend.createQuestion(projectId, {
        questionText: newQuestionText,
        priority: newPriority,
        publishNow,
      });
      setNewQuestionText('');
      onNotify('Clarification question added.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to create question.');
    }
  };

  const handlePublishAllDrafts = async () => {
    const draftIds = questions.filter((q) => q.status === 'draft').map((q) => q.id);
    if (draftIds.length === 0) return;
    try {
      await backend.publishQuestions(projectId, draftIds);
      onNotify(`Published ${draftIds.length} question(s) to client.`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to publish questions.');
    }
  };

  const handleSubmitAnswer = async (questionId: string) => {
    const text = draftAnswers[questionId] ?? '';
    const isUnknown = Boolean(isUnknownMap[questionId]);
    const needsClarif = Boolean(needsClarifMap[questionId]);
    if (!text.trim() && !isUnknown && !needsClarif) {
      onNotify('Please enter a response or mark unknown / request clarification.');
      return;
    }
    try {
      await backend.submitClarificationResponse(projectId, questionId, {
        responseText: text || (isUnknown ? 'Unknown at this time' : 'Needs further clarification'),
        explanation: draftExplanations[questionId] ?? '',
        isUnknown,
        needsClarification: needsClarif,
      });
      setDraftAnswers((p) => ({ ...p, [questionId]: '' }));
      setDraftExplanations((p) => ({ ...p, [questionId]: '' }));
      onNotify('Response submitted for freelancer review.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to submit response.');
    }
  };

  const handleUploadReference = async (questionId: string, file: File | null) => {
    if (!file) return;
    try {
      await backend.uploadAttachment(projectId, 'clarification_response', questionId, file);
      onNotify(`Uploaded reference "${file.name}".`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleReview = async (responseId: string, decision: 'accepted' | 'rejected') => {
    try {
      await backend.reviewClarificationResponse(
        responseId,
        decision,
        reviewNotes[responseId] ?? ''
      );
      onNotify(`Response ${decision}.`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Review failed.');
    }
  };

  const draftCount = questions.filter((q) => q.status === 'draft').length;

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {role === 'freelancer' && (
        <Surface padding="md">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h3 style={{ margin: 0 }}>Clarification Questions ({questions.length})</h3>
            {draftCount > 0 && (
              <Button variant="primary" size="sm" onClick={handlePublishAllDrafts}>
                Publish {draftCount} draft question{draftCount === 1 ? '' : 's'} to client
              </Button>
            )}
          </div>
          <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="text"
                value={newQuestionText}
                onChange={(e) => setNewQuestionText(e.target.value)}
                placeholder="Add a custom clarification question..."
                className="input-field"
                style={{ flex: 1, minWidth: 220 }}
              />
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(Number(e.target.value) as 1 | 2 | 3)}
                className="input-field"
              >
                <option value={1}>P1 (Critical)</option>
                <option value={2}>P2 (Important)</option>
                <option value={3}>P3 (Optional)</option>
              </select>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.88rem' }}>
                <input
                  type="checkbox"
                  checked={publishNow}
                  onChange={(e) => setPublishNow(e.target.checked)}
                />
                Publish now
              </label>
              <Button variant="secondary" size="sm" onClick={handleCreateQuestion}>
                Add question
              </Button>
            </div>
          </div>
        </Surface>
      )}

      {questions.length === 0 ? (
        <Surface padding="lg">
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            {role === 'freelancer'
              ? 'No clarification questions yet. Run analysis or add a question above.'
              : 'No clarification questions have been published to you yet.'}
          </p>
        </Surface>
      ) : (
        questions.map((q) => {
          const qResponses = responses.filter((r) => r.question_id === q.id);
          const qAttachments = attachments.filter(
            (a) => a.target_type === 'clarification_response' && a.target_id === q.id
          );

          return (
            <Surface key={q.id} padding="md">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                    <Badge variant={q.priority === 1 ? 'unclear' : 'neutral'}>P{q.priority}</Badge>
                    <Badge
                      variant={
                        q.status === 'resolved'
                          ? 'confirmed'
                          : q.status === 'reopened'
                            ? 'unclear'
                            : 'neutral'
                      }
                    >
                      {q.status.toUpperCase()}
                    </Badge>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '1rem' }}>{q.question_text}</div>
                </div>
                {role === 'freelancer' && q.status === 'draft' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => backend.publishQuestions(projectId, [q.id]).then(onRefresh)}
                  >
                    Publish
                  </Button>
                )}
              </div>

              {qResponses.length > 0 && (
                <div style={{ marginTop: 12, display: 'grid', gap: 8 }}>
                  {qResponses.map((resp) => (
                    <div
                      key={resp.id}
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border)',
                        fontSize: '0.9rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                        <strong>Client Response</strong>
                        <Badge
                          variant={
                            resp.review_status === 'accepted'
                              ? 'confirmed'
                              : resp.review_status === 'rejected'
                                ? 'unclear'
                                : 'neutral'
                          }
                        >
                          {resp.review_status.toUpperCase()}
                        </Badge>
                      </div>
                      <p style={{ margin: '6px 0 4px' }}>{resp.response_text}</p>
                      {resp.explanation && (
                        <p style={{ margin: '0 0 4px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                          Explanation: {resp.explanation}
                        </p>
                      )}
                      {resp.is_unknown && (
                        <span style={{ fontSize: '0.82rem', color: 'var(--status-unclear-ink)' }}>Marked as unknown · </span>
                      )}
                      {resp.needs_clarification && (
                        <span style={{ fontSize: '0.82rem', color: 'var(--status-unclear-ink)' }}>
                          Requested further clarification ·{' '}
                        </span>
                      )}
                      {resp.review_note && (
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                          Review note: {resp.review_note}
                        </div>
                      )}

                      {role === 'freelancer' && resp.review_status === 'pending' && (
                        <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                          <input
                            type="text"
                            value={reviewNotes[resp.id] ?? ''}
                            onChange={(e) =>
                              setReviewNotes((p) => ({ ...p, [resp.id]: e.target.value }))
                            }
                            placeholder="Review note (optional)"
                            className="input-field"
                            style={{ flex: 1, minWidth: 180 }}
                          />
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleReview(resp.id, 'accepted')}
                          >
                            Accept & resolve
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleReview(resp.id, 'rejected')}
                          >
                            Reject & reopen
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {qAttachments.length > 0 && (
                <div style={{ marginTop: 8, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Attachments: {qAttachments.map((a) => a.file_name).join(', ')}
                </div>
              )}

              {role === 'client' && q.status !== 'resolved' && q.status !== 'draft' && (
                <div style={{ marginTop: 12, display: 'grid', gap: 8 }}>
                  <textarea
                    rows={2}
                    value={draftAnswers[q.id] ?? ''}
                    onChange={(e) =>
                      setDraftAnswers((p) => ({ ...p, [q.id]: e.target.value }))
                    }
                    placeholder="Your answer..."
                    className="input-field"
                  />
                  <input
                    type="text"
                    value={draftExplanations[q.id] ?? ''}
                    onChange={(e) =>
                      setDraftExplanations((p) => ({ ...p, [q.id]: e.target.value }))
                    }
                    placeholder="Optional context or explanation..."
                    className="input-field"
                  />
                  <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', fontSize: '0.88rem' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(isUnknownMap[q.id])}
                        onChange={(e) =>
                          setIsUnknownMap((p) => ({ ...p, [q.id]: e.target.checked }))
                        }
                      />
                      I don&apos;t know yet
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(needsClarifMap[q.id])}
                        onChange={(e) =>
                          setNeedsClarifMap((p) => ({ ...p, [q.id]: e.target.checked }))
                        }
                      />
                      Need further clarification
                    </label>
                    <label style={{ fontSize: '0.85rem' }}>
                      Attach reference:{' '}
                      <input
                        type="file"
                        onChange={(e) =>
                          handleUploadReference(q.id, e.target.files?.[0] ?? null)
                        }
                      />
                    </label>
                  </div>
                  <div>
                    <Button variant="primary" size="sm" onClick={() => handleSubmitAnswer(q.id)}>
                      Submit response
                    </Button>
                  </div>
                </div>
              )}
            </Surface>
          );
        })
      )}
    </div>
  );
}
