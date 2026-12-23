import { useState } from 'react';
import type { GeneratedBrief } from '../engine/brief';
import { calculateReadiness } from '../engine/readiness';
import type { Analysis, Item, Question, Status } from '../engine/types';
import { BriefTab } from './BriefTab';
import { QuestionsTab } from './QuestionsTab';
import { ReadinessMeter } from './ReadinessMeter';
import { StatusBadge } from './StatusBadge';
import { TabTransition } from './ui/MotionPrimitives';
import { Tabs, type TabItem } from './ui/Tabs';

export type AnalysisTabId = 'review' | 'brief' | 'questions';
type ReviewFilter = 'all' | 'p1' | 'confirmed' | 'unclear' | 'missing' | 'excluded';

interface AnalysisPaneProps {
  analysis: Analysis | null;
  brief: GeneratedBrief | null;
  questions: Question[];
  activeTab?: AnalysisTabId;
  onTabChange?: (tab: AnalysisTabId) => void;
  isLoading?: boolean;
  errorMessage?: string | null;
  aiNotice?: string | null;
  selectedItemId: string | null;
  onSelectItem: (itemId: string) => void;
  onChangeItems?: (items: Item[]) => void;
  onChangeBrief: (updated: GeneratedBrief) => void;
  onChangeQuestions: (updated: Question[]) => void;
  onAnnounce: (message: string) => void;
  onPublishToClient?: () => void;
  publishedToClient?: boolean;
  isAnalysisStale?: boolean;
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
  activeTab: controlledTab,
  onTabChange,
  isLoading = false,
  errorMessage = null,
  aiNotice = null,
  selectedItemId,
  onSelectItem,
  onChangeItems,
  onChangeBrief,
  onChangeQuestions,
  onAnnounce,
  onPublishToClient,
  publishedToClient = false,
  isAnalysisStale = false,
}: AnalysisPaneProps) {
  const [internalTab, setInternalTab] = useState<AnalysisTabId>('review');
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (next: AnalysisTabId) => {
    setInternalTab(next);
    onTabChange?.(next);
  };

  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemStatus, setNewItemStatus] = useState<Status>('confirmed');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingItemTitle, setEditingItemTitle] = useState('');

  const handleRelabelItem = (itemId: string, nextStatus: Status) => {
    if (!analysis || !onChangeItems) return;
    onChangeItems(
      analysis.items.map((item) =>
        item.id === itemId ? { ...item, status: nextStatus, source: 'user' } : item
      )
    );
  };

  const handleDeleteItem = (itemId: string) => {
    if (!analysis || !onChangeItems) return;
    onChangeItems(analysis.items.filter((item) => item.id !== itemId));
  };

  const handleSaveItemTitle = (itemId: string) => {
    if (!analysis || !onChangeItems || !editingItemTitle.trim()) return;
    onChangeItems(
      analysis.items.map((item) =>
        item.id === itemId
          ? { ...item, title: editingItemTitle.trim(), source: 'user' }
          : item
      )
    );
    setEditingItemId(null);
    setEditingItemTitle('');
  };

  const handleAddItem = () => {
    if (!analysis || !onChangeItems || !newItemTitle.trim()) return;
    const newItem: Item = {
      id: `user-item-${Date.now()}`,
      category: 'decision',
      status: newItemStatus,
      title: newItemTitle.trim(),
      detail: newItemTitle.trim(),
      evidence: null,
      priority: 2,
      source: 'user',
    };
    onChangeItems([...analysis.items, newItem]);
    setNewItemTitle('');
  };

  const tabItems: Array<TabItem<AnalysisTabId>> = [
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
    const isEditingTitle = editingItemId === item.id;
    return (
      <li key={item.id}>
        <div
          className={`item-card${hasQuote ? ' item-card--clickable' : ''}${
            isSelected ? ' item-card--selected' : ''
          }`}
        >
          {hasQuote ? (
            <button
              type="button"
              className="item-card-btn"
              onClick={() => onSelectItem(item.id)}
            >
              <div className="item-card-top">
                <span className="item-title">{item.title}</span>
                <div className="header-actions">
                  {item.source === 'ai' && (
                    <span className="status-badge ai-badge">AI-suggested</span>
                  )}
                  {item.source === 'user' && (
                    <span className="status-badge status-unclear">Edited</span>
                  )}
                  {item.priority ? (
                    <span className={`status-badge priority-badge--p${item.priority}`}>
                      P{item.priority}
                    </span>
                  ) : null}
                </div>
              </div>
              <div className="item-quote">&ldquo;{item.evidence!.text}&rdquo;</div>
              {item.reason ? <p className="item-reason">{item.reason}</p> : null}
            </button>
          ) : (
            <div>
              <div className="item-card-top">
                <span className="item-title">{item.title}</span>
                <div className="header-actions">
                  {item.source === 'ai' && (
                    <span className="status-badge ai-badge">AI-suggested</span>
                  )}
                  {item.source === 'user' && (
                    <span className="status-badge status-unclear">Edited</span>
                  )}
                  {item.priority ? (
                    <span className={`status-badge priority-badge--p${item.priority}`}>
                      P{item.priority}
                    </span>
                  ) : null}
                </div>
              </div>
              <div className="item-quote">
                {item.status === 'missing' ? 'To be confirmed' : item.detail}
              </div>
            </div>
          )}
          {onChangeItems && (
            <div className="item-card-actions">
              {isEditingTitle ? (
                <>
                  <input
                    type="text"
                    className="checklist-input"
                    value={editingItemTitle}
                    onChange={(e) => setEditingItemTitle(e.target.value)}
                    aria-label="Edit item title"
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleSaveItemTitle(item.id)}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditingItemId(null)}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <select
                    id={`relabel-${item.id}`}
                    className="scenario-select item-status-select"
                    aria-label={`Status for ${item.title}`}
                    value={item.status}
                    onChange={(e) =>
                      handleRelabelItem(item.id, e.target.value as Status)
                    }
                  >
                    <option value="confirmed">Confirmed</option>
                    <option value="unclear">Unclear</option>
                    <option value="missing">Missing</option>
                    <option value="excluded">Excluded</option>
                  </select>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setEditingItemId(item.id);
                      setEditingItemTitle(item.title);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDeleteItem(item.id)}
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </li>
    );
  };

  const renderReview = (data: Analysis) => {
    const confirmedCount = data.items.filter((i) => i.status === 'confirmed').length;
    const unclearCount = data.items.filter((i) => i.status === 'unclear').length;
    const missingCount = data.items.filter((i) => i.status === 'missing').length;
    const excludedCount = data.items.filter((i) => i.status === 'excluded').length;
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
      if (status === 'excluded' && excludedCount === 0) {
        return false;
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
        {onChangeItems && (
          <div className="add-item-bar">
            <input
              type="text"
              className="checklist-input"
              value={newItemTitle}
              onChange={(e) => setNewItemTitle(e.target.value)}
              placeholder="Add custom requirement or note..."
              aria-label="New requirement title"
            />
            <select
              className="scenario-select"
              value={newItemStatus}
              onChange={(e) => setNewItemStatus(e.target.value as Status)}
              aria-label="New requirement status"
            >
              <option value="confirmed">Confirmed</option>
              <option value="unclear">Unclear</option>
              <option value="missing">Missing</option>
              <option value="excluded">Excluded</option>
            </select>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!newItemTitle.trim()}
              onClick={handleAddItem}
            >
              Add item
            </button>
          </div>
        )}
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
              Reading request · Extracting requirements · Checking evidence · Preparing brief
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
            Paste a project request on the left and click <strong>Analyse request</strong> (or
            click <strong>Try an example</strong>) to see Confirmed, Unclear, and Missing
            items.
          </div>
        ) : (
          <>
            {isLoading && (
              <div className="ai-notice-banner" role="status">
                Running optional AI assist (local rules result already shown below)...
              </div>
            )}
            {isAnalysisStale && (
              <div className="alert-banner" role="alert">
                Request text changed since the last analysis. Re-analyse before publishing to
                the Client Portal.
              </div>
            )}
            {aiNotice && (
              <div className="ai-notice-banner" role="status">
                {aiNotice}
              </div>
            )}
            <ReadinessMeter readiness={calculateReadiness(analysis)} />
            <TabTransition transitionKey={activeTab}>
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
            </TabTransition>
          </>
        )}
      </div>
    </section>
  );
}
