import { useState } from 'react';
import { useStore } from '../../core/api/persistedStore';
import { archivePackage, platformPackages, savePackage } from '../../core/platform/packages';
import type { PackageTemplate } from '../../core/platform/packages';
import PlanBuilder, { formatPlanPrice } from '../../shared/plans/PlanBuilder';
import { CUSTOMER_TYPES, quotePlan } from '../../shared/plans/catalogue';
import type { CustomerType } from '../../shared/plans/catalogue';
import Button from '../../shared/ui/Button';
import { Alert, EmptyState } from '../../shared/ui/Feedback';
import { SelectField, TextField } from '../../shared/ui/Field';
import { Card, PageHeader } from '../../shared/ui/Layout';
import { StatusBadge } from '../../shared/ui/Badge';

type Draft = Omit<PackageTemplate, 'id' | 'seats'> & { id?: string; seats: string };
const blank = (): Draft => ({ name: '', type: 'school', selection: [], seats: '100' });

export default function PackagesPage() {
  const packages = useStore(platformPackages);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const edit = (next: Draft | null) => { setError(null); setDraft(next); };

  return <>
    <PageHeader title="Packages" description="Build reusable feature packages and compare sample monthly and annual pricing."
      actions={<Button variant="primary" onClick={() => edit(blank())}>New package</Button>} />
    {draft && <Card title={draft.id ? 'Edit package' : 'Create package'} className="mb-5">
      {error && <Alert tone="danger" className="mb-3">{error}</Alert>}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <TextField label="Package name" required value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
        <SelectField label="Institution type" value={draft.type} onChange={(type) => setDraft({ ...draft, type: type as CustomerType, selection: [] })} options={CUSTOMER_TYPES} />
        <TextField label="Learner seat limit" type="number" min={1} required value={draft.seats} onChange={(seats) => setDraft({ ...draft, seats })} />
      </div>
      <PlanBuilder type={draft.type} selection={draft.selection} onChange={(selection) => setDraft({ ...draft, selection })} />
      <div className="mt-5 flex gap-2"><Button variant="primary" onClick={() => {
        const problem = savePackage({ ...draft, seats: Number(draft.seats) });
        setError(problem);
        if (!problem) setDraft(null);
      }}>Save package</Button><Button onClick={() => edit(null)}>Cancel</Button></div>
    </Card>}
    {!packages.length ? <EmptyState title="No packages yet" /> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {packages.map((entry) => {
        const price = quotePlan(entry.type, entry.selection);
        return <Card key={entry.id} title={entry.name}>
          <div className="mb-3 flex flex-wrap items-center gap-2"><StatusBadge status={entry.archived ? 'archived' : 'active'} /><span className="text-sm">{CUSTOMER_TYPES.find((item) => item.value === entry.type)?.label}</span></div>
          <p className="text-sm">{entry.selection.length} features · {entry.seats.toLocaleString()} learner seats</p>
          <p className="mt-1 text-sm font-medium">{formatPlanPrice(price.monthly)} monthly · {formatPlanPrice(price.annual)} annually</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {!entry.archived && <Button size="sm" onClick={() => edit({ ...entry, seats: String(entry.seats) })}>Edit</Button>}
            <Button size="sm" onClick={() => edit({ ...entry, id: undefined, archived: false, name: `${entry.name} copy`, seats: String(entry.seats) })}>Clone</Button>
            <Button size="sm" variant="ghost" onClick={() => archivePackage(entry.id, !entry.archived)}>{entry.archived ? 'Restore' : 'Archive'}</Button>
          </div>
        </Card>;
      })}
    </div>}
  </>;
}
