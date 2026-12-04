import { useState } from 'react';
import { Link } from 'react-router-dom';
import { nowIso, snapshot } from '../../../../../core/api/worldStore';
import { usePortal } from '../../../../../core/context/portalContext';
import { organizationFeatureConfig } from '../../../../../core/features/effective';
import { resolveFeature } from '../../../../../core/features/resolve';
import { isExternal } from '../../../../../core/org/rules';
import { mayDecideInInstitution, setStatus } from '../../../../../core/records/ops';
import type { RecordRow } from '../../../../../core/records/types';
import { transfers } from '../../../../../data/collections/groupOperations';
import PageContainer from '../../../../../shared/layout/PageContainer';
import { Badge } from '../../../../../shared/ui/Badge';
import Button from '../../../../../shared/ui/Button';
import ConfirmDialog from '../../../../../shared/ui/ConfirmDialog';
import DataTable from '../../../../../shared/ui/DataTable';
import type { Column } from '../../../../../shared/ui/DataTable';
import { SelectField } from '../../../../../shared/ui/Field';
import { Alert } from '../../../../../shared/ui/Feedback';
import { DescriptionList, PageHeader } from '../../../../../shared/ui/Layout';
import { Drawer } from '../../../../../shared/ui/Overlay';
import { useRows } from '../../records/hooks';
import { useApply } from '../hooks';

