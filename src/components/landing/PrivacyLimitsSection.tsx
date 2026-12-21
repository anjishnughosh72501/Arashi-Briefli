export function PrivacyLimitsSection() {
  return (
    <section
      id="privacy-limits"
      className="shell-container landing-section"
      aria-labelledby="privacy-limits-title"
    >
      <div className="section-heading-row">
        <span className="section-eyebrow">Trust &amp; boundaries</span>
        <h2 id="privacy-limits-title" className="section-title">
          Privacy and limits
        </h2>
      </div>

      <div className="limits-grid">
        <article className="panel limit-card">
          <h3>Local browser storage</h3>
          <p>
            Demo project state stays in your browser&apos;s <code>localStorage</code>.
            No account, password, or server database is required.
          </p>
        </article>
        <article className="panel limit-card">
          <h3>Optional AI assist (off by default)</h3>
          <p>
            The deterministic rules engine works completely offline after load. Optional
            AI assist stays off unless you enable it.
          </p>
        </article>
        <article className="panel limit-card">
          <h3>English-first &amp; not legal advice</h3>
          <p>
            Extraction patterns are English-first. Briefli is a structured scoping and
            drafting aid—not a contract or legal advice.
          </p>
        </article>
      </div>
    </section>
  );
}
