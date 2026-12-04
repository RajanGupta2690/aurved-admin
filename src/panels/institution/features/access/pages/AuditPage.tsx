import { useState } from 'react';
import { usePortal } from '../../../../../core/context/portalContext';
import { HISTORY_KIND_LABEL } from '../../../../../core/org/model';
import type { HistoryKind } from '../../../../../core/org/model';
import { isExternal } from '../../../../../core/org/rules';
import PageContainer from '../../../../../shared/layout/PageContainer';
import { Badge } from '../../../../../shared/ui/Badge';
import Button from '../../../../../shared/ui/Button';
import { csvCell } from '../../../../../shared/ui/csvCell';
import DataTable from '../../../../../shared/ui/DataTable';
import type { Column } from '../../../../../shared/ui/DataTable';
import { downloadText } from '../../../../../shared/ui/downloadText';
import { CheckboxField, SelectField, TextField } from '../../../../../shared/ui/Field';
import { Alert } from '../../../../../shared/ui/Feedback';
import { DescriptionList, PageHeader } from '../../../../../shared/ui/Layout';
import { Dialog } from '../../../../../shared/ui/Overlay';
import { useOrgData, useWorld } from '../../organization/hooks';
import { formatDateTime } from '../../../../../core/i18n/format';
import { openRecordPreview } from '../../records/printRecord';

/** Changes that matter for security. Everything else is in the change history. */
const AUDIT_KINDS: HistoryKind[] = ['role', 'feature', 'policy', 'agreement', 'link', 'relationship'];
const PARENT_VISIBLE: HistoryKind[] = ['link', 'relationship', 'agreement'];

interface Row {
  id: string;
  at: string;
  byName: string;
  type: string;
  action: string;
  resource: string;
  summary: string;
  reason: string;
  where: string;
}

const exportFields = [
  { key: 'at', label: 'Timestamp' }, { key: 'byName', label: 'User' }, { key: 'type', label: 'Event' },
  { key: 'action', label: 'Action' }, { key: 'resource', label: 'Resource' },
  { key: 'where', label: 'Institution' }, { key: 'summary', label: 'Details' }, { key: 'reason', label: 'Reason' },
] as const;
type ExportKey = (typeof exportFields)[number]['key'];
const options = (values: string[]) => [...new Set(values)].sort().map((value) => ({ value, label: value }));

