import { ROUTES } from '../../navigation/routes';
import { ScrollReveal, ScrollStaggerGrid, ScrollStaggerItem } from '../ui';

interface FaqCtaSectionProps {
  onNavigate: (path: string) => void;
}

function FaqChevron() {
  return (
    <svg
      className="faq-chevron"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export function FaqCtaSection({ onNavigate }: FaqCtaSectionProps) {
  return (
    <section
      id="faq"
      className="shell-container landing-section"
      aria-labelledby="faq-title"
    >
      <ScrollReveal className="section-heading-row section-heading-row--center">
        <h2 id="faq-title" className="section-title">
          Frequently asked questions
        </h2>
      </ScrollReveal>

      <ScrollStaggerGrid className="faq-list">
        <ScrollStaggerItem>
          <details className="panel faq-item">
            <summary className="faq-question">
              <span>Does Briefli ever invent requirements that the client didn&apos;t write?</span>
              <FaqChevron />
            </summary>
            <p className="faq-answer">
              No. Every Confirmed or Unclear item must carry an exact verbatim substring quote
              from the original request or client reply. Everything else stays marked Missing or
              To be confirmed.
            </p>
          </details>
        </ScrollStaggerItem>

        <ScrollStaggerItem>
          <details className="panel faq-item">
            <summary className="faq-question">
              <span>Do I need an account or API key to try Briefli?</span>
              <FaqChevron />
            </summary>
            <p className="faq-answer">
              No. The interactive demo, Freelancer workspace, and Client portal run locally in your
              browser without sign-up or API keys. Accounts are only for collaborative cloud
              workspaces.
            </p>
          </details>
        </ScrollStaggerItem>

        <ScrollStaggerItem>
          <details className="panel faq-item">
            <summary className="faq-question">
              <span>Is the generated project pack a legal contract?</span>
              <FaqChevron />
            </summary>
            <p className="faq-answer">
              No. Briefli is a scoping and drafting aid designed to align expectations before
              quoting. It does not provide legal advice.
            </p>
          </details>
        </ScrollStaggerItem>
      </ScrollStaggerGrid>

      <ScrollReveal delay={0.08}>
        <div className="final-cta-card">
          <div className="final-cta-copy">
            <h2 className="final-cta-headline">Make your next project easier to scope.</h2>
            <p>Start with a client request and turn uncertainty into clarity.</p>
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
      </ScrollReveal>
    </section>
  );
}
