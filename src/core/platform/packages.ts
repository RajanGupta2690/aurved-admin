import { createStore } from '../api/persistedStore';
import { randomRecordId } from '../api/recordId';
import { featureConfigStore } from '../api/stores';
import { PLATFORM_CONFIG_KEY } from './featureRollout';
import { planReleaseProblem, planSelectionProblem } from '../onboarding/customerPlan';
import type { CustomerType } from '../../shared/plans/catalogue';
import { logPlatform } from './platformAudit';

export interface PackageTemplate {
  id: string;
  name: string;
  type: CustomerType;
  selection: string[];
  seats: number;
  archived?: boolean;
}

export const platformPackages = createStore<PackageTemplate[]>('platform-packages', () => [
  { id: 'starter-school', name: 'Starter', type: 'school', selection: ['learners', 'attendance', 'finance', 'communication'], seats: 100 },
  { id: 'standard-school', name: 'Standard', type: 'school', selection: ['learners', 'attendance', 'finance', 'communication', 'assessments', 'operations'], seats: 500 },
  { id: 'plus-school', name: 'Plus', type: 'school', selection: ['learners', 'attendance', 'finance', 'communication', 'assessments', 'operations', 'workforce', 'campus'], seats: 1000 },
  { id: 'university-group', name: 'Group', type: 'university', selection: ['learners', 'attendance', 'finance', 'assessments', 'academics', 'affiliations', 'operations', 'workforce', 'campus'], seats: 2000 },
  { id: 'tuition-starter', name: 'Tuition Starter', type: 'tuition', selection: ['learners', 'attendance', 'finance', 'coaching'], seats: 50 },
]);

export function savePackage(draft: Omit<PackageTemplate, 'id'> & { id?: string }) {
  const name = draft.name.trim();
  if (!name) return 'Enter a package name.';
  const error = planSelectionProblem(draft.type, draft.selection)
    ?? planReleaseProblem(draft.type, draft.selection, featureConfigStore.get()[PLATFORM_CONFIG_KEY]?.releases ?? {});
  if (error) return error;
  if (!Number.isSafeInteger(draft.seats) || draft.seats <= 0) return 'Enter a whole positive seat limit.';
  const packages = platformPackages.get();
  if (packages.some((item) => item.id !== draft.id && item.type === draft.type && item.name.toLowerCase() === name.toLowerCase())) {
    return 'That package name is already used for this institution type.';
  }
  const entry = { ...draft, name, id: draft.id ?? randomRecordId() };
  platformPackages.set((previous) => draft.id ? previous.map((item) => item.id === draft.id ? entry : item) : [entry, ...previous]);
  logPlatform('Packages', name, draft.id ? 'Updated template' : 'Created template');
  return null;
}

export function archivePackage(id: string, archived: boolean) {
  const entry = platformPackages.get().find((item) => item.id === id);
  if (!entry || Boolean(entry.archived) === archived) return;
  platformPackages.set((previous) => previous.map((item) => item.id === id ? { ...item, archived } : item));
  logPlatform('Packages', entry.name, archived ? 'Archived template' : 'Restored template');
}
