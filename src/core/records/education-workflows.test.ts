// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { studentActions, studentsAt } from '../api/studentStore';
import { snapshot } from '../api/worldStore';
import { getFeature } from '../features/registry';
import type { Actor, Snapshot } from '../org/model';
import { projectRecords, saveRecord, setStatus } from './ops';
import { collectionByKey } from './registry';

const now = '2026-11-27T10:00:00Z';
const school = { id: 'p-sunrise-admin', name: 'School administrator' };
const institute = { id: 'p-lakeside-admin', name: 'Institute administrator' };

function workflow(initial: Snapshot, actor: Actor, scopeId: string) {
  let state = initial;
  const add = (key: string, data: Record<string, unknown>) => {
    const result = saveRecord(state, collectionByKey(key)!, { scopeId, data }, actor, now);
    if (!result.ok) throw new Error(result.error);
    state = result.snap;
    return result.recordId;
  };
  const move = (key: string, id: string, status: string) => {
    const result = setStatus(state, collectionByKey(key)!, id, status, actor, now);
    if (result.ok) state = result.snap;
    return result;
  };
  return { add, move, get state() { return state; } };
}

describe('education workflows', () => {
  it('enforces coaching capacity and ranks reviewed scores', () => {
    const app = workflow(snapshot(), institute, 'inst-lakeside');
    const batch = app.add('coachingbatches', { name: 'Maths', course: 'Maths', start: '2026-11-28', end: '2027-02-05', schedule: 'Saturday 15:00', capacity: 2 });
    expect(app.move('coachingbatches', batch, 'active').ok).toBe(true);
    const learners = ['L-1', 'L-2', 'L-3'].map((code) => app.add('coachingenrolments', { name: code, code, batch, joined: '2026-11-28' }));
    expect(app.move('coachingenrolments', learners[0], 'active').ok).toBe(true);
    expect(app.move('coachingenrolments', learners[1], 'active').ok).toBe(true);
    expect(app.move('coachingenrolments', learners[2], 'active')).toMatchObject({ ok: false, error: 'This batch has reached capacity.' });
    const test = app.add('coachingtests', { name: 'Mock 1', batch, kind: 'mock_exam', date: '2026-12-06', maximum: 40 });
    learners.slice(0, 2).forEach((learner, index) => {
      const result = app.add('coachingscores', { test, learner, score: 30 + index * 5 });
      expect(app.move('coachingscores', result, 'reviewed').ok).toBe(true);
    });
    const ranked = projectRecords(collectionByKey('coachingscores')!, app.state.records.coachingscores);
    expect(ranked.map((row) => [row.data.rank, row.data.percent])).toEqual([[2, 75], [1, 87.5]]);
  });

  it('creates a school term report from reviewed marks under one approved rule version', () => {
    const app = workflow(snapshot(), school, 'inst-sunrise');
    const track = app.add('academictracks', { name: 'School track', authority: 'School', qualification: 'Term report', jurisdiction: 'IN', year: '2026–27', source: 'https://example.org/academic-policy' });
    const rules = app.add('academicrules', { track, version: '2026.1', effective: '2026-04-01', scheme: 'marks', rules: 'Record marks by subject.', evidence: 'Reviewed example.' });
    expect(app.move('academicrules', rules, 'reviewed').ok).toBe(true);
    expect(app.move('academicrules', rules, 'active').ok).toBe(true);
    const assessment = app.add('schoolassessments', { name: 'Unit test', subject: 'Maths', term: 'Term 1', date: '2026-10-01', maximum: 40, rules });
    expect(app.move('schoolassessments', assessment, 'open').ok).toBe(true);
    const student = studentsAt('inst-sunrise')[0].id;
    const mark = app.add('schoolmarks', { student, assessment, score: 33 });
    expect(app.move('schoolmarks', mark, 'reviewed').ok).toBe(true);
    expect(app.move('schoolmarks', mark, 'published').ok).toBe(true);
    const report = app.add('schoolreports', { student, term: 'Term 1', rules, grade: 'A' });
    expect(app.move('schoolreports', report, 'reviewed').ok).toBe(true);
    expect(app.move('schoolreports', report, 'published').ok).toBe(false);
    expect(app.move('schoolassessments', assessment, 'closed').ok).toBe(true);
    expect(app.move('schoolreports', report, 'published').ok).toBe(true);
    expect(app.state.records.schoolreports.find((row) => row.id === report)?.data).toMatchObject({ count: 1, earned: 33, maximum: 40, breakdown: 'Maths · Unit test — 33 / 40' });
  });

  it('registers approval and publication permissions and blocks AURVED-hidden writes', () => {
    expect(getFeature('schoolresults.schoolreports')?.actions).toEqual(expect.arrayContaining(['approve', 'reject', 'publish']));
    const state = snapshot();
    const config = state.features['inst-lakeside'];
    const hidden = { ...state, features: { ...state.features, 'inst-lakeside': { ...config, platformHidden: ['coaching.*'] } } };
    const result = saveRecord(hidden, collectionByKey('coachingbatches')!, { scopeId: 'inst-lakeside', data: {} }, institute, now);
    expect(result).toMatchObject({ ok: false, error: 'Your role cannot do this.' });
  });

  it('enforces the semester credit limit and calculates GPA from published courses', () => {
    const app = workflow(snapshot(), { id: 'p-greenfield-admin', name: 'College administrator' }, 'inst-greenfield');
    const applicant = app.add('higherapplications', { name: 'Applicant', number: 'APP-01', programme: 'B.Sc', intake: '2026' });
    expect(app.move('higherapplications', applicant, 'submitted').ok).toBe(true);
    expect(app.move('higherapplications', applicant, 'offered').ok).toBe(true);
    expect(app.move('higherapplications', applicant, 'enrolled').ok).toBe(true);
    const semester = app.add('highersemesters', { name: 'Semester one', programme: 'B.Sc', start: '2026-11-20', end: '2027-03-01', registration: '2026-11-30', creditLimit: 6 });
    expect(app.move('highersemesters', semester, 'active').ok).toBe(true);
    const register = (course: string, credits: number) => app.add('higherregistrations', { student: applicant, semester, course, credits });
    const valid = register('CS101', 4);
    expect(app.move('higherregistrations', valid, 'submitted').ok).toBe(true);
    expect(app.move('higherregistrations', valid, 'reviewed').ok).toBe(true);
    const extra = register('CS102', 4);
    expect(app.move('higherregistrations', extra, 'submitted').ok).toBe(false);
    const grade = app.add('higherresults', { registration: valid, grade: 'A', points: 3.75, maximum: 4 });
    expect(app.move('higherresults', grade, 'reviewed').ok).toBe(true);
    expect(app.move('higherresults', grade, 'published').ok).toBe(true);
    const transcript = app.add('highertranscripts', { number: 'TR-1', student: applicant, semester });
    expect(app.state.records.highertranscripts.find((row) => row.id === transcript)?.data).toMatchObject({ credits: 4, gpa: 3.75 });
  });

  it('checks academic registration returns against an approved programme and published window', () => {
    const app = workflow(snapshot(), { id: 'p-meridian-admin', name: 'University administrator' }, 'org-meridian');
    const affiliation = app.add('affiliationcases', { number: 'AF-01', college: 'inst-mer-eng', type: 'renewal', starts: '2026-01-01', ends: '2027-01-01', evidence: 'Verified renewal record' });
    for (const status of ['submitted', 'reviewed', 'approved']) expect(app.move('affiliationcases', affiliation, status).ok).toBe(true);
    const programme = app.add('affiliationprogrammes', { affiliation, programme: 'B.E.', intake: '2026', seats: 60 });
    for (const status of ['submitted', 'reviewed', 'approved']) expect(app.move('affiliationprogrammes', programme, status).ok).toBe(true);
    const window = app.add('centralacademicevents', { title: 'November registration', kind: 'registration', year: '2026', start: '2026-11-01', end: '2026-11-30' });
    const submission = app.add('centralregistrationreturns', { reference: 'RET-1', programme, window, count: 55 });
    expect(app.move('centralregistrationreturns', submission, 'submitted').ok).toBe(false);
    expect(app.move('centralacademicevents', window, 'reviewed').ok).toBe(true);
    expect(app.move('centralacademicevents', window, 'published').ok).toBe(true);
    expect(app.move('centralregistrationreturns', submission, 'submitted').ok).toBe(true);
  });

  it('completes a branch transfer once and moves the enrolment without copying family or documents', () => {
    const source = 'inst-horizon-a';
    const target = 'inst-horizon-b';
    const actor = { id: 'p-horizon-admin', name: 'Group administrator' };
    const existing = studentsAt('inst-sunrise')[0];
    expect(studentActions.addMany(source, [{ ...existing, id: 'transfer-fixture', admissionNumber: 'SOURCE-T1', status: 'active' }])).toBe(1);
    const state = snapshot();
    const targetSession = { id: 'target-session-fixture', instId: target, label: 'Current year', start: '2026-04-01', end: '2027-03-31', status: 'current' as const, system: 'annual' as const, terms: [] };
    const starting = { ...state, world: { ...state.world, sessions: [...state.world.sessions.filter((item) => item.instId !== target), targetSession] } };
    const destination = workflow(starting, actor, target);
    const placement = destination.add('structure', { name: 'Class 5 test', grade: 'class_5', capacity: 20 });
    const app = workflow(destination.state, actor, 'org-horizon');
    const request = app.add('branchtransfers', {
      reference: 'TR-UNIT-1', student: 'SOURCE-T1', source, destination: target, requested: '2026-11-27',
      reason: 'New campus', clearance: 'Verified', certificate: 'TC-01', destinationCode: 'DEST-T1', placement,
    });
    for (const status of ['submitted', 'cleared']) expect(app.move('branchtransfers', request, status).ok).toBe(true);
    const principal = { id: 'p-horizon-branch-b', name: 'Destination principal' };
    const principalState = { ...app.state, access: { ...app.state.access, personas: app.state.access.personas.map((person) =>
      person.id === principal.id ? { ...person, memberships: [{ scope: { type: 'inst' as const, id: target }, roleIds: ['principal'] }] } : person) } };
    const def = collectionByKey('branchtransfers')!;
    const otherBranch = { id: 'p-horizon-multi', name: 'Other branch administrator' };
    expect(setStatus(principalState, def, request, 'approved', otherBranch, now).ok).toBe(false);
    expect(setStatus(principalState, def, request, 'returned', principal, now)).toMatchObject({ ok: false, error: 'Write a reason.' });
    const returned = setStatus(principalState, def, request, 'returned', principal, now, 'Please confirm placement.');
    expect(returned.ok && returned.snap.records.branchtransfers[0].status).toBe('returned');
    const approval = setStatus(principalState, def, request, 'approved', principal, now);
    expect(approval.ok).toBe(true);
    if (!approval.ok) throw new Error(approval.error);
    expect(studentsAt(source, approval.snap.records).find((student) => student.id === 'transfer-fixture')?.status).toBe('active');
    expect(setStatus(approval.snap, def, request, 'completed', principal, now).ok).toBe(false);
    const completion = setStatus(approval.snap, def, request, 'completed', actor, now);
    if (!completion.ok) throw new Error(completion.error);
    expect(studentsAt(source, completion.snap.records).find((student) => student.id === 'transfer-fixture')?.status).toBe('transferred');
    const enrolled = studentsAt(target, completion.snap.records).filter((student) => student.admissionNumber === 'DEST-T1');
    expect(enrolled).toHaveLength(1);
    expect(enrolled[0]).toMatchObject({ status: 'active', sectionId: placement, academicSessionId: targetSession.id, parentId: '' });
    expect(enrolled[0].documents).toBeUndefined();
    expect(setStatus(completion.snap, def, request, 'completed', actor, now).ok).toBe(false);
    expect(completion.snap.world.history.some((event) => event.kind === 'record' && event.summary.includes('Approved → Completed'))).toBe(true);
  });

  it('records one retention policy per branch and category, and writes scoped audit history', () => {
    const actor = { id: 'p-horizon-admin', name: 'Group administrator' };
    const def = collectionByKey('retentionpolicies')!;
    const scopeId = 'org-horizon';
    const data = { category: 'student_records', institution: 'inst-horizon-a', days: 365, reviewed: '2026-11-26', basis: 'Local policy reference' };
    const state = snapshot();
    expect(saveRecord(state, def, { scopeId, data: { ...data, institution: 'inst-sunrise' } }, actor, now).ok).toBe(false);
    expect(saveRecord(state, def, { scopeId, data: { ...data, days: 1.5 } }, actor, now).ok).toBe(false);
    const saved = saveRecord(state, def, { scopeId, data }, actor, now);
    if (!saved.ok) throw new Error(saved.error);
    expect(saveRecord(saved.snap, def, { scopeId, data }, actor, now).ok).toBe(false);
    expect(saved.snap.world.history[0]).toMatchObject({ orgId: scopeId, instId: 'inst-horizon-a', kind: 'record' });
  });
});
