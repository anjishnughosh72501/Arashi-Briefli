import { useState } from 'react';
import type { GeneratedBrief } from '../engine/brief';
import { calculateReadiness } from '../engine/readiness';
import type { Analysis, Item, Question, Status } from '../engine/types';
import { BriefTab } from './BriefTab';
import { QuestionsTab } from './QuestionsTab';
import { ReadinessMeter } from './ReadinessMeter';
import { StatusBadge } from './StatusBadge';
import { Tabs, type TabItem } from './ui/Tabs';

type TabId = 'review' | 'brief' | 'questions';
type ReviewFilter = 'all' | 'p1' | 'confirmed' | 'unclear' | 'missing' | 'excluded';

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
  { status: 'excluded', heading: 'Excluded' },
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
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const tabItems: Array<TabItem<TabId>> = [
    { id: 'review', label: 'Review', controls: 'panel-review' },
    { id: 'brief', label: 'Brief', controls: 'panel-brief' },
    {
      id: 'questions',
      label: `Questions (${questions.length})`,
      controls: 'panel-questions',
    },
  ];

  const renderItemCard = (item: Item) => {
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
                  <span className="status-badge ai-badge">AI-suggested</span>
                )}
                {item.priority ? (
                  <span className="status-badge">P{item.priority}</span>
                ) : null}
              </div>
            </div>
            <div className="item-quote">“{item.evidence!.text}”</div>
            {item.reason ? <p className="item-reason">{item.reason}</p> : null}
          </button>
        ) : (
          <div className="item-card">
            <div className="item-card-top">
              <span className="item-title">{item.title}</span>
              <div className="header-actions">
                {item.source === 'ai' && (
                  <span className="status-badge ai-badge">AI-suggested</span>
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
  };

  const renderReview = (data: Analysis) => {
    const confirmedCount = data.items.filter((i) => i.status === 'confirmed').length;
    const unclearCount = data.items.filter((i) => i.status === 'unclear').length;
    const missingCount = data.items.filter((i) => i.status === 'missing').length;
    const p1Count = data.items.filter((i) => (i.priority ?? 2) === 1).length;
    const q = searchQuery.trim().toLowerCase();

    const visibleGroups = STATUS_GROUPS.filter(({ status }) => {
      if (
        reviewFilter === 'confirmed' ||
        reviewFilter === 'unclear' ||
        reviewFilter === 'missing' ||
        reviewFilter === 'excluded'
      ) {
        return status === reviewFilter;
      }
      return true;
    });

    const filterItems = (list: Item[]) =>
      list.filter((item) => {
        if (reviewFilter === 'p1' && (item.priority ?? 2) !== 1) return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          (item.evidence?.text.toLowerCase().includes(q) ?? false) ||
          (item.reason?.toLowerCase().includes(q) ?? false)
        );
      });

    return (
      <div>
        <div className="review-summary-strip" aria-label="Analysis status counts">
          <span className="status-badge status-confirmed">
            Confirmed: {confirmedCount}
          </span>
          <span className="status-badge status-unclear">Unclear: {unclearCount}</span>
          <span className="status-badge status-missing">Missing: {missingCount}</span>
        </div>

        <div className="review-filter-bar" role="region" aria-label="Filter analysis items">
          <div className="filter-pills-row" role="group" aria-label="Filter by status or priority">
            {(
              [
                { id: 'all', label: `All (${data.items.length})` },
                { id: 'p1', label: `P1 blockers (${p1Count})` },
                { id: 'confirmed', label: `Confirmed (${confirmedCount})` },
                { id: 'unclear', label: `Unclear (${unclearCount})` },
                { id: 'missing', label: `Missing (${missingCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`filter-pill${reviewFilter === opt.id ? ' filter-pill--active' : ''}`}
                aria-pressed={reviewFilter === opt.id}
                onClick={() => setReviewFilter(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <label htmlFor="review-search-input" className="sr-only">
            Search extracted items
          </label>
          <input
            id="review-search-input"
            type="search"
            className="field-input review-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter items or quotes..."
          />
        </div>

        {visibleGroups.map(({ status, heading }) => {
          const items: Item[] = filterItems(
            data.items.filter((item) => item.status === status)
          );
          const p1Missing =
            status === 'missing'
              ? items.filter((i) => (i.priority ?? 2) === 1)
              : items;
          const secondaryMissing =
            status === 'missing' ? items.filter((i) => (i.priority ?? 2) > 1) : [];

          return (
            <div key={status} className="item-group">
              <h3 className="item-group-title">
                <StatusBadge status={status} />
                <span>
                  {heading} ({items.length})
                </span>
              </h3>
              {items.length === 0 ? (
                <p className="empty-state">
                  No {heading.toLowerCase()} items match the current filter.
                </p>
              ) : status === 'missing' ? (
                <>
                  {p1Missing.length > 0 && (
                    <ul className="item-list">{p1Missing.map(renderItemCard)}</ul>
                  )}
                  {secondaryMissing.length > 0 && (
                    <details className="missing-collapse" open={Boolean(q)}>
                      <summary className="missing-collapse__summary">
                        Show P2 / P3 missing items ({secondaryMissing.length})
                      </summary>
                      <ul className="item-list" style={{ marginTop: 'var(--space-3)' }}>
                        {secondaryMissing.map(renderItemCard)}
                      </ul>
                    </details>
                  )}
                </>
              ) : (
                <ul className="item-list">{items.map(renderItemCard)}</ul>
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

      <Tabs
        items={tabItems}
        activeId={activeTab}
        onChange={setActiveTab}
        ariaLabel="Analysis views"
      />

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
