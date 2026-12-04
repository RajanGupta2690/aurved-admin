import { studentsAt } from '../api/studentStore';
import type { RecordsState } from '../records/types';
import type { Institution } from '../org/types';

export function institutionRows(records: RecordsState, instId: string, key: string) {
  return (records[key] ?? []).filter((row) => row.scopeId === instId && !row.archived);
}

export function learnerRecords(inst: Institution, records: RecordsState) {
  if (inst.profile === 'school') {
    return studentsAt(inst.id, records).filter((row) => row.status === 'active')
      .map((row) => ({ id: row.id, code: row.admissionNumber, name: row.fullName, classId: row.classId, sectionId: row.sectionId }));
  }
  const higher = inst.profile === 'college' || inst.profile === 'university';
  return institutionRows(records, inst.id, higher ? 'higherapplications' : 'coachingenrolments')
    .filter((row) => row.status === (higher ? 'enrolled' : 'active'))
    .map((row) => ({ id: row.id, code: String(higher ? row.data.number : row.data.code), name: String(row.data.name), classId: '', sectionId: '' }));
}

export const LEARNER_SECTIONS = [
  { id: 'schedule', label: 'Schedule', school: 'timetable.classes', higher: 'highereducation.higherclasses', institute: 'coaching.coachingbatches' },
  { id: 'attendance', label: 'Attendance', school: 'attendance.students', higher: 'highereducation.higherattendance', institute: 'coaching.coachingattendance' },
  { id: 'results', label: 'Published results', school: 'schoolresults.schoolreports', higher: 'highereducation.highertranscripts', institute: 'coaching.coachingscores' },
  { id: 'homework', label: 'Homework', school: 'academics.homework', higher: null, institute: null },
  { id: 'fees', label: 'Fee summary', school: 'finance.fees', higher: null, institute: 'coaching.coachinginstalments' },
  { id: 'notices', label: 'Notices', school: 'communication.notices', higher: null, institute: null },
] as const;

export type LearnerSection = typeof LEARNER_SECTIONS[number]['id'];

export function learnerSections(profile: Institution['profile']) {
  const type = profile === 'college' || profile === 'university' ? 'higher' : profile;
  return LEARNER_SECTIONS.flatMap((section) => {
    const feature = section[type];
    return feature ? [{ id: section.id, label: section.label, feature }] : [];
  });
}
