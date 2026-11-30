import type { Student } from '../../types';
import { usePortal } from '../context/portalContext';
import { useStore } from './persistedStore';
import { studentActions as scopedActions, useStudentCountsIn, useStudentDirectory } from './studentStore';
import { recordsStore } from './stores';

export const studentActions = {
  ...scopedActions,
  nextCode(instId: string, year: number) {
    return scopedActions.nextCode(instId, year, recordsStore.get());
  },
  addMany(instId: string, students: Student[]) {
    return scopedActions.addMany(instId, students, recordsStore.get());
  },
};

function useDirectory(archived = false) {
  const { inst } = usePortal();
  const records = useStore(recordsStore);
  return useStudentDirectory(inst?.id, records, archived);
}

export function useStudents() {
  return useDirectory();
}

export function useArchivedStudents() {
  return useDirectory(true);
}

export function useStudentCounts() {
  return useStudentCountsIn(useStore(recordsStore));
}
