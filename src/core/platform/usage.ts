import { useStore } from '../api/persistedStore';
import { orgStore, recordsStore, staffStore } from '../api/stores';
import { useStudentCountsIn } from '../api/studentStore';
import { worldStore } from '../api/worldStore';
import { isExited } from '../staff/model';

export function usePlatformUsage() {
  const { organizations, institutions } = useStore(orgStore);
  const records = useStore(recordsStore);
  const staff = useStore(staffStore);
  const { billing } = useStore(worldStore);
  const schoolCount = useStudentCountsIn(records);
  const counts = new Map<string, number>();
  const coachingIds = new Map<string, Set<string>>();
  for (const row of records.higherapplications ?? []) {
    if (row.archived || row.status !== 'enrolled') continue;
    counts.set(row.scopeId, (counts.get(row.scopeId) ?? 0) + 1);
  }
  for (const row of records.coachingenrolments ?? []) {
    if (row.archived || row.status !== 'active') continue;
    const codes = coachingIds.get(row.scopeId) ?? new Set<string>();
    codes.add(String(row.data.code).trim().toLowerCase() || row.id);
    coachingIds.set(row.scopeId, codes);
  }
  const byInstitution = institutions.map((inst) => ({
    inst,
    students: inst.profile === 'school' ? schoolCount(inst.id) : inst.profile === 'institute'
      ? coachingIds.get(inst.id)?.size ?? 0 : counts.get(inst.id) ?? 0,
    staff: staff.members.filter((member) => member.instId === inst.id && !isExited(member.employment.status)).length,
    campuses: inst.campuses.filter((campus) => campus.status !== 'archived').length,
  }));
  const byOrganization = organizations.map((org) => {
    const owned = byInstitution.filter((item) => item.inst.orgId === org.id && item.inst.status !== 'archived');
    return { org, institutions: owned.length, students: owned.reduce((total, row) => total + row.students, 0), seats: billing[org.id]?.studentSeats,
      staff: owned.reduce((total, row) => total + row.staff, 0) };
  });
  return { byInstitution, byOrganization };
}
