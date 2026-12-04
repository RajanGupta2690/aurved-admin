import { useState } from 'react';
import { useStore } from '../../core/api/persistedStore';
import { featureConfigStore, orgStore } from '../../core/api/stores';
import { MODULES } from '../../core/features/registry';
import { setFeatureRelease } from '../../core/platform/customers';
import { PLATFORM_CONFIG_KEY } from '../../core/platform/featureRollout';
import type { ReleaseStatus } from '../../core/platform/featureRollout';
import { Badge } from '../../shared/ui/Badge';
import Button from '../../shared/ui/Button';
import DataTable from '../../shared/ui/DataTable';
import type { Column } from '../../shared/ui/DataTable';
import { Alert } from '../../shared/ui/Feedback';
import { CheckboxField, SelectField, TextareaField } from '../../shared/ui/Field';
import { Card, PageHeader } from '../../shared/ui/Layout';
import { Dialog } from '../../shared/ui/Overlay';

const entries = MODULES.flatMap((module) => module.features.map((feature) => ({ ...feature, module: module.label })));
const statusOptions = ['live', 'beta', 'hidden', 'retired'] as const;

export default function FeatureCataloguePage() {
  const config = useStore(featureConfigStore);
  const { institutions, organizations } = useStore(orgStore);
  const releases = config[PLATFORM_CONFIG_KEY]?.releases ?? {};
  const [draft, setDraft] = useState<{ key: string; status: ReleaseStatus; targets: string[]; reason: string } | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');
  const contexts = [...institutions.map((item) => ({ id: item.id, label: item.name })),
    ...organizations.filter((item) => !item.implicit).map((item) => ({ id: item.id, label: `${item.name} (organisation)` }))];
  const columns: Column<typeof entries[number]>[] = [
    { key: 'label', header: 'Feature', sortable: true, accessor: (row) => row.label, cell: (row) => <div>
      <button type="button" className="text-left font-semibold text-primary-800 hover:underline" onClick={() => {
        setError(''); setDraft({ key: row.key, status: releases[row.key]?.status ?? 'live', targets: releases[row.key]?.targets ?? [], reason: '' });
      }}>{row.label}</button>
      <p className="text-xs text-charcoal-600">{row.description}</p>
    </div> },
    { key: 'module', header: 'Module', sortable: true, accessor: (row) => row.module },
    { key: 'dependencies', header: 'Requires', accessor: (row) => row.dependsOn?.map((key) => entries.find((item) => item.key === key)?.label ?? key).join(', ') ?? 'None' },
    { key: 'release', header: 'Release', accessor: (row) => releases[row.key]?.status ?? 'live', cell: (row) => {
      const status = releases[row.key]?.status ?? 'live';
      return <Badge tone={status === 'live' ? 'success' : status === 'beta' ? 'info' : 'neutral'}>{status}</Badge>;
    } },
  ];
  const row = entries.find((item) => item.key === draft?.key);
  return <>
    <PageHeader title="Feature catalogue" description="Review feature dependencies and control availability across customer workspaces." />
    <div className="mb-4 max-w-sm"><SelectField label="Filter releases" value={filter} onChange={setFilter} placeholder="All releases"
      options={statusOptions.map((value) => ({ value, label: value }))} /></div>
    <div className="overflow-hidden rounded-xl border border-[#d7dfd5] bg-white">
      <DataTable caption="Features and releases" rows={entries.filter((item) => !filter || (releases[item.key]?.status ?? 'live') === filter)}
        columns={columns} rowKey={(item) => item.key} searchText={(item) => `${item.label} ${item.key} ${item.module}`}
        searchPlaceholder="Search feature catalogue" initialSort={{ key: 'module', direction: 'asc' }} emptyTitle="No matching features" />
    </div>
    <Dialog open={draft !== null} onClose={() => setDraft(null)} title={row?.label ?? 'Feature release'}
      description="The platform release applies before customer plans and role permissions."
      footer={<><Button onClick={() => setDraft(null)}>Cancel</Button><Button variant="primary" onClick={() => {
        if (!draft) return;
        const result = setFeatureRelease(draft.key, draft.status, draft.targets, draft.reason, institutions, organizations.map((item) => item.id));
        if (result.ok) setDraft(null);
        else setError(result.error);
      }}>Save release</Button></>}>
      {draft && <div className="space-y-4">
        {error && <Alert tone="danger">{error}</Alert>}
        {releases[draft.key] && <Card title="Last decision"><p className="text-sm">{releases[draft.key].reason}</p><p className="text-xs">{releases[draft.key].at.slice(0, 10)}</p></Card>}
        <SelectField label="Release status" value={draft.status} onChange={(status) => setDraft({ ...draft, status: status as ReleaseStatus })}
          options={statusOptions.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} />
        {draft.status === 'beta' && <fieldset className="space-y-2">
          <legend className="font-medium">Allowed beta audience</legend>
          <SelectField label="Add audience" value="" onChange={(id) => {
            if (id && !draft.targets.includes(id)) setDraft({ ...draft, targets: [...draft.targets, id] });
          }} placeholder="Choose an institution or organisation" options={contexts.filter((item) => !draft.targets.includes(item.id)).map((item) => ({ value: item.id, label: item.label }))} />
          {draft.targets.map((id) => <CheckboxField key={id} label={contexts.find((item) => item.id === id)?.label ?? id} checked
            onChange={() => setDraft({ ...draft, targets: draft.targets.filter((item) => item !== id) })} />)}
        </fieldset>}
        <TextareaField label="Reason for release change" required rows={3} value={draft.reason} onChange={(reason) => setDraft({ ...draft, reason })} />
      </div>}
    </Dialog>
  </>;
}
