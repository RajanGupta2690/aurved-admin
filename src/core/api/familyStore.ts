import { parents as seedParents, students as seedStudents } from '../../data/mockData';
import type { Parent } from '../../types';
import { createInstitutionStore } from './persistedStore';
import { DEFAULT_INSTITUTION_ID } from '../../data/demo/tenants';
import { useInstitution } from '../context/portalContext';
import { createParentForStudent, isFamilyState, linkStudent, removeParent, seedFamilyState, unlinkStudent, updateParent } from './familyLogic';
import type { FamilyState, ParentFields } from './familyLogic';

/**
 * Demo store for parent records and student links. Saved in the browser through the shared demo store,
 * so "Reset demo data" in the Help centre resets it too. It will be replaced by an API-backed service.
 * Components only use useFamily().
 */
const empty = seedFamilyState([], []);
const store = createInstitutionStore<FamilyState>('family', DEFAULT_INSTITUTION_ID, () => seedFamilyState(seedParents, seedStudents), empty, isFamilyState);

export function useFamily() {
  const { id } = useInstitution();
  const family = store.useValue(id);
  return {
    family,
    actions: {
      createAndLink(studentId: string, fields: ParentFields): Parent {
        const result = createParentForStudent(store.get(id), studentId, fields);
        store.update(id, () => result.state);
        return result.parent;
      },
      link(studentId: string, parentId: string) {
        store.update(id, (state) => linkStudent(state, studentId, parentId));
      },
      unlink(studentId: string) {
        store.update(id, (state) => unlinkStudent(state, studentId));
      },
      remove(parentId: string) {
        store.update(id, (state) => removeParent(state, parentId));
      },
      update(parentId: string, fields: ParentFields) {
        store.update(id, (state) => updateParent(state, parentId, fields));
      },
    },
  };
}