export default function TransferApprovalQueuePage() {
  const { can, inst, institutions, org, path, persona } = usePortal();
  const apply = useApply();
  const all = useRows(transfers, org.id);
  const current = snapshot();
  const [now] = useState(nowIso);
  const available = resolveFeature(organizationFeatureConfig(current.features, org.id), null, 'groupoperations.branchtransfers').available;
  const branches = institutions.filter((item) => item.orgId === org.id && item.status === 'active' && !isExternal(item));
  const [destination, setDestination] = useState('');
  const [status, setStatusFilter] = useState('');
  const [openId, setOpenId] = useState('');
  const [returnId, setReturnId] = useState('');
  const [batch, setBatch] = useState<{ ids: string[]; clear: () => void } | null>(null);
  const [error, setError] = useState('');
  const name = (id: unknown) => institutions.find((item) => item.id === id)?.shortName ?? String(id ?? '');
  const text = (row: RecordRow, key: string) => String(row.data[key] ?? '');
  const pending = available ? all.filter((row) => (!inst || row.data.destination === inst.id) && ['submitted', 'cleared'].includes(row.status ?? '')) : [];
  const rows = pending.filter((row) => (!destination || row.data.destination === destination) && (!status || row.status === status));
  const open = pending.find((row) => row.id === openId);
  const canDecide = (row: RecordRow, target: 'approved' | 'returned') => {
    if (target === 'approved' && row.status !== 'cleared') return false;
    return inst
      ? mayDecideInInstitution(current, transfers, row, target, persona.id, now)
      : can(`groupoperations.branchtransfers.${target === 'approved' ? 'approve' : 'reject'}`).allowed;
  };
  const decide = (ids: string[], target: 'approved' | 'returned', reason?: string) => {
    const result = apply((snap, now, actor) => {
      let next = snap;
      for (const id of ids) {
        const row = next.records.branchtransfers?.find((item) => item.id === id && item.scopeId === org.id);
        if (!row || !['submitted', 'cleared'].includes(row.status ?? '') || (inst && row.data.destination !== inst.id)) {
          return { ok: false, error: 'A selected request is no longer in this queue.' };
        }
        if (inst && !mayDecideInInstitution(next, transfers, row, target, actor.id, now)) {
          return { ok: false, error: 'Your role cannot decide this request.' };
        }
        const updated = setStatus(next, transfers, id, target, actor, now, reason);
        if (!updated.ok) return updated;
        next = updated.snap;
      }
      return { ok: true, snap: next };
    }, target === 'approved' ? `Approved ${ids.length === 1 ? '1 request' : `${ids.length} requests`}.` : 'Request returned.');
    setError(result.ok ? '' : result.error);
    if (result.ok) setOpenId('');
    return result.ok;
  };
  const columns: Column<RecordRow>[] = [
    { key: 'reference', header: 'Request', sortable: true, accessor: (row) => text(row, 'reference'), cell: (row) => <button className="font-medium text-primary-700 hover:underline" onClick={() => { setOpenId(row.id); setError(''); }}>{text(row, 'reference')}</button> },
    { key: 'student', header: 'Source student ID', sortable: true, accessor: (row) => text(row, 'student') },
    { key: 'source', header: 'From', sortable: true, accessor: (row) => name(row.data.source) },
    { key: 'destination', header: 'To', sortable: true, accessor: (row) => name(row.data.destination) },
    { key: 'at', header: 'Created', sortable: true, accessor: (row) => row.createdAt, cell: (row) => row.createdAt.slice(0, 10) },
    { key: 'clearance', header: 'Clearance', accessor: (row) => row.status === 'cleared' ? 'Reviewed' : 'Pending', cell: (row) => <Badge tone={row.status === 'cleared' ? 'success' : 'warning'}>{row.status === 'cleared' ? 'Reviewed' : 'Pending'}</Badge> },
  ];
  return (
    <PageContainer>
      <PageHeader title="Transfer approvals" description={`${pending.length} pending ${pending.length === 1 ? 'request' : 'requests'}`}
        breadcrumbs={[{ label: inst?.shortName ?? org.name, to: path() }, { label: 'Transfer approvals' }]}
        actions={!inst && <Link className="btn-secondary" to={path('groupoperations/branchtransfers')}>All transfer requests</Link>} />
      {error && !open && <Alert tone="danger" className="mb-4">{error}</Alert>}
      <DataTable caption="Pending transfer approvals" rows={rows} columns={columns} rowKey={(row) => row.id}
        searchText={(row) => `${row.data.reference} ${row.data.student} ${name(row.data.source)} ${name(row.data.destination)}`}
        searchPlaceholder="Search references or student IDs" initialSort={{ key: 'at', direction: 'desc' }}
        filters={<div className="flex flex-wrap gap-3">
          {!inst && <SelectField label="Destination" placeholder="All destinations" value={destination} onChange={setDestination} options={branches.map((item) => ({ value: item.id, label: item.shortName }))} />}
          <SelectField label="Clearance" placeholder="All clearance states" value={status} onChange={setStatusFilter} options={[{ value: 'submitted', label: 'Pending' }, { value: 'cleared', label: 'Reviewed' }]} />
        </div>}
        selectable={rows.some((row) => canDecide(row, 'approved'))}
        bulkActions={(selected, clear) => <Button disabled={!selected.every((row) => canDecide(row, 'approved'))} onClick={() => { setError(''); setBatch({ ids: selected.map((row) => row.id), clear }); }}>Approve selected</Button>}
        emptyTitle="No pending transfer requests" />
      <Drawer open={Boolean(open)} title={open ? text(open, 'reference') : 'Transfer request'} onClose={() => { setOpenId(''); setError(''); }}>
        {open && <div className="space-y-4">
          {error && <Alert tone="danger">{error}</Alert>}
          <DescriptionList columns={1} items={[
            { label: 'Source student ID', value: text(open, 'student') },
            { label: 'Source institution', value: name(open.data.source) },
            { label: 'Destination institution', value: name(open.data.destination) },
            { label: 'Requested date', value: text(open, 'requested') },
            { label: 'Requested by', value: open.createdBy },
            { label: 'Reason', value: text(open, 'reason') },
            { label: 'Clearance record', value: text(open, 'clearance') || 'Awaiting review' },
          ]} />
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" disabled={!canDecide(open, 'approved')} onClick={() => decide([open.id], 'approved')}>Approve</Button>
            <Button variant="danger" disabled={!canDecide(open, 'returned')} onClick={() => setReturnId(open.id)}>Return request</Button>
          </div>
        </div>}
      </Drawer>
      <ConfirmDialog open={Boolean(returnId)} title="Return transfer request" message="The request returns for correction. The reason is kept in its history."
        confirmLabel="Return request" requireReason onClose={() => setReturnId('')} onConfirm={(reason) => decide([returnId], 'returned', reason)} />
      <ConfirmDialog open={Boolean(batch)} title="Approve selected transfers" message={`Approve ${batch?.ids.length ?? 0} cleared requests?`}
        confirmLabel="Approve selected" tone="primary" onClose={() => setBatch(null)} onConfirm={() => { if (batch && decide(batch.ids, 'approved')) batch.clear(); }} />
    </PageContainer>
  );
}
