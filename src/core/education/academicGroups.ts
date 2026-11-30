import { DEFAULT_INSTITUTION_ID } from '../../data/demo/tenants';
import { classes as sampleClasses } from '../../data/mockData';
import type { Institution } from '../org/types';
import type { RecordsState } from '../records/types';

interface AcademicGroup {
  id: string;
  name: string;
  sections: { id: string; name: string }[];
}

export function academicGroupsFor(inst: Institution, records: RecordsState, currentOnly = false) {
  const upper = inst.profile === 'college' || inst.profile === 'university';
  const institute = inst.profile === 'institute';
  const collection = upper ? 'highersemesters' : institute ? 'coachingbatches' : 'structure';
  const labels = upper
    ? { group: 'Programme', section: 'Semester', setup: 'highereducation/highersemesters' }
    : institute ? { group: 'Course', section: 'Batch', setup: 'coaching/coachingbatches' }
      : { group: 'Class', section: 'Section', setup: 'academics/structure' };
  const groups = new Map<string, AcademicGroup>();
  if (inst.id === DEFAULT_INSTITUTION_ID) {
    sampleClasses.forEach((group) => groups.set(group.name, { ...group, sections: [...group.sections] }));
  }
  for (const row of records[collection] ?? []) {
    if (row.scopeId !== inst.id || row.archived || (currentOnly && (upper || institute) && row.status !== 'active')) continue;
    const groupName = String(row.data[upper ? 'programme' : institute ? 'course' : 'grade'] ?? '');
    if (!groupName) continue;
    const name = upper || institute ? groupName : groupName.replace(/^class_/, 'Class ');
    const group = groups.get(name) ?? { id: `${collection}:${groupName}`, name, sections: [] };
    group.sections.push({ id: row.id, name: String(row.data.name ?? row.id) });
    groups.set(name, group);
  }
  return { groups: [...groups.values()], ...labels };
}
