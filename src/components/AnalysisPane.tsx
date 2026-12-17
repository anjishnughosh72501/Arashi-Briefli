import { useState, type KeyboardEvent } from 'react';
import type { GeneratedBrief } from '../engine/brief';
import { calculateReadiness } from '../engine/readiness';
import type { Analysis, Item, Question, Status } from '../engine/types';
import { BriefTab } from './BriefTab';
import { QuestionsTab } from './QuestionsTab';
import { ReadinessMeter } from './ReadinessMeter';
import { StatusBadge } from './StatusBadge';

type TabId = 'review' | 'brief' | 'questions';

const TAB_ORDER: TabId[] = ['review', 'brief', 'questions'];

interface AnalysisPaneProps {
  analysis: Analysis | null;
  brief: GeneratedBrief | null;
  questions: Question[];
  isLoading?: boolean;
  errorMessage?: string | null;
  aiNotice?: string | null;
  selectedItemId: string | null;
  onSelectItem: (itemId: string) => void;
  onChangeBrief: (updated: GeneratedBrief) => void;
  onChangeQuestions: (updated: Question[]) => void;
  onAnnounce: (message: string) => void;
  onPublishToClient?: () => void;
  publishedToClient?: boolean;
}

const STATUS_GROUPS: Array<{ status: Status; heading: string }> = [
  { status: 'confirmed', heading: 'Confirmed' },
  { status: 'unclear', heading: 'Unclear' },
  { status: 'missing', heading: 'Missing' },
];

export function AnalysisPane({
  analysis,
  brief,
  questions,
  isLoading = false,
  errorMessage = null,
  aiNotice = null,
  selectedItemId,
  onSelectItem,
  onChangeBrief,
  onChangeQuestions,
  onAnnounce,
  onPublishToClient,
  publishedToClient = false,
}: AnalysisPaneProps) {
  const [activeTab, setActiveTab] = useState<TabId>('review');

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, current: TabId) => {
    const idx = TAB_ORDER.indexOf(current);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = TAB_ORDER[(idx + 1) % TAB_ORDER.length]!;
      setActiveTab(next);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length]!;
      setActiveTab(prev);
    }
  };

  const renderReview = (data: Analysis) => {
    const confirmedCount = data.items.filter((i) => i.status === 'confirmed').length;
    const unclearCount = data.items.filter((i) => i.status === 'unclear').length;
    const missingCount = data.items.filter((i) => i.status === 'missing').length;

    return (
      <div>
        <div className="review-summary-strip" aria-label="Analysis status counts">
          <span className="status-badge status-confirmed">
            Confirmed: {confirmedCount}
          </span>
          <span className="status-badge status-unclear">Unclear: {unclearCount}</span>
          <span className="status-badge status-missing">Missing: {missingCount}</span>
        </div>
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
                      <li key={item.id}>
                        {hasQuote ? (
                          <button
                            type="button"
                            className={`item-card item-card--clickable item-card-btn${
                              isSelected ? ' item-card--selected' : ''
                            }`}
                            onClick={() => onSelectItem(item.id)}
                          >
                            <div className="item-card-top">
                              <span className="item-title">{item.title}</span>
                              <div className="header-actions">
                                {item.source === 'ai' && (
                                  <span className="status-badge ai-badge">
                                    AI-suggested
                                  </span>
                                )}
                                {item.priority ? (
                                  <span className="status-badge">P{item.priority}</span>
                                ) : null}
                              </div>
                            </div>
                            <div className="item-quote">“{item.evidence!.text}”</div>
                            {item.reason ? (
                              <p className="item-reason">{item.reason}</p>
                            ) : null}
                          </button>
                        ) : (
                          <div className="item-card">
                            <div className="item-card-top">
                              <span className="item-title">{item.title}</span>
                              <div className="header-actions">
                                {item.source === 'ai' && (
                                  <span className="status-badge ai-badge">
                                    AI-suggested
                                  </span>
                                )}
                                {item.priority ? (
                                  <span className="status-badge">P{item.priority}</span>
                                ) : null}
                              </div>
                            </div>
                            <div className="item-quote">To be confirmed</div>
                          </div>
                        )}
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

  return (
    <section className="panel" aria-labelledby="analysis-pane-heading">
      <div className="panel-header">
        <h2 id="analysis-pane-heading" className="panel-title">
          Analysis workspace
        </h2>
      </div>

      <div className="tab-list" role="tablist" aria-label="Analysis views">
        <button
          id="tab-review"
          type="button"
          role="tab"
          aria-selected={activeTab === 'review'}
          aria-controls="panel-review"
          className="tab-btn"
          onClick={() => setActiveTab('review')}
          onKeyDown={(e) => handleTabKeyDown(e, 'review')}
        >
          Review
        </button>
        <button
          id="tab-brief"
          type="button"
          role="tab"
          aria-selected={activeTab === 'brief'}
          aria-controls="panel-brief"
          className="tab-btn"
          onClick={() => setActiveTab('brief')}
          onKeyDown={(e) => handleTabKeyDown(e, 'brief')}
        >
          Brief
        </button>
        <button
          id="tab-questions"
          type="button"
          role="tab"
          aria-selected={activeTab === 'questions'}
          aria-controls="panel-questions"
          className="tab-btn"
          onClick={() => setActiveTab('questions')}
          onKeyDown={(e) => handleTabKeyDown(e, 'questions')}
        >
          Questions ({questions.length})
        </button>
      </div>

      <div aria-live="polite">
        {isLoading && !analysis ? (
          <div className="skeleton-stack" role="status" aria-label="Analysing request">
            <div className="skeleton-status-text">
              Reading request · Extracting requirements · Checking evidence · Preparing
              brief
            </div>
            <div className="skeleton-line skeleton-line--lg" />
            <div className="skeleton-line" />
            <div className="skeleton-line skeleton-line--sm" />
          </div>
        ) : errorMessage ? (
          <div className="alert-banner" role="alert">
            {errorMessage}
          </div>
        ) : !analysis || !brief ? (
          <div className="empty-state">
            Paste a project request on the left and click <strong>Analyse request</strong>{' '}
            (or click <strong>Try an example</strong>) to see Confirmed, Unclear, and
            Missing items.
          </div>
        ) : (
          <>
            {isLoading && (
              <div className="ai-notice-banner" role="status">
                Running optional AI assist (local rules result already shown below)...
              </div>
            )}
            {aiNotice && (
              <div className="ai-notice-banner" role="status">
                {aiNotice}
              </div>
            )}
            <ReadinessMeter readiness={calculateReadiness(analysis)} />
            {activeTab === 'review' && (
              <div id="panel-review" role="tabpanel" aria-labelledby="tab-review">
                {renderReview(analysis)}
              </div>
            )}
            {activeTab === 'brief' && (
              <div id="panel-brief" role="tabpanel" aria-labelledby="tab-brief">
                <BriefTab
                  brief={brief}
                  onChangeBrief={onChangeBrief}
                  onAnnounce={onAnnounce}
                />
              </div>
            )}
            {activeTab === 'questions' && (
              <div id="panel-questions" role="tabpanel" aria-labelledby="tab-questions">
                <QuestionsTab
                  questions={questions}
                  onChangeQuestions={onChangeQuestions}
                  onAnnounce={onAnnounce}
                  onPublishToClient={onPublishToClient}
                  publishedToClient={publishedToClient}
                />
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
