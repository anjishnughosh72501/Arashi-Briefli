import { useState } from 'react';
import { formatClientQuestionsMessage } from '../demo/questionFormat';
import type { Question } from '../engine/types';
import { CopyButton } from './CopyButton';

const DEFAULT_VISIBLE_COUNT = 12;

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

  const visibleQuestions = showAll
    ? questions
    : questions.slice(0, DEFAULT_VISIBLE_COUNT);
  const hasMore = questions.length > DEFAULT_VISIBLE_COUNT;

  const handleEditQuestion = (id: string, text: string) => {
    onChangeQuestions(questions.map((q) => (q.id === id ? { ...q, text } : q)));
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
          Prioritised client questions ({questions.length} total)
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
            text={formatClientQuestionsMessage(questions)}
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
            {formatClientQuestionsMessage(questions)}
          </pre>
        </div>
      )}

      <ol className="question-list">
        {visibleQuestions.map((q, idx) => (
          <li key={q.id} className="question-card">
            <div className="question-card-top">
              <div className="question-meta">
                <span className="question-number">#{idx + 1}</span>
                <span className={`status-badge priority-badge--p${q.priority}`}>
                  P{q.priority}
                </span>
              </div>
              <CopyButton
                text={q.text}
                label="Copy"
                className="btn btn-sm"
                onCopied={onAnnounce}
              />
            </div>
            <label htmlFor={`q-input-${q.id}`} className="sr-only">
              Question {idx + 1}
            </label>
            <textarea
              id={`q-input-${q.id}`}
              className="question-textarea"
              rows={2}
              value={q.text}
              onChange={(e) => handleEditQuestion(q.id, e.target.value)}
            />
          </li>
        ))}
      </ol>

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
    </div>
  );
}
