import { ScrollReveal, ScrollStaggerGrid, ScrollStaggerItem } from '../ui';

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="shell-container landing-section"
      aria-labelledby="how-it-works-title"
    >
      <ScrollReveal className="section-heading-row section-heading-row--center">
        <h2 id="how-it-works-title" className="section-title">
          Three steps from request to agreement
        </h2>
        <p className="section-lead">
          Keep every project grounded in what the client actually asked for, what still needs
          an answer, and what both sides approved.
        </p>
      </ScrollReveal>

      <ScrollStaggerGrid className="steps-grid">
        <ScrollStaggerItem>
          <article className="panel step-card">
            <div className="step-icon-row">
              <span className="step-number">01 — Capture</span>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="step-icon"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
            </div>
            <h3 className="step-title">Capture the original message</h3>
            <p className="step-copy">
              Paste a client email or chat message. Briefli preserves the original wording as a
              read-only source of record.
            </p>
          </article>
        </ScrollStaggerItem>

        <ScrollStaggerItem>
          <article className="panel step-card">
            <div className="step-icon-row">
              <span className="step-number">02 — Clarify</span>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="step-icon"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            <h3 className="step-title">Separate facts from gaps</h3>
            <p className="step-copy">
              Review confirmed items linked to exact quotes alongside unclear phrases and missing
              quoting decisions.
            </p>
          </article>
        </ScrollStaggerItem>

        <ScrollStaggerItem>
          <article className="panel step-card">
            <div className="step-icon-row">
              <span className="step-number">03 — Agree</span>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="step-icon"
              >
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <h3 className="step-title">Align and export before quoting</h3>
            <p className="step-copy">
              Share questions in the Client Portal, review incoming answers with tracked history,
              and export a send-ready project pack.
            </p>
          </article>
        </ScrollStaggerItem>
      </ScrollStaggerGrid>
    </section>
  );
}
