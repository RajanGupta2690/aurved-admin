import { createStore } from './persistedStore';

export interface FeaturePlanRequest {
  selection: string[];
  status: 'pending' | 'approved' | 'rejected';
  submittedAt?: string;
  submittedBy?: string;
  reason?: string;
  decidedAt?: string;
}

export const featurePlanRequests = createStore<Record<string, string[] | FeaturePlanRequest>>('demo-feature-plan-requests', () => ({}));

export function planRequest(value?: string[] | FeaturePlanRequest): FeaturePlanRequest | undefined {
  return Array.isArray(value) ? { selection: value, status: 'pending' } : value;
}
