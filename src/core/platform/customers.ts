import { featureConfigStore } from '../api/stores';
import { getApplication, saveApplication } from '../api/onboardingStore';
import { commit, snapshot } from '../api/worldStore';
import { customerPlanEntitlements, planReleaseProblem, planSelectionProblem } from '../onboarding/customerPlan';
import { isExternal } from '../org/rules';
import { record, setInstitutionStatus } from '../org/ops';
import type { Institution } from '../org/types';
import type { BillingInfo } from '../org/model';
import { getFeature } from '../features/registry';
import { OPEN_CONFIG } from '../features/effective';
import { PLATFORM_CONFIG_KEY } from './featureRollout';
import type { ReleaseStatus } from './featureRollout';
import { logPlatform } from './platformAudit';
import { PLATFORM_REVIEWER } from './operators';
import type { CustomerType } from '../../shared/plans/catalogue';

const fail = (error: string) => ({ ok: false as const, error });
const success = { ok: true as const };
const now = () => new Date().toISOString();

export function setCustomerStatus(instId: string, status: 'active' | 'suspended' | 'archived', reason: string) {
  if (!reason.trim()) return fail('Enter the reason for the status change.');
  const result = setInstitutionStatus(snapshot(), instId, status, PLATFORM_REVIEWER, now(), reason);
  if (!result.ok) return result;
  const next = result.snap;
  const inst = next.orgs.institutions.find((item) => item.id === instId)!;
  commit({ ...next, orgs: { ...next.orgs, institutions: next.orgs.institutions.map((item) => item.id === instId
    ? { ...item, platformStatus: status === 'active' ? undefined : status } : item) } });
  logPlatform('Institutions', inst.name, 'Workspace ' + status, reason.trim());
  return success;
}

export interface CustomerBillingInput {
  plan: string;
  selection: string[];
  cycle: BillingInfo['cycle'];
  seats: number;
  reason: string;
}

export function saveCustomerBilling(instId: string, input: CustomerBillingInput, actualUsed = 0) {
  const state = snapshot();
  const inst = state.orgs.institutions.find((item) => item.id === instId);
  if (!inst || inst.status !== 'active') return fail('Choose an active institution.');
  const app = inst.onboardingApplicationId ? getApplication(inst.onboardingApplicationId) : undefined;
  const type: CustomerType = app?.type ?? inst.profile;
  const planError = planSelectionProblem(type, input.selection) ?? planReleaseProblem(type, input.selection,
    state.features[PLATFORM_CONFIG_KEY]?.releases ?? {}, isExternal(inst) ? [inst.id] : [inst.id, inst.orgId]);
  if (planError) return fail(planError);
  if (!input.plan.trim() || !input.reason.trim()) return fail('Enter a plan name and a reason.');
  if (!Number.isSafeInteger(input.seats) || input.seats < Math.max(1, actualUsed)) return fail('The seat limit must cover current usage.');

  const old = state.world.billing[inst.orgId];
  const entitlements = customerPlanEntitlements(type, input.selection);
  const org = state.orgs.organizations.find((item) => item.id === inst.orgId);
  const renews = new Date();
  renews.setUTCDate(renews.getUTCDate() + (input.cycle === 'annual' ? 365 : 30));
  const billing: BillingInfo = {
    ...(old ?? { currency: 'INR', invoices: [], upgradeRequests: [] }), plan: input.plan.trim(), featureSelection: [...input.selection], cycle: input.cycle,
    renewsOn: old?.cycle === input.cycle ? old.renewsOn : renews.toISOString().slice(0, 10),
    institutionsIncluded: state.orgs.institutions.filter((item) => item.orgId === inst.orgId && item.status !== 'archived').length,
    studentSeats: input.seats, studentsUsed: actualUsed,
  };

  const apply = (id: string) => ({ ...(state.features[id] ?? OPEN_CONFIG), entitlements });
  const configured = {
    ...state,
    world: { ...state.world, billing: { ...state.world.billing, [inst.orgId]: billing } },
    features: { ...state.features, [instId]: apply(instId),
      ...(org && !org.implicit && inst.profile === 'university' ? { [org.id]: apply(org.id) } : {}) },
  };
  const summary = `Assigned ${billing.plan}, ${billing.cycle}, ${billing.studentSeats} seats.`;
  commit(record(configured, { orgId: inst.orgId, instId, kind: 'billing', summary, reason: input.reason.trim() }, PLATFORM_REVIEWER, now()));
  if (app?.verification?.status === 'active') {
    saveApplication({ ...app, verification: {
      ...app.verification, plan: [...input.selection],
      events: [...app.verification.events, { title: 'Package and limits updated', at: now(), by: PLATFORM_REVIEWER.name,
        note: `${summary} ${input.reason.trim()}`, plan: { before: app.verification.plan ?? [], after: [...input.selection] } }],
    } });
  }
  logPlatform('Packages', inst.name, summary, input.reason.trim());
  return success;
}

export function setFeatureRelease(key: string, status: ReleaseStatus, targets: string[], reason: string, institutions: Institution[], organizationIds: string[]) {
  const feature = getFeature(key);
  if (!feature) return fail('Choose a feature from the catalogue.');
  if (!reason.trim()) return fail('Enter the reason for the release change.');
  if (status === 'beta' && (!targets.length || targets.some((id) => !institutions.some((item) => item.id === id) && !organizationIds.includes(id)))) {
    return fail('Select at least one existing audience for beta.');
  }
  featureConfigStore.set((previous) => {
    const platform = previous[PLATFORM_CONFIG_KEY] ?? OPEN_CONFIG;
    return { ...previous, [PLATFORM_CONFIG_KEY]: { ...platform, releases: { ...platform.releases,
      [key]: { status, targets: status === 'beta' ? [...new Set(targets)] : [], reason: reason.trim(), at: now() } },
    } };
  });
  logPlatform('Feature catalogue', feature.label, `Set ${status}`, reason.trim());
  return success;
}

export function decideSubscriptionRequest(instId: string, requestId: string, decision: 'approved' | 'rejected', input: CustomerBillingInput, actualUsed: number) {
  const state = snapshot();
  const inst = state.orgs.institutions.find((item) => item.id === instId && item.status === 'active');
  const ticket = inst && state.world.billing[inst.orgId]?.upgradeRequests.find((item) => item.id === requestId && !item.outcome);
  if (!inst || !ticket) return fail('This subscription request is no longer pending.');
  if (!input.reason.trim()) return fail('Enter the reason for the decision.');
  if (decision === 'approved') {
    const result = saveCustomerBilling(instId, { ...input, plan: ticket.toPlan }, actualUsed);
    if (!result.ok) return result;
  }
  const next = snapshot();
  const billing = next.world.billing[inst.orgId];
  commit({ ...next, world: { ...next.world, billing: { ...next.world.billing, [inst.orgId]: { ...billing,
    upgradeRequests: billing.upgradeRequests.map((item) => item.id === requestId ? { ...item, outcome: decision, decisionReason: input.reason.trim() } : item),
  } } } });
  logPlatform('Packages', inst.name, `Subscription request for ${ticket.toPlan} ${decision}`, input.reason.trim());
  return success;
}
