import { ROUTES, navigateTo } from '../../navigation/routes';

export function AppFooter() {
  const go = (path: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    navigateTo(path);
  };

  return (
    <footer className="site-footer no-print">
      <div className="site-footer-inner">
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
                className="site-footer-mark"
              >
                <path fill="currentColor" d="M 32 32 H 152 V 64 H 64 V 152 H 32 Z" />
                <path fill="currentColor" d="M 224 224 H 104 V 192 H 192 V 104 H 224 Z" />
                <rect x="104" y="104" width="48" height="48" rx="8" fill="var(--highlighter)" />
              </svg>
              <span>Briefli</span>
            </div>
            <p className="site-footer-copy">
              Turn scattered client messages into clear, structured project agreements before
              committing to work.
            </p>
          </div>

          <div className="site-footer-col">
            <h3 className="site-footer-heading">Product</h3>
            <ul className="site-footer-list">
              <li>
                <a href={ROUTES.demo} onClick={go(ROUTES.demo)}>
                  Interactive demo
                </a>
              </li>
              <li>
                <a href={ROUTES.freelancer} onClick={go(ROUTES.freelancer)}>
                  Freelancer workspace
                </a>
              </li>
              <li>
                <a href={ROUTES.client} onClick={go(ROUTES.client)}>
                  Client portal
                </a>
              </li>
              <li>
                <a href={ROUTES.auth} onClick={go(ROUTES.auth)}>
                  Sign in / Workspace
                </a>
              </li>
            </ul>
          </div>

          <div className="site-footer-col">
            <h3 className="site-footer-heading">Trust &amp; Evaluation</h3>
            <ul className="site-footer-list">
              <li>
                <a href={ROUTES.privacy} onClick={go(ROUTES.privacy)}>
                  Privacy, Deletion &amp; AI Disclosure
                </a>
              </li>
              <li>
                <a href={ROUTES.sandbox} onClick={go(ROUTES.sandbox)}>
                  Evaluation Sandbox
                </a>
              </li>
            </ul>
            <p className="site-footer-note">
              English-first scoping and drafting aid — not a binding contract or legal advice.
            </p>
          </div>
        </div>

        <div className="site-footer-bottom">
          <span>&copy; 2026 Briefli. Clarity before commitment.</span>
        </div>
      </div>
    </footer>
  );
}
