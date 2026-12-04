import { Link } from 'react-router-dom';
import { usePlatformUsage } from '../../core/platform/usage';
import { StatusBadge } from '../../shared/ui/Badge';
import DataTable from '../../shared/ui/DataTable';
import type { Column } from '../../shared/ui/DataTable';
import { PageHeader } from '../../shared/ui/Layout';

type Row = ReturnType<typeof usePlatformUsage>['byInstitution'][number];
const columns: Column<Row>[] = [
  { key: 'name', header: 'Institution', sortable: true, accessor: (row) => row.inst.name, cell: ({ inst }) => (
    <Link className="font-semibold text-primary-800 hover:underline" to={`/institutions/${inst.id}`}>{inst.name}</Link>
  ) },
  { key: 'profile', header: 'Profile', sortable: true, accessor: (row) => row.inst.profile },
  { key: 'city', header: 'Location', sortable: true, accessor: (row) => [row.inst.city, row.inst.country].filter(Boolean).join(', ') },
  { key: 'students', header: 'Learners', sortable: true, align: 'right', accessor: (row) => row.students },
  { key: 'status', header: 'Workspace', sortable: true, accessor: (row) => row.inst.status, cell: (row) => <StatusBadge status={row.inst.status} /> },
];

export default function CustomersPage() {
  const { byInstitution } = usePlatformUsage();
  return <>
    <PageHeader title="Institutions" description="Manage customer workspaces, subscriptions, feature plans and limits."
      actions={<a href={`${import.meta.env.BASE_URL}auth/signup`} className="btn-primary">Start an institution application</a>} />
    <div className="overflow-hidden rounded-xl border border-[#d7dfd5] bg-white">
      <DataTable caption="Institution directory" rows={byInstitution} columns={columns} rowKey={(row) => row.inst.id}
        searchText={({ inst }) => `${inst.name} ${inst.profile} ${inst.status} ${inst.city} ${inst.country}`}
        searchPlaceholder="Search institutions" initialSort={{ key: 'name', direction: 'asc' }} emptyTitle="No matching institutions" />
    </div>
  </>;
}
