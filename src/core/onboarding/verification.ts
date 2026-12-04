import type { InstitutionApplication } from '../api/onboardingStore';
import type { SampleDocument } from '../api/sampleDocuments';

export const APPLICATION_STATUS = {
  submitted: 'Awaiting review',
  changes_requested: 'Changes requested',
  verified: 'Verified',
  rejected: 'Rejected',
  active: 'Workspace active',
} as const;
export type ApplicationStatus = keyof typeof APPLICATION_STATUS;
export type DocumentDecision = 'pending' | 'verified' | 'replace';
export type VerificationAction = 'changes_requested' | 'verified' | 'rejected';

export interface ApplicationEvent {
  title: string;
  by: string;
  at: string;
  note?: string;
  documents?: { name: string; decision: DocumentDecision }[];
  plan?: { before: string[]; after: string[] };
}
export interface ApplicationVerification {
  status: ApplicationStatus;
  decisions: DocumentDecision[];
  events: ApplicationEvent[];
  note?: string;
  instId?: string;
  ownerId?: string;
  plan?: string[];
}

export function applicationStatus(application: InstitutionApplication): ApplicationStatus {
  return application.verification?.status ?? 'submitted';
}

type Result = { ok: true; application: InstitutionApplication } | { ok: false; error: string };

export function recordApplicationReview(application: InstitutionApplication, action: VerificationAction,
  decisions: DocumentDecision[], note: string, actor: string, now: string): Result {
  if (applicationStatus(application) !== 'submitted') return { ok: false, error: 'Refresh this application before making another decision.' };
  if (decisions.length !== application.documents.length) return { ok: false, error: 'Review the current document list.' };
  if (action !== 'verified' && !note.trim()) return { ok: false, error: 'Explain the decision to the applicant.' };
  if (action === 'verified' && (!decisions.length || decisions.some((decision) => decision !== 'verified'))) {
    return { ok: false, error: 'Verify each sample document before approving the application.' };
  }
  const event: ApplicationEvent = {
    title: APPLICATION_STATUS[action], by: actor, at: now, note: note.trim(),
    documents: application.documents.map((name, index) => ({ name, decision: decisions[index] })),
  };
  return {
    ok: true,
    application: { ...application, verification: {
      status: action, decisions, note: event.note, events: [...(application.verification?.events ?? []), event],
    } },
  };
}

export function resubmitApplication(application: InstitutionApplication, reply: string, files: SampleDocument[], now: string): Result {
  if (applicationStatus(application) !== 'changes_requested') return { ok: false, error: 'This application is no longer awaiting corrections.' };
  if (!reply.trim() && !files.length) return { ok: false, error: 'Write a reply or attach corrected sample documents.' };
  if (application.verification?.decisions.includes('replace') && !files.length) {
    return { ok: false, error: 'Attach the corrected sample documents before sending your reply.' };
  }
  const revised = files.length ? { ...application, documents: files.map((file) => file.name), sampleDocuments: files } : application;
  return { ok: true, application: {
    ...revised,
    verification: { status: 'submitted', decisions: revised.documents.map(() => 'pending'),
      events: [...(application.verification?.events ?? []), { title: 'Corrections submitted', at: now, by: application.name, note: reply.trim() }] },
  } };
}
