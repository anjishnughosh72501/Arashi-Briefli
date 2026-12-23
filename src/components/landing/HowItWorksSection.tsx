export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="shell-container landing-section"
      aria-labelledby="how-it-works-title"
    >
      <div className="section-heading-row">
        <span className="section-eyebrow">The problem &amp; workflow</span>
        <h2 id="how-it-works-title" className="section-title">
          From scattered messages to structured agreement
        </h2>
        <p className="section-lead">
          Most scope creep starts before work begins—when ambiguous client messages are
          turned into assumptions instead of explicit decisions.
        </p>
      </div>

      <div className="problem-compare-grid" aria-label="Problem Briefli solves">
        <article className="panel problem-card">
          <span className="section-eyebrow">The scoping problem</span>
          <h3>Assumptions hidden inside informal requests</h3>
          <p>
            Clients write &ldquo;modern site quickly, flexible budget&rdquo; across chat
            or email. Without an explicit breakdown, freelancers guess deliverables, miss
            hidden blockers, and quote on incomplete facts.
          </p>
        </article>

        <article className="panel problem-card problem-card--solution">
          <span className="section-eyebrow">The Briefli standard</span>
          <h3>Every claim verified against exact client words</h3>
          <p>
            Briefli extracts what is explicitly confirmed, highlights ambiguous phrases for
            clarification, and marks unstated decisions as <code>To be confirmed</code>{' '}
            until the client answers.
          </p>
        </article>
      </div>

      <div className="steps-grid">
        <article className="panel step-card">
          <div className="step-number">01 — Capture</div>
          <h3 className="step-title">Paste the raw client request</h3>
          <p className="step-copy">
            Drop in an email or chat message, or select one of the realistic demo
            scenarios. Briefli keeps the original wording intact as a read-only source of
            record.
          </p>
        </article>

        <article className="panel step-card">
          <div className="step-number">02 — Clarify</div>
          <h3 className="step-title">Separate facts from gaps</h3>
          <p className="step-copy">
            Inspect Confirmed items with exact character offsets, Unclear terms flagged
            for definition, and Missing P1/P2/P3 decisions ranked by quoting impact.
          </p>
        </article>

        <article className="panel step-card">
          <div className="step-number">03 — Agree</div>
          <h3 className="step-title">Collaborate and export before quoting</h3>
          <p className="step-copy">
            Publish questions to the Client Portal, review incoming client replies with
            proposed resolutions, verify readiness, and export a send-ready project pack.
          </p>
        </article>
      </div>
    </section>
  );
}
