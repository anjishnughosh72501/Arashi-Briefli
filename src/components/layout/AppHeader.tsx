import { useEffect, useState } from 'react';
import type { ThemeMode } from '../../hooks/useTheme';
import { ROUTES, type AppRoute } from '../../navigation/routes';
import { ThemeToggle } from '../ui/ThemeToggle';

interface AppHeaderProps {
  route: AppRoute;
  isDemoRoute: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
}

function BrandMark() {
  return (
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
  );
}

export function AppHeader({
  route,
  isDemoRoute,
  theme,
  onToggleTheme,
  onNavigate,
}: AppHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [route]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  const handleNavClick = (path: string) => {
    setMenuOpen(false);
    onNavigate(path);
  };

  const isLanding = route === 'landing';
  const isWorkspaceRoute = isDemoRoute || route === 'app' || route === 'sandbox';

  return (
    <header className={`app-header no-print${isWorkspaceRoute ? ' app-header--workspace' : ''}`}>
      <div className="app-header-inner">
        <div className="brand-group">
          <a
            href={ROUTES.landing}
            className="brand-link"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick(ROUTES.landing);
            }}
            aria-label="Briefli home"
          >
            <BrandMark />
            <span className="brand-title">Briefli</span>
          </a>

          {isDemoRoute && <span className="brand-badge">Interactive Demo</span>}
          {route === 'sandbox' && (
            <span className="brand-badge brand-badge--sim">Simulation Sandbox</span>
          )}
          {route === 'app' && <span className="brand-badge">Workspace</span>}
        </div>

        {/* Center / Primary Navigation */}
        {isLanding && (
          <nav className="header-center-nav" aria-label="Page sections">
            <a className="nav-link" href="#features">
              Features
            </a>
            <a className="nav-link" href="#how-it-works">
              How it works
            </a>
            <a className="nav-link" href="#privacy-limits">
              Privacy
            </a>
          </nav>
        )}

        <div className="header-controls">
          <nav className="header-nav" aria-label="Primary navigation">
            {isDemoRoute ? (
              <>
                <button
                  type="button"
                  className={`nav-link${route === 'freelancer' ? ' nav-link--active' : ''}`}
                  onClick={() => handleNavClick(ROUTES.freelancer)}
                >
                  Freelancer
                </button>
                <button
                  type="button"
                  className={`nav-link${route === 'client' ? ' nav-link--active' : ''}`}
                  onClick={() => handleNavClick(ROUTES.client)}
                >
                  Client
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm btn-pill"
                  onClick={() => handleNavClick(ROUTES.demo)}
                >
                  Switch role
                </button>
                <button
                  type="button"
                  className="nav-link"
                  onClick={() => handleNavClick(ROUTES.landing)}
                >
                  Home
                </button>
              </>
            ) : route === 'app' ? (
              <>
                <button
                  type="button"
                  className="nav-link"
                  onClick={() => handleNavClick(ROUTES.demo)}
                >
                  Demo
                </button>
                <button
                  type="button"
                  className="nav-link"
                  onClick={() => handleNavClick(ROUTES.privacy)}
                >
                  Privacy
                </button>
              </>
            ) : route === 'sandbox' ? (
              <>
                <button
                  type="button"
                  className="nav-link"
                  onClick={() => handleNavClick(ROUTES.landing)}
                >
                  Home
                </button>
                <button
                  type="button"
                  className="nav-link"
                  onClick={() => handleNavClick(ROUTES.privacy)}
                >
                  Privacy
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm btn-pill"
                  onClick={() => handleNavClick(ROUTES.demo)}
                >
                  Try Briefli
                </button>
              </>
            ) : (
              <>
                {!isLanding && (
                  <>
                    <button
                      type="button"
                      className="nav-link"
                      onClick={() => handleNavClick(ROUTES.landing)}
                    >
                      Home
                    </button>
                    <button
                      type="button"
                      className={`nav-link${route === 'privacy' ? ' nav-link--active' : ''}`}
                      onClick={() => handleNavClick(ROUTES.privacy)}
                    >
                      Privacy
                    </button>
                  </>
                )}
                {route !== 'auth' && route !== 'invite' && (
                  <button
                    type="button"
                    className="nav-link"
                    onClick={() => handleNavClick(ROUTES.auth)}
                  >
                    Sign in
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary btn-sm btn-pill"
                  onClick={() => handleNavClick(ROUTES.demo)}
                >
                  Try Briefli
                </button>
              </>
            )}
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </nav>

          <div className="header-mobile-actions">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            {!isDemoRoute && route !== 'app' && (
              <button
                type="button"
                className="btn btn-primary btn-sm btn-pill"
                onClick={() => handleNavClick(ROUTES.demo)}
              >
                Try Briefli
              </button>
            )}
            <button
              type="button"
              className="mobile-menu-btn"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {menuOpen ? (
                  <>
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </>
                ) : (
                  <>
                    <line x1="4" y1="7" x2="20" y2="7" />
                    <line x1="4" y1="12" x2="20" y2="12" />
                    <line x1="4" y1="17" x2="20" y2="17" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          className="mobile-nav-drawer ui-surface--glass"
          aria-label="Mobile navigation"
        >
          {isLanding && (
            <>
              <a
                className="mobile-nav-link"
                href="#features"
                onClick={() => setMenuOpen(false)}
              >
                Features
              </a>
              <a
                className="mobile-nav-link"
                href="#how-it-works"
                onClick={() => setMenuOpen(false)}
              >
                How it works
              </a>
              <a
                className="mobile-nav-link"
                href="#privacy-limits"
                onClick={() => setMenuOpen(false)}
              >
                Privacy
              </a>
            </>
          )}
          {isDemoRoute ? (
            <>
              <button
                type="button"
                className={`mobile-nav-btn${route === 'freelancer' ? ' mobile-nav-btn--active' : ''}`}
                onClick={() => handleNavClick(ROUTES.freelancer)}
              >
                Freelancer workspace
              </button>
              <button
                type="button"
                className={`mobile-nav-btn${route === 'client' ? ' mobile-nav-btn--active' : ''}`}
                onClick={() => handleNavClick(ROUTES.client)}
              >
                Client portal
              </button>
              <button
                type="button"
                className="mobile-nav-btn"
                onClick={() => handleNavClick(ROUTES.demo)}
              >
                Switch role
              </button>
              <button
                type="button"
                className="mobile-nav-btn"
                onClick={() => handleNavClick(ROUTES.landing)}
              >
                Home
              </button>
            </>
          ) : (
            <>
              {!isLanding && (
                <button
                  type="button"
                  className="mobile-nav-btn"
                  onClick={() => handleNavClick(ROUTES.landing)}
                >
                  Home
                </button>
              )}
              <button
                type="button"
                className="mobile-nav-btn"
                onClick={() => handleNavClick(ROUTES.privacy)}
              >
                Privacy &amp; AI Disclosure
              </button>
              {route !== 'auth' && route !== 'invite' && (
                <button
                  type="button"
                  className="mobile-nav-btn"
                  onClick={() => handleNavClick(ROUTES.auth)}
                >
                  Sign in
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleNavClick(ROUTES.demo)}
              >
                Try Briefli
              </button>
            </>
          )}
        </nav>
      )}
    </header>
  );
}
