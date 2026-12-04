import { useStore } from '../../../../core/api/persistedStore';
import { useStudents } from '../../../../core/api/studentQueries';
import { recordsStore } from '../../../../core/api/stores';
import { usePortal } from '../../../../core/context/portalContext';
import { collectionByKey, RECORD_MODULES } from '../../../../core/records/registry';
import type { CollectionDef, FieldDef, ModuleGroup, RecordRow } from '../../../../core/records/types';
import { projectRecords } from '../../../../core/records/ops';
import { academicGroupsFor } from '../../../../core/education/academicGroups';
import { useStaff } from '../staff/hooks';

/** Records live in a place: an institution, or the organization for university level collections. */
export function useScopeId(module: ModuleGroup): string {
  const { inst, org } = usePortal();
  return module.scope === 'org' ? org.id : inst?.id ?? org.id;
}

export function useRows(def: CollectionDef, scopeId: string, includeArchived = false): RecordRow[] {
  const state = useStore(recordsStore);
  const rows = (state[def.key] ?? []).filter((row) => row.scopeId === scopeId && (includeArchived || !row.archived));
  return projectRecords(def, rows);
}

export function useModule(key: string): ModuleGroup | undefined {
  return RECORD_MODULES.find((module) => module.key === key);
}

/** Names for staff and institution ids, for tables and forms. */
export function useNames() {
  const { institutions, can } = usePortal();
  const state = useStaff();
  const records = useStore(recordsStore);
  const students = useStudents();
  return {
    staffName: (id: string) => state.members.find((member) => member.id === id)?.person.fullName ?? id,
    instName: (id: string) => institutions.find((inst) => inst.id === id)?.shortName ?? id,
    studentName: (id: string) => can('students.directory.view').allowed ? students.find((student) => student.id === id)?.fullName ?? 'Unavailable student' : 'Restricted student',
    placementName: (instId: string, sectionId: string) => {
      const inst = institutions.find((item) => item.id === instId);
      const groups = inst ? academicGroupsFor(inst, records).groups : [];
      for (const group of groups) {
        const section = group.sections.find((item) => item.id === sectionId);
        if (section) return `${group.name} · ${section.name}`;
      }
      return 'Unavailable placement';
    },
    recordName: (scopeId: string) => (reference: NonNullable<FieldDef['reference']>, id: string) => {
      const def = collectionByKey(reference.collection);
      if (!def || !can(`${def.module}.${def.key}.view`).allowed) return 'Restricted record';
      const row = records[reference.collection]?.find((item) => item.scopeId === scopeId && item.id === id);
      return row ? String(row.data[reference.label] ?? id) : 'Unavailable record';
    },
  };
}
