import { useRef, useState } from 'react';
import { useStore } from '../../core/api/persistedStore';
import { orgStore } from '../../core/api/stores';
import { parseGradeBands } from '../../core/education/gradeBands';
import { academicPacks, assignAcademicPack, authorityCatalogue, importAuthorityReferences, reviewAuthority, saveAcademicPack } from '../../core/platform/academics';
import type { AcademicPack, AuthorityReference } from '../../core/platform/academics';
import { StatusBadge } from '../../shared/ui/Badge';
import Button from '../../shared/ui/Button';
import DataTable from '../../shared/ui/DataTable';
import type { Column } from '../../shared/ui/DataTable';
import { Alert, EmptyState } from '../../shared/ui/Feedback';
import { SelectField, TextareaField, TextField } from '../../shared/ui/Field';
import { Card, PageHeader, TabPanel, Tabs } from '../../shared/ui/Layout';
import { Dialog } from '../../shared/ui/Overlay';

type Notice = { text: string; error?: boolean };
const emptyReference = (): AuthorityReference => ({ id: '', name: '', kind: '', jurisdiction: '', canonical: '', source: '', checked: '', notes: '', status: 'draft' });
const emptyPack = (): AcademicPack => ({ id: '', name: '', referenceId: '', qualification: '', year: '', version: '1', effective: '',
  subjects: '', gradeBands: '', reportNote: '', evidence: '', status: 'draft', placements: [] });

function References() {
  const references = useStore(authorityCatalogue);
  const [draft, setDraft] = useState<AuthorityReference | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  const edit = (row: AuthorityReference) => { setEditError(null); setDraft(row); };
  async function read(source: () => Promise<string>) {
    setNotice(null);
    try {
      const result = importAuthorityReferences(await source());
      if ('error' in result) setNotice({ text: result.error ?? 'Unable to read the CSV.', error: true });
      else setNotice({ text: `${result.count} draft references imported. ${result.skipped} duplicates or invalid rows skipped.` });
    } catch {
      setNotice({ text: 'The reference file could not be read.', error: true });
    }
  }

  const columns: Column<AuthorityReference>[] = [
    { key: 'name', header: 'Authority', sortable: true, accessor: (row) => row.name, cell: (row) => <button type="button"
      className="text-left font-semibold text-primary-800 hover:underline" onClick={() => edit(row)}>{row.canonical || row.name}</button> },
    { key: 'kind', header: 'Type', sortable: true, accessor: (row) => row.kind },
    { key: 'jurisdiction', header: 'Jurisdiction', sortable: true, accessor: (row) => row.jurisdiction },
    { key: 'status', header: 'Review status', accessor: (row) => row.status, cell: (row) => <StatusBadge status={row.status} /> },
  ];

  return <>
    <div className="mb-4 flex flex-wrap gap-2">
      <Button variant="primary" onClick={() => edit(emptyReference())}>New authority reference</Button>
      <Button onClick={() => { void read(async () => (await import('../../../catalogue/school-board-import-drafts.csv?raw')).default); }}>Load school board drafts</Button>
      <Button onClick={() => { void read(async () => (await import('../../../catalogue/india-ugc-universities.csv?raw')).default); }}>Load university drafts</Button>
      <Button onClick={() => picker.current?.click()}>Import catalogue CSV</Button>
      <input ref={picker} type="file" accept=".csv,text/csv" hidden onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        if (file) void read(() => file.text());
        event.currentTarget.value = '';
      }} />
    </div>
    {notice && <Alert className="mb-4" tone={notice.error ? 'danger' : 'success'}>{notice.text}</Alert>}
    <div className="mb-4 max-w-sm"><SelectField label="Filter review status" value={filter} onChange={setFilter} placeholder="All statuses"
      options={['draft', 'verified', 'excluded'].map((value) => ({ value, label: value }))} /></div>
    <div className="overflow-hidden rounded-xl border border-[#d7dfd5] bg-white">
      <DataTable caption="Academic authorities" rows={references.filter((item) => !filter || item.status === filter)} columns={columns} rowKey={(item) => item.id}
        initialSort={{ key: 'name', direction: 'asc' }} searchText={(item) => `${item.name} ${item.canonical} ${item.jurisdiction} ${item.id}`}
        searchPlaceholder="Search academic authorities" emptyTitle="No matching references" />
    </div>
    <Dialog open={draft !== null} onClose={() => setDraft(null)} size="lg" title="Review authority reference"
      footer={<><Button onClick={() => setDraft(null)}>Cancel</Button><Button variant="primary" onClick={() => {
        if (!draft) return;
        const error = reviewAuthority(draft);
        if (error) setEditError(error);
        else { setDraft(null); setNotice({ text: 'Reference saved.' }); }
      }}>Save reference</Button></>}>
      {draft && <div className="grid gap-3 sm:grid-cols-2">
        {editError && <Alert tone="danger" className="sm:col-span-2">{editError}</Alert>}
        <TextField label="Name as supplied" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
        <TextField label="Canonical name" value={draft.canonical} onChange={(canonical) => setDraft({ ...draft, canonical })} />
        <TextField label="Entry type" value={draft.kind} onChange={(kind) => setDraft({ ...draft, kind })} />
        <TextField label="Jurisdiction" value={draft.jurisdiction} onChange={(jurisdiction) => setDraft({ ...draft, jurisdiction })} />
        <TextField label="Evidence source URL" type="url" value={draft.source} onChange={(source) => setDraft({ ...draft, source })} />
        <TextField label="Evidence checked on" type="date" value={draft.checked} onChange={(checked) => setDraft({ ...draft, checked })} />
        <SelectField label="Reference status" value={draft.status} onChange={(status) => setDraft({ ...draft, status: status as AuthorityReference['status'] })}
          options={['draft', 'verified', 'excluded'].map((value) => ({ value, label: value }))} />
        <TextareaField className="sm:col-span-2" label="Evidence and review notes" value={draft.notes} onChange={(notes) => setDraft({ ...draft, notes })} rows={3} />
      </div>}
    </Dialog>
  </>;
}

