export type CustomerType = 'school' | 'college' | 'university' | 'institute' | 'tuition';

export const CUSTOMER_TYPES: Array<{ value: CustomerType; label: string }> = [
  { value: 'school', label: 'School' },
  { value: 'college', label: 'College' },
  { value: 'university', label: 'University' },
  { value: 'institute', label: 'Institute or coaching centre' },
  { value: 'tuition', label: 'Private tuition' },
];

interface PlanFeature {
  id: string;
  label: string;
  description: string;
  monthly: number;
  types?: CustomerType[];
  requires?: string;
}

export const SAMPLE_PLAN_FEATURES: PlanFeature[] = [
  { id: 'learners', label: 'Students and enrolment', description: 'Applications, learner records and CSV imports.', monthly: 500 },
  { id: 'attendance', label: 'Attendance and timetable', description: 'Schedules and attendance for classes, courses or batches.', monthly: 400, requires: 'learners' },
  { id: 'finance', label: 'Fees and receipts', description: 'Track instalments, balances and receipts.', monthly: 600 },
  { id: 'assessments', label: 'Exams and results', description: 'Assessments, marks and published results.', monthly: 700, requires: 'learners' },
  { id: 'communication', label: 'Notices and communication', description: 'Publish notices for the school community.', monthly: 300, types: ['school'] },
  { id: 'operations', label: 'Operations and reporting', description: 'Events, service requests, reports and group operations.', monthly: 500 },
  { id: 'workforce', label: 'Staff management', description: 'Staff records, responsibilities and workload.', monthly: 500 },
  { id: 'campus', label: 'Campus operations', description: 'Manage facilities, library and inventory.', monthly: 650, types: ['school', 'college', 'university', 'institute'] },
  { id: 'academics', label: 'Semesters and transcripts', description: 'Course registrations, credits and GPA.', monthly: 650, types: ['college', 'university'], requires: 'assessments' },
  { id: 'affiliations', label: 'Affiliations and central exams', description: 'Affiliated colleges and programme approvals.', monthly: 850, types: ['university'], requires: 'academics' },
  { id: 'coaching', label: 'Batches and test series', description: 'Batch schedules, test setup and training records.', monthly: 450, types: ['institute', 'tuition'], requires: 'learners' },
];

export function availablePlanFeatures(type: CustomerType) {
  return SAMPLE_PLAN_FEATURES.filter((feature) => !feature.types || feature.types.includes(type));
}

export function changePlanSelection(type: CustomerType, selected: string[], id: string, checked: boolean): string[] {
  const features = availablePlanFeatures(type);
  const next = new Set(selected);
  if (checked) {
    let feature = features.find((item) => item.id === id);
    while (feature) {
      next.add(feature.id);
      feature = features.find((item) => item.id === feature?.requires);
    }
  } else {
    next.delete(id);
    for (const feature of features) {
      if (feature.requires && !next.has(feature.requires)) next.delete(feature.id);
    }
  }
  return features.filter((feature) => next.has(feature.id)).map((feature) => feature.id);
}

export function quotePlan(type: CustomerType, selected: string[]) {
  const monthly = availablePlanFeatures(type).reduce((total, feature) => total + (selected.includes(feature.id) ? feature.monthly : 0), 0);
  return { monthly, annual: monthly * 12 };
}
