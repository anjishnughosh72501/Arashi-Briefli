export function PrivacyLimitsSection() {
  return (
    <section
      id="privacy-limits"
      className="shell-container landing-section"
      aria-labelledby="privacy-limits-title"
    >
      <div className="section-heading-row">
        <span className="section-eyebrow">Privacy &amp; transparency</span>
        <h2 id="privacy-limits-title" className="section-title">
          Clear boundaries you can inspect
        </h2>
        <p className="section-lead">
          Briefli is built to be honest about what the software knows, where your data
          lives, and what still requires human judgement.
        </p>
      </div>

      <div className="limits-grid">
        <article className="panel limit-card">
          <h3>Local browser persistence</h3>
          <p>
            Demo project state stays in your browser&apos;s <code>localStorage</code>.
            No account, password, or server database is required—and you can clear your
            data in one click.
          </p>
        </article>
        <article className="panel limit-card">
          <h3>Optional AI assist (off by default)</h3>
          <p>
            The deterministic rules engine works completely offline after load. Optional
            AI assist stays disabled unless you explicitly opt in, and every suggestion
            remains evidence-checked.
          </p>
        </article>
        <article className="panel limit-card">
          <h3>English-first &amp; drafting aid only</h3>
          <p>
            Extraction patterns are English-first. Briefli is a structured scoping and
            drafting aid designed to align expectations—not a binding contract or legal
            advice.
          </p>
        </article>
      </div>
    </section>
  );
}