function Packs() {
  const references = useStore(authorityCatalogue);
  const packs = useStore(academicPacks);
  const schools = useStore(orgStore).institutions.filter((item) => item.profile === 'school' && item.status === 'active');
  const [draft, setDraft] = useState<AcademicPack | null>(null);
  const [assignment, setAssignment] = useState<AcademicPack | null>(null);
  const [target, setTarget] = useState('');
  const [score, setScore] = useState('75');
  const [notice, setNotice] = useState<Notice | null>(null);
  const bands = parseGradeBands(draft?.gradeBands ?? assignment?.gradeBands);
  const grade = score.trim() && Number(score) >= 0 && Number(score) <= 100 ? bands?.find((item) => Number(score) >= item.minimum)?.grade : undefined;
  const reset = () => { setNotice(null); setScore('75'); };

  function save(status: AcademicPack['status']) {
    if (!draft) return;
    const error = saveAcademicPack({ ...draft, status, id: draft.id || undefined });
    setNotice(error ? { text: error, error: true } : { text: status === 'published' ? 'Pack published.' : 'Pack draft saved.' });
    if (!error) setDraft(null);
  }

  return <>
    <div className="mb-4"><Button variant="primary" onClick={() => { reset(); setAssignment(null); setDraft(emptyPack()); }}>New curriculum pack</Button></div>
    {notice && <Alert className="mb-4" tone={notice.error ? 'danger' : 'success'}>{notice.text}</Alert>}
    {draft && <Card className="mb-5" title={draft.id ? 'Edit curriculum pack' : 'Create curriculum pack'}>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <TextField label="Pack name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
        <SelectField label="Authority reference" value={draft.referenceId} onChange={(referenceId) => setDraft({ ...draft, referenceId })}
          placeholder="Choose a reference" options={references.map((item) => ({ value: item.id, label: `${item.canonical || item.name} · ${item.status}` }))} />
        <TextField label="Qualification" value={draft.qualification} onChange={(qualification) => setDraft({ ...draft, qualification })} />
        <TextField label="Academic year" value={draft.year} onChange={(year) => setDraft({ ...draft, year })} />
        <TextField label="Pack version" value={draft.version} onChange={(version) => setDraft({ ...draft, version })} />
        <TextField label="Effective date" type="date" value={draft.effective} onChange={(effective) => setDraft({ ...draft, effective })} />
        <TextareaField label="Subject catalogue" rows={3} hint="Enter one subject per line." value={draft.subjects} onChange={(subjects) => setDraft({ ...draft, subjects })} />
        <TextareaField label="Percentage grade bands" rows={3} hint="Enter one threshold and grade per line, including 0." value={draft.gradeBands} onChange={(gradeBands) => setDraft({ ...draft, gradeBands })} />
        <TextareaField label="Report card note" rows={3} value={draft.reportNote} onChange={(reportNote) => setDraft({ ...draft, reportNote })} />
        <TextareaField className="sm:col-span-2" label="Review notes and calculation evidence" rows={3} value={draft.evidence} onChange={(evidence) => setDraft({ ...draft, evidence })} />
      </div>
      <GradePreview score={score} setScore={setScore} grade={grade} subjects={draft.subjects} note={draft.reportNote} />
      <div className="mt-4 flex flex-wrap gap-2"><Button onClick={() => save('draft')}>Save draft</Button>
        <Button variant="primary" onClick={() => save('published')}>Publish pack</Button><Button onClick={() => setDraft(null)}>Cancel</Button></div>
    </Card>}
    {assignment && <Card className="mb-5" title={`Assign ${assignment.name} · v${assignment.version}`}>
      <GradePreview score={score} setScore={setScore} grade={grade} subjects={assignment.subjects} note={assignment.reportNote} />
      <div className="mt-4 max-w-md"><SelectField label="Choose school" value={target} onChange={setTarget} placeholder="Choose a school"
        options={schools.map((item) => ({ value: item.id, label: item.name, disabled: assignment.placements.includes(item.id) }))} /></div>
      <div className="mt-4 flex gap-2"><Button variant="primary" disabled={!target} onClick={() => {
        const error = assignAcademicPack(assignment.id, target);
        setNotice(error ? { text: error, error: true } : { text: 'Pack assigned to the school’s academic rules.' });
        if (!error) setAssignment(null);
      }}>Assign to school</Button><Button onClick={() => setAssignment(null)}>Close</Button></div>
    </Card>}
    {!packs.length ? <EmptyState title="No curriculum packs yet" description="Add a reference before creating a pack." /> : <div className="grid gap-4 md:grid-cols-2">
      {packs.map((pack) => <Card key={pack.id} title={pack.name}>
        <div className="mb-2"><StatusBadge status={pack.status} /></div>
        <p className="text-sm">{pack.qualification} · Version {pack.version} · {pack.year}</p>
        <p className="mt-1 text-sm">Effective {pack.effective} · {pack.placements.length} schools assigned</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {pack.status === 'draft' ? <Button size="sm" onClick={() => { reset(); setAssignment(null); setDraft(pack); }}>Edit draft</Button>
            : <Button size="sm" onClick={() => { reset(); setDraft(null); setTarget(''); setAssignment(pack); }}>Preview and assign</Button>}
          <Button size="sm" onClick={() => { reset(); setAssignment(null); setDraft({ ...pack, id: '', version: '', status: 'draft', placements: [] }); }}>Clone version</Button>
        </div>
      </Card>)}
    </div>}
  </>;
}

