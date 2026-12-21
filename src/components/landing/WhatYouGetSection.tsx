import { Badge } from '../ui';

export function WhatYouGetSection() {
  return (
    <section
      id="what-you-get"
      className="shell-container landing-section"
      aria-labelledby="what-you-get-title"
    >
      <div className="section-heading-row">
        <span className="section-eyebrow">Deliverables</span>
        <h2 id="what-you-get-title" className="section-title">
          What you get
        </h2>
      </div>

      <div className="showcase-stack">
        <article className="panel showcase-block">
          <div className="showcase-copy">
            <Badge tone="confirmed">Evidence trace</Badge>
            <h3>Every claim linked to exact client words</h3>
            <p>
              Confirmed and Unclear items store exact character offsets into the original
              message or client reply. Click any item to highlight its verbatim quote.
            </p>
          </div>
          <div className="showcase-sample" aria-hidden="true">
            <div className="showcase-quote-line">
              &ldquo;We need a <mark className="hero-mark">5-page website</mark> with a{' '}
              <mark className="hero-mark">contact form</mark> by 15 March.&rdquo;
            </div>
            <div className="showcase-meta-row">
              <code>source.slice(10, 24) === &quot;5-page website&quot;</code>
            </div>
          </div>
        </article>

        <article className="panel showcase-block showcase-block--reverse">
          <div className="showcase-copy">
            <Badge tone="unclear">Prioritised questions</Badge>
            <h3>Quote blockers surfaced first</h3>
            <p>
              Unsettled decisions and vague terms become a clean P1/P2/P3 checklist so
              you settle pages, features, timeline, and budget before pricing.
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
          </div>
        </article>

        <article className="panel showcase-block">
          <div className="showcase-copy">
            <Badge tone="accent">Send-ready pack</Badge>
            <h3>7-section brief ready to copy or print</h3>
            <p>
              Unconfirmed fields stay honestly marked <code>To be confirmed</code>. Export
              Markdown, plain text, or print to PDF once P1 blockers are settled.
            </p>
          </div>
          <div className="showcase-sample" aria-hidden="true">
            <div className="showcase-pack-row">
              <strong>Overview:</strong> 5-page marketing website
            </div>
            <div className="showcase-pack-row">
              <strong>Budget:</strong> <code>To be confirmed</code>
            </div>
            <div className="showcase-pack-row">
              <strong>Readiness:</strong> Weighted P1/P2/P3 gate
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
