import { ROUTES } from '../navigation/routes';

interface NotFoundViewProps {
  pathname: string;
  onNavigate: (path: string) => void;
}

export function NotFoundView({ pathname, onNavigate }: NotFoundViewProps) {
  return (
    <main className="shell-container shell-centered">
      <section className="panel not-found-card" aria-labelledby="not-found-title">
        <span className="brand-badge">404 · Page not found</span>
        <h1 id="not-found-title" className="not-found-title">
          This Briefli page does not exist.
        </h1>
        <p className="not-found-copy">
          The route <code>{pathname || '/'}</code> is not a valid Briefli view. Choose one
          of the supported demonstration paths below.
        </p>
        <div className="not-found-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate(ROUTES.landing)}
          >
            Back to landing page
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate(ROUTES.demo)}
          >
            Enter demo selector
          </button>
        </div>
      </section>
    </main>
  );
}
