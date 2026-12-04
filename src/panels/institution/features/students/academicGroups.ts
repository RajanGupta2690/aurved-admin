import { useStore } from '../../../../core/api/persistedStore';
import { recordsStore } from '../../../../core/api/stores';
import { useInstitution, usePortal } from '../../../../core/context/portalContext';
import { academicGroupsFor } from '../../../../core/education/academicGroups';

export function useAcademicGroups() {
  const inst = useInstitution();
  const { path } = usePortal();
  const records = useStore(recordsStore);
  const groups = academicGroupsFor(inst, records);
  return { ...groups, setupPath: path(groups.setup) };
}
