import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStudentCounts } from '../../../../../core/api/studentQueries';
import { recordsStore } from '../../../../../core/api/stores';
import { studentsAt } from '../../../../../core/api/studentStore';
import { usePortal } from '../../../../../core/context/portalContext';
import { record, unitDescendantIds } from '../../../../../core/org/ops';
import { isExternal } from '../../../../../core/org/rules';
import { saveRecord, setStatus } from '../../../../../core/records/ops';
import { collectionByKey } from '../../../../../core/records/registry';
import { isExited } from '../../../../../core/staff/model';
import { retentionCategories, retentionPolicies } from '../../../../../data/collections/groupCompliance';
import PageContainer from '../../../../../shared/layout/PageContainer';
import Button from '../../../../../shared/ui/Button';
import { csvCell } from '../../../../../shared/ui/csvCell';
import { downloadText } from '../../../../../shared/ui/downloadText';
import { CheckboxField, SelectField, TextareaField, TextField } from '../../../../../shared/ui/Field';
import { Alert, EmptyState } from '../../../../../shared/ui/Feedback';
import { Card, DescriptionList, PageHeader } from '../../../../../shared/ui/Layout';
import { Dialog } from '../../../../../shared/ui/Overlay';
import { useStaff } from '../../staff/hooks';
import { useApply, useWorld } from '../hooks';

const actions = {
  notice: 'Publish notice',
  maintenance: 'Create maintenance requests',
  roster: 'Export student roster',
  retention: 'Update retention policies',
} as const;
type Action = keyof typeof actions;
const citiesLabel = 'City not set';

