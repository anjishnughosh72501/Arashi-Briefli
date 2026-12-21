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
        <span className="section-eyebrow">Two perspectives</span>
        <h2 id="both-sides-title" className="section-title">
          Built for both sides of the brief
        </h2>
      </div>

      <div className="sides-grid">
        <article className="panel side-card">
          <span className="role-pill role-pill--freelancer">Freelancer workspace</span>
          <h3>Analyse, verify, and refine</h3>
          <p>
            Paste raw messages, inspect verbatim evidence, edit the 7-section brief, run
            deterministic QA checks, and review client replies before accepting updates.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate(ROUTES.freelancer)}
          >
            Open Freelancer workspace
          </button>
        </article>

        <article className="panel side-card">
          <span className="role-pill role-pill--client">Client portal</span>
          <h3>Plain language, clear answers</h3>
          <p>
            Clients see the proposed brief without jargon, answer open questions, and
            approve or request changes—synced locally in your browser.
          </p>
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
