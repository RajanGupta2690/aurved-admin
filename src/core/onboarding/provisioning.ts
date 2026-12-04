import type { ApplicationEvent } from './verification';
import { applicationStatus } from './verification';
import { customerPlanEntitlements, customerProfile, planReleaseProblem, planSelectionProblem } from './customerPlan';
import type { InstitutionApplication } from '../api/onboardingStore';
import type { Actor, Snapshot } from '../org/model';
import { PLATFORM_CONFIG_KEY } from '../platform/featureRollout';
import { createInstitution, record } from '../org/ops';

type ProvisionResult = { ok: false; error: string } | { ok: true; snap: Snapshot; application: InstitutionApplication };
type PlanResult = ProvisionResult;

export interface ActivationDetails {
  city: string;
  country: string;
  registrationNo?: string;
  selection: string[];
}

function withPlan(snap: Snapshot, application: InstitutionApplication, instId: string, selection: string[]): Snapshot {
  const institution = snap.orgs.institutions.find((item) => item.id === instId);
  if (!institution) return snap;
  const entitlements = customerPlanEntitlements(application.type, selection);
  const apply = (id: string) => ({ ...(snap.features[id] ?? { policy: {}, local: {} }), entitlements });
  return {
    ...snap,
    features: {
      ...snap.features,
      [instId]: apply(instId),
      ...(institution.profile === 'university' ? { [institution.orgId]: apply(institution.orgId) } : {}),
    },
  };
}

export function provisionApplication(snap: Snapshot, application: InstitutionApplication, details: ActivationDetails,
  actor: Actor, now: string): ProvisionResult {
  if (applicationStatus(application) !== 'verified' || !application.verification) return { ok: false, error: 'Verify the application before activation.' };
  const invalidPlan = planSelectionProblem(application.type, details.selection)
    ?? planReleaseProblem(application.type, details.selection, snap.features[PLATFORM_CONFIG_KEY]?.releases ?? {}, []);
  if (invalidPlan) return { ok: false, error: invalidPlan };
  if (!details.city.trim() || !details.country.trim()) return { ok: false, error: 'Enter the city and country for the workspace.' };

  const ownerId = `p-owner-${application.id}`;
  const existingOwner = snap.access.personas.find((person) => person.id === ownerId);
  const existingId = existingOwner?.memberships.find((membership) => membership.scope.type === 'inst')?.scope.id;
  const existing = snap.orgs.institutions.find((institution) => institution.id === existingId || institution.onboardingApplicationId === application.id);
  const name = application.institutionName.trim();
  const profile = customerProfile(application.type);
  const year = Number(now.slice(0, 4));
  const created = existing ? { ok: true as const, snap, instId: existing.id, orgId: existing.orgId } : createInstitution(snap, {
    mode: 'independent', profile, name, shortName: name, country: details.country, city: details.city,
    registrationNo: details.registrationNo, board: application.authority?.canonical ?? 'To be configured', gradingScheme: 'percentage', medium: 'English', stages: [],
    campuses: [{ name: 'Main campus', city: details.city }],
    session: { label: `${year} Demo session`, start: `${year}-01-01`, end: `${year}-12-31`, system: profile === 'college' || profile === 'university' ? 'semester' : 'annual' },
  }, actor, now);
  if (!created.ok) return created;
  const { instId, orgId } = created;
  let next = withPlan(created.snap, application, instId, details.selection);
  const renewsOn = new Date(now.slice(0, 10) + 'T00:00:00Z');
  renewsOn.setUTCDate(renewsOn.getUTCDate() + (application.cycle === 'annual' ? 365 : 30));
  next = {
    ...next,
    orgs: { ...next.orgs, institutions: next.orgs.institutions.map((institution) => institution.id === instId
      ? { ...institution, email: application.email, headName: application.name, onboardingApplicationId: application.id } : institution) },
    access: { ...next.access, personas: existingOwner ? next.access.personas : [...next.access.personas, {
      id: ownerId, name: application.name, title: 'Institution owner', email: application.email, onboardingApplicationId: application.id,
      memberships: [
        { scope: { type: 'inst', id: instId }, roleIds: ['inst_admin'] },
        ...(profile === 'university' ? [{ scope: { type: 'org' as const, id: orgId }, roleIds: ['org_admin'] }] : []),
      ],
    }] },
    world: { ...next.world, billing: {
      ...next.world.billing,
      [orgId]: next.world.billing[orgId] ?? {
        plan: 'Custom feature plan', cycle: application.cycle, renewsOn: renewsOn.toISOString().slice(0, 10),
        institutionsIncluded: 1, studentSeats: 100, studentsUsed: 0, currency: 'INR', invoices: [], upgradeRequests: [],
      },
    } },
  };
  const event: ApplicationEvent = {
    title: 'Workspace activated and handed over', by: actor.name, at: now,
    plan: { before: [], after: [...details.selection] },
  };
  return {
    ok: true,
    snap: record(next, { orgId, instId, kind: 'institution', summary: event.title }, actor, now),
    application: { ...application, city: details.city.trim(), country: details.country.trim(), registrationNo: details.registrationNo?.trim(),
      verification: { ...application.verification, status: 'active', instId, ownerId, plan: [...details.selection],
        events: [...application.verification.events, event] } },
  };
}

export function updateApplicationPlan(snap: Snapshot, application: InstitutionApplication, selection: string[], reason: string,
  actor: Actor, now: string): PlanResult {
  const verification = application.verification;
  const inst = snap.orgs.institutions.find((item) => item.id === verification?.instId);
  if (verification?.status !== 'active' || !inst) return { ok: false, error: 'Activate the institution before changing its plan.' };
  const invalid = planSelectionProblem(application.type, selection)
    ?? planReleaseProblem(application.type, selection, snap.features[PLATFORM_CONFIG_KEY]?.releases ?? {}, [inst.id, inst.orgId]);
  if (invalid) return { ok: false, error: invalid };
  if (!reason.trim()) return { ok: false, error: 'Enter the reason for this feature decision.' };
  const before = verification.plan ?? [];
  if (before.length === selection.length && before.every((id) => selection.includes(id))) return { ok: false, error: 'The active feature selection is already the same.' };
  const event: ApplicationEvent = {
    title: 'Feature plan updated', by: actor.name, at: now, note: reason.trim(),
    plan: { before, after: [...selection] },
  };
  const next = withPlan(snap, application, inst.id, selection);
  return {
    ok: true,
    snap: record(next, { orgId: inst.orgId, instId: inst.id, kind: 'feature', summary: `Feature plan updated. ${event.note}` }, actor, now),
    application: { ...application, verification: { ...verification, plan: [...selection], events: [...verification.events, event] } },
  };
}
