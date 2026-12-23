import { ROUTES } from '../navigation/routes';

interface DemoRoleSelectorProps {
  onNavigate: (path: string) => void;
  onResetDemo: () => void;
}

export function DemoRoleSelector({ onNavigate, onResetDemo }: DemoRoleSelectorProps) {
  return (
    <main className="shell-container">
      <section className="role-selector-header" aria-labelledby="demo-welcome-title">
        <span className="section-eyebrow">Interactive workspace</span>
        <h1 id="demo-welcome-title" className="role-selector-title">
          Choose a perspective
        </h1>
        <p className="role-selector-subtitle">
          Experience both sides of the scoping conversation. Switching roles preserves
          your current project state in this browser.
        </p>
      </section>

      <section className="role-cards-grid" aria-label="Demo role choices">
        <article className="panel role-card role-card--freelancer">
          <div className="role-card-top">
            <span className="role-pill role-pill--freelancer">Freelancer workspace</span>
            <h2 className="role-card-title">Continue as Freelancer</h2>
            <p className="role-card-desc">
              Analyse client requests, verify verbatim evidence, refine the 7-section
              brief, run QA checks, and publish clarification questions.
            </p>
          </div>
          <div className="role-card-actions">
            <button
              type="button"
              className="btn btn-primary btn-pill btn-lg"
              onClick={() => onNavigate(ROUTES.freelancer)}
            >
              Open Freelancer workspace
            </button>
          </div>
        </article>

        <article className="panel role-card role-card--client">
          <div className="role-card-top">
            <span className="role-pill role-pill--client">Client portal</span>
            <h2 className="role-card-title">Continue as Client</h2>
            <p className="role-card-desc">
              Review the proposed project brief in plain language, answer prioritised
              questions, and approve drafts or request changes.
            </p>
          </div>
          <div className="role-card-actions">
            <button
              type="button"
              className="btn btn-primary btn-pill btn-lg"
              onClick={() => onNavigate(ROUTES.client)}
            >
              Open Client portal
            </button>
          </div>
        </article>
      </section>

      <section
        className="panel demo-privacy-panel"
        aria-label="Demo privacy and controls"
      >
        <div>
          <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '4px' }}>
            Local demo data &amp; controls
          </h2>
          <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            All drafts, questions, client replies, and feedback stay inside your
            browser&apos;s <code>localStorage</code>. Nothing is sent to a server unless
            you enable optional AI assist.
          </p>
        </div>
        <div className="demo-privacy-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate(ROUTES.landing)}
          >
            Return to landing page
          </button>
          <button type="button" className="btn" onClick={onResetDemo}>
            Reset demo
          </button>
        </div>
      </section>
    </main>
  );
}
