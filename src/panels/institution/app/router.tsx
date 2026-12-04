import { createBrowserRouter } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';
import { LEGACY_PATHS, ROUTES } from './registry';
import type { RouteDef } from './registry';
import PortalProvider from '../../../core/context/PortalProvider';
import Shell from '../layout/Shell';
import RouteGate from './RouteGate';
import { LegacyRedirect, RootRedirect } from './redirects';
import ErrorPage from '../features/portal/pages/ErrorPage';
import NotFoundPage from '../features/portal/pages/NotFoundPage';

/** Routes are built from the registry, so a screen cannot exist without its feature and permission. */
function children(scope: 'inst' | 'org'): RouteObject[] {
  const defs = ROUTES.filter((def: RouteDef) => def.scope === scope || def.scope === 'both');
  const mapped: RouteObject[] = defs.map((def) =>
    def.path === '' ? { index: true, element: <RouteGate def={def} /> } : { path: def.path, element: <RouteGate def={def} /> },
  );
  mapped.push({ path: '*', element: <NotFoundPage /> });
  return mapped;
}

export const router = createBrowserRouter(
  [
    ...['/', '/auth/login'].map((path): RouteObject => ({
      path,
      lazy: async () => ({ Component: (await import('../features/auth/pages/DemoLoginPage')).default }),
      errorElement: <ErrorPage />,
    })),
    { path: '/workspace', element: <RootRedirect />, errorElement: <ErrorPage /> },
    {
      path: '/auth/signup',
      lazy: async () => ({ Component: (await import('../features/auth/pages/InstitutionSignupPage')).default }),
      errorElement: <ErrorPage />,
    },
    {
      path: '/auth/request-status',
      lazy: async () => ({ Component: (await import('../features/auth/pages/RequestStatusPage')).default }),
      errorElement: <ErrorPage />,
    },
    {
      path: '/learn',
      lazy: async () => ({ Component: (await import('../features/learners/LearnerWorkspacePage')).default }),
      errorElement: <ErrorPage />,
    },
    ...['/auth/forgot-password', '/auth/reset-password', '/setup/institution'].map((path): RouteObject => ({
      path,
      lazy: async () => ({ Component: (await import('../features/auth/pages/SignInUnavailablePage')).default }),
      errorElement: <ErrorPage />,
    })),
    // Access denied
    {
      path: '/access-denied',
      lazy: async () => ({ Component: (await import('../features/auth/pages/AccessDeniedPage')).default }),
      errorElement: <ErrorPage />,
    },
    // Institution portal routes
    {
      path: '/inst/:instId',
      element: (
        <PortalProvider scope="inst">
          <Shell />
        </PortalProvider>
      ),
      errorElement: <ErrorPage />,
      children: children('inst'),
    },
    {
      path: '/org/:orgId',
      element: (
        <PortalProvider scope="org">
          <Shell />
        </PortalProvider>
      ),
      errorElement: <ErrorPage />,
      children: children('org'),
    },
    ...LEGACY_PATHS.map((path): RouteObject => ({ path, element: <LegacyRedirect />, errorElement: <ErrorPage /> })),
    { path: '*', element: <NotFoundPage standalone /> },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
);
