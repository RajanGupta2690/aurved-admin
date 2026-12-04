import { createStore } from '../api/persistedStore';
import { randomRecordId } from '../api/recordId';
import { commit, snapshot } from '../api/worldStore';
import { parseGradeBands } from '../education/gradeBands';
import { parseCsv } from '../staff/csv';
import { saveRecord, setStatus } from '../records/ops';
import { collectionByKey } from '../records/registry';
import { logPlatform } from './platformAudit';
import { PLATFORM_REVIEWER } from './operators';

export interface AuthorityReference {
  id: string;
  name: string;
  kind: string;
  jurisdiction: string;
  source: string;
  canonical: string;
  checked: string;
  notes: string;
  status: 'draft' | 'verified' | 'excluded';
}

export interface AcademicPack {
  id: string;
  referenceId: string;
  name: string;
  qualification: string;
  year: string;
  version: string;
  effective: string;
  subjects: string;
  gradeBands: string;
  reportNote: string;
  evidence: string;
  status: 'draft' | 'published';
  placements: string[];
  referenceSnapshot?: Pick<AuthorityReference, 'canonical' | 'jurisdiction' | 'source'>;
}

export const authorityCatalogue = createStore<AuthorityReference[]>('platform-authority-catalogue', () => []);
export const academicPacks = createStore<AcademicPack[]>('platform-academic-packs', () => []);

function sourceValid(source: string) {
  try { return new URL(source).protocol === 'https:'; } catch { return false; }
}

export function importAuthorityReferences(text: string) {
  const csv = parseCsv(text);
  if (csv.error) return { error: csv.error };
  if (!['name', 'kind', 'jurisdiction', 'source'].every((field) => csv.header.includes(field))) {
    return { error: 'Use CSV columns name, kind, jurisdiction and source.' };
  }
  const rows = csv.rows;
  if (rows.length > 5000) return { error: 'Import up to 5,000 references per file.' };
  const ids = new Set(authorityCatalogue.get().map((item) => item.id));
  let skipped = 0;
  const accepted: AuthorityReference[] = [];
  for (const row of rows) {
    if (!row.name || !row.kind || !row.jurisdiction || !sourceValid(row.source)) { skipped++; continue; }
    const id = (row.authority_id || `${row.name}|${row.kind}|${row.jurisdiction}`).toLowerCase();
    if (ids.has(id)) { skipped++; continue; }
    ids.add(id);
    accepted.push({ id, name: row.name, kind: row.kind.replace(/_/g, ' '), jurisdiction: row.jurisdiction, source: row.source,
      canonical: row.canonical_name ?? '', checked: row.checked ?? '', notes: row.notes ?? '', status: 'draft' });
  }
  if (accepted.length) {
    authorityCatalogue.set((previous) => [...accepted, ...previous]);
    logPlatform('Academic catalogue', 'Authority references', `Imported ${accepted.length} draft references`);
  }
  return { count: accepted.length, skipped };
}

export function reviewAuthority(input: AuthorityReference) {
  if (!input.name.trim() || !input.kind.trim() || !input.jurisdiction.trim() || !sourceValid(input.source)) return 'Enter the name, jurisdiction and an HTTPS evidence source.';
  if (input.status === 'verified' && (!input.canonical.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(input.checked)
    || input.checked > new Date().toISOString().slice(0, 10) || !input.notes.trim())) {
    return 'Record the canonical name, evidence check date and review notes before verification.';
  }
  if (input.status === 'excluded' && !input.notes.trim()) return 'Record why the reference is excluded.';
  const item = { ...input, id: input.id || randomRecordId() };
  authorityCatalogue.set((previous) => input.id ? previous.map((entry) => entry.id === input.id ? item : entry) : [item, ...previous]);
  logPlatform('Academic catalogue', input.name, `Reference ${input.status}`, input.notes);
  return null;
}

