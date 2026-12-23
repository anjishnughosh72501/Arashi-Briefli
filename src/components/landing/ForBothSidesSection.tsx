import { ROUTES } from '../../navigation/routes';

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
      <div className="section-heading-row">
        <span className="section-eyebrow">Freelancer &amp; client alignment</span>
        <h2 id="both-sides-title" className="section-title">
          Designed for both sides of the agreement
        </h2>
        <p className="section-lead">
          Clear scoping protects the freelancer&apos;s margin and gives the client
          confidence in what is included before commitment.
        </p>
      </div>

      <div className="sides-grid">
        <article className="panel side-card">
          <div className="side-card-head">
            <span className="role-pill role-pill--freelancer">Freelancer workspace</span>
            <h3>Analyse, verify, and refine</h3>
            <p>
              Paste raw client messages, inspect verbatim evidence offsets, edit the
              7-section brief, run deterministic QA checks, and review client replies
              before accepting scope updates.
            </p>
            <ul className="side-benefits-list">
              <li>Eliminate unstated assumptions before writing a proposal</li>
              <li>Track P1 quote blockers with an explicit Quote Readiness score</li>
              <li>Keep full version history and tracked tickets per project</li>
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

        <article className="panel side-card">
          <div className="side-card-head">
            <span className="role-pill role-pill--client">Client portal</span>
            <h3>Plain language, clear answers</h3>
            <p>
              Clients review the proposed project brief without technical jargon, answer
              prioritised questions, raise review tickets, and approve drafts or request
              changes.
            </p>
            <ul className="side-benefits-list">
              <li>See exactly what is confirmed versus awaiting clarification</li>
              <li>Answer top-priority questions in one focused response</li>
              <li>Approve drafts or log tracked review tickets transparently</li>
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
      </div>
    </section>
  );
}
