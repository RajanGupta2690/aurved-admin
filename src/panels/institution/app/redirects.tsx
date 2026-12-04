import { Navigate, useLocation } from 'react-router-dom';
import { accessStore, orgStore, prefsStore } from '../../../core/api/stores';
import { useStore } from '../../../core/api/persistedStore';
import { defaultPathFor, reachableContexts } from '../../../core/context/paths';
import { DEFAULT_PERSONA_ID } from '../../../data/demo/access';
import { EmptyState } from '../../../shared/ui/Feedback';
import Button from '../../../shared/ui/Button';

function useStartPath(): string {
  const { organizations, institutions } = useStore(orgStore);
  const { personas } = useStore(accessStore);
  const prefs = useStore(prefsStore);
  const persona = personas.find((candidate) => candidate.id === prefs.personaId) ?? personas[0];
  if (!persona) return '/';
  const reachable = reachableContexts(persona, organizations, institutions);
  if (prefs.lastOrgId && reachable.organizations.some((org) => org.id === prefs.lastOrgId) && !reachable.institutions.some((inst) => inst.id === prefs.lastInstId)) {
    return `/org/${prefs.lastOrgId}`;
  }
  if (reachable.institutions.some((inst) => inst.id === prefs.lastInstId)) return `/inst/${prefs.lastInstId}`;
  return defaultPathFor(persona, organizations, institutions);
}

function NoWorkspace() {
  const { organizations, institutions } = useStore(orgStore);
  const { personas } = useStore(accessStore);
  const prefs = useStore(prefsStore);
  const alternate = personas.find((item) => item.id === DEFAULT_PERSONA_ID
    && item.id !== prefs.personaId && defaultPathFor(item, organizations, institutions) !== '/');
  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center p-6">
      <EmptyState asPageTitle title="No workspace available" description="This account has no organization or institution access."
        action={alternate && <Button variant="primary" onClick={() => prefsStore.set((previous) => ({ ...previous, personaId: alternate.id }))}>Open test administrator workspace</Button>} />
    </main>
  );
}

export function RootRedirect() {
  const start = useStartPath();
  return start === '/' ? <NoWorkspace /> : <Navigate to={start} replace />;
}

const institutionAliases: Record<string, string> = {
  '/homework': '/academics/homework',
  '/fees': '/finance/fees',
  '/academics/classes': '/academics/structure',
};

export function LegacyRedirect() {
  const { pathname, search, hash } = useLocation();
  const start = useStartPath();
  if (start === '/') return <Navigate to="/" replace />;
  const oldPath = pathname.replace(/\/$/, '');
  const shared = oldPath === '/profile' || oldPath === '/reports';
  const page = start.startsWith('/inst/') || shared
    ? institutionAliases[oldPath] ?? oldPath
    : oldPath === '/settings' ? '/profile' : '';
  return <Navigate to={`${start}${page}${search}${hash}`} replace />;
}
