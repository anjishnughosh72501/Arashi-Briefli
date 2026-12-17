export type AppRoute = 'landing' | 'demo' | 'freelancer' | 'client' | 'not-found';

export const ROUTES = {
  landing: '/',
  demo: '/demo',
  freelancer: '/demo/freelancer',
  client: '/demo/client',
} as const;

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '') || '/';
}

export function parseRoute(pathname: string): AppRoute {
  const clean = normalizePathname(pathname);
  switch (clean) {
    case '/':
      return 'landing';
    case '/demo':
      return 'demo';
    case '/demo/freelancer':
      return 'freelancer';
    case '/demo/client':
      return 'client';
    default:
      return 'not-found';
  }
}

export function navigateTo(path: string): void {
  const target = normalizePathname(path);
  if (typeof window === 'undefined') return;
  if (normalizePathname(window.location.pathname) !== target) {
    window.history.pushState({}, '', target);
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'auto' });
}