function GradePreview({ score, setScore, grade, subjects, note }: { score: string; setScore: (value: string) => void; grade: string | undefined; subjects: string; note: string }) {
  return <section className="rounded-xl bg-[#edf2e9] p-4" aria-label="Report card preview">
    <h3 className="mb-3 font-semibold">Report card preview</h3>
    <div className="max-w-44"><TextField label="Sample percentage" type="number" min={0} max={100} value={score} onChange={setScore} /></div>
    <p className="mt-2 text-sm" aria-live="polite">Sample grade <strong>{grade ?? '—'}</strong></p>
    {subjects.trim() && <p className="mt-2 text-sm">Subjects {subjects.split(/\r?\n/).filter((line) => line.trim()).join(', ')}</p>}
    {note && <p className="mt-2 text-sm whitespace-pre-wrap">{note}</p>}
  </section>;
}

export default function AcademicsPage() {
  const [tab, setTab] = useState('references');
  return <>
    <PageHeader title="Academic catalogue" description="Review authority evidence and manage versioned curriculum packs." />
    <Tabs label="Academic catalogue sections" value={tab} onChange={setTab} items={[{ id: 'references', label: 'Authority references' }, { id: 'packs', label: 'Curriculum packs' }]} />
    <TabPanel id="references" value={tab}><References /></TabPanel>
    <TabPanel id="packs" value={tab}><Packs /></TabPanel>
  </>;
}
