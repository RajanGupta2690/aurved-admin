import { students as seedStudents } from '../../data/mockData';
import type { Student } from '../../types';
import { createInstitutionStore } from './persistedStore';
import type { RecordsState } from '../records/types';
import { DEFAULT_INSTITUTION_ID } from '../../data/demo/tenants';
import { nextStudentCode } from './familyLogic';

/**
 * Demo store for the Students screens. The seed students come from the sample school.
 * Students added here are kept next to them, removed ones are hidden and changes to any student are kept
 * on top of the seed. Reset demo data brings the seed back.
 */
interface StudentState {
  added: Student[];
  removed: string[];
  /** Changed fields per student id. Older saved data has none. */
  edited?: Record<string, Partial<Student>>;
}

const isState = (value: unknown): value is StudentState => !!value && typeof value === 'object' && Array.isArray((value as StudentState).added) && Array.isArray((value as StudentState).removed);

const empty: StudentState = { added: [], removed: [], edited: {} };
const store = createInstitutionStore('students', DEFAULT_INSTITUTION_ID, () => empty, empty, isState);

function allStudents(instId: string | undefined, state: StudentState, records: RecordsState): Student[] {
  if (!instId) return [];
  const seeds = instId === DEFAULT_INSTITUTION_ID ? seedStudents : [];
  const transferred = new Set<string>();
  const enrolments: Student[] = [];
  for (const row of records.branchtransfers ?? []) {
    const transfer = row.studentTransfer;
    if (row.status !== 'completed' || !transfer) continue;
    if (transfer.fromInstitution === instId) transferred.add(transfer.fromStudent);
    if (transfer.toInstitution === instId) enrolments.push(transfer.enrolment);
  }
  return [...seeds, ...state.added, ...enrolments].map((student) => {
    const base = state.edited?.[student.id] ? { ...student, ...state.edited[student.id] } : student;
    return transferred.has(student.id) ? { ...base, status: 'transferred' } : base;
  });
}

function studentsFrom(instId: string | undefined, state: StudentState, records: RecordsState): Student[] {
  const archived = new Set(state.removed);
  return allStudents(instId, state, records).filter((student) => !archived.has(student.id));
}

export const studentActions = {
  nextCode(instId: string, year: number, records: RecordsState) {
    return nextStudentCode(allStudents(instId, store.get(instId), records), year);
  },
  addMany(instId: string, students: Student[], records: RecordsState = {}) {
    if (!students.length) return 0;
    let added = 0;
    store.update(instId, (previous) => {
      const codes = new Set(allStudents(instId, previous, records).map((student) => student.admissionNumber.trim().toLowerCase()));
      const accepted = students.filter((student) => {
        const code = student.admissionNumber.trim().toLowerCase();
        if (!code || codes.has(code)) return false;
        codes.add(code);
        return true;
      });
      added = accepted.length;
      return { ...previous, added: [...previous.added, ...accepted] };
    });
    return added;
  },
  /** Changes details of a student. The school student ID and id never change. */
  update(instId: string, id: string, patch: Partial<Omit<Student, 'id' | 'admissionNumber'>>) {
    store.update(instId, (previous) => ({
      ...previous,
      added: previous.added.map((student) => (student.id === id ? { ...student, ...patch } : student)),
      edited: previous.added.some((student) => student.id === id) ? previous.edited : { ...(previous.edited ?? {}), [id]: { ...(previous.edited?.[id] ?? {}), ...patch } },
    }));
  },
  remove(instId: string, id: string) {
    store.update(instId, (previous) => previous.removed.includes(id) ? previous : { ...previous, removed: [...previous.removed, id] });
  },
  restore(instId: string, id: string) {
    store.update(instId, (previous) => ({ ...previous, removed: previous.removed.filter((entry) => entry !== id) }));
  },
};

export function studentsAt(instId: string, records: RecordsState = {}): Student[] {
  return studentsFrom(instId, store.get(instId), records);
}

export function hasStudentCode(instId: string, code: string, records: RecordsState): boolean {
  return allStudents(instId, store.get(instId), records).some((student) => student.admissionNumber.trim().toLowerCase() === code.trim().toLowerCase());
}

export function useStudentDirectory(instId: string | undefined, records: RecordsState, archived = false): Student[] {
  const state = store.useValue(instId);
  return archived ? allStudents(instId, state, records).filter((student) => state.removed.includes(student.id)) : studentsFrom(instId, state, records);
}

export function useStudentCountsIn(records: RecordsState): (instId: string) => number {
  const values = store.useValues();
  return (instId) => studentsFrom(instId, values[instId] ?? empty, records).filter((student) => student.status === 'active').length;
}