export default function CityRegionManagementPage() {
  const { org, institutions, can, canIn, path } = usePortal();
  const { units } = useWorld();
  const { members } = useStaff();
  const count = useStudentCounts();
  const apply = useApply();
  const branches = institutions.filter((inst) => inst.orgId === org.id && inst.status !== 'archived' && !isExternal(inst));
  const activeUnits = units.filter((unit) => unit.orgId === org.id && !unit.archived);
  const regions = activeUnits.filter((unit) => unit.kind === 'region').map((unit) => {
    const descendants = new Set(unitDescendantIds(activeUnits, unit.id));
    return { ...unit, instIds: [...new Set([...unit.instIds, ...activeUnits.filter((item) => descendants.has(item.id)).flatMap((item) => item.instIds)])] };
  });
  const cityOf = (inst: (typeof branches)[number]) => inst.city.trim() || citiesLabel;
  const cities = [...new Set(branches.map(cityOf))].sort();
  const [selection, setSelection] = useState<string[]>([]);
  const [active, setActive] = useState<{ city?: string; region?: string; inst?: string }>({});
  const [action, setAction] = useState<Action | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const scoped = active.city ? branches.filter((item) => cityOf(item) === active.city) : branches;
  const unit = regions.find((region) => region.id === active.region);
  const regional = active.region ? scoped.filter((inst) => unit ? unit.instIds.includes(inst.id) : !regions.some((region) => region.instIds.includes(inst.id))) : scoped;
  const detail = branches.find((item) => item.id === active.inst);
  const checked = branches.filter((branch) => selection.includes(branch.id) && branch.status === 'active');
  const set = (key: string, value: string) => setValues((previous) => ({ ...previous, [key]: value }));
  const showAction = (next: Action) => { setError(''); setValues({ reviewed: today, audience: 'everyone', priority: 'normal' }); setAction(next); };
  const mayRoster = (id: string) => canIn('students.directory.view', id).allowed && canIn('students.directory.export', id).allowed;
  const allowed = {
    notice: checked.every((inst) => canIn('communication.notices.create', inst.id).allowed && canIn('communication.notices.publish', inst.id).allowed),
    maintenance: checked.every((inst) => canIn('facilities.workorders.create', inst.id).allowed),
    roster: checked.every((inst) => mayRoster(inst.id)),
    retention: ['create', 'edit'].some((operation) => can(`groupcompliance.retentionpolicies.${operation}`).allowed),
  };

  const submit = () => {
    if (!action || !checked.length || !allowed[action]) return;
    if (action === 'roster') {
      const lines = [['Institution', 'Student ID', 'Name', 'Status'], ...checked.flatMap((inst) =>
        studentsAt(inst.id, recordsStore.get()).map((student) => [inst.name, student.admissionNumber, student.fullName, student.status]))];
      downloadText(`${org.id}-student-roster.csv`, lines.map((line) => line.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
      setAction(null);
      return;
    }
    const result = apply<object>((snap, now, actor) => {
      let next = snap;
      for (const inst of checked) {
        if (action === 'retention') {
          const existing = next.records.retentionpolicies?.find((row) => row.scopeId === org.id && !row.archived && row.data.institution === inst.id && row.data.category === values.category);
          const saved = saveRecord(next, retentionPolicies, { id: existing?.id, scopeId: org.id, data: {
            institution: inst.id, category: values.category, days: values.days, reviewed: values.reviewed, basis: values.body,
          } }, actor, now);
          if (!saved.ok) return { ok: false, error: `${inst.shortName}: ${saved.error}` };
          next = saved.snap;
        } else {
          const def = collectionByKey(action === 'notice' ? 'notices' : 'workorders')!;
          const data = action === 'notice'
            ? { title: values.title, body: values.body, audience: values.audience, publishOn: now.slice(0, 10) }
            : { issue: values.title, location: values.location, priority: values.priority, reportedBy: values[inst.id], due: values.due };
          const saved = saveRecord(next, def, { scopeId: inst.id, data }, actor, now);
          if (!saved.ok) return { ok: false, error: `${inst.shortName}: ${saved.error}` };
          if (action === 'notice') {
            const published = setStatus(saved.snap, def, saved.recordId, 'published', actor, now);
            if (!published.ok) return { ok: false, error: `${inst.shortName}: ${published.error}` };
            next = published.snap;
          } else next = saved.snap;
          next = record(next, {
            orgId: org.id, instId: inst.id, kind: 'record',
            action: action === 'notice' ? 'Published' : 'Created', resource: action === 'notice' ? 'Notice' : 'Maintenance request',
            summary: `${action === 'notice' ? 'Published notice' : 'Created maintenance request'} "${String(values.title).trim()}".`,
          }, actor, now);
        }
      }
      return { ok: true, snap: next };
    }, `Updated ${checked.length} selected ${checked.length === 1 ? 'institution' : 'institutions'}.`);
    if (result.ok) setAction(null);
    else setError(result.error);
  };

  return (
    <PageContainer>
      <PageHeader title="Cities and regions" breadcrumbs={[{ label: org.name, to: path() }, { label: 'Cities and regions' }]}
        actions={can('org.hierarchy.view').allowed && <Link className="btn-secondary" to={path('hierarchy')}>Manage regions</Link>} />
      {cities.length ? <div className="grid gap-4 lg:grid-cols-[minmax(16rem,1fr)_2fr]">
        <Card title="Institutions by city">
          <div className="space-y-2">
            {cities.map((city) => {
              const inCity = branches.filter((inst) => cityOf(inst) === city);
              const cityRegions = regions.filter((region) => inCity.some((inst) => region.instIds.includes(inst.id)));
              const unassigned = inCity.filter((inst) => !cityRegions.some((region) => region.instIds.includes(inst.id)));
              return <details key={city} className="rounded-lg border border-warm-200 p-2">
                <summary className="cursor-pointer rounded px-1 py-1 font-medium">{city}</summary>
                <Button size="sm" onClick={() => setActive({ city })}>City details</Button>
                {[...cityRegions, ...(unassigned.length ? [{ id: 'unassigned', name: 'No region', instIds: unassigned.map((inst) => inst.id) }] : [])].map((region) => (
                  <details key={region.id} className="mt-2 border-l border-warm-200 pl-3">
                    <summary className="cursor-pointer rounded py-1 text-sm font-medium">{region.name}</summary>
                    <Button size="sm" onClick={() => setActive({ city, region: region.id })}>Region details</Button>
                    <ul className="space-y-2 py-2">
                      {inCity.filter((inst) => region.instIds.includes(inst.id)).map((inst) => (
                        <li key={inst.id} className="flex flex-wrap items-center gap-2">
                          <CheckboxField label={`Select ${inst.shortName}`} checked={selection.includes(inst.id)} disabled={inst.status !== 'active'}
                            onChange={(on) => setSelection((previous) => on ? [...new Set([...previous, inst.id])] : previous.filter((id) => id !== inst.id))} />
                          <button type="button" className="text-sm font-medium text-primary-700 hover:underline"
                            onClick={() => setActive({ city, region: region.id, inst: inst.id })}>{inst.shortName}</button>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </details>;
            })}
          </div>
        </Card>
        <Card title={detail?.name ?? unit?.name ?? (active.region === 'unassigned' ? 'No region' : active.city ?? org.name)} className="space-y-4">
          {detail ? <>
            <DescriptionList items={[
              { label: 'City', value: detail.city }, { label: 'Region', value: regions.filter((region) => region.instIds.includes(detail.id)).map((region) => region.name).join(', ') },
              { label: 'Address', value: detail.address }, { label: 'Phone', value: detail.phone },
              { label: 'Email', value: detail.email }, { label: 'Institution head', value: detail.headName }, { label: 'Status', value: detail.status },
              { label: 'Active students', value: canIn('students.directory.view', detail.id).allowed ? String(count(detail.id)) : 'Restricted' },
            ]} />
            <div className="flex flex-wrap gap-2">
              {canIn('institution.profile.view', detail.id).allowed && <Link className="btn-secondary" to={`/inst/${detail.id}/institution`}>Institution profile</Link>}
              {canIn('students.transferqueue.view', detail.id).allowed && detail.status === 'active' && <Link className="btn-secondary" to={`/inst/${detail.id}/transfer-approvals`}>Incoming transfers</Link>}
              {can('org.compliance.view').allowed && <Link className="btn-secondary" to={path(`compliance?institution=${detail.id}`)}>Compliance dashboard</Link>}
            </div>
          </> : <DescriptionList items={[
            { label: 'Institutions', value: String(regional.length) },
            { label: 'Regions', value: String(regions.filter((region) => regional.some((inst) => region.instIds.includes(inst.id))).length) },
            { label: 'Active students in visible directories', value: String(regional.filter((inst) => canIn('students.directory.view', inst.id).allowed).reduce((total, inst) => total + count(inst.id), 0)) },
          ]} />}
        </Card>
      </div> : <EmptyState title="No governed institutions" />}
      {checked.length > 0 && <Card className="mt-4 space-y-3" title={`${checked.length} ${checked.length === 1 ? 'institution' : 'institutions'} selected`}>
        <p className="text-sm">{checked.map((item) => item.shortName).join(', ')}</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(actions) as Action[]).map((key) => <Button key={key} disabled={!allowed[key]} onClick={() => showAction(key)}>{actions[key]}</Button>)}
          <Button onClick={() => setSelection([])}>Clear selection</Button>
        </div>
      </Card>}
      <Dialog open={action !== null} onClose={() => setAction(null)} title={action ? actions[action] : ''} footer={
        <><Button onClick={() => setAction(null)}>Cancel</Button><Button variant="primary" onClick={submit}>{action === 'roster' ? 'Download CSV' : 'Apply to selected institutions'}</Button></>
      }>
        <div className="space-y-3">
          {error && <Alert tone="danger">{error}</Alert>}
          <p className="text-sm">{checked.map((item) => item.shortName).join(', ')}</p>
          {action === 'notice' && <>
            <TextField label="Title" required value={values.title ?? ''} onChange={(value) => set('title', value)} />
            <TextareaField label="Message" required value={values.body ?? ''} onChange={(value) => set('body', value)} />
            <SelectField label="Audience" value={values.audience} options={['everyone', 'parents', 'students', 'staff'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} onChange={(value) => set('audience', value)} />
          </>}
          {action === 'maintenance' && <>
            <TextField label="Issue" required value={values.title ?? ''} onChange={(value) => set('title', value)} />
            <TextField label="Location" required value={values.location ?? ''} onChange={(value) => set('location', value)} />
            <SelectField label="Priority" value={values.priority} options={['low', 'normal', 'high', 'urgent'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} onChange={(value) => set('priority', value)} />
            <TextField label="Due by" type="date" value={values.due ?? ''} onChange={(value) => set('due', value)} />
            {checked.map((inst) => <SelectField key={inst.id} label={`Reported by at ${inst.shortName}`} required placeholder="Choose staff member"
              value={values[inst.id] ?? ''} options={canIn('staff.directory.view', inst.id).allowed ? members.filter((member) => member.instId === inst.id && !isExited(member.employment.status)).map((member) => ({ value: member.id, label: member.person.fullName })) : []}
              onChange={(value) => set(inst.id, value)} />)}
          </>}
          {action === 'retention' && <>
            <SelectField label="Data category" placeholder="Choose category" required value={values.category ?? ''} options={retentionCategories} onChange={(value) => set('category', value)} />
            <TextField label="Retention days" type="number" min={1} max={36525} required value={values.days ?? ''} onChange={(value) => set('days', value)} />
            <TextField label="Reviewed on" type="date" required max={today} value={values.reviewed} onChange={(value) => set('reviewed', value)} />
            <TextareaField label="Policy reference or basis" required value={values.body ?? ''} onChange={(value) => set('body', value)} />
          </>}
        </div>
      </Dialog>
    </PageContainer>
  );
}
