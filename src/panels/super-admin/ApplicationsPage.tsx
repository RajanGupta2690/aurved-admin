import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { onboardingStore } from '../../core/api/onboardingStore';
import type { InstitutionApplication } from '../../core/api/onboardingStore';
import { useStore } from '../../core/api/persistedStore';
import { APPLICATION_STATUS, applicationStatus } from '../../core/onboarding/verification';
import { CUSTOMER_TYPES } from '../../shared/plans/catalogue';
import { StatusBadge } from '../../shared/ui/Badge';
import DataTable from '../../shared/ui/DataTable';
import type { Column } from '../../shared/ui/DataTable';
import { SelectField } from '../../shared/ui/Field';
import { PageHeader } from '../../shared/ui/Layout';

export default function ApplicationsPage() {
  const [filter, setFilter] = useState('');
  const apps = useStore(onboardingStore).filter((item): item is InstitutionApplication => item.role === 'owner');
  const rows = apps.filter((item) => !filter || applicationStatus(item) === filter);
  const columns: Column<InstitutionApplication>[] = [
    { key: 'institution', header: 'Institution', sortable: true, accessor: (row) => row.institutionName, cell: (row) => (
      <Link className="font-semibold text-primary-800 hover:underline" to={`/applications/${row.id}`}>{row.institutionName}</Link>
    ) },
    { key: 'type', header: 'Type', sortable: true, accessor: (row) => CUSTOMER_TYPES.find((item) => item.value === row.type)?.label ?? row.type },
    { key: 'applicant', header: 'Applicant', sortable: true, accessor: (row) => row.name },
    { key: 'date', header: 'Submitted', sortable: true, accessor: (row) => row.submittedAt.slice(0, 10) },
    { key: 'status', header: 'Status', sortable: true, accessor: (row) => APPLICATION_STATUS[applicationStatus(row)], cell: (row) => (
      <StatusBadge status={applicationStatus(row) === 'submitted' ? 'pending' : applicationStatus(row) === 'changes_requested' ? 'in_review' : applicationStatus(row)}
        label={APPLICATION_STATUS[applicationStatus(row)]} />
    ) },
  ];

  return (
    <>
      <PageHeader title="Institution applications"
        description="Verify sample documents, decide applications and activate approved workspaces."
        actions={<a href={`${import.meta.env.BASE_URL}auth/signup`} className="btn-secondary inline-flex items-center gap-2">Open application form <ArrowUpRight size={16} aria-hidden="true" /></a>} />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {(['submitted', 'changes_requested', 'verified'] as const).map((status) => (
          <button key={status} type="button" onClick={() => setFilter(filter === status ? '' : status)} aria-pressed={filter === status}
            className="rounded-xl border border-[#d7dfd5] bg-white px-4 py-3 text-left transition-colors hover:bg-[#edf2e9] aria-pressed:border-[#365447] aria-pressed:bg-[#edf2e9]">
            <span className="block text-sm font-medium text-charcoal-700">{APPLICATION_STATUS[status]}</span>
            <span className="mt-1 block text-2xl font-semibold tabular-nums">{apps.filter((item) => applicationStatus(item) === status).length}</span>
          </button>
        ))}
      </div>
      <div className="mb-4 max-w-xs">
        <SelectField label="Filter by status" value={filter} onChange={setFilter} placeholder="All statuses"
          options={Object.entries(APPLICATION_STATUS).map(([value, label]) => ({ value, label }))} />
      </div>
      <div className="overflow-hidden rounded-xl border border-[#d7dfd5] bg-white">
        <DataTable caption="Institution applications" rows={rows} columns={columns}
          rowKey={(row) => row.id} initialSort={{ key: 'date', direction: 'desc' }} searchPlaceholder="Search institutions or applicants"
          searchText={(row) => `${row.institutionName} ${row.name} ${row.email} ${row.id}`}
          emptyTitle="No matching applications"
          emptyDescription="Applications appear here after an owner submits the demo sign-up form." />
      </div>
    </>
  );
}
