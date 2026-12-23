import { useEffect, useRef, useState } from 'react';
import type { Analysis, Item } from '../engine/types';
import { Dialog } from './ui/Dialog';

export const MAX_REQUEST_LENGTH = 8000;

interface OriginalPaneProps {
  draftText: string;
  onDraftChange: (value: string) => void;
  analysis: Analysis | null;
  isEditing: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onAnalyze: () => void;
  onEditRequest: () => void;
  onTryExample: () => void;
  onClear: () => void;
  selectedItemId: string | null;
  onClearSelection?: () => void;
  aiAssistEnabled: boolean;
  onToggleAiAssist: (enabled: boolean) => void;
}

interface HighlightSegment {
  start: number;
  end: number;
  item: Item;
}

function buildNonOverlappingSegments(items: Item[]): HighlightSegment[] {
  const candidates: HighlightSegment[] = [];
  for (const item of items) {
    if (
      (item.status === 'confirmed' || item.status === 'unclear') &&
      item.evidence &&
      item.evidence.doc === 'request'
    ) {
      candidates.push({
        start: item.evidence.start,
        end: item.evidence.end,
        item,
      });
    }
  }
  candidates.sort((a, b) => a.start - b.start || b.end - a.end);

  const nonOverlapping: HighlightSegment[] = [];
  let cursor = 0;
  for (const seg of candidates) {
    if (seg.start >= cursor) {
      nonOverlapping.push(seg);
      cursor = seg.end;
    }
  }
  return nonOverlapping;
}

