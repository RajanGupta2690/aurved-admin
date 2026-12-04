// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { effectiveConfig, organizationFeatureConfig } from '../features/effective';
import { resolveFeature } from '../features/resolve';
import { setInstitutionStatus } from '../org/ops';
import { snapshot } from '../api/worldStore';
import { orgStore, accessStore, featureConfigStore, recordsStore } from '../api/stores';
import { worldStore } from '../api/worldStore';
import { importAuthorityReferences, authorityCatalogue, reviewAuthority, saveAcademicPack, academicPacks, assignAcademicPack } from './academics';
import { planReleaseProblem } from '../onboarding/customerPlan';
import { PLATFORM_REVIEWER } from './operators';
import { platformAudit } from './platformAudit';
import { PLATFORM_CONFIG_KEY } from './featureRollout';
import { setCustomerStatus, saveCustomerBilling } from './customers';
import { answerSupportTicket, openSupportTicket, supportTickets } from './support';

const now = '2026-12-05T10:00:00Z';

beforeEach(() => {
  for (const store of [orgStore, worldStore, accessStore, featureConfigStore, recordsStore, authorityCatalogue, academicPacks, supportTickets, platformAudit]) store.reset();
});

describe('Complete frontend console', () => {
  it('enforces beta and hidden releases across institutions and organisation contexts', () => {
    const state = snapshot();
    const key = 'students.directory';
    const hidden = { ...state.features, [PLATFORM_CONFIG_KEY]: { entitlements: [], local: {}, policy: {}, releases: {
      [key]: { status: 'beta' as const, targets: ['inst-sunrise', 'org-horizon'], reason: 'Pilot', at: now },
      'univaffairs.affiliationcases': { status: 'retired' as const, targets: [], reason: 'Replaced', at: now },
    } } };
    const available = (id: string) => {
      const inst = state.orgs.institutions.find((item) => item.id === id)!;
      return resolveFeature(effectiveConfig(hidden, state.orgs.organizations, inst), inst.profile, key);
    };
    expect(available('inst-sunrise').available).toBe(true);
    expect(available('inst-horizon-a').available).toBe(true);
    expect(available('inst-greenfield').reason).toBe('hidden_by_platform');
    expect(resolveFeature(organizationFeatureConfig(hidden, 'org-meridian'), null, 'univaffairs.affiliationcases').reason).toBe('hidden_by_platform');
  });

  it('prevents new package assignments from selling a hidden bundle or a beta bundle outside its audience', () => {
    const key = 'finance.overview';
    const hidden = { [key]: { status: 'hidden' as const, targets: [], reason: 'Hold', at: now } };
    expect(planReleaseProblem('school', ['finance'], hidden, ['inst-sunrise'])).toContain('Fees and receipts');
    const pilot = { [key]: { status: 'beta' as const, targets: ['inst-sunrise'], reason: 'Pilot', at: now } };
    expect(planReleaseProblem('school', ['finance'], pilot, ['inst-greenfield'])).toContain('Fees and receipts');
    expect(planReleaseProblem('school', ['finance'], pilot, ['inst-sunrise'])).toBeNull();
  });

  it('retains the institution during platform suspension and validates seat limits', () => {
    expect(setCustomerStatus('inst-sunrise', 'suspended', 'Review sample workspace').ok).toBe(true);
    expect(orgStore.get().institutions.find((item) => item.id === 'inst-sunrise')?.platformStatus).toBe('suspended');
    expect(setInstitutionStatus(snapshot(), 'inst-sunrise', 'active', { id: 'p-sunrise-admin', name: 'Institution admin' }, now).ok).toBe(false);
    expect(setCustomerStatus('inst-sunrise', 'active', 'Review complete').ok).toBe(true);
    const input = { plan: 'Demo package', selection: ['learners'], cycle: 'monthly' as const, seats: 1, reason: 'Test' };
    expect(saveCustomerBilling('inst-sunrise', input, 2).ok).toBe(false);
    expect(saveCustomerBilling('inst-sunrise', { ...input, seats: 2 }, 2).ok).toBe(true);
    expect(worldStore.get().billing['org-sunrise'].studentSeats).toBe(2);
  });

  it('assigns a published pack using its preserved authority evidence', () => {
    const csv = 'name,kind,jurisdiction,source,authority_id\nSample Board,school_board,Demo,https://example.test/old,board-1';
    expect(importAuthorityReferences(csv)).toEqual({ count: 1, skipped: 0 });
    expect(importAuthorityReferences(csv)).toEqual({ count: 0, skipped: 1 });
    const row = authorityCatalogue.get()[0];
    const verified = { ...row, status: 'verified' as const, checked: '2026-01-01', canonical: 'Sample Board', notes: 'Demo evidence' };
    expect(reviewAuthority(verified)).toBeNull();
    const pack = { referenceId: row.id, name: 'Demo marks', qualification: 'Primary', year: '2026', effective: '2026-01-01', version: '1',
      subjects: 'Mathematics', gradeBands: '70 = A\n0 = B', reportNote: 'Sample report', evidence: 'Sample calculation', status: 'published' as const };
    expect(saveAcademicPack(pack)).toBeNull();
    expect(reviewAuthority({ ...verified, source: 'https://example.test/new' })).toBeNull();
    const id = academicPacks.get()[0].id;
    expect(assignAcademicPack(id, 'inst-sunrise')).toBeNull();
    expect(assignAcademicPack(id, 'inst-sunrise')).toContain('already been assigned');
    expect(recordsStore.get().academictracks.some((record) => record.data.source === verified.source && record.status === 'active')).toBe(true);
    expect(recordsStore.get().academicrules.some((record) => record.data.version === '1' && record.status === 'active')).toBe(true);
    expect(accessStore.get().personas.some((actor) => actor.id === PLATFORM_REVIEWER.id)).toBe(false);
  });

  it('lets only the requester and reviewer reply and preserves resolved conversations', () => {
    expect(openSupportTicket({ orgId: 'org-sunrise', ownerId: 'owner', subject: 'Demo issue', topic: 'Access' }, 'Sample', 'Owner')).toBeNull();
    const ticket = supportTickets.get()[0];
    expect(answerSupportTicket(ticket.id, 'Other', 'open', { id: 'other', name: 'Other' })).toContain('unavailable');
    expect(answerSupportTicket(ticket.id, 'Resolved', 'resolved', PLATFORM_REVIEWER)).toBeNull();
    expect(answerSupportTicket(ticket.id, 'Another reply', 'resolved', { id: 'owner', name: 'Owner' })).toContain('Only AURVED');
    expect(supportTickets.get()[0].messages).toHaveLength(2);
  });
});
