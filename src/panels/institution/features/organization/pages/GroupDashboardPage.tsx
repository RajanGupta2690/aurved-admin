import { Link } from 'react-router-dom';
import { Building2, GraduationCap, MapPin, UsersRound } from 'lucide-react';
import { useStudentCounts } from '../../../../../core/api/studentQueries';
import { usePortal } from '../../../../../core/context/portalContext';
import { isExternal } from '../../../../../core/org/rules';
import { isExited } from '../../../../../core/staff/model';
import PageContainer from '../../../../../shared/layout/PageContainer';
import DataTable from '../../../../../shared/ui/DataTable';
import type { Column } from '../../../../../shared/ui/DataTable';
import { PageHeader } from '../../../../../shared/ui/Layout';
import { MetricCard } from '../../../../../shared/ui/Charts';
import { useStaff } from '../../staff/hooks';

export default function GroupDashboardPage() {
  const { org, institutions, path, can, canIn } = usePortal();
  const { members } = useStaff();
  const studentCount = useStudentCounts();
  const rows = institutions.filter((inst) => inst.orgId === org.id && !isExternal(inst) && inst.status === 'active').map((inst) => ({
    id: inst.id,
    name: inst.name,
    city: inst.city,
    campuses: inst.campuses.filter((campus) => campus.status !== 'archived').length,
    students: canIn('students.directory.view', inst.id).allowed ? studentCount(inst.id) : null,
    staff: canIn('staff.directory.view', inst.id).allowed ? members.filter((member) => member.instId === inst.id && !isExited(member.employment.status)).length : null,
  }));
  const columns: Column<(typeof rows)[number]>[] = [
    { key: 'name', header: 'Institution', sortable: true, accessor: (row) => row.name, cell: (row) => <Link to={`/inst/${row.id}`} className="font-semibold text-primary-700 hover:underline">{row.name}</Link> },
    { key: 'city', header: 'City', sortable: true, accessor: (row) => row.city },
    { key: 'campuses', header: 'Campuses', align: 'right', sortable: true, accessor: (row) => row.campuses },
    { key: 'students', header: 'Active students', align: 'right', sortable: true, accessor: (row) => row.students ?? 'Restricted' },
    { key: 'staff', header: 'Current staff', align: 'right', sortable: true, accessor: (row) => row.staff ?? 'Restricted' },
  ];
  return (
    <PageContainer>
      <PageHeader title="Group dashboard" description={org.name} breadcrumbs={[{ label: org.name, to: path() }, { label: 'Group dashboard' }]} actions={
        <>
          {can('org.branches.view').allowed && can('org.institutions.view').allowed && <Link to={path('branches')} className="btn-secondary">Branches</Link>}
          {can('org.bulkadd.view').allowed && <Link to={path('bulk-add')} className="btn-secondary">Branch imports</Link>}
          {can('groupoperations.branchtransfers.view').allowed && <Link to={path('groupoperations/branchtransfers')} className="btn-secondary">Student transfers</Link>}
        </>
      } />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Active institutions" value={String(rows.length)} icon={<Building2 size={18} aria-hidden="true" />} definition="Active institutions governed by the organization." period="Current" updated="On change" coverage="Governed institutions" />
        <MetricCard label="Active campuses" value={String(rows.reduce((total, row) => total + row.campuses, 0))} icon={<MapPin size={18} aria-hidden="true" />} definition="Campuses that are open across active institutions." period="Current" updated="On change" coverage="Governed institutions" />
        <MetricCard label="Visible student records" value={String(rows.reduce((total, row) => total + (row.students ?? 0), 0))} icon={<GraduationCap size={18} aria-hidden="true" />} definition="Active student records at institutions where your role can open the student directory." period="Current" updated="On change" coverage={`${rows.filter((row) => row.students !== null).length} of ${rows.length} institutions`} />
        <MetricCard label="Visible staff records" value={String(rows.reduce((total, row) => total + (row.staff ?? 0), 0))} icon={<UsersRound size={18} aria-hidden="true" />} definition="Current employment records at institutions where your role can open the staff directory." period="Current" updated="On change" coverage={`${rows.filter((row) => row.staff !== null).length} of ${rows.length} institutions`} />
      </div>
      <DataTable caption="Institutions managed by the group" rows={rows} columns={columns} rowKey={(row) => row.id} searchText={(row) => `${row.name} ${row.city}`}
        searchPlaceholder="Search institutions or cities" emptyTitle="No active institutions" emptyDescription="Active institutions governed by this organization will appear here." />
    </PageContainer>
  );
}