export function OriginalPane({
  draftText,
  onDraftChange,
  analysis,
  isEditing,
  isCollapsed = false,
  onToggleCollapse,
  onAnalyze,
  onEditRequest,
  onTryExample,
  onClear,
  selectedItemId,
  onClearSelection,
  aiAssistEnabled,
  onToggleAiAssist,
}: OriginalPaneProps) {
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const activeMarkRef = useRef<HTMLElement | null>(null);
  const isTooLong = draftText.length > MAX_REQUEST_LENGTH;
  const isEmpty = draftText.trim().length === 0;
  const showReadOnly = analysis !== null && !isEditing;
  const selectedItem =
    selectedItemId && analysis
      ? analysis.items.find((item) => item.id === selectedItemId) ?? null
      : null;
  const selectedQuestion =
    selectedItem && analysis
      ? analysis.questions.find((q) => q.itemId === selectedItem.id) ?? null
      : null;

  useEffect(() => {
    if (selectedItemId && activeMarkRef.current) {
      activeMarkRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [selectedItemId]);

  const renderHighlightedText = (text: string, items: Item[]) => {
    const segments = buildNonOverlappingSegments(items);
    const nodes: React.ReactNode[] = [];
    let pos = 0;

    for (const seg of segments) {
      if (seg.start > pos) {
        nodes.push(<span key={`t-${pos}`}>{text.slice(pos, seg.start)}</span>);
      }
      const isSelected = seg.item.id === selectedItemId;
      nodes.push(
        <mark
          key={`m-${seg.item.id}`}
          ref={isSelected ? activeMarkRef : null}
          className={`evidence-mark evidence-mark--${seg.item.status}${
            isSelected ? ' evidence-mark--active' : ''
          }`}
        >
          {text.slice(seg.start, seg.end)}
        </mark>
      );
      pos = seg.end;
    }

    if (pos < text.length) {
      nodes.push(<span key={`t-${pos}`}>{text.slice(pos)}</span>);
    }

    return nodes;
  };

  return (
    <section className="panel" aria-labelledby="original-pane-heading">
      <div className="panel-header">
        <div className="header-actions">
          <h2 id="original-pane-heading" className="panel-title">
            Original request
          </h2>
          {onToggleCollapse && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-expanded={!isCollapsed}
              onClick={onToggleCollapse}
            >
              {isCollapsed ? 'Expand' : 'Collapse'}
            </button>
          )}
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onTryExample}>
            Try an example
          </button>
          {showReadOnly ? (
            <button type="button" className="btn btn-sm" onClick={onEditRequest}>
              Edit request
            </button>
          ) : null}
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setConfirmClearOpen(true)}
            disabled={isEmpty && analysis === null}
          >
            Clear
          </button>
        </div>
      </div>

      <Dialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        labelledBy="confirm-clear-title"
      >
        <h2 id="confirm-clear-title" className="dialog-heading">
          Clear current draft?
        </h2>
        <p className="dialog-copy">
          This clears the request text, analysis, brief, and questions from your local
          workspace.
        </p>
        <div className="header-actions" style={{ marginTop: 'var(--space-4)' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setConfirmClearOpen(false);
              onClear();
            }}
          >
            Confirm clear
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setConfirmClearOpen(false)}
          >
            Cancel
          </button>
        </div>
      </Dialog>

      {isCollapsed ? (
        <p className="collapsed-source-summary">
          {draftText.trim()
            ? `“${draftText.trim().slice(0, 140)}${draftText.trim().length > 140 ? '…' : ''}”`
            : 'No request text entered yet.'}
        </p>
      ) : showReadOnly ? (
        <div>
          <p className="field-label">
            Read-only original wording (click any Confirmed or Unclear item to highlight)
          </p>
          <div className="original-readonly" aria-label="Original request text">
            {renderHighlightedText(analysis.original, analysis.items)}
          </div>
          {selectedItem && (
            <div
              className="evidence-inspector"
              role="region"
              aria-label="Selected evidence details"
            >
              <div className="evidence-inspector-top">
                <div className="header-actions">
                  <span className={`status-badge status-${selectedItem.status}`}>
                    {selectedItem.status === 'confirmed'
                      ? 'Confirmed'
                      : selectedItem.status === 'unclear'
                        ? 'Unclear'
                        : selectedItem.status === 'excluded'
                          ? 'Excluded'
                          : 'Missing'}
                  </span>
                  {selectedItem.priority && (
                    <span className={`status-badge priority-badge--p${selectedItem.priority}`}>
                      P{selectedItem.priority}
                    </span>
                  )}
                  <span className="status-badge status-pill--neutral">
                    {selectedItem.category.replace('_', ' ')}
                  </span>
                </div>
                {onClearSelection && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={onClearSelection}
                  >
                    Clear highlight
                  </button>
                )}
              </div>
              <div className="item-title" style={{ marginTop: 'var(--space-2)' }}>
                {selectedItem.title}
              </div>
              {selectedItem.evidence && (
                <div className="item-quote" style={{ marginTop: 'var(--space-1)' }}>
                  Exact quote: &ldquo;{selectedItem.evidence.text}&rdquo;
                </div>
              )}
              <p className="item-reason" style={{ marginTop: 'var(--space-1)' }}>
                {selectedItem.reason ??
                  (selectedItem.status === 'confirmed'
                    ? 'Matched against explicit client wording.'
                    : selectedItem.status === 'excluded'
                      ? 'Explicitly excluded or mentioned as background.'
                      : 'Flagged as ambiguous or incomplete; confirm before quoting.')}
              </p>
              {selectedQuestion && (
                <p className="evidence-inspector-question">
                  <strong>Clarification question:</strong> {selectedQuestion.text}
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        <div>
          <label htmlFor="request-input" className="field-label">
            Paste one client request (chat or email)
          </label>
          <textarea
            id="request-input"
            className="request-textarea"
            value={draftText}
            onChange={(e) => onDraftChange(e.target.value)}
            placeholder="e.g. Build a modern website quickly."
          />
          <div className="char-counter">
            {draftText.length} / {MAX_REQUEST_LENGTH} characters
          </div>

          {isTooLong && (
            <div className="alert-banner" role="alert">
              Request is over {MAX_REQUEST_LENGTH} characters. Please shorten it before
              analysing.
            </div>
          )}

          <div className="ai-toggle-box">
            <label className="ai-toggle-label">
              <input
                type="checkbox"
                checked={aiAssistEnabled}
                onChange={(e) => onToggleAiAssist(e.target.checked)}
              />
              <span>Optional AI assist (off by default)</span>
            </label>
            {aiAssistEnabled && (
              <p className="ai-privacy-notice">
                <strong>AI consent notice:</strong> When enabled, your request text is sent to
                Google Gemini (or configured fallback) to suggest extra items. Do not include
                sensitive personal data. Suggestions are verified against exact client wording.
              </p>
            )}
          </div>

          <div style={{ marginTop: 'var(--space-4)' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onAnalyze}
              disabled={isEmpty || isTooLong}
            >
              Analyse request
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
