import { featurePlanRequests, planRequest } from './featurePlanRequests';
import { findOnboardingRecord, getApplication, onboardingStore, saveApplication } from './onboardingStore';
import type { SampleDocument } from './sampleDocuments';
import { commit, snapshot } from './worldStore';
import { provisionApplication, updateApplicationPlan } from '../onboarding/provisioning';
import type { ActivationDetails } from '../onboarding/provisioning';
import { recordApplicationReview, resubmitApplication } from '../onboarding/verification';
import type { DocumentDecision, VerificationAction } from '../onboarding/verification';

import { PLATFORM_REVIEWER as reviewer } from '../platform/operators';
const now = () => new Date().toISOString();

export function reviewApplication(id: string, revision: number, action: VerificationAction, decisions: DocumentDecision[], note: string) {
  const application = getApplication(id);
  if (!application || (application.verification?.events.length ?? 0) !== revision) {
    return { ok: false as const, error: 'The application was updated. Review its current documents before deciding.' };
  }
  const result = recordApplicationReview(application, action, decisions, note, reviewer.name, now());
  if (result.ok) saveApplication(result.application);
  return result;
}

export function sendApplicationCorrections(reference: string, email: string, reply: string, files: SampleDocument[]) {
  const application = findOnboardingRecord(onboardingStore.get(), reference, email);
  if (application?.role !== 'owner') return { ok: false as const, error: 'The application is unavailable.' };
  const result = resubmitApplication(application, reply, files, now());
  if (result.ok) saveApplication(result.application);
  return result;
}

export function activateWorkspace(id: string, details: ActivationDetails) {
  const application = getApplication(id);
  if (!application) return { ok: false as const, error: 'The application is unavailable.' };
  const result = provisionApplication(snapshot(), application, details, reviewer, now());
  if (result.ok) {
    commit(result.snap);
    saveApplication(result.application);
  }
  return result;
}

export function changeWorkspacePlan(id: string, selection: string[], reason: string) {
  const application = getApplication(id);
  if (!application) return { ok: false as const, error: 'The application is unavailable.' };
  const result = updateApplicationPlan(snapshot(), application, selection, reason, reviewer, now());
  if (result.ok) {
    commit(result.snap);
    saveApplication(result.application);
  }
  return result;
}

export function decidePlanRequest(id: string, decision: 'approved' | 'rejected', reason: string) {
  const application = getApplication(id);
  const inst = snapshot().orgs.institutions.find((item) => item.id === application?.verification?.instId);
  const pending = inst ? planRequest(featurePlanRequests.get()[inst.orgId]) : undefined;
  if (!application || !inst || pending?.status !== 'pending') return { ok: false as const, error: 'There is no pending feature request.' };
  if (!reason.trim()) return { ok: false as const, error: 'Enter the reason for your decision.' };

  if (decision === 'approved') {
    const current = application.verification?.plan ?? [];
    const matches = current.length === pending.selection.length && current.every((id) => pending.selection.includes(id));
    if (!matches) {
      const result = changeWorkspacePlan(id, pending.selection, reason);
      if (!result.ok) return result;
    }
  }
  const latest = getApplication(id);
  if (latest?.verification) saveApplication({ ...latest, verification: {
    ...latest.verification,
    events: [...latest.verification.events, { title: `Plan change request ${decision}`, by: reviewer.name, at: now(), note: reason.trim() }],
  } });
  featurePlanRequests.set((previous) => ({
    ...previous, [inst.orgId]: { ...pending, status: decision, reason: reason.trim(), decidedAt: now() },
  }));
  return { ok: true as const };
}
