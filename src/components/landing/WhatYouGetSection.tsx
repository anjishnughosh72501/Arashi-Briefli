import { Badge } from '../ui';

export function WhatYouGetSection() {
  return (
    <section
      id="what-you-get"
      className="shell-container landing-section"
      aria-labelledby="what-you-get-title"
    >
      <div className="section-heading-row">
        <span className="section-eyebrow">Core capabilities</span>
        <h2 id="what-you-get-title" className="section-title">
          Built for verifiable scoping, not guesswork
        </h2>
        <p className="section-lead">
          Every stage of Briefli connects back to verbatim client wording and transparent
          scoring—so both sides agree on scope before a number is quoted.
        </p>
      </div>

      <div className="showcase-stack">
        <article className="panel showcase-block">
          <div className="showcase-copy">
            <Badge tone="confirmed">Evidence-backed analysis</Badge>
            <h3>Every claim linked to exact client words</h3>
            <p>
              Confirmed and Unclear items store exact character offsets into the original
              message or client reply. Click any item to highlight its verbatim quote in
              the source pane.
            </p>
          </div>
          <div className="showcase-sample" aria-hidden="true">
            <div className="showcase-quote-line">
              &ldquo;We need a <mark className="hero-mark hero-mark--confirmed">5-page website</mark> with a{' '}
              <mark className="hero-mark hero-mark--confirmed">contact form</mark> and{' '}
              <mark className="hero-mark hero-mark--unclear">modern</mark> feel.&rdquo;
            </div>
            <div className="showcase-meta-row">
              <code>source.slice(10, 24) === &quot;5-page website&quot;</code>
            </div>
          </div>
        </article>

        <article className="panel showcase-block">
          <div className="showcase-copy">
            <Badge tone="unclear">Clarification questions</Badge>
            <h3>Prioritised P1 / P2 / P3 question sets</h3>
            <p>
              Unsettled decisions and vague terms become a structured, editable client
              checklist so you resolve pages, features, timeline, and budget before
              pricing.
            </p>
          </div>
          <div className="showcase-sample" aria-hidden="true">
            <div className="showcase-q-item">
              <span className="status-badge priority-badge--p1">P1</span>
              <span>What is the target launch date or deadline?</span>
            </div>
            <div className="showcase-q-item">
              <span className="status-badge priority-badge--p2">P2</span>
              <span>What does &ldquo;modern&rdquo; look like in practice?</span>
            </div>
            <div className="showcase-q-item">
              <span className="status-badge priority-badge--p3">P3</span>
              <span>Who will supply final copy and photography?</span>
            </div>
          </div>
        </article>

        <article className="panel showcase-block">
          <div className="showcase-copy">
            <Badge tone="accent">Professional project briefs</Badge>
            <h3>7-section brief &amp; send-ready project pack</h3>
            <p>
              Edit each brief section with tracked changes, manage deliverables, and
              export Markdown, plain text, or print-ready PDF—leaving unconfirmed fields
              honestly marked <code>To be confirmed</code>.
            </p>
          </div>
          <div className="showcase-sample" aria-hidden="true">
            <div className="showcase-pack-row">
              <strong>Overview:</strong> 5-page marketing website with contact form
            </div>
            <div className="showcase-pack-row">
              <strong>Timeline:</strong> <code>To be confirmed</code>
            </div>
            <div className="showcase-pack-row">
              <strong>Export:</strong> Markdown (.md) · Plain text · Print / PDF
            </div>
          </div>
        </article>

        <article className="panel showcase-block">
          <div className="showcase-copy">
            <Badge tone="neutral">Client collaboration &amp; quote readiness</Badge>
            <h3>Reply matching, version history, and readiness gates</h3>
            <p>
              Clients review plain-language briefs in the Client Portal and submit answers.
              Incoming replies generate review-first proposals—never auto-accepted—while
              weighted Quote Readiness shows when P1 blockers are settled.
            </p>
          </div>
          <div className="showcase-sample" aria-hidden="true">
            <div className="showcase-readiness-sample">
              <div className="showcase-readiness-row">
                <strong style={{ fontSize: '0.95rem' }}>Quote readiness: 78%</strong>
                <span className="status-badge status-badge--unclear">
                  Needs P1 answers (3/4)
                </span>
              </div>
              <div className="readiness-bar-track">
                <div className="readiness-bar-fill" style={{ width: '78%' }} />
              </div>
              <div className="showcase-meta-row">
                Reply matcher: <code>&ldquo;Launch by 15 March&rdquo;</code> → Proposed
                timeline update
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
