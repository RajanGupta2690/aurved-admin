import { isExternal } from '../../core/org/rules';
import { hasStudentCode, studentsAt } from '../../core/api/studentStore';
import { academicGroupsFor } from '../../core/education/academicGroups';
import type { CollectionDef, ModuleGroup } from '../../core/records/types';
import { f, st } from './helpers';

const incomingDecision = { field: 'destination', feature: 'students.transferqueue', from: ['submitted', 'cleared'] };

export const transfers: CollectionDef = {
  module: 'groupoperations', key: 'branchtransfers', screenId: 'GRP-01', title: 'Student transfer requests', singular: 'Transfer request',
  description: 'Review clearance, approve placement and enrol the student at the destination.', titleField: 'reference',
  fields: [
    f.text('reference', 'Request reference', { required: true, unique: true, list: true, fixed: true }),
    f.text('student', 'Student ID at source', { required: true, list: true, fixed: true }),
    f.inst('source', 'Source institution', { required: true, list: true, fixed: true }),
    f.inst('destination', 'Destination institution', { required: true, list: true, fixed: true }),
    f.date('requested', 'Requested transfer date', { required: true, list: true }),
    f.long('reason', 'Transfer reason', { required: true }),
    f.long('clearance', 'Clearance record'),
    f.text('certificate', 'Transfer certificate reference'),
    f.text('destinationCode', 'Student ID at destination'),
    f.placement('placement', 'Destination academic group', 'destination'),
  ],
  sensitive: 'Student transfer records are visible to staff assigned transfer permissions.',
  auditChanges: { institutionField: 'destination' },
  statuses: [
    st('draft', 'Draft', 'neutral'), st('submitted', 'Submitted', 'info'),
    st('cleared', 'Clearance reviewed', 'brand', { needs: 'approve' }),
    st('approved', 'Approved', 'success', { needs: 'approve', locked: true, institutionDecision: incomingDecision }),
    st('completed', 'Completed', 'success', { needs: 'publish', final: true, actionLabel: 'Complete transfer' }),
    st('returned', 'Returned', 'warning', { needs: 'reject', reason: true, institutionDecision: incomingDecision }),
  ],
  initialStatus: 'draft',
  transitions: { draft: ['submitted'], submitted: ['cleared', 'returned'], cleared: ['approved', 'returned'], approved: ['completed', 'returned'], returned: ['draft'] },
  rules: (data, ctx) => {
    const from = ctx.institutions.find((inst) => inst.id === data.source);
    const to = ctx.institutions.find((inst) => inst.id === data.destination);
    if (!from || !to || from.id === to.id) return 'Choose two different institutions.';
    if ([from, to].some((inst) => inst.status !== 'active' || isExternal(inst))) return 'The source and destination must be active institutions governed by this organization.';
    if (!studentsAt(from.id, ctx.records).some((student) => student.status === 'active' && student.admissionNumber.toLowerCase() === String(data.student).toLowerCase())) {
      return 'The student ID must identify an active student at the source institution.';
    }
    if ((ctx.status === 'cleared' || ctx.status === 'approved') && !data.clearance) return 'Add the clearance record before approval.';
    if (ctx.status === 'approved' || ctx.status === 'completed') {
      if (!data.certificate || !data.destinationCode || !data.placement) return 'Enter the transfer certificate, destination student ID and academic group.';
      if (ctx.records && hasStudentCode(to.id, String(data.destinationCode), ctx.records)) return 'This student ID is already in use at the destination institution.';
      if (!ctx.records || !academicGroupsFor(to, ctx.records, true).groups.some((group) => group.sections.some((section) => section.id === data.placement))) {
        return 'Choose a current academic group at the destination institution.';
      }
    }
    return null;
  },
  checkStatus: (snap, row, status, now, canIn) => {
    if (status !== 'completed') return null;
    if (String(row.data.requested) > now.slice(0, 10)) return 'The requested transfer date has not arrived.';
    if (!canIn('students.directory.edit', row.data.source) || !canIn('students.directory.create', row.data.destination)) return 'Completing a transfer requires access to edit the source directory and enrol students at the destination.';
    if (!snap.world.sessions.some((session) => session.instId === row.data.destination && session.status === 'current')) return 'Set a current academic session at the destination institution.';
    return null;
  },
  afterStatus: (snap, row, _actor, now) => {
    if (row.status !== 'completed') return snap;
    const source = String(row.data.source);
    const target = snap.orgs.institutions.find((inst) => inst.id === row.data.destination)!;
    const student = studentsAt(source, snap.records).find((item) => item.admissionNumber.toLowerCase() === String(row.data.student).toLowerCase())!;
    const session = snap.world.sessions.find((item) => item.instId === target.id && item.status === 'current')!;
    const group = academicGroupsFor(target, snap.records, true).groups.find((item) => item.sections.some((section) => section.id === row.data.placement))!;
    const enrolment = {
      id: `student-${row.id}`, admissionNumber: String(row.data.destinationCode),
      firstName: student.firstName, lastName: student.lastName, fullName: student.fullName,
      dateOfBirth: student.dateOfBirth, gender: student.gender, address: '', city: '', state: '', pincode: '',
      classId: group.id, sectionId: String(row.data.placement), academicSessionId: session.id,
      admissionDate: now.slice(0, 10), rollNumber: '', status: 'active' as const, parentId: '',
    };
    return { ...snap, records: { ...snap.records, [row.collection]: snap.records[row.collection].map((item) =>
      item.id === row.id ? { ...item, studentTransfer: { fromInstitution: source, fromStudent: student.id, toInstitution: target.id, enrolment } } : item) } };
  },
};

export const GROUP_MODULES: ModuleGroup[] = [
  { key: 'groupoperations', label: 'Group operations', description: 'Request and review student transfers within the organization.', profiles: 'all', scope: 'org', nav: 'Organization', collections: [transfers] },
];
