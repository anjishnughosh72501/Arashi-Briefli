export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="shell-container landing-section"
      aria-labelledby="how-it-works-title"
    >
      <div className="section-heading-row">
        <span className="section-eyebrow">Workflow</span>
        <h2 id="how-it-works-title" className="section-title">
          How it works
        </h2>
      </div>

      <div className="steps-grid">
        <article className="panel step-card">
          <div className="step-number">01 — Paste</div>
          <h3 className="step-title">Capture the raw request</h3>
          <p className="step-copy">
            Paste a client&apos;s project request from chat or email, or load one of the
            seeded demo scenarios.
          </p>
        </article>

        <article className="panel step-card">
          <div className="step-number">02 — Clarify</div>
          <h3 className="step-title">Separate facts from gaps</h3>
          <p className="step-copy">
            Identify confirmed scope, vague wording, and missing decisions with exact
            verbatim evidence.
          </p>
        </article>

        <article className="panel step-card">
          <div className="step-number">03 — Agree</div>
          <h3 className="step-title">Align before quoting</h3>
          <p className="step-copy">
            Publish prioritised questions, review client replies, and export a send-ready
            project pack.
          </p>
        </article>
      </div>
    </section>
  );
}
