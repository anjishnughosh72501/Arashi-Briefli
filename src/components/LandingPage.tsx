import { ROUTES } from '../navigation/routes';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <main className="landing-main">
      {/* Hero Section */}
      <section className="shell-container hero-section" aria-labelledby="hero-title">
        <div className="hero-grid">
          <div className="hero-copy">
            <span className="hero-eyebrow">Client communication &amp; scoping</span>
            <h1 id="hero-title" className="hero-headline">
              Turn vague requests into <em>clear agreements</em>
            </h1>
            <p className="hero-subtitle">
              Transform unstructured client messages into verified project briefs,
              evidence-backed requirements, and prioritised questions before you quote.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary btn-pill btn-lg"
                onClick={() => onNavigate(ROUTES.demo)}
              >
                Get started — it&apos;s free
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-pill btn-lg"
                onClick={() => scrollToSection('how-it-works')}
              >
                See how it works
              </button>
            </div>
            <p className="hero-meta">
              100% local rules engine · Zero API key required · No account needed
            </p>
          </div>

          {/* Visual Product Preview */}
          <aside className="preview-card" aria-label="Briefli product preview">
            <div className="preview-card-header">
              <span className="preview-label">Live example preview</span>
              <span className="preview-tag">Evidence-verified</span>
            </div>

            <div className="preview-input-box">
              <div className="preview-field-label">Client request</div>
              <p className="preview-quote">
                &ldquo;Build a modern website quickly.&rdquo;
              </p>
            </div>

            <div className="preview-groups">
              <div className="preview-group preview-group--confirmed">
                <div className="preview-group-head">
                  <span className="status-badge status-confirmed">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                    Confirmed
                  </span>
                  <span className="preview-count">1</span>
                </div>
                <p className="preview-group-body">
                  <strong>Website</strong> — quoted directly from{' '}
                  <code>&ldquo;website&rdquo;</code>
                </p>
              </div>

              <div className="preview-group preview-group--unclear">
                <div className="preview-group-head">
                  <span className="status-badge status-unclear">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    Unclear
                  </span>
                  <span className="preview-count">2</span>
                </div>
                <p className="preview-group-body">
                  <strong>Modern, quickly</strong> — subjective terms flagged for
                  clarification
                </p>
              </div>

              <div className="preview-group preview-group--missing">
                <div className="preview-group-head">
                  <span className="status-badge status-missing">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                    Missing
                  </span>
                  <span className="preview-count">12</span>
                </div>
                <p className="preview-group-body">
                  Pages, features, deadline, budget and other unsettled decisions remain{' '}
                  <code>To be confirmed</code>.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* How It Works */}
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
              Paste a client&apos;s project request from chat or email, or load a demo
              scenario.
            </p>
          </article>

          <article className="panel step-card">
            <div className="step-number">02 — Clarify</div>
            <h3 className="step-title">Separate facts from gaps</h3>
            <p className="step-copy">
              Identify confirmed scope, vague wording and missing decisions with exact
              verbatim evidence.
            </p>
          </article>

          <article className="panel step-card">
            <div className="step-number">03 — Collaborate</div>
            <h3 className="step-title">Align before quoting</h3>
            <p className="step-copy">
              Exchange answers, refine the brief and prepare a send-ready project handoff.
            </p>
          </article>
        </div>
      </section>

      {/* Benefits / Features */}
      <section
        id="features"
        className="shell-container landing-section"
        aria-labelledby="features-title"
      >
        <div className="section-heading-row">
          <span className="section-eyebrow">Capabilities</span>
          <h2 id="features-title" className="section-title">
            Built for honest project scoping
          </h2>
        </div>

        <div className="benefits-grid">
          <article className="panel benefit-card">
            <h3>Less scope ambiguity</h3>
            <p>
              Vague words like &ldquo;modern&rdquo; or &ldquo;quickly&rdquo; are flagged
              instead of silently treated as settled requirements.
            </p>
          </article>

          <article className="panel benefit-card">
            <h3>Better client communication</h3>
            <p>
              Turn every missing decision into a prioritised P1/P2/P3 question ready to
              send to your client.
            </p>
          </article>

          <article className="panel benefit-card">
            <h3>Evidence-backed requirements</h3>
            <p>
              Every Confirmed and Unclear item links back to an exact substring quote in
              the original request or client reply.
            </p>
          </article>

          <article className="panel benefit-card">
            <h3>More informed quoting</h3>
            <p>
              Track weighted quote readiness and ensure P1 blockers like pages, features,
              deadline, and budget are settled first.
            </p>
          </article>

          <article className="panel benefit-card">
            <h3>Editable briefs</h3>
            <p>
              Refine the generated 7-section brief and deliverables checklist while
              keeping unsettled fields clearly marked <code>To be confirmed</code>.
            </p>
          </article>

          <article className="panel benefit-card">
            <h3>No account required for the demo</h3>
            <p>
              Try both the Freelancer workspace and Client portal locally in your browser
              with zero sign-up or API keys.
            </p>
          </article>
        </div>
      </section>

      {/* About & Final CTA */}
      <section
        id="about"
        className="shell-container landing-section"
        aria-labelledby="cta-title"
      >
        <div className="final-cta-card">
          <div className="final-cta-copy">
            <span className="section-eyebrow">About Briefli</span>
            <h2 id="cta-title" className="final-cta-headline">
              Make your next project easier to scope
            </h2>
            <p>
              Briefli is a demonstration scoping workspace that keeps every requirement
              grounded in what the client actually wrote.
            </p>
          </div>
          <div className="final-cta-action">
            <button
              type="button"
              className="btn btn-primary btn-pill btn-lg"
              onClick={() => onNavigate(ROUTES.demo)}
            >
              Try Briefli
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
