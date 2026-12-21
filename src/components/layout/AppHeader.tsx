import { ROUTES, type AppRoute } from '../../navigation/routes';

interface AppHeaderProps {
  route: AppRoute;
  isDemoRoute: boolean;
  onNavigate: (path: string) => void;
}

export function AppHeader({ route, isDemoRoute, onNavigate }: AppHeaderProps) {
  return (
    <header className="app-header no-print">
      <div className="brand-group">
        <button
          type="button"
          className="brand-link"
          onClick={() => onNavigate(ROUTES.landing)}
          aria-label="Briefli home"
        >
          <span className="brand-mark" aria-hidden="true">
            <svg
              width="26"
              height="26"
              viewBox="0 0 256 256"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path fill="currentColor" d="M 32 32 H 152 V 64 H 64 V 152 H 32 Z" />
              <path fill="currentColor" d="M 224 224 H 104 V 192 H 192 V 104 H 224 Z" />
              <rect x="104" y="104" width="48" height="48" rx="8" fill="var(--highlighter)" />
            </svg>
          </span>
          <span className="brand-title">Briefli</span>
        </button>
        {isDemoRoute && (
          <span className="brand-badge">From vague requests to clear agreements</span>
        )}
      </div>

      <nav className="header-nav" aria-label="Primary navigation">
        {route === 'landing' && (
          <>
            <a className="nav-link" href="#how-it-works">
              How it works
            </a>
            <a className="nav-link" href="#features">
              Features
            </a>
            <a className="nav-link" href="#about">
              About
            </a>
          </>
        )}
        {route === 'freelancer' && (
          <span className="role-pill role-pill--freelancer">Freelancer</span>
        )}
        {route === 'client' && (
          <span className="role-pill role-pill--client">Client</span>
        )}
        {isDemoRoute ? (
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm btn-pill"
              onClick={() => onNavigate(ROUTES.demo)}
            >
              Switch role
            </button>
            <button
              type="button"
              className="nav-link"
              onClick={() => onNavigate(ROUTES.landing)}
            >
              Landing page
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-sm btn-pill"
            onClick={() => onNavigate(ROUTES.demo)}
          >
            Enter demo
          </button>
        )}
      </nav>
    </header>
  );
}
