// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { findOnboardingRecord, onboardingStore, reviewJoinRequest, submitOnboarding } from './onboardingStore';
import type { JoinRequest } from './onboardingStore';

const student: JoinRequest = {
  role: 'student',
  name: 'Sample Learner',
  email: 'learner@example.test',
  instId: 'inst-sunrise',
  identifier: 'SUN/2024/001',
};

describe('demo onboarding requests', () => {
  beforeEach(() => onboardingStore.reset());

  it('keeps retries on one reference and finds it only with the matching email', () => {
    const first = submitOnboarding(student);
    const retry = submitOnboarding({ ...student, email: ' Learner@EXAMPLE.TEST ', identifier: 'sun/2024/001' });
    expect(retry.id).toBe(first.id);
    expect(onboardingStore.get()).toHaveLength(1);
    expect(findOnboardingRecord(onboardingStore.get(), first.id.toUpperCase(), student.email)?.id).toBe(first.id);
    expect(findOnboardingRecord(onboardingStore.get(), first.id, 'other@example.test')).toBeUndefined();
    expect(submitOnboarding({ ...student, instId: 'inst-greenfield' }).id).not.toBe(first.id);
  });

  it('keeps approval scoped to the institution and records withdrawal without losing the decision', () => {
    const request = submitOnboarding(student);
    const approval = { status: 'approved' as const, by: 'Sample Admin', note: '', studentId: 'student-1', sections: ['attendance' as const] };
    expect(reviewJoinRequest(request.id, 'inst-greenfield', approval)).toBe(false);
    expect(reviewJoinRequest(request.id, student.instId, { ...approval, studentId: undefined })).toBe(false);
    expect(reviewJoinRequest(request.id, student.instId, approval)).toBe(true);
    expect(reviewJoinRequest(request.id, student.instId, approval)).toBe(false);
    const revoke = { status: 'revoked' as const, by: 'Sample Admin', note: 'Access withdrawn' };
    expect(reviewJoinRequest(request.id, student.instId, revoke)).toBe(true);
    expect(onboardingStore.get()[0]).toMatchObject({ review: { status: 'revoked' }, history: [approval, revoke] });
    expect(submitOnboarding(student).id).not.toBe(request.id);
  });
});
