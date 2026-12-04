import { useEffect, useMemo } from 'react';
import type { ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { learnerSession } from '../api/onboardingStore';
import { accessStore, featureConfigStore, orgStore, prefsStore } from '../api/stores';
import { useStore } from '../api/persistedStore';
import { evaluate } from '../access/engine';
import { isExternal } from '../org/rules';
import { effectiveConfig, organizationFeatureConfig } from '../features/effective';
import { resolveFeature } from '../features/resolve';
import { PortalContext } from './portalContext';
import type { PortalContextValue } from './portalContext';
import { defaultPathFor } from './paths';
import NotFoundPage from '../../panels/institution/features/portal/pages/NotFoundPage';

/** Reads the organization or institution from the URL and offers it, with the person and the rules, to every page below. */
export default function PortalProvider({ scope, children }: { scope: 'inst' | 'org'; children: ReactNode }) {
  const params = useParams();
  const navigate = useNavigate();
  const { organizations, institutions } = useStore(orgStore);
  const configs = useStore(featureConfigStore);
  const { roles, personas } = useStore(accessStore);
  const prefs = useStore(prefsStore);
  const learner = useStore(learnerSession);

  const inst = scope === 'inst' ? institutions.find((candidate) => candidate.id === params.instId) ?? null : null;
  const org = scope === 'inst' ? organizations.find((candidate) => candidate.id === inst?.orgId) : organizations.find((candidate) => candidate.id === params.orgId);
  const persona = personas.find((candidate) => candidate.id === prefs.personaId) ?? personas[0];

  // Remember the last place, so old links and the root address come back here.
  const currentInstId = inst?.id;
  const currentOrgId = org?.id;
  useEffect(() => {
    if (learner !== null) return;
    if (currentInstId && prefs.lastInstId !== currentInstId) prefsStore.set((previous) => ({ ...previous, lastInstId: currentInstId, lastOrgId: currentOrgId ?? null }));
    else if (!currentInstId && currentOrgId && prefs.lastOrgId !== currentOrgId) prefsStore.set((previous) => ({ ...previous, lastOrgId: currentOrgId }));
  }, [currentInstId, currentOrgId, learner, prefs.lastInstId, prefs.lastOrgId]);

  const value = useMemo<PortalContextValue | null>(() => {
    if (!org || (scope === 'inst' && !inst)) return null;
    const config = inst ? effectiveConfig(configs, organizations, inst) : null;
    const featureConfig = config ?? organizationFeatureConfig(configs, org.id);
    const place = { orgId: org.id, instId: inst?.id, external: inst ? isExternal(inst) : undefined };
    const base = scope === 'inst' ? `/inst/${inst?.id}` : `/org/${org.id}`;
    const checkFeature = (permission: string, targetConfig: typeof featureConfig, profile: typeof inst) =>
      resolveFeature(targetConfig, profile?.profile ?? null, permission.slice(0, permission.lastIndexOf('.')));
    return {
      scope,
      org,
      inst,
      place,
      persona,
      personas,
      roles,
      organizations,
      institutions,
      featureConfig: config,
      feature: (key) => resolveFeature(featureConfig, inst?.profile ?? null, key),
      can: (permission) => {
        const availability = checkFeature(permission, featureConfig, inst);
        return availability.available ? evaluate(persona, roles, permission, place) : { allowed: false, detail: availability.detail ?? 'This feature is unavailable.' };
      },
      canIn: (permission, instId) => {
        const target = institutions.find((candidate) => candidate.id === instId);
        if (!target) return { allowed: false, reason: 'no_membership', detail: 'This institution does not exist.' };
        const availability = checkFeature(permission, effectiveConfig(configs, organizations, target), target);
        if (!availability.available) return { allowed: false, detail: availability.detail ?? 'This feature is unavailable.' };
        return evaluate(persona, roles, permission, { orgId: target.orgId, instId: target.id, external: isExternal(target) });
      },
      path: (sub) => (sub ? `${base}/${sub.replace(/^\//, '')}` : base),
      campusId: inst ? prefs.campusByInst[inst.id] ?? 'all' : 'all',
      setCampus: (campusId) => {
        if (inst) prefsStore.set((previous) => ({ ...previous, campusByInst: { ...previous.campusByInst, [inst.id]: campusId } }));
      },
      sessionId: prefs.sessionId,
      setSession: (sessionId) => prefsStore.set((previous) => ({ ...previous, sessionId })),
      regionKey: `${prefs.locale}|${prefs.timeZone}|${prefs.currency}`,
      switchPersona: (personaId) => {
        if (persona.onboardingApplicationId) return;
        const next = personas.find((candidate) => candidate.id === personaId);
        if (!next) return;
        prefsStore.set((previous) => ({ ...previous, personaId }));
        navigate(defaultPathFor(next, organizations, institutions));
      },
    };
  }, [scope, org, inst, persona, personas, roles, organizations, institutions, configs, prefs.campusByInst, prefs.sessionId, prefs.locale, prefs.timeZone, prefs.currency, navigate]);

  if (learner !== null) return <Navigate to={learner ? '/learn' : '/auth/login'} replace />;
  if (!value) return <NotFoundPage standalone />;
  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}