export function saveAcademicPack(input: Omit<AcademicPack, 'id' | 'placements'> & { id?: string }) {
  const current = academicPacks.get();
  if (current.find((item) => item.id === input.id)?.status === 'published') return 'Clone the published pack to create a different version.';
  const reference = authorityCatalogue.get().find((item) => item.id === input.referenceId);
  if (!reference || !input.name.trim() || !input.qualification.trim() || !input.version.trim() || !input.year.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(input.effective)) {
    return 'Choose a reference and enter the pack name, qualification, version, academic year and effective date.';
  }
  if (current.some((item) => item.id !== input.id && item.referenceId === input.referenceId && item.qualification.trim().toLowerCase() === input.qualification.trim().toLowerCase()
    && item.version.trim().toLowerCase() === input.version.trim().toLowerCase() && item.year.trim() === input.year.trim())) {
    return 'That version already exists for this qualification and academic year.';
  }
  if (input.status === 'published' && (reference.status !== 'verified' || !parseGradeBands(input.gradeBands)?.length || !input.evidence.trim() || !input.subjects.trim())) {
    return 'Verify the reference and add subjects, valid grade bands and calculation evidence before publishing.';
  }
  const referenceSnapshot = input.status === 'published' ? { canonical: reference.canonical, jurisdiction: reference.jurisdiction, source: reference.source } : undefined;
  const pack = { ...input, referenceSnapshot, id: input.id ?? randomRecordId(), placements: [] };
  academicPacks.set((previous) => input.id ? previous.map((item) => item.id === input.id ? pack : item) : [pack, ...previous]);
  logPlatform('Academic packs', input.name, input.status === 'published' ? `Published version ${input.version}` : 'Saved draft');
  return null;
}

export function assignAcademicPack(id: string, instId: string) {
  const pack = academicPacks.get().find((item) => item.id === id);
  const reference = authorityCatalogue.get().find((item) => item.id === pack?.referenceId);
  const initial = snapshot();
  const institution = initial.orgs.institutions.find((item) => item.id === instId && item.profile === 'school' && item.status === 'active');
  if (pack?.status !== 'published' || reference?.status !== 'verified' || !institution) return 'Choose a published pack with a verified reference and an active school.';
  if (pack.placements.includes(instId)) return 'This version has already been assigned to that school.';
  const evidence = pack.referenceSnapshot ?? reference;
  const trackDef = collectionByKey('academictracks')!;
  const rulesDef = collectionByKey('academicrules')!;
  const date = new Date().toISOString();
  const name = `${pack.name} · ${pack.year}`;
  const scopedReviewer = { ...PLATFORM_REVIEWER, title: 'Platform reviewer', email: '',
    memberships: [{ scope: { type: 'inst' as const, id: instId }, roleIds: ['inst_admin'] }] };
  let working = { ...initial, access: { ...initial.access, personas: [...initial.access.personas, scopedReviewer] } };
  const track = (working.records.academictracks ?? []).find((row) => row.scopeId === instId && !row.archived
    && row.data.name === name && row.data.authority === evidence.canonical && row.data.qualification === pack.qualification);

  let trackId = track?.id;
  if (!trackId) {
    const created = saveRecord(working, trackDef, { scopeId: instId, data: { name, year: pack.year, authority: evidence.canonical,
      qualification: pack.qualification, jurisdiction: evidence.jurisdiction, source: evidence.source } }, scopedReviewer, date);
    if (!created.ok) return created.error;
    const reviewed = setStatus(created.snap, trackDef, created.recordId, 'reviewed', scopedReviewer, date);
    if (!reviewed.ok) return reviewed.error;
    const active = setStatus(reviewed.snap, trackDef, created.recordId, 'active', scopedReviewer, date);
    if (!active.ok) return active.error;
    working = active.snap;
    trackId = created.recordId;
  } else if (track?.status !== 'active') {
    return 'Activate the existing academic track before assigning another version.';
  }
  const saved = saveRecord(working, rulesDef, { scopeId: instId, data: {
    track: trackId, version: pack.version, effective: pack.effective, scheme: 'marks',
    gradeBands: pack.gradeBands, rules: `Subjects: ${pack.subjects}\n${pack.reportNote}`, evidence: pack.evidence,
  } }, scopedReviewer, date);
  if (!saved.ok) return saved.error;
  const reviewed = setStatus(saved.snap, rulesDef, saved.recordId, 'reviewed', scopedReviewer, date);
  if (!reviewed.ok) return reviewed.error;
  const published = setStatus(reviewed.snap, rulesDef, saved.recordId, 'active', scopedReviewer, date);
  if (!published.ok) return published.error;
  commit({ ...published.snap, access: initial.access });
  academicPacks.set((previous) => previous.map((item) => item.id === id ? { ...item, placements: [...item.placements, instId] } : item));
  logPlatform('Academic packs', institution.name, `Assigned ${pack.name} ${pack.version}`);
  return null;
}
