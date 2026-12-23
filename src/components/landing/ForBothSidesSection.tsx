import { ROUTES } from '../../navigation/routes';
import { ScrollReveal, ScrollStaggerGrid, ScrollStaggerItem } from '../ui';

interface ForBothSidesSectionProps {
  onNavigate: (path: string) => void;
}

export function ForBothSidesSection({ onNavigate }: ForBothSidesSectionProps) {
  return (
    <section
      id="for-both-sides"
      className="shell-container landing-section"
      aria-labelledby="both-sides-title"
    >
      <ScrollReveal className="section-heading-row section-heading-row--center">
        <h2 id="both-sides-title" className="section-title">
          Designed for both sides of the project
        </h2>
        <p className="section-lead">
          Freelancers get structured scoping controls; clients get a calm, plain-language
          portal to confirm what matters.
        </p>
      </ScrollReveal>

      <ScrollStaggerGrid className="sides-grid">
        <ScrollStaggerItem>
          <article className="panel side-card">
            <div className="side-card-head">
              <span className="role-pill role-pill--freelancer">Freelancer</span>
              <h3>Scope with evidence</h3>
              <ul className="side-benefits-list">
                <li>Analyze client requests</li>
                <li>Build structured briefs</li>
                <li>Identify missing requirements</li>
                <li>Review client responses</li>
                <li>Track project readiness</li>
              </ul>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onNavigate(ROUTES.freelancer)}
            >
              Open Freelancer workspace
            </button>
          </article>
        </ScrollStaggerItem>

        <ScrollStaggerItem>
          <article className="panel side-card">
            <div className="side-card-head">
              <span className="role-pill role-pill--client">Client</span>
              <h3>Review without jargon</h3>
              <ul className="side-benefits-list">
                <li>Review project scope</li>
                <li>Answer clarification questions</li>
                <li>Approve briefs</li>
                <li>Request changes</li>
                <li>Track feedback</li>
              </ul>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate(ROUTES.client)}
            >
              Open Client portal
            </button>
          </article>
        </ScrollStaggerItem>
      </ScrollStaggerGrid>
    </section>
  );
}
