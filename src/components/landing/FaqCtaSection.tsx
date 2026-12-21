import { ROUTES } from '../../navigation/routes';

interface FaqCtaSectionProps {
  onNavigate: (path: string) => void;
}

export function FaqCtaSection({ onNavigate }: FaqCtaSectionProps) {
  return (
    <section
      id="faq"
      className="shell-container landing-section"
      aria-labelledby="faq-title"
    >
      <div className="section-heading-row">
        <span className="section-eyebrow">Questions</span>
        <h2 id="faq-title" className="section-title">
          Frequently asked
        </h2>
      </div>

      <div className="faq-list">
        <details className="panel faq-item">
          <summary className="faq-question">
            Does Briefli ever invent requirements that the client didn&apos;t write?
          </summary>
          <p className="faq-answer">
            No. Every Confirmed or Unclear item must carry an exact verbatim substring
            quote from the original request or client reply. Everything else stays
            marked Missing or <code>To be confirmed</code>.
          </p>
        </details>

        <details className="panel faq-item">
          <summary className="faq-question">
            Do I need an account or API key to use the demo?
          </summary>
          <p className="faq-answer">
            No. The entire deterministic engine, Freelancer workspace, and Client portal
            run locally in your browser with zero sign-up or API keys.
          </p>
        </details>

        <details className="panel faq-item">
          <summary className="faq-question">
            Is the generated project pack a legal contract?
          </summary>
          <p className="faq-answer">
            No. Briefli is a scoping and drafting aid to help freelancers and clients
            align on facts before quoting. It is not legal advice.
          </p>
        </details>
      </div>

      <div className="final-cta-card">
        <div className="final-cta-copy">
          <span className="section-eyebrow">Ready to try it</span>
          <h2 className="final-cta-headline">Make your next project easier to scope</h2>
          <p>
            Explore both the Freelancer workspace and Client portal with seeded demo
            scenarios or your own project request.
          </p>
        </div>
        <div className="final-cta-action">
          <button
            type="button"
            className="btn btn-primary btn-pill btn-lg"
            onClick={() => onNavigate(ROUTES.demo)}
          >
            Try the demo
          </button>
        </div>
      </div>
    </section>
  );
}
