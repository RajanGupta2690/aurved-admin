// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { InstitutionApplication } from '../api/onboardingStore';
import { snapshot } from '../api/worldStore';
import { evaluate } from '../access/engine';
import { resolveFeature } from '../features/resolve';
import { provisionApplication, updateApplicationPlan } from './provisioning';
import { applicationStatus, recordApplicationReview, resubmitApplication } from './verification';

const now = '2026-12-05T10:00:00.000Z';
const reviewer = { id: 'demo-reviewer', name: 'Demo reviewer' };
const application: InstitutionApplication = {
  id: 'application-1', submittedAt: now, role: 'owner', type: 'school', institutionName: 'Example School',
  name: 'Example Owner', email: 'owner@example.test', features: ['learners'], cycle: 'annual', documents: ['letter.pdf'],
};

const activation = { city: 'Pune', country: 'India', selection: ['learners'] };
function approve(input = application) {
  const result = recordApplicationReview(input, 'verified', ['verified'], '', reviewer.name, now);
  if (!result.ok) throw new Error(result.error);
  return result.application;
}

describe('institution verification', () => {
  it('retains document decisions and requires a replacement before resubmission', () => {
    expect(recordApplicationReview(application, 'verified', ['pending'], '', reviewer.name, now).ok).toBe(false);
    const correction = recordApplicationReview(application, 'changes_requested', ['replace'], 'Send the revised letter.', reviewer.name, now);
    if (!correction.ok) throw new Error(correction.error);
    expect(resubmitApplication(correction.application, 'Please review again.', [], now).ok).toBe(false);
    const resubmitted = resubmitApplication(correction.application, 'Attached.', [{ id: 'new', name: 'revised.pdf' }], now);
    if (!resubmitted.ok) throw new Error(resubmitted.error);
    expect(applicationStatus(resubmitted.application)).toBe('submitted');
    expect(resubmitted.application.verification?.events[0].documents).toEqual([{ name: 'letter.pdf', decision: 'replace' }]);
    expect(approve(resubmitted.application).verification?.events).toHaveLength(3);
  });

  it('requires a rejection reason and prevents activation after rejection', () => {
    expect(recordApplicationReview(application, 'rejected', ['pending'], '', reviewer.name, now).ok).toBe(false);
    const denied = recordApplicationReview(application, 'rejected', ['pending'], 'Missing approval', reviewer.name, now);
    if (!denied.ok) throw new Error(denied.error);
    expect(provisionApplication(snapshot(), denied.application, activation, reviewer, now).ok).toBe(false);
  });

  it('keeps coaching schedules independent of attendance, results and fees', () => {
    const verified = approve({ ...application, type: 'institute' });
    const result = provisionApplication(snapshot(), verified, { ...activation, selection: ['learners', 'coaching'] }, reviewer, now);
    if (!result.ok || !result.application.verification?.instId) throw new Error('Activation failed');
    const config = result.snap.features[result.application.verification.instId];
    expect(resolveFeature(config, 'institute', 'coaching.coachingbatches').available).toBe(true);
    for (const feature of ['coaching.coachingattendance', 'coaching.coachingscores', 'coaching.coachinginstalments']) {
      expect(resolveFeature(config, 'institute', feature).available).toBe(false);
    }
  });

  it.each([
    ['school', 'school', 'students.directory'],
    ['college', 'college', 'highereducation.higherapplications'],
    ['university', 'university', 'highereducation.higherapplications'],
    ['institute', 'institute', 'coaching.coachingenrolments'],
    ['tuition', 'institute', 'coaching.coachingenrolments'],
  ] as const)('activates a %s with a scoped owner and enforced feature selection', (type, profile, included) => {
    const state = snapshot();
    const verified = approve({ ...application, type });
    expect(provisionApplication(state, verified, { ...activation, selection: ['assessments'] }, reviewer, now).ok).toBe(false);
    const result = provisionApplication(state, verified, activation, reviewer, now);
    if (!result.ok || !result.application.verification) throw new Error('Activation failed');
    const { instId, ownerId } = result.application.verification;
    const inst = result.snap.orgs.institutions.find((item) => item.id === instId)!;
    const owner = result.snap.access.personas.find((item) => item.id === ownerId)!;
    expect(inst.profile).toBe(profile);
    expect(result.snap.world.billing[inst.orgId].cycle).toBe('annual');
    expect(resolveFeature(result.snap.features[inst.id], profile, included).available).toBe(true);
    expect(resolveFeature(result.snap.features[inst.id], profile, 'finance.fees').available).toBe(false);
    expect(evaluate(owner, result.snap.access.roles, 'institution.profile.edit', { orgId: inst.orgId, instId: inst.id }).allowed).toBe(true);
    expect(evaluate(owner, result.snap.access.roles, 'institution.profile.edit', { orgId: 'org-sunrise', instId: 'inst-sunrise' }).allowed).toBe(false);
    const retried = provisionApplication(result.snap, verified, activation, reviewer, now);
    expect(retried.ok && retried.snap.orgs.institutions.length).toBe(result.snap.orgs.institutions.length);
    const updated = updateApplicationPlan(result.snap, result.application, ['learners', 'finance'], 'Finance approved.', reviewer, now);
    expect(updated.ok && resolveFeature(updated.snap.features[inst.id], profile, 'finance.fees').available).toBe(true);
  });
});
