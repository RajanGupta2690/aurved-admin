import { randomRecordId } from '../../../../../core/api/recordId';
import { useState } from 'react';
import { useInstitution, usePortal } from '../../../../../core/context/portalContext';
import { studentActions } from '../../../../../core/api/studentQueries';
import { formatDate } from '../../../../../core/i18n/format';
import type { Student, StudentDocument } from '../../../../../types';
import { Badge } from '../../../../../shared/ui/Badge';
import Button from '../../../../../shared/ui/Button';
import DataTable from '../../../../../shared/ui/DataTable';
import type { Column } from '../../../../../shared/ui/DataTable';
import { SelectField, TextField } from '../../../../../shared/ui/Field';
import { Alert } from '../../../../../shared/ui/Feedback';
import { Dialog } from '../../../../../shared/ui/Overlay';

const kinds = ['Identity', 'Previous academic record', 'Transfer certificate', 'Consent form', 'Financial aid', 'Other'];
type Draft = Pick<StudentDocument, 'kind' | 'name' | 'reference' | 'issued' | 'expires'>;
const blank: Draft = { kind: '', name: '', reference: '', issued: '', expires: '' };

export default function StudentDocuments({ student }: { student: Student }) {
  const { can, persona } = usePortal();
  const inst = useInstitution();
  const [editing, setEditing] = useState<StudentDocument | 'new' | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [error, setError] = useState('');
  const [archived, setArchived] = useState(false);
  const docs = student.documents ?? [];
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const may = (action: string) => can(`students.documents.${action}`).allowed;
  const update = (id: string, change: (current: StudentDocument) => StudentDocument) => {
    studentActions.update(inst.id, student.id, { documents: docs.map((doc) => doc.id === id ? change(doc) : doc) });
  };
  const open = (doc: StudentDocument | 'new') => {
    setEditing(doc);
    setDraft(doc === 'new' ? blank : { kind: doc.kind, name: doc.name, reference: doc.reference, issued: doc.issued, expires: doc.expires });
    setError('');
  };
  const save = () => {
    if (!editing || !may(editing === 'new' ? 'create' : 'edit')) return;
    if (!kinds.includes(draft.kind) || !draft.name.trim() || !draft.reference.trim()) {
      setError('Enter the document type, name and reference.');
      return;
    }
    if (draft.name.trim().length > 150 || draft.reference.trim().length > 150) {
      setError('Keep the name and reference within 150 characters.');
      return;
    }
    if ((draft.issued && draft.issued > today) || (draft.issued && draft.expires && draft.expires < draft.issued)) {
      setError('Check the issue and expiration dates.');
      return;
    }
    const values = { ...draft, name: draft.name.trim(), reference: draft.reference.trim() };
    if (editing === 'new') {
      studentActions.update(inst.id, student.id, { documents: [...docs, { ...values, id: randomRecordId() }] });
    } else {
      update(editing.id, (doc) => ({ ...doc, ...values, verifiedBy: undefined, verifiedOn: undefined }));
    }
    setEditing(null);
  };
  const columns: Column<StudentDocument>[] = [
    { key: 'name', header: 'Document', accessor: (doc) => doc.name },
    { key: 'kind', header: 'Type', accessor: (doc) => doc.kind },
    { key: 'reference', header: 'Reference', accessor: (doc) => doc.reference },
    { key: 'expires', header: 'Expires', accessor: (doc) => doc.expires ? formatDate(doc.expires) : '—' },
    { key: 'verified', header: 'Verification', accessor: (doc) => doc.verifiedBy ?? 'Pending', cell: (doc) => doc.verifiedOn
      ? <span className="text-sm"><Badge tone="success">Verified</Badge> {doc.verifiedBy} · {formatDate(doc.verifiedOn)}</span>
      : <Badge tone="warning">Pending</Badge> },
  ];
  return (
    <section className="space-y-4" aria-label="Student documents">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold text-charcoal-950">Document references</h3>
        {may('create') && <Button variant="primary" onClick={() => open('new')}>Add document reference</Button>}
      </div>
      <DataTable caption="Student document references" rows={docs.filter((doc) => archived || !doc.archived)} columns={columns} rowKey={(doc) => doc.id}
        emptyTitle="No document references" emptyDescription="Record academic, identification or transfer documents and their verification."
        filters={may('archive') && <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={archived} onChange={(event) => setArchived(event.target.checked)} />Show archived</label>}
        rowActions={(doc) => (
          <div className="flex flex-wrap justify-end gap-2">
            {may('edit') && !doc.archived && <Button size="sm" onClick={() => open(doc)} aria-label={`Edit ${doc.name}`}>Edit</Button>}
            {may('approve') && !doc.archived && !doc.verifiedOn && <Button size="sm" onClick={() => update(doc.id, (current) => ({ ...current, verifiedBy: persona.name, verifiedOn: today }))} aria-label={`Verify ${doc.name}`}>Verify</Button>}
            {may('archive') && <Button size="sm" onClick={() => update(doc.id, (current) => ({ ...current, archived: !current.archived }))} aria-label={`${doc.archived ? 'Restore' : 'Archive'} ${doc.name}`}>{doc.archived ? 'Restore' : 'Archive'}</Button>}
          </div>
        )} />
      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add document reference' : 'Edit document reference'}
        footer={<><Button onClick={() => setEditing(null)}>Cancel</Button><Button variant="primary" type="submit" form="student-document">Save document</Button></>}>
        <form id="student-document" noValidate onSubmit={(event) => { event.preventDefault(); save(); }} className="grid gap-4 sm:grid-cols-2">
          {error && <Alert tone="danger" className="sm:col-span-2">{error}</Alert>}
          <SelectField label="Document type" required placeholder="Choose type" options={kinds.map((kind) => ({ value: kind, label: kind }))} value={draft.kind} onChange={(kind) => setDraft({ ...draft, kind })} />
          <TextField label="Name" required value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
          <TextField label="Document reference" required value={draft.reference} onChange={(reference) => setDraft({ ...draft, reference })} />
          <TextField label="Issued on" type="date" max={today} value={draft.issued} onChange={(issued) => setDraft({ ...draft, issued })} />
          <TextField label="Expires on" type="date" min={draft.issued || undefined} value={draft.expires} onChange={(expires) => setDraft({ ...draft, expires })} />
        </form>
      </Dialog>
    </section>
  );
}