/** ACC-13. Who changed access, and who was turned away. */
export default function AuditPage({ detailed = false }: { detailed?: boolean }) {
  const { scope, org, inst, can, path } = usePortal();
  const { institutions } = useOrgData();
  const world = useWorld();
  const [type, setType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [user, setUser] = useState('');
  const [action, setAction] = useState('');
  const [resource, setResource] = useState('');
  const [places, setPlaces] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [detail, setDetail] = useState<Row | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [format, setFormat] = useState('csv');
  const [fields, setFields] = useState<ExportKey[]>(exportFields.map((field) => field.key));
  const [error, setError] = useState('');

  const nameOf = (id?: string) => (id ? institutions.find((item) => item.id === id)?.shortName ?? id : org.name);
  const hiddenFromParent = (instId?: string) => {
    const about = institutions.find((item) => item.id === instId);
    return Boolean(about && isExternal(about));
  };

  const changes: Row[] = world.history
    .filter((entry) => detailed || AUDIT_KINDS.includes(entry.kind))
    .filter((entry) => (scope === 'inst' ? entry.instId === inst?.id || (!entry.instId && entry.orgId === org.id) : entry.orgId === org.id && !(hiddenFromParent(entry.instId) && !PARENT_VISIBLE.includes(entry.kind))))
    .map((entry) => ({ id: entry.id, at: entry.at, byName: entry.byName, type: HISTORY_KIND_LABEL[entry.kind], action: entry.action ?? 'Changed', resource: entry.resource ?? HISTORY_KIND_LABEL[entry.kind], summary: entry.summary, reason: entry.reason ?? '', where: nameOf(entry.instId) }));
  const refusals: Row[] = world.audit
    .filter((event) => (scope === 'inst' ? event.instId === inst?.id : event.orgId === org.id && !hiddenFromParent(event.instId)))
    .map((event) => ({ id: event.id, at: event.at, byName: event.byName, type: 'Access refused', action: 'Denied', resource: 'Page', summary: event.detail, reason: '', where: nameOf(event.instId) }));
  const all = [...changes, ...refusals];
  const searchText = (row: Row) => `${row.summary} ${row.byName} ${row.reason} ${row.where} ${row.type} ${row.action} ${row.resource}`;
  const rows = all.filter((row) => (!type || row.type === type) && (!from || row.at.slice(0, 10) >= from)
    && (!to || row.at.slice(0, 10) <= to) && (!user || row.byName === user)
    && (!action || row.action === action) && (!resource || row.resource === resource)
    && (!places.length || places.includes(row.where)) && searchText(row).toLowerCase().includes(query.trim().toLowerCase()));
  const exportRows = () => {
    const columns = exportFields.filter((field) => fields.includes(field.key));
    const sorted = [...rows].sort((a, b) => b.at.localeCompare(a.at));
    const filename = `${(inst ?? org).id}-audit`;
    if (format === 'json') {
      downloadText(`${filename}.json`, JSON.stringify(sorted.map((row) => Object.fromEntries(columns.map((column) => [column.key, row[column.key]]))), null, 2), 'application/json');
    } else if (format === 'pdf') {
      if (!openRecordPreview({ institution: inst?.name ?? org.name, type: 'Audit log', fields: sorted.map((row, index) => ({
        label: `Event ${index + 1}`, value: columns.map((column) => `${column.label}: ${row[column.key]}`).join('\n'),
      })) })) {
        setError('Allow pop-ups to open the print preview.');
        return;
      }
    } else {
      const csv = [columns.map((column) => csvCell(column.label)).join(','), ...sorted.map((row) => columns.map((column) => csvCell(row[column.key])).join(','))].join('\r\n');
      downloadText(`${filename}.csv`, csv, 'text/csv;charset=utf-8');
    }
    setExportOpen(false);
  };

  const columns: Column<Row>[] = [
    { key: 'at', header: 'When', sortable: true, accessor: (row) => row.at, cell: (row) => formatDateTime(row.at), exportValue: (row) => row.at },
    { key: 'by', header: 'Who', sortable: true, accessor: (row) => row.byName },
    { key: 'type', header: 'Event', sortable: true, accessor: (row) => row.type, cell: (row) => <Badge tone={row.type === 'Access refused' ? 'danger' : 'neutral'}>{row.type}</Badge> },
    ...(detailed ? [
      { key: 'action', header: 'Action', sortable: true, accessor: (row: Row) => row.action },
      { key: 'resource', header: 'Resource', sortable: true, accessor: (row: Row) => row.resource },
    ] : []),
    { key: 'summary', header: 'What happened', accessor: (row) => row.summary, className: 'min-w-[16rem]' },
    { key: 'reason', header: 'Reason', accessor: (row) => row.reason },
    { key: 'where', header: 'Where', sortable: true, accessor: (row) => row.where },
  ];

  return (
    <PageContainer>
      <PageHeader
        title={detailed ? 'Detailed audit log' : 'Audit log'}
        eyebrow={detailed ? 'M12-07' : 'ACC-13'}
        description={detailed ? 'Review recorded changes and access refusals across the organization.' : 'Changes to roles, features, policy, sharing and links, and every time someone was refused a screen. Entries cannot be edited or removed.'}
        breadcrumbs={[{ label: inst?.shortName ?? org.name, to: path() }, { label: 'Audit log' }]}
        actions={detailed && can('access.audit.export').allowed && <Button onClick={() => { setError(''); setExportOpen(true); }} disabled={!rows.length}>Export results</Button>}
      />
      <div className="card !p-0 overflow-hidden">
        <DataTable
          caption="Audit log"
          rows={rows}
          columns={columns}
          rowKey={(row) => row.id}
          searchText={detailed ? undefined : searchText}
          searchPlaceholder="Search the audit log"
          exportName={!detailed && can('access.audit.export').allowed ? `${(inst ?? org).id}-audit` : undefined}
          pageSize={detailed ? 20 : undefined}
          rowActions={detailed ? (row) => <Button size="sm" onClick={() => setDetail(row)}>Details</Button> : undefined}
          initialSort={{ key: 'at', direction: 'desc' }}
          filters={
            <div className="flex flex-wrap items-end gap-3">
              <SelectField label="Event" hideLabel placeholder="All events" value={type} onChange={setType} options={options(all.map((row) => row.type))} />
              <TextField label="From date" type="date" value={from} onChange={setFrom} max={to || undefined} />
              <TextField label="To date" type="date" value={to} onChange={setTo} min={from || undefined} />
              {detailed && <>
                <SelectField label="User" placeholder="All users" value={user} onChange={setUser} options={options(all.map((row) => row.byName))} />
                <SelectField label="Action" placeholder="All actions" value={action} onChange={setAction} options={options(all.map((row) => row.action))} />
                <SelectField label="Resource" placeholder="All resources" value={resource} onChange={setResource} options={options(all.map((row) => row.resource))} />
                <label className="grid gap-1 text-sm font-medium">
                  Institutions
                  <select multiple size={2} className="rounded-lg border border-warm-300 px-2" value={places} onChange={(event) => setPlaces(Array.from(event.currentTarget.selectedOptions, (item) => item.value))}>
                    {options(all.map((row) => row.where)).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </label>
                <TextField label="Search the audit log" type="search" value={query} onChange={setQuery} />
                <Button onClick={() => { setType(''); setFrom(''); setTo(''); setUser(''); setAction(''); setResource(''); setPlaces([]); setQuery(''); }}>Reset filters</Button>
              </>}
            </div>
          }
          emptyTitle="No events match"
          emptyDescription="Change the filters or the dates."
        />
      </div>
      {detailed && <>
        <Dialog open={Boolean(detail)} title="Audit entry" onClose={() => setDetail(null)}>
          {detail && <DescriptionList columns={1} items={exportFields.map((field) => ({ label: field.label, value: detail[field.key] || undefined }))} />}
        </Dialog>
        <Dialog open={exportOpen && can('access.audit.export').allowed} title="Export audit results" onClose={() => setExportOpen(false)}
          footer={<Button variant="primary" onClick={exportRows} disabled={!fields.length || !rows.length}>{format === 'pdf' ? 'Open print preview' : 'Download'}</Button>}>
          <div className="space-y-3">
            <p className="text-sm">Export {rows.length} matching events. For a PDF, choose Save as PDF in the print dialog.</p>
            <SelectField label="Format" value={format} onChange={setFormat} options={[{ value: 'csv', label: 'CSV' }, { value: 'json', label: 'JSON' }, { value: 'pdf', label: 'PDF' }]} />
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Fields</legend>
              <div className="grid gap-2 sm:grid-cols-2">{exportFields.map((field) => <CheckboxField key={field.key} label={field.label} checked={fields.includes(field.key)}
                onChange={(checked) => setFields(checked ? [...fields, field.key] : fields.filter((key) => key !== field.key))} />)}</div>
            </fieldset>
            {error && <Alert tone="danger">{error}</Alert>}
          </div>
        </Dialog>
      </>}
    </PageContainer>
  );
}
