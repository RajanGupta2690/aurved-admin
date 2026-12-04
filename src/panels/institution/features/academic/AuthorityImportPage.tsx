import { useId, useState } from 'react';
import { commit, nowIso, snapshot } from '../../../../core/api/worldStore';
import { useInstitution, usePortal } from '../../../../core/context/portalContext';
import { saveRecord } from '../../../../core/records/ops';
import { collectionByKey } from '../../../../core/records/registry';
import { parseCsv } from '../../../../core/staff/csv';
import PageContainer from '../../../../shared/layout/PageContainer';
import Button from '../../../../shared/ui/Button';
import { SelectField, TextareaField, TextField } from '../../../../shared/ui/Field';
import { Alert } from '../../../../shared/ui/Feedback';
import { Card, PageHeader } from '../../../../shared/ui/Layout';

const definition = collectionByKey('authorityreferences')!;
const kinds = definition.fields.find((field) => field.key === 'kind')?.options ?? [];
type Source = 'list' | 'csv';

export default function AuthorityImportPage() {
  const inst = useInstitution();
  const { can, path, persona } = usePortal();
  const permission = can('academicsetup.authorityreferences.import').allowed && can('academicsetup.authorityreferences.create').allowed;
  const [mode, setMode] = useState<Source>('list');
  const [kind, setKind] = useState('university');
  const [jurisdiction, setJurisdiction] = useState(inst.country);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [check, setCheck] = useState<{ valid: number; errors: string[]; committed: boolean } | null>(null);
  const [readingFile, setReadingFile] = useState(false);
  const fileId = useId();
  const changed = () => { setError(''); setCheck(null); };

  const loadCsv = async (file: File) => {
    changed();
    setReadingFile(true);
    try {
      setText(await file.text());
    } catch {
      setError('The CSV could not be read. Try selecting it again or paste the CSV text.');
    } finally {
      setReadingFile(false);
    }
  };

  const run = (write: boolean) => {
    if (!permission) return;
    changed();
    const input = mode === 'csv' ? parseCsv(text) : {
      header: ['name', 'kind', 'jurisdiction'],
      rows: text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => ({
        name: line.replace(/^\d+[.)]\s*/, ''),
        kind,
        jurisdiction: jurisdiction.trim(),
      })),
      error: undefined,
    };
    const missing = ['name', 'kind', 'jurisdiction'].filter((column) => !input.header.includes(column));
    if (input.error || missing.length || new Set(input.header).size !== input.header.length || input.rows.length === 0 || input.rows.length > 1500) {
      setError(input.error ?? (missing.length ? `Missing columns: ${missing.join(', ')}.` : 'Provide 1 to 1,500 entries and use unique column names.'));
      return;
    }
    const now = nowIso();
    const actor = { id: persona.id, name: persona.name };
    let state = snapshot();
    const errors: string[] = [];
    let valid = 0;
    input.rows.forEach((row: Record<string, string>, index) => {
      const candidate = kinds.find((option) => [option.value, option.label.toLowerCase()].includes(row.kind?.toLowerCase()));
      const result = saveRecord(state, definition, {
        scopeId: inst.id,
        data: { ...row, kind: candidate?.value ?? row.kind, authorityId: row.authority_id, canonical: row.canonical_name },
      }, actor, now);
      if (result.ok) {
        state = result.snap;
        valid++;
      } else {
        errors.push(`Entry ${index + 1}: ${result.error}`);
      }
    });
    if (write && valid) {
      commit(state);
      setText('');
    }
    setCheck({ valid, errors, committed: write });
  };

  return (
    <PageContainer>
      <PageHeader title="Import authority references" description="Create draft references for review." breadcrumbs={[{ label: 'Academic authority references', to: path('academicsetup/authorityreferences') }, { label: 'Import' }]} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Entries" className="space-y-4 lg:col-span-2">
          <SelectField label="Input format" value={mode} disabled={readingFile} onChange={(value) => { setMode(value as Source); changed(); }} options={[{ value: 'list', label: 'List of names' }, { value: 'csv', label: 'CSV' }]} />
          {mode === 'list' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField label="Entry type" value={kind} options={kinds} onChange={(value) => { setKind(value); changed(); }} />
              <TextField label="Country or jurisdiction" value={jurisdiction} onChange={(value) => { setJurisdiction(value); changed(); }} />
            </div>
          )}
          {mode === 'csv' && (
            <div>
              <label htmlFor={fileId} className="mb-1.5 block text-sm font-medium text-charcoal-800">Choose a CSV file</label>
              <input id={fileId} type="file" accept=".csv,text/csv" disabled={readingFile || !permission} className="input"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = '';
                  if (file) void loadCsv(file);
                }} />
            </div>
          )}
          <TextareaField label={mode === 'list' ? 'One name per line' : 'CSV text'} rows={9} value={text} disabled={readingFile} onChange={(value) => { setText(value); changed(); }} />
          {error && <Alert tone="danger">{error}</Alert>}
          {check && (
            <Alert tone={check.errors.length ? 'warning' : 'success'} title={`${check.valid} ${check.committed ? 'drafts saved' : 'ready'} · ${check.errors.length} with issues`}>
              {check.errors.length > 0 && <ol className="mt-2 max-h-56 space-y-1 overflow-auto">{check.errors.map((item) => <li key={item}>{item}</li>)}</ol>}
            </Alert>
          )}
          <div className="flex flex-wrap gap-2">
            <Button disabled={!permission || readingFile || !text.trim()} onClick={() => run(false)}>Check entries</Button>
            <Button variant="primary" disabled={!permission || readingFile || !text.trim() || !check?.valid || check.committed} onClick={() => run(true)}>Save valid drafts</Button>
          </div>
        </Card>
        <Card title="Import format" className="space-y-3">
          <p className="text-sm text-charcoal-700">Upload or paste up to 1,500 entries. Add official source evidence before submitting a reference for review.</p>
          <p className="break-words rounded-lg bg-warm-50 p-3 font-mono text-xs">name,kind,jurisdiction,source,canonical_name,authority_id,checked,notes</p>
        </Card>
      </div>
    </PageContainer>
  );
}
