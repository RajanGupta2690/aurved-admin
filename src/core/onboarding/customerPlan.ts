import { getFeature } from '../features/registry';
import type { FeatureRelease } from '../platform/featureRollout';
import { availablePlanFeatures } from '../../shared/plans/catalogue';
import type { CustomerType } from '../../shared/plans/catalogue';

export const customerProfile = (type: CustomerType) => type === 'tuition' ? 'institute' : type;

const planModules: Record<string, string[]> = {
  workforce: ['staff', 'hr'],
  campus: ['facilities', 'inventory', 'library', 'hostel', 'transport'],
  communication: ['communication'],
  operations: ['events', 'procurement', 'services', 'reports', 'groupoperations'],
};

export function customerPlanEntitlements(type: CustomerType, selection: string[]): string[] {
  const profile = customerProfile(type);
  const school = profile === 'school';
  const higher = profile === 'university' || profile === 'college';
  const optional: Record<string, string[]> = {
    ...planModules,
    learners: school ? ['students', 'families', 'admissions', 'academics'] : higher
      ? ['students', 'highereducation.higherapplications', 'highereducation.highersemesters'] : ['coaching.coachingleads', 'coaching.coachingbatches', 'coaching.coachingenrolments'],
    attendance: school ? ['attendance', 'timetable', 'academics.structure'] : higher
      ? ['highereducation.higherattendance', 'highereducation.higherclasses', 'highereducation.higherregistrations', 'highereducation.higherapplications', 'highereducation.highersemesters']
      : ['coaching.coachingattendance', 'coaching.coachingenrolments', 'coaching.coachingbatches'],
    finance: school || higher ? ['finance'] : ['finance', 'coaching.coachinginstalments', 'coaching.coachingenrolments', 'coaching.coachingbatches'],
    assessments: school ? ['schoolresults', 'examinations', 'academicsetup'] : higher
      ? ['highereducation.higherresults', 'highereducation.higherregistrations'] : ['coaching.coachingtests', 'coaching.coachingscores'],
    academics: ['highereducation.higherapplications', 'highereducation.highersemesters', 'highereducation.higherregistrations',
      'highereducation.higherresults', 'highereducation.highertranscripts'],
    affiliations: ['univaffairs'],
    coaching: ['coaching.coachingbatches', 'coaching.coachingtests', 'coaching.trainingmodules', 'coaching.trainingcertificates', 'coaching.coachingcounselling'],
  };
  const modules = availablePlanFeatures(type).filter((feature) => selection.includes(feature.id)).flatMap((feature) => optional[feature.id] ?? []);
  const overviews = modules.filter((key) => key.includes('.')).map((key) => key.slice(0, key.indexOf('.')) + '.overview');
  const active = [...modules.map((key) => key.includes('.') ? key : `${key}.*`), ...overviews];
  return [...new Set(['calendar.*', ...active])];
}

export function planSelectionProblem(type: CustomerType, selection: string[]) {
  const available = availablePlanFeatures(type);
  if (!selection.length) return 'Choose at least one feature for this plan.';
  if (selection.some((id) => !available.some((feature) => feature.id === id))) return 'Choose features offered for this institution type.';
  if (available.some((feature) => selection.includes(feature.id) && feature.requires && !selection.includes(feature.requires))) {
    return 'Include the required features before saving this plan.';
  }
  return null;
}

/** A bundle may contain supporting screens, but its primary capability must be available to sell it. */
export function blockedPlanBundles(type: CustomerType, releases: Record<string, FeatureRelease>, targetIds?: string[]) {
  const profile = customerProfile(type);
  const school = profile === 'school';
  const coaching = profile === 'institute';
  const main: Record<string, string> = {
    learners: school ? 'students.directory' : coaching ? 'coaching.coachingenrolments' : 'highereducation.higherapplications',
    attendance: school ? 'attendance.overview' : coaching ? 'coaching.coachingattendance' : 'highereducation.higherattendance',
    finance: 'finance.overview',
    assessments: school ? 'schoolresults.overview' : coaching ? 'coaching.coachingscores' : 'highereducation.higherresults',
    workforce: 'staff.directory', campus: 'facilities.overview', communication: 'communication.overview', operations: 'services.overview',
    academics: 'highereducation.highertranscripts', affiliations: 'univaffairs.overview', coaching: 'coaching.coachingbatches',
  };
  function unavailable(key: string, visited = new Set<string>()): boolean {
    if (visited.has(key)) return false;
    visited.add(key);
    const release = releases[key];
    return release?.status === 'hidden' || release?.status === 'retired'
      || (release?.status === 'beta' && targetIds !== undefined && !targetIds.some((id) => release.targets.includes(id)))
      || (getFeature(key)?.dependsOn ?? []).some((dependency) => unavailable(dependency, visited));
  }
  return availablePlanFeatures(type).filter((feature) => unavailable(main[feature.id]));
}

export function planReleaseProblem(type: CustomerType, selection: string[], releases: Record<string, FeatureRelease>, contextIds?: string[]) {
  const blocked = blockedPlanBundles(type, releases, contextIds).find((feature) => selection.includes(feature.id));
  return blocked ? `${blocked.label} is unavailable under the current platform release settings.` : null;
}
