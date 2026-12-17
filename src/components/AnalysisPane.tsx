import { useState } from 'react';
import type { Analysis, Item, Status } from '../engine/types';
import { StatusBadge } from './StatusBadge';

type TabId = 'review' | 'brief' | 'questions';

interface AnalysisPaneProps {
  analysis: Analysis | null;
  selectedItemId: string | null;
  onSelectItem: (itemId: string) => void;
}

const STATUS_GROUPS: Array<{ status: Status; heading: string }> = [
  { status: 'confirmed', heading: 'Confirmed' },
  { status: 'unclear', heading: 'Unclear' },
  { status: 'missing', heading: 'Missing' },
];

export function AnalysisPane({
  analysis,
  selectedItemId,
  onSelectItem,
}: AnalysisPaneProps) {
  const [activeTab, setActiveTab] = useState<TabId>('review');

  const renderReview = (data: Analysis) => {
    return (
      <div>
        {STATUS_GROUPS.map(({ status, heading }) => {
          const items: Item[] = data.items.filter((item) => item.status === status);
          return (
            <div key={status} className="item-group">
              <h3 className="item-group-title">
                <StatusBadge status={status} />
                <span>
                  {heading} ({items.length})
                </span>
              </h3>
              {items.length === 0 ? (
                <p className="empty-state">No {heading.toLowerCase()} items.</p>
              ) : (
                <ul className="item-list">
                  {items.map((item) => {
                    const hasQuote = item.evidence !== null;
                    const isSelected = item.id === selectedItemId;
                    return (
                      <li
                        key={item.id}
                        className={`item-card${hasQuote ? ' item-card--clickable' : ''}${
                          isSelected ? ' item-card--selected' : ''
                        }`}
                        onClick={hasQuote ? () => onSelectItem(item.id) : undefined}
                      >
                        <div className="item-card-top">
                          <span className="item-title">{item.title}</span>
                          {item.priority ? (
                            <span className="status-badge">P{item.priority}</span>
                          ) : null}
                        </div>
                        {item.evidence ? (
                          <div className="item-quote">“{item.evidence.text}”</div>
                        ) : (
                          <div className="item-quote">To be confirmed</div>
                        )}
                        {item.reason ? (
                          <p className="item-reason">{item.reason}</p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderBriefPlaceholder = (data: Analysis) => {
    const confirmed = data.items.filter((i) => i.status === 'confirmed');
    return (
      <div className="empty-state">
        <p>
          <strong>Draft built from confirmed details only.</strong>
        </p>
        <p>
          Confirmed items: {confirmed.length}. Full brief and checklist generation with
          inline editing will be completed in Phase 2 &amp; Phase 3.
        </p>
      </div>
    );
  };

  const renderQuestionsPlaceholder = (data: Analysis) => {
    return (
      <div>
        <p className="field-label">
          Prioritised client questions ({data.questions.length})
        </p>
        <ul className="item-list">
          {data.questions.map((q) => (
            <li key={q.id} className="item-card">
              <div className="item-card-top">
                <span className="status-badge">P{q.priority}</span>
              </div>
              <p style={{ margin: 0 }}>{q.text}</p>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <section className="panel" aria-labelledby="analysis-pane-heading">
      <div className="panel-header">
        <h2 id="analysis-pane-heading" className="panel-title">
          Analysis workspace
        </h2>
      </div>

      <div className="tab-list" role="tablist" aria-label="Analysis views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'review'}
          className="tab-btn"
          onClick={() => setActiveTab('review')}
        >
          Review
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'brief'}
          className="tab-btn"
          onClick={() => setActiveTab('brief')}
        >
          Brief
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'questions'}
          className="tab-btn"
          onClick={() => setActiveTab('questions')}
        >
          Questions
        </button>
      </div>

      <div aria-live="polite">
        {!analysis ? (
          <div className="empty-state">
            Paste a project request on the left and click <strong>Analyse request</strong>{' '}
            (or click <strong>Try an example</strong>) to see Confirmed, Unclear, and
            Missing items.
          </div>
        ) : (
          <>
            {activeTab === 'review' && renderReview(analysis)}
            {activeTab === 'brief' && renderBriefPlaceholder(analysis)}
            {activeTab === 'questions' && renderQuestionsPlaceholder(analysis)}
          </>
        )}
      </div>
    </section>
  );
}
