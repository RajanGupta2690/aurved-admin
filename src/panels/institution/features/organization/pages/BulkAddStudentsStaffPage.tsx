import { Link } from 'react-router-dom';
import { usePortal } from '../../../../../core/context/portalContext';
import { isExternal } from '../../../../../core/org/rules';
import PageContainer from '../../../../../shared/layout/PageContainer';
import DataTable from '../../../../../shared/ui/DataTable';
import type { Column } from '../../../../../shared/ui/DataTable';
import { PageHeader } from '../../../../../shared/ui/Layout';

export default function BulkAddStudentsStaffPage() {
  const { org, institutions, canIn, path } = usePortal();
  const rows = institutions.filter((inst) => inst.orgId === org.id && inst.status === 'active' && !isExternal(inst)).map((inst) => ({
    ...inst,
    students: canIn('students.directory.import', inst.id).allowed && canIn('students.directory.view', inst.id).allowed,
    staff: canIn('staff.directory.import', inst.id).allowed && canIn('staff.directory.view', inst.id).allowed,
  })).filter((inst) => inst.students || inst.staff);
  const columns: Column<(typeof rows)[number]>[] = [
    { key: 'name', header: 'Institution', sortable: true, accessor: (row) => row.name },
    { key: 'city', header: 'City', sortable: true, accessor: (row) => row.city },
    { key: 'imports', header: 'Import options', cell: (row) => (
      <div className="flex flex-wrap gap-2">
        {row.students && <Link to={`/inst/${row.id}/students/import`} className="btn-secondary">Import students<span className="sr-only"> at {row.name}</span></Link>}
        {row.staff && <Link to={`/inst/${row.id}/staff-import`} className="btn-secondary">Import staff<span className="sr-only"> at {row.name}</span></Link>}
      </div>
    ) },
  ];
  return (
    <PageContainer>
      <PageHeader title="Branch imports" description="Choose the institution where each CSV should be imported." breadcrumbs={[{ label: org.name, to: path() }, { label: 'Branch imports' }]} />
      <DataTable caption="Institutions where you can import students or staff" rows={rows} columns={columns} rowKey={(row) => row.id}
        searchText={(row) => `${row.name} ${row.city}`} searchPlaceholder="Search institutions or cities" emptyTitle="No import destinations"
        emptyDescription="An active institution appears here when your role can import students or staff there." />
    </PageContainer>
  );
}
