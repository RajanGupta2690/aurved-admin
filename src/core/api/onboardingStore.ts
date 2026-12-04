import type { CustomerType } from '../../shared/plans/catalogue';
import type { ApplicationVerification } from '../onboarding/verification';
import type { SampleDocument } from './sampleDocuments';
import type { LearnerSection } from '../learners/workspace';
import { createStore } from './persistedStore';

type Contact = { name: string; email: string };
export type JoinRole = 'staff' | 'student';
export type JoinRequest = Contact & {
  role: JoinRole;
  instId: string;
  identifier: string;
};
type Application = Contact & {
  role: 'owner';
  institutionName: string;
  type: CustomerType;
  features: string[];
  cycle: 'monthly' | 'annual';
  documents: string[];
  sampleDocuments?: SampleDocument[];
  city?: string;
  country?: string;
  registrationNo?: string;
  authority?: { id: string; canonical: string; jurisdiction: string; source: string };
};
type Submission = Application | JoinRequest;
type Receipt = { id: string; submittedAt: string };
export type JoinDecision = 'approved' | 'rejected' | 'revoked';
type Review = { status: JoinDecision; by: string; at: string; note: string; studentId?: string; sections?: LearnerSection[] };
export type InstitutionApplication = Receipt & Application & { verification?: ApplicationVerification };
export type OnboardingRecord = InstitutionApplication | (Receipt & JoinRequest & { review?: Review; history?: Review[] });

export const onboardingStore = createStore<OnboardingRecord[]>('institution-onboarding', () => [],
  (value): value is OnboardingRecord[] => Array.isArray(value));

export function submitOnboarding(submission: Submission): OnboardingRecord {
  const email = submission.email.trim().toLowerCase();
  const existing = onboardingStore.get().find((record) => {
    if (record.email !== email || record.role !== submission.role) return false;
    if (record.role === 'owner' && submission.role === 'owner') {
      return record.institutionName.toLowerCase() === submission.institutionName.toLowerCase() && record.type === submission.type;
    }
    return record.role !== 'owner' && submission.role !== 'owner'
      && record.instId === submission.instId && record.identifier.toLowerCase() === submission.identifier.toLowerCase()
      && record.review?.status !== 'rejected' && record.review?.status !== 'revoked';
  });
  if (existing) return existing;
  const record = { ...submission, email, id: Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join(''), submittedAt: new Date().toISOString() };
  onboardingStore.set((previous) => [record, ...previous]);
  return record;
}

export function reviewJoinRequest(id: string, instId: string, review: Omit<Review, 'at'>) {
  let updated = false;
  onboardingStore.set((previous) => {
    const current = previous.find((item) => item.id === id);
    if (!current || current.role === 'owner' || current.instId !== instId) return previous;
    if (review.status === 'revoked'
      ? current.role !== 'student' || current.review?.status !== 'approved'
      : Boolean(current.review)) return previous;
    if (review.status === 'approved' && current.role === 'student' && !review.studentId) return previous;
    if (review.status !== 'approved' && !review.note.trim()) return previous;
    updated = true;
    const event = { ...review, at: new Date().toISOString() };
    return previous.map((item) => item === current ? {
      ...current,
      review: event,
      history: [...(current.history ?? (current.review ? [current.review] : [])), event],
    } : item);
  });
  return updated;
}

export function findOnboardingRecord(records: OnboardingRecord[], reference: string, email: string) {
  return records.find((record) => record.id === reference.trim().toLowerCase() && record.email === email.trim().toLowerCase());
}

export const learnerSession = createStore<string | null>('demo-learner-session', () => null,
  (value): value is string | null => value === null || typeof value === 'string');

export function getApplication(id: string): InstitutionApplication | undefined {
  return onboardingStore.get().find((record): record is InstitutionApplication => record.role === 'owner' && record.id === id);
}

export function saveApplication(application: InstitutionApplication) {
  onboardingStore.set((previous) => previous.map((record) => record.id === application.id && record.role === 'owner' ? application : record));
}
