import { useState } from 'react';
import { useStore } from '../../core/api/persistedStore';
import { orgStore } from '../../core/api/stores';
import { onboardingStore } from '../../core/api/onboardingStore';
import { usePlatformUsage } from '../../core/platform/usage';
import { platformAudit } from '../../core/platform/platformAudit';
import type { PlatformEvent } from '../../core/platform/platformAudit';
import { answerSupportTicket, supportTickets, TICKET_STATUS } from '../../core/platform/support';
import type { SupportTicket, TicketStatus } from '../../core/platform/support';
import { PLATFORM_REVIEWER } from '../../core/platform/operators';
import { StatusBadge } from '../../shared/ui/Badge';
import Button from '../../shared/ui/Button';
import DataTable from '../../shared/ui/DataTable';
import type { Column } from '../../shared/ui/DataTable';
import { Alert } from '../../shared/ui/Feedback';
import { SelectField, TextareaField } from '../../shared/ui/Field';
import { Card, PageHeader } from '../../shared/ui/Layout';
import { downloadText } from '../../shared/ui/downloadText';
import { csvCell } from '../../shared/ui/csvCell';

const statusItems = Object.entries(TICKET_STATUS).map(([value, label]) => ({ value, label }));

export function SupportPage() {
  const { institutions, organizations } = useStore(orgStore);
  const tickets = useStore(supportTickets);
  const [selected, setSelected] = useState('');
  const [filter, setFilter] = useState('');
  const [reply, setReply] = useState('');
  const [status, setStatus] = useState<TicketStatus>('open');
  const [error, setError] = useState<string | null>(null);
  const current = tickets.find((item) => item.id === selected);
  const place = (item: SupportTicket) => institutions.find((inst) => inst.id === item.instId)?.name ?? organizations.find((org) => org.id === item.orgId)?.name ?? 'Unknown';
  const columns: Column<SupportTicket>[] = [
    { key: 'subject', header: 'Request', accessor: (row) => row.subject, cell: (row) => <button className="text-left font-semibold text-primary-800 hover:underline"
      onClick={() => { setSelected(row.id); setStatus(row.status); setReply(''); setError(null); }}>{row.subject}</button> },
    { key: 'institution', header: 'Institution', accessor: place },
    { key: 'topic', header: 'Topic', accessor: (row) => row.topic },
    { key: 'status', header: 'Status', accessor: (row) => row.status, cell: (row) => <StatusBadge status={row.status} label={TICKET_STATUS[row.status]} /> },
  ];

  return <>
    <PageHeader title="Support" description="Respond to institution requests and track their resolution." />
    <div className="mb-4 max-w-sm"><SelectField label="Filter support status" value={filter} onChange={setFilter} placeholder="All requests" options={statusItems} /></div>
    <div className="overflow-hidden rounded-xl border border-[#d7dfd5] bg-white">
      <DataTable caption="Support requests" rows={tickets.filter((item) => !filter || item.status === filter)} columns={columns}
        rowKey={(row) => row.id} searchText={(row) => `${row.subject} ${row.topic} ${place(row)}`} searchPlaceholder="Search support requests"
        emptyTitle="No matching support requests" emptyDescription="Institutions create requests in the Help centre." />
    </div>
    {current && <Card className="mt-5" title={current.subject}>
      <p className="text-sm text-charcoal-700">{place(current)} · {current.topic}</p>
      <ol className="my-4 divide-y divide-warm-200">
        {current.messages.map((item, index) => <li key={index} className="py-3">
          <strong className="text-sm">{item.by}</strong><span className="ml-2 text-xs text-charcoal-600">{item.at.slice(0, 10)}</span>
          <p className="mt-1 whitespace-pre-wrap text-sm">{item.text}</p>
        </li>)}
      </ol>
      {error && <Alert tone="danger" className="mb-3">{error}</Alert>}
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const problem = answerSupportTicket(current.id, reply, status, PLATFORM_REVIEWER);
        setError(problem);
        if (!problem) setReply('');
      }}>
        <SelectField label="Request status" value={status} onChange={(value) => setStatus(value as TicketStatus)} options={statusItems} />
        <TextareaField label="Reply to institution" value={reply} onChange={setReply} rows={3} />
        <Button variant="primary" type="submit">Save response</Button>
      </form>
    </Card>}
  </>;
}

