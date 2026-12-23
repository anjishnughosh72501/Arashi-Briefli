import { useState } from 'react';
import { formatClientQuestionsMessage } from '../demo/questionFormat';
import type { Question } from '../engine/types';
import { CopyButton } from './CopyButton';

const DEFAULT_VISIBLE_COUNT = 5;

const PRIORITY_GROUPS: Array<{ priority: 1 | 2 | 3; heading: string }> = [
  { priority: 1, heading: 'P1 — Blocking decisions' },
  { priority: 2, heading: 'P2 — Important clarifications' },
  { priority: 3, heading: 'P3 — Additional details' },
];

interface QuestionsTabProps {
  questions: Question[];
  onChangeQuestions: (updated: Question[]) => void;
  onAnnounce: (message: string) => void;
  onPublishToClient?: () => void;
  publishedToClient?: boolean;
}

export function QuestionsTab({
  questions,
  onChangeQuestions,
  onAnnounce,
  onPublishToClient,
  publishedToClient = false,
}: QuestionsTabProps) {
  const [showAll, setShowAll] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [newQuestionText, setNewQuestionText] = useState('');

  const openQuestions = questions.filter((q) => !q.resolved);
  const resolvedCount = questions.length - openQuestions.length;
  const visibleQuestions = showAll
    ? questions
    : questions.slice(0, DEFAULT_VISIBLE_COUNT);
  const hasMore = questions.length > DEFAULT_VISIBLE_COUNT;

  const handleEditQuestion = (id: string, text: string) => {
    onChangeQuestions(questions.map((q) => (q.id === id ? { ...q, text } : q)));
  };

  const handleToggleResolved = (id: string) => {
    onChangeQuestions(
      questions.map((q) => (q.id === id ? { ...q, resolved: !q.resolved } : q))
    );
  };

  const handleAddQuestion = () => {
    const trimmed = newQuestionText.trim();
    if (!trimmed) return;
    onChangeQuestions([
      ...questions,
      {
        id: `q-user-${Date.now()}`,
        itemId: `user-item-${Date.now()}`,
        priority: 2,
        text: trimmed,
      },
    ]);
    setNewQuestionText('');
    onAnnounce('Question added.');
  };

  const handleDeleteQuestion = (id: string) => {
    onChangeQuestions(questions.filter((q) => q.id !== id));
    onAnnounce('Question deleted.');
  };

  if (questions.length === 0) {
    return (
      <div className="empty-state">
        All tracked items and decisions are confirmed—no open client questions!
      </div>
    );
  }

  return (
    <div className="questions-workspace">
      <div className="brief-banner">
        <p className="field-label" style={{ margin: 0 }}>
          Prioritised client questions ({openQuestions.length} open
          {resolvedCount > 0 ? ` · ${resolvedCount} resolved` : ''})
        </p>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowPreview((prev) => !prev)}
          >
            {showPreview ? 'Hide message preview' : 'Preview client message'}
          </button>
          {onPublishToClient && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onPublishToClient}
            >
              {publishedToClient
                ? 'Republish to Client Portal'
                : 'Publish to Client Portal'}
            </button>
          )}
          <CopyButton
            text={formatClientQuestionsMessage(openQuestions)}
            label="Copy all questions"
            className="btn btn-primary"
            onCopied={onAnnounce}
          />
        </div>
      </div>

      {showPreview && (
        <div className="question-preview-box" aria-label="Client message preview">
          <div className="field-label">Complete message preview</div>
          <pre className="question-preview-pre">
            {formatClientQuestionsMessage(openQuestions)}
          </pre>
        </div>
      )}

      {PRIORITY_GROUPS.map((group) => {
        const groupQuestions = visibleQuestions.filter(
          (q) => q.priority === group.priority
        );
        if (groupQuestions.length === 0) return null;

        return (
          <section
            key={group.priority}
            className="question-group-section"
            aria-label={group.heading}
          >
            <h3 className="question-group-heading">
              <span className={`status-badge priority-badge--p${group.priority}`}>
                P{group.priority}
              </span>
              <span>
                {group.heading} ({groupQuestions.length})
              </span>
            </h3>
            <ol className="question-list">
              {groupQuestions.map((q) => {
                const overallIdx = questions.findIndex((item) => item.id === q.id);
                return (
                  <li
                    key={q.id}
                    className={`question-card${
                      q.resolved ? ' question-card--resolved' : ''
                    }`}
                  >
                    <div className="question-card-top">
                      <div className="question-meta">
                        <span className="question-number">#{overallIdx + 1}</span>
                        <span className={`status-badge priority-badge--p${q.priority}`}>
                          P{q.priority}
                        </span>
                        {q.resolved && (
                          <span className="status-badge status-confirmed">Resolved</span>
                        )}
                      </div>
                      <div className="header-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleToggleResolved(q.id)}
                        >
                          {q.resolved ? 'Reopen' : 'Mark resolved'}
                        </button>
                        <CopyButton
                          text={q.text}
                          label="Copy"
                          className="btn btn-sm"
                          onCopied={onAnnounce}
                        />
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleDeleteQuestion(q.id)}
                          aria-label={`Delete question ${overallIdx + 1}`}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <label htmlFor={`q-input-${q.id}`} className="sr-only">
                      Question {overallIdx + 1}
                    </label>
                    <textarea
                      id={`q-input-${q.id}`}
                      className="question-textarea"
                      rows={2}
                      value={q.text}
                      onChange={(e) => handleEditQuestion(q.id, e.target.value)}
                    />
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}

      {hasMore && (
        <div style={{ marginTop: '1rem' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowAll((prev) => !prev)}
          >
            {showAll
              ? `Show top ${DEFAULT_VISIBLE_COUNT}`
              : `Show all (${questions.length})`}
          </button>
        </div>
      )}

      <div className="header-actions" style={{ marginTop: '1rem' }}>
        <input
          type="text"
          className="checklist-input"
          value={newQuestionText}
          onChange={(e) => setNewQuestionText(e.target.value)}
          placeholder="Add a clarification question for the client..."
          aria-label="New clarification question"
        />
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={!newQuestionText.trim()}
          onClick={handleAddQuestion}
        >
          Add question
        </button>
      </div>
    </div>
  );
}
