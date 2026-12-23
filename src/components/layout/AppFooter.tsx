import { ROUTES, navigateTo } from '../../navigation/routes';

export function AppFooter() {
  return (
    <footer className="site-footer no-print">
      <div className="site-footer-grid">
        <div className="site-footer-brand">
          <div className="site-footer-title">
            <svg
              width="20"
              height="20"
              viewBox="0 0 256 256"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              style={{ color: 'var(--accent-text)' }}
            >
              <path fill="currentColor" d="M 32 32 H 152 V 64 H 64 V 152 H 32 Z" />
              <path fill="currentColor" d="M 224 224 H 104 V 192 H 192 V 104 H 224 Z" />
              <rect
                x="104"
                y="104"
                width="48"
                height="48"
                rx="8"
                fill="var(--highlighter)"
              />
            </svg>
            <span>Briefli</span>
          </div>
          <span className="site-footer-tagline">Clarity before commitment</span>
          <p style={{ margin: 0 }}>
            Turn vague client requests into evidence-backed project briefs, prioritised
            clarification questions, and send-ready project packs.
          </p>
        </div>

        <div>
          <div className="site-footer-title">Platform &amp; Privacy</div>
          <p style={{ margin: 0 }}>
            Authenticated workspaces use PostgreSQL with Row-Level Security. Demo workspaces
            stay locally in your browser.
          </p>
          <div className="site-footer-links">
            <a
              href={ROUTES.privacy}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(ROUTES.privacy);
              }}
            >
              Privacy, Deletion &amp; AI Disclosure
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={ROUTES.sandbox}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(ROUTES.sandbox);
              }}
            >
              Judge Sandbox
            </a>
          </div>
        </div>

        <div>
          <div className="site-footer-title">Limitations &amp; Notice</div>
          <p style={{ margin: 0 }}>
            English-first deterministic analysis rules. Structured scoping and drafting
            aid—not a contract or legal advice.
            <br />
            &copy; 2026 Briefli.
          </p>
        </div>
      </div>
    </footer>
  );
}
