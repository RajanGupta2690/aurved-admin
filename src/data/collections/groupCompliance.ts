import { isExternal } from '../../core/org/rules';
import type { CollectionDef, ModuleGroup } from '../../core/records/types';
import { f, st } from './helpers';

export const consentCategories = [
  { value: 'student_data', label: 'Student data' },
  { value: 'staff_data', label: 'Staff data' },
  { value: 'parent_data', label: 'Parent data' },
  { value: 'biometric', label: 'Biometrics' },
];

export const consentStates = [
  { value: 'obtained', label: 'Obtained' },
  { value: 'pending', label: 'Pending' },
  { value: 'withdrawn', label: 'Withdrawn' },
];

export const retentionCategories = [
  { value: 'student_records', label: 'Student records' },
  { value: 'staff_records', label: 'Staff records' },
  { value: 'admission_inquiries', label: 'Admission inquiries' },
  { value: 'audit_logs', label: 'Audit logs' },
];

const branchProblem: NonNullable<CollectionDef['rules']> = (data, ctx) => {
  const branch = ctx.institutions.find((item) => item.id === data.institution);
  return branch && branch.orgId === ctx.scopeId && branch.status !== 'archived' && !isExternal(branch)
    ? null : 'Choose a current institution governed by this organization.';
};

const institutionField = () => f.inst('institution', 'Institution', { required: true, list: true, fixed: true });
const pairs = (options: { value: string; label: string }[]): [string, string][] => options.map(({ value, label }) => [value, label]);
const onePerCategory = [{ keys: ['institution', 'category'], message: 'A record for this institution and category already exists.' }];

export const consentReviews: CollectionDef = {
  key: 'consentreviews', module: 'groupcompliance', screenId: 'M12-06A',
  title: 'Consent reviews', singular: 'Consent review', titleField: 'category',
  description: 'Record the outcome and coverage of each branch’s latest consent review.',
  fields: [
    f.sel('category', 'Data category', pairs(consentCategories), { required: true, fixed: true, list: true }),
    institutionField(),
    f.sel('outcome', 'Outcome', pairs(consentStates), { required: true, list: true }),
    f.num('count', 'Records reviewed', { required: true, min: 0, list: true }),
    f.date('reviewed', 'Reviewed on', { required: true, list: true }),
    f.date('due', 'Review due'),
    f.long('notes', 'Evidence or notes'),
  ],
  uniqueTogether: onePerCategory,
  auditChanges: { institutionField: 'institution' },
  rules: (data, ctx) => branchProblem(data, ctx)
    ?? (!Number.isInteger(data.count) ? 'Enter a whole number of records.' : null)
    ?? (String(data.reviewed) > ctx.today ? 'The review date is in the future.' : null)
    ?? (data.due && String(data.due) < String(data.reviewed) ? 'The due date must follow the review date.' : null),
};

export const retentionPolicies: CollectionDef = {
  key: 'retentionpolicies', module: 'groupcompliance', screenId: 'M12-06B',
  title: 'Retention policies', singular: 'Retention policy', titleField: 'category',
  description: 'Record approved retention schedules and their review dates.',
  fields: [
    f.sel('category', 'Data category', pairs(retentionCategories), { required: true, fixed: true, list: true }),
    institutionField(),
    f.num('days', 'Retention days', { required: true, min: 1, max: 36525, list: true }),
    f.date('reviewed', 'Reviewed on', { required: true, list: true }),
    f.long('basis', 'Policy reference or basis', { required: true }),
  ],
  uniqueTogether: onePerCategory,
  auditChanges: { institutionField: 'institution' },
  rules: (data, ctx) => branchProblem(data, ctx)
    ?? (!Number.isInteger(data.days) ? 'Enter a whole number of days.' : null)
    ?? (String(data.reviewed) > ctx.today ? 'The review date is in the future.' : null),
};

export const alertSeverities = [
  { value: 'info', label: 'Information' },
  { value: 'warning', label: 'Warning' },
  { value: 'critical', label: 'Critical' },
];

export const complianceAlerts: CollectionDef = {
  key: 'compliancealerts', module: 'groupcompliance', screenId: 'M12-06C',
  title: 'Compliance alerts', singular: 'Compliance alert', titleField: 'title',
  description: 'Record issues, assign a due date and track resolution.',
  fields: [
    f.text('title', 'Issue', { required: true, list: true }),
    institutionField(),
    f.sel('severity', 'Severity', pairs(alertSeverities), { required: true, list: true }),
    f.long('details', 'Details', { required: true }),
    f.date('due', 'Resolve by', { list: true }),
  ],
  statuses: [st('open', 'Open', 'warning'), st('resolved', 'Resolved', 'success', { reason: true })],
  initialStatus: 'open',
  transitions: { open: ['resolved'], resolved: ['open'] },
  dueField: 'due',
  auditChanges: { institutionField: 'institution' },
  rules: branchProblem,
};

export const COMPLIANCE_MODULE: ModuleGroup = {
  key: 'groupcompliance', label: 'Compliance records', description: 'Consent reviews, retention policies and compliance alerts by institution.',
  profiles: 'all', scope: 'org', nav: 'Organization', collections: [consentReviews, retentionPolicies, complianceAlerts],
};
