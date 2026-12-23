import { ROUTES, navigateTo } from '../../navigation/routes';

export function AppFooter() {
  return (
    <footer className="site-footer no-print">
      <div className="site-footer-grid">
        <div>
          <div className="site-footer-title">Briefli</div>
          <p style={{ margin: 0 }}>
            From vague requests to clear agreements. Evidence-backed project scoping for
            freelancers and clients.
          </p>
        </div>
        <div>
          <div className="site-footer-title">Platform &amp; Privacy</div>
          <p style={{ margin: 0 }}>
            Authenticated workspaces use PostgreSQL + Row-Level Security.{' '}
            <a
              href={ROUTES.privacy}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(ROUTES.privacy);
              }}
            >
              Privacy, Deletion &amp; AI Disclosure
            </a>
            {' · '}
            <a
              href={ROUTES.sandbox}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(ROUTES.sandbox);
              }}
            >
              Judge Sandbox
            </a>
          </p>
        </div>
        <div>
          <div className="site-footer-title">Limitations &amp; Notice</div>
          <p style={{ margin: 0 }}>
            English-first analysis rules. Drafting aid, not a contract or legal advice.
            <br />
            &copy; 2026 Briefli.
          </p>
        </div>
      </div>
    </footer>
  );
}