type UsageRow = ReturnType<typeof usePlatformUsage>['byOrganization'][number];

export function UsagePage() {
  const { byInstitution, byOrganization } = usePlatformUsage();
  const open = byInstitution.filter((item) => item.inst.status === 'active');
  const limits = byOrganization.filter((item) => item.seats !== undefined && item.students >= item.seats).length;
  const columns: Column<UsageRow>[] = [
    { key: 'name', header: 'Organisation', accessor: (row) => row.org.name, sortable: true },
    { key: 'institutions', header: 'Institutions', accessor: (row) => row.institutions, sortable: true, align: 'right' },
    { key: 'staff', header: 'Staff', accessor: (row) => row.staff, sortable: true, align: 'right' },
    { key: 'learners', header: 'Learners', accessor: (row) => row.students, sortable: true, align: 'right' },
    { key: 'seats', header: 'Seat limit', accessor: (row) => row.seats ?? 'Unassigned', align: 'right' },
    { key: 'status', header: 'Capacity', accessor: (row) => row.seats === undefined ? 'Unassigned' : `${Math.round(row.students / row.seats * 100)}%` },
  ];
  return <>
    <PageHeader title="Usage and limits" description="Aggregate counts from this browser’s demo workspaces." />
    <div className="mb-5 grid gap-3 sm:grid-cols-3">
      {[['Active institutions', open.length], ['Learners in active institutions', open.reduce((sum, item) => sum + item.students, 0)], ['Organisations at seat limit', limits]].map(([label, value]) =>
        <Card key={label} title={String(label)}><span className="text-2xl font-semibold tabular-nums">{value}</span></Card>)}
    </div>
    <div className="overflow-hidden rounded-xl border border-[#d7dfd5] bg-white"><DataTable caption="Organisation usage" rows={byOrganization}
      columns={columns} rowKey={({ org }) => org.id} searchText={({ org }) => org.name} searchPlaceholder="Search usage" /></div>
  </>;
}

export function AuditPage() {
  const direct = useStore(platformAudit);
  const apps = useStore(onboardingStore);
  const rows = [...direct, ...apps.flatMap((item): PlatformEvent[] => item.role === 'owner'
    ? (item.verification?.events ?? []).map((event, index) => ({
      id: `${item.id}-${index}`, at: event.at, actor: event.by, area: 'Onboarding', subject: item.institutionName, action: event.title, reason: event.note,
    })) : [])].sort((a, b) => b.at.localeCompare(a.at));
  const columns: Column<PlatformEvent>[] = [
    { key: 'date', header: 'Date', accessor: (row) => row.at.slice(0, 16).replace('T', ' '), sortable: true },
    { key: 'area', header: 'Area', accessor: (row) => row.area, sortable: true },
    { key: 'subject', header: 'Subject', accessor: (row) => row.subject },
    { key: 'action', header: 'Action', accessor: (row) => row.action },
    { key: 'actor', header: 'Actor', accessor: (row) => row.actor },
    { key: 'reason', header: 'Reason', accessor: (row) => row.reason ?? '' },
  ];

  return <>
    <PageHeader title="Audit log" description="Review platform actions and their reasons across customer workspaces."
      actions={<Button disabled={!rows.length} onClick={() => downloadText('aurved-platform-audit.csv',
        ['Date,Area,Subject,Action,Actor,Reason', ...rows.map((row) => [row.at, row.area, row.subject, row.action, row.actor, row.reason ?? ''].map(csvCell).join(','))].join('\r\n'), 'text/csv;charset=utf-8')}>Export audit CSV</Button>} />
    <div className="overflow-hidden rounded-xl border border-[#d7dfd5] bg-white">
      <DataTable caption="Platform audit" rows={rows} columns={columns} rowKey={(item) => item.id}
        searchText={(row) => `${row.area} ${row.subject} ${row.actor} ${row.action} ${row.reason ?? ''}`} searchPlaceholder="Search audit log" emptyTitle="No matching events" />
    </div>
  </>;
}
