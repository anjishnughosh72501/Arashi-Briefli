import { useState } from 'react';
import { Badge, ScrollReveal, Surface, TabTransition } from '../ui';

type ShowcaseTab = 'request' | 'analysis' | 'brief' | 'questions' | 'review';

const SHOWCASE_TABS: Array<{ id: ShowcaseTab; label: string; summary: string }> = [
  {
    id: 'request',
    label: 'Original request',
    summary:
      'Keep the client’s raw email or chat message intact as a read-only source of truth with highlighted phrases.',
  },
  {
    id: 'analysis',
    label: 'Evidence analysis',
    summary:
      'Every confirmed or unclear item links directly back to the exact verbatim quote in the client’s message.',
  },
  {
    id: 'brief',
    label: 'Brief editor',
    summary:
      'Edit structured brief sections and deliverables while unconfirmed fields stay honestly marked To be confirmed.',
  },
  {
    id: 'questions',
    label: 'Prioritised questions',
    summary:
      'Resolve quoting blockers first with P1, P2, and P3 clarification questions ready to copy or publish.',
  },
  {
    id: 'review',
    label: 'Client review',
    summary:
      'Clients answer questions in plain language, approve published versions, or request changes without jargon.',
  },
];

export function WhatYouGetSection() {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('analysis');
  const current = SHOWCASE_TABS.find((t) => t.id === activeTab) ?? SHOWCASE_TABS[0]!;

  return (
    <section
      id="features"
      className="shell-container landing-section"
      aria-labelledby="what-you-get-title"
    >
      <ScrollReveal className="section-heading-row section-heading-row--center">
        <h2 id="what-you-get-title" className="section-title">
          Inside the Briefli workspace
        </h2>
        <p className="section-lead">
          Every stage connects back to real client wording — so both sides agree on scope
          before work begins.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.06}>
        <div id="what-you-get" className="showcase-frame-wrap">
        <div className="showcase-tabs" role="tablist" aria-label="Product capabilities">
          {SHOWCASE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`showcase-tab-btn${activeTab === tab.id ? ' showcase-tab-btn--active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Surface variant="solid" className="showcase-window">
          <div className="showcase-window-bar">
            <div className="preview-window-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <span className="showcase-window-caption">{current.label}</span>
          </div>

          <TabTransition transitionKey={activeTab} className="showcase-window-body">
            <div className="showcase-window-copy">
              <h3>{current.label}</h3>
              <p>{current.summary}</p>
            </div>

            <div className="showcase-window-stage">
              {activeTab === 'request' && (
                <div className="showcase-stage-card">
                  <div className="showcase-stage-label">Read-only source message</div>
                  <p className="showcase-quote-block">
                    &ldquo;We need a{' '}
                    <mark className="hero-mark hero-mark--confirmed">5-page website</mark> with a{' '}
                    <mark className="hero-mark hero-mark--confirmed">contact form</mark>. We want
                    something <mark className="hero-mark hero-mark--unclear">modern</mark> and{' '}
                    <mark className="hero-mark hero-mark--unclear">fast</mark>, and we are still
                    discussing the launch date and budget.&rdquo;
                  </p>
                </div>
              )}

              {activeTab === 'analysis' && (
                <div className="showcase-stage-grid">
                  <div className="showcase-stage-card">
                    <div className="showcase-stage-row">
                      <strong>Deliverable: website</strong>
                      <Badge tone="confirmed">Confirmed</Badge>
                    </div>
                    <div className="showcase-stage-quote">“5-page website”</div>
                  </div>
                  <div className="showcase-stage-card">
                    <div className="showcase-stage-row">
                      <strong>Unclear term: &ldquo;modern&rdquo;</strong>
                      <Badge tone="unclear">P2 Clarify</Badge>
                    </div>
                    <div className="showcase-stage-quote">
                      Needs concrete visual or reference direction
                    </div>
                  </div>
                  <div className="showcase-stage-card">
                    <div className="showcase-stage-row">
                      <strong>Deadline &amp; milestones</strong>
                      <Badge tone="missing">P1 Missing</Badge>
                    </div>
                    <div className="showcase-stage-quote">To be confirmed before quoting</div>
                  </div>
                </div>
              )}

              {activeTab === 'brief' && (
                <div className="showcase-stage-grid">
                  <div className="showcase-stage-card">
                    <div className="showcase-stage-label">Overview</div>
                    <p className="showcase-stage-text">
                      5-page marketing website with a contact form.
                    </p>
                  </div>
                  <div className="showcase-stage-card">
                    <div className="showcase-stage-label">Timeline</div>
                    <p className="showcase-stage-text showcase-stage-tbc">To be confirmed</p>
                  </div>
                  <div className="showcase-stage-card">
                    <div className="showcase-stage-label">Send-ready export</div>
                    <p className="showcase-stage-text">
                      Markdown (.md) · Plain text · Print / Save PDF
                    </p>
                  </div>
                </div>
              )}

              {activeTab === 'questions' && (
                <div className="showcase-stage-grid">
                  <div className="showcase-stage-card">
                    <div className="showcase-stage-row">
                      <span>What is the target launch date or deadline?</span>
                      <span className="status-badge priority-badge--p1">P1</span>
                    </div>
                  </div>
                  <div className="showcase-stage-card">
                    <div className="showcase-stage-row">
                      <span>What budget range are you working with?</span>
                      <span className="status-badge priority-badge--p1">P1</span>
                    </div>
                  </div>
                  <div className="showcase-stage-card">
                    <div className="showcase-stage-row">
                      <span>What does &ldquo;modern&rdquo; mean in practice?</span>
                      <span className="status-badge priority-badge--p2">P2</span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'review' && (
                <div className="showcase-stage-grid">
                  <div className="showcase-stage-card">
                    <div className="showcase-stage-row">
                      <strong>Client reply</strong>
                      <Badge tone="unclear">Pending review</Badge>
                    </div>
                    <p className="showcase-stage-text">
                      &ldquo;Target launch is 15 March and our budget is $3,500.&rdquo;
                    </p>
                  </div>
                  <div className="showcase-stage-card">
                    <div className="showcase-stage-row">
                      <strong>Quote readiness</strong>
                      <Badge tone="confirmed">Updated to 88%</Badge>
                    </div>
                    <div className="readiness-bar-track" style={{ marginTop: 'var(--space-2)' }}>
                      <div className="readiness-bar-fill readiness-bar-fill--ready" style={{ width: '88%' }} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </TabTransition>
        </Surface>
      </div>
      </ScrollReveal>
    </section>
  );
}
