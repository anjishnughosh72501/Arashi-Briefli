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

export function getRouteTitle(route: AppRoute): string {
  switch (route) {
    case 'landing':
      return 'Briefli — From vague requests to clear agreements';
    case 'demo':
      return 'Choose a perspective — Briefli';
    case 'freelancer':
      return 'Freelancer workspace — Briefli';
    case 'client':
      return 'Client portal — Briefli';
    case 'not-found':
      return 'Page not found — Briefli';
  }
}

export const NAVIGATE_EVENT = 'briefli:navigate';

export function navigateTo(path: string): void {
  const target = normalizePathname(path);
  if (typeof window === 'undefined') return;
  if (normalizePathname(window.location.pathname) !== target) {
    window.history.pushState({}, '', target);
  }
  window.dispatchEvent(new CustomEvent(NAVIGATE_EVENT, { detail: { path: target } }));
}
