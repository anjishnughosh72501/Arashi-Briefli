import { ROUTES } from '../navigation/routes';

interface DemoRoleSelectorProps {
  onNavigate: (path: string) => void;
  onResetDemo: () => void;
}

export function DemoRoleSelector({ onNavigate, onResetDemo }: DemoRoleSelectorProps) {
  return (
    <main className="shell-container">
      <section className="role-selector-header" aria-labelledby="demo-welcome-title">
        <div className="demo-callout-box" role="note">
          <strong>DEMO ENVIRONMENT — NO REAL ACCOUNT REQUIRED.</strong>
          <span>
            No passwords, email addresses, or personal information are collected. Both
            roles share the same locally stored demo project in your browser.
          </span>
        </div>

        <h1 id="demo-welcome-title" className="role-selector-title">
          Welcome to Briefli.
        </h1>
        <p className="role-selector-subtitle">
          Choose how you&apos;d like to experience the project. Switching roles never
          resets your project automatically.
        </p>
      </section>

      <section className="role-cards-grid" aria-label="Demo role choices">
        <article className="panel role-card role-card--freelancer">
          <div className="role-card-top">
            <span className="role-pill role-pill--freelancer">FREELANCER WORKSPACE</span>
            <h2 className="role-card-title">Continue as Freelancer</h2>
            <p className="role-card-desc">
              Manage projects, analyse client requests, prepare briefs and review incoming
              responses.
            </p>
          </div>
          <div className="role-card-actions">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => onNavigate(ROUTES.freelancer)}
            >
              LOGIN AS FREELANCER
            </button>
          </div>
        </article>

        <article className="panel role-card role-card--client">
          <div className="role-card-top">
            <span className="role-pill role-pill--client">CLIENT PORTAL</span>
            <h2 className="role-card-title">Continue as Client</h2>
            <p className="role-card-desc">
              Review a project brief, answer clarification questions and provide feedback.
            </p>
          </div>
          <div className="role-card-actions">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => onNavigate(ROUTES.client)}
            >
              LOGIN AS CLIENT
            </button>
          </div>
        </article>
      </section>

      <section
        className="panel demo-privacy-panel"
        aria-label="Demo privacy and controls"
      >
        <div>
          <h2 style={{ fontSize: '1.05rem', marginBottom: '0.25rem' }}>
            Local Demo Data &amp; Controls
          </h2>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-muted)' }}>
            All project drafts, questions, client replies, and feedback stay inside your
            browser&apos;s <code>localStorage</code>. Nothing is transmitted to a server
            unless you explicitly enable optional AI assist.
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
          <button type="button" className="btn btn-secondary" onClick={onResetDemo}>
            Reset demo
          </button>
        </div>
      </section>
    </main>
  );
}
