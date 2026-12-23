export type AppRoute =
  | 'landing'
  | 'auth'
  | 'invite'
  | 'app'
  | 'sandbox'
  | 'privacy'
  | 'demo'
  | 'freelancer'
  | 'client'
  | 'not-found';

export const ROUTES = {
  landing: '/',
  auth: '/auth',
  invite: '/invite',
  app: '/app',
  sandbox: '/sandbox',
  privacy: '/privacy',
  demo: '/demo',
  freelancer: '/demo/freelancer',
  client: '/demo/client',
} as const;

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const [pathOnly] = pathname.split('?');
  return (pathOnly || '/').replace(/\/+$/, '') || '/';
}

export function parseRoute(pathname: string): AppRoute {
  const clean = normalizePathname(pathname);
  switch (clean) {
    case '/':
      return 'landing';
    case '/auth':
      return 'auth';
    case '/invite':
      return 'invite';
    case '/app':
      return 'app';
    case '/sandbox':
      return 'sandbox';
    case '/privacy':
      return 'privacy';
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
    case 'auth':
      return 'Sign in or register — Briefli';
    case 'invite':
      return 'Accept project invitation — Briefli';
    case 'app':
      return 'Workspace — Briefli';
    case 'sandbox':
      return 'Judge Sandbox (Simulation) — Briefli';
    case 'privacy':
      return 'Privacy, Deletion & AI Disclosure — Briefli';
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
  if (typeof window === 'undefined') return;
  const [rawPath, rawSearch] = path.split('?');
  const targetPath = normalizePathname(rawPath || '/');
  const fullTarget = rawSearch ? `${targetPath}?${rawSearch}` : targetPath;
  const currentFull = `${normalizePathname(window.location.pathname)}${window.location.search}`;
  if (currentFull !== fullTarget) {
    window.history.pushState({}, '', fullTarget);
  }
  window.dispatchEvent(new CustomEvent(NAVIGATE_EVENT, { detail: { path: fullTarget } }));
}
