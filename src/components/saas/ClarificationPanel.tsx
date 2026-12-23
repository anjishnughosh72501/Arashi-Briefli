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
        responseText:
          text || (isUnknown ? 'Unknown at this time' : 'Needs further clarification'),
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
    <div className="stack-md">
      {role === 'freelancer' && (
        <Surface padding="md">
          <div className="panel-header">
            <h2 className="panel-title">Clarification questions ({questions.length})</h2>
            {draftCount > 0 && (
              <Button variant="primary" size="sm" onClick={handlePublishAllDrafts}>
                Publish {draftCount} draft question{draftCount === 1 ? '' : 's'} to client
              </Button>
            )}
          </div>
          <div className="saas-inline-form">
            <input
              type="text"
              value={newQuestionText}
              onChange={(e) => setNewQuestionText(e.target.value)}
              placeholder="Add a custom clarification question..."
              className="field-input"
            />
            <select
              value={newPriority}
              onChange={(e) => setNewPriority(Number(e.target.value) as 1 | 2 | 3)}
              className="scenario-select"
            >
              <option value={1}>P1 (Critical)</option>
              <option value={2}>P2 (Important)</option>
              <option value={3}>P3 (Optional)</option>
            </select>
            <label className="ai-toggle-label">
              <input
                type="checkbox"
                checked={publishNow}
                onChange={(e) => setPublishNow(e.target.checked)}
              />
              <span>Publish now</span>
            </label>
            <Button variant="secondary" size="sm" onClick={handleCreateQuestion}>
              Add question
            </Button>
          </div>
        </Surface>
      )}

      {questions.length === 0 ? (
        <Surface padding="lg">
          <p className="muted-copy">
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
              <div className="item-card-top">
                <div>
                  <div className="header-actions" style={{ marginBottom: 'var(--space-2)' }}>
                    <Badge variant={q.priority === 1 ? 'unclear' : 'neutral'}>
                      P{q.priority}
                    </Badge>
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
                  <div className="item-title">{q.question_text}</div>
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
                <div className="stack-sm" style={{ marginTop: 'var(--space-3)' }}>
                  {qResponses.map((resp) => (
                    <div key={resp.id} className="item-card">
                      <div className="item-card-top">
                        <strong>Client response</strong>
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
                      <p className="feedback-body-text">{resp.response_text}</p>
                      {resp.explanation && (
                        <p className="muted-copy">Explanation: {resp.explanation}</p>
                      )}
                      {resp.is_unknown && (
                        <span className="status-badge status-unclear">Marked as unknown</span>
                      )}
                      {resp.needs_clarification && (
                        <span className="status-badge status-unclear">
                          Requested further clarification
                        </span>
                      )}
                      {resp.review_note && (
                        <div className="muted-copy">Review note: {resp.review_note}</div>
                      )}

                      {role === 'freelancer' && resp.review_status === 'pending' && (
                        <div className="saas-inline-form" style={{ marginTop: 'var(--space-2)' }}>
                          <input
                            type="text"
                            value={reviewNotes[resp.id] ?? ''}
                            onChange={(e) =>
                              setReviewNotes((p) => ({ ...p, [resp.id]: e.target.value }))
                            }
                            placeholder="Review note (optional)"
                            className="field-input"
                          />
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleReview(resp.id, 'accepted')}
                          >
                            Accept &amp; resolve
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleReview(resp.id, 'rejected')}
                          >
                            Reject &amp; reopen
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {qAttachments.length > 0 && (
                <div className="muted-copy" style={{ marginTop: 'var(--space-2)' }}>
                  Attachments: {qAttachments.map((a) => a.file_name).join(', ')}
                </div>
              )}

              {role === 'client' && q.status !== 'resolved' && q.status !== 'draft' && (
                <div className="form-stack" style={{ marginTop: 'var(--space-3)' }}>
                  <textarea
                    rows={2}
                    value={draftAnswers[q.id] ?? ''}
                    onChange={(e) =>
                      setDraftAnswers((p) => ({ ...p, [q.id]: e.target.value }))
                    }
                    placeholder="Your answer..."
                    className="field-textarea"
                  />
                  <input
                    type="text"
                    value={draftExplanations[q.id] ?? ''}
                    onChange={(e) =>
                      setDraftExplanations((p) => ({ ...p, [q.id]: e.target.value }))
                    }
                    placeholder="Optional context or explanation..."
                    className="field-input"
                  />
                  <div className="form-inline-row">
                    <label className="ai-toggle-label">
                      <input
                        type="checkbox"
                        checked={Boolean(isUnknownMap[q.id])}
                        onChange={(e) =>
                          setIsUnknownMap((p) => ({ ...p, [q.id]: e.target.checked }))
                        }
                      />
                      <span>I don&apos;t know yet</span>
                    </label>
                    <label className="ai-toggle-label">
                      <input
                        type="checkbox"
                        checked={Boolean(needsClarifMap[q.id])}
                        onChange={(e) =>
                          setNeedsClarifMap((p) => ({ ...p, [q.id]: e.target.checked }))
                        }
                      />
                      <span>Need further clarification</span>
                    </label>
                    <label className="field-label" style={{ margin: 0 }}>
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
