import type { CollectionDef, ModuleGroup, RecordRow } from '../../core/records/types';
import { parseGradeBands } from '../../core/education/gradeBands';
import { f, flow, st } from './helpers';

const institutions = ['college', 'university'] as const;
const active = st('active', 'Active', 'success');
const draft = st('draft', 'Draft', 'neutral');
const closed = st('closed', 'Closed', 'neutral', { final: true });
const reviewed = st('reviewed', 'Reviewed', 'success', { needs: 'approve', locked: true });
const submitted = st('submitted', 'Submitted', 'info');
const rejected = st('rejected', 'Returned', 'warning', { needs: 'reject', reason: true });
const published = st('published', 'Published', 'success', { needs: 'publish', final: true });
const publication = { statuses: [draft, reviewed, published, rejected], initialStatus: 'draft', transitions: { draft: ['reviewed'], reviewed: ['published', 'rejected'], rejected: ['draft'] } };
const dateOrder = (data: Record<string, unknown>, start: string, end: string) =>
  data[start] && data[end] && String(data[end]) < String(data[start]) ? 'The end date must be on or after the start date.' : null;

const leads: CollectionDef = {
  module: 'coaching', key: 'coachingleads', screenId: 'COA-01', title: 'Enquiries and follow-ups', singular: 'Enquiry',
  description: 'Record learner enquiries, follow-up dates and application outcomes.', titleField: 'name',
  fields: [f.text('name', 'Learner name', { required: true, list: true }), f.phone('phone', 'Contact phone', { required: true, list: true }),
    f.text('interest', 'Course or subject', { required: true, list: true }), f.sel('source', 'Enquiry source', ['Walk-in', 'Phone', 'Website', 'Referral', 'Other']),
    f.date('followup', 'Next follow-up', { list: true }), f.staff('owner', 'Assigned to'), f.long('notes', 'Follow-up notes')],
  statuses: [st('new', 'New', 'info'), st('contacted', 'Contacted', 'warning'), st('applied', 'Applied', 'brand'), closed],
  initialStatus: 'new', transitions: flow(['new', 'contacted', 'applied', 'closed'], { new: ['closed'], contacted: ['closed'] }), dueField: 'followup',
};

const batches: CollectionDef = {
  module: 'coaching', key: 'coachingbatches', screenId: 'COA-02', title: 'Batches and schedules', singular: 'Batch',
  description: 'Set the course, capacity, recurring schedule and instructor for a batch.', titleField: 'name',
  fields: [f.text('name', 'Batch name', { required: true, unique: true, list: true }), f.text('course', 'Course or subject', { required: true, list: true }),
    f.date('start', 'Start date', { required: true, list: true }), f.date('end', 'End date', { required: true }),
    f.text('schedule', 'Days and time', { required: true, hint: 'For example Monday and Wednesday, 17:00–18:30', list: true }),
    f.num('capacity', 'Capacity', { required: true, min: 1, list: true }), f.staff('instructor', 'Instructor', { list: true }), f.text('venue', 'Classroom or online link')],
  statuses: [draft, active, closed], initialStatus: 'draft', transitions: flow(['draft', 'active', 'closed']),
  rules: (data) => dateOrder(data, 'start', 'end') ?? (Number.isInteger(Number(data.capacity)) ? null : 'Enter a whole number of seats.'),
};

const coachingEnrolments: CollectionDef = {
  module: 'coaching', key: 'coachingenrolments', screenId: 'COA-03', title: 'Batch enrolments and renewals', singular: 'Enrolment',
  description: 'Enrol learners in a batch and track their renewal dates.', titleField: 'name',
  fields: [f.text('name', 'Learner name', { required: true, list: true }), f.text('code', 'Learner ID', { required: true, list: true }),
    f.ref('batch', 'Batch', batches.key, batches.titleField, { required: true, list: true, fixed: true }),
    f.date('joined', 'Enrolment date', { required: true }), f.date('renewal', 'Renewal date', { list: true }), f.money('fee', 'Agreed fee')],
  dependsOn: ['coaching.coachingbatches'], dueField: 'renewal',
  uniqueTogether: [{ keys: ['code', 'batch'], message: 'This learner is already enrolled in this batch.' }],
  statuses: [draft, active, closed], initialStatus: 'draft', transitions: flow(['draft', 'active', 'closed']),
  rules: (data, ctx) => {
    if (ctx.status !== 'active') return dateOrder(data, 'joined', 'renewal');
    const batch = ctx.related.coachingbatches?.find((row) => row.id === data.batch);
    if (batch?.status !== 'active') return 'Activate the batch before enrolling learners.';
    const enrolled = ctx.others.filter((row) => row.data.batch === data.batch && row.status === 'active').length;
    return enrolled >= Number(batch.data.capacity) ? 'This batch has reached capacity.' : dateOrder(data, 'joined', 'renewal');
  },
};

const coachingAttendance: CollectionDef = {
  module: 'coaching', key: 'coachingattendance', screenId: 'COA-04', title: 'Batch attendance', singular: 'Attendance record',
  description: 'Mark attendance per enrolled learner and class date.', titleField: 'date',
  fields: [f.ref('learner', 'Enrolment', coachingEnrolments.key, coachingEnrolments.titleField, { required: true, list: true, fixed: true }),
    f.date('date', 'Class date', { required: true, list: true, fixed: true }), f.sel('mark', 'Attendance', ['Present', 'Absent', 'Late', 'Excused'], { required: true, list: true }),
    f.long('notes', 'Remarks')],
  dependsOn: ['coaching.coachingenrolments'],
  uniqueTogether: [{ keys: ['learner', 'date'], message: 'Attendance is already recorded for this learner on this date.' }],
};

const instalments: CollectionDef = {
  module: 'coaching', key: 'coachinginstalments', screenId: 'COA-05', title: 'Fee instalments', singular: 'Instalment',
  description: 'Track batch fee due dates and record receipts when funds are received.', titleField: 'code',
  fields: [f.text('code', 'Instalment reference', { required: true, unique: true, list: true }),
    f.ref('learner', 'Enrolment', coachingEnrolments.key, coachingEnrolments.titleField, { required: true, list: true, fixed: true }),
    f.money('amount', 'Amount due', { required: true, min: 0.01, list: true }), f.date('due', 'Due date', { required: true, list: true }),
    f.text('receipt', 'Receipt reference'), f.date('received', 'Received date')],
  dependsOn: ['coaching.coachingenrolments'], dueField: 'due',
  statuses: [st('due', 'Due', 'warning'), st('received', 'Received', 'success', { final: true, needs: 'approve' }), st('waived', 'Waived', 'neutral', { final: true, needs: 'approve', reason: true })],
  initialStatus: 'due', transitions: { due: ['received', 'waived'] },
  rules: (data, ctx) => ctx.status === 'received' && (!data.receipt || !data.received) ? 'Enter the receipt reference and received date first.' : null,
};

const tests: CollectionDef = {
  module: 'coaching', key: 'coachingtests', screenId: 'COA-06', title: 'Test series and assessments', singular: 'Assessment',
  description: 'Schedule tests and practical assessments for a batch.', titleField: 'name',
  fields: [f.text('name', 'Assessment name', { required: true, list: true }), f.ref('batch', 'Batch', batches.key, batches.titleField, { required: true, list: true, fixed: true }),
    f.sel('kind', 'Assessment type', ['Test series', 'Mock exam', 'Practical', 'Assignment'], { required: true, list: true }),
    f.date('date', 'Assessment date', { required: true, list: true }), f.num('maximum', 'Maximum score', { required: true, min: 0.01, fixed: true })],
  dependsOn: ['coaching.coachingbatches'],
  uniqueTogether: [{ keys: ['name', 'batch', 'date'], message: 'This assessment already exists for the batch and date.' }],
};

const scores: CollectionDef = {
  module: 'coaching', key: 'coachingscores', screenId: 'COA-07', title: 'Assessment results and ranks', singular: 'Result',
  description: 'Record scores for an assessment. Rank shows the number of higher reviewed or published scores plus one.', titleField: 'test',
  fields: [f.ref('test', 'Assessment', tests.key, tests.titleField, { required: true, list: true, fixed: true }),
    f.ref('learner', 'Enrolment', coachingEnrolments.key, coachingEnrolments.titleField, { required: true, list: true, fixed: true }),
    f.num('score', 'Score', { required: true, min: 0, list: true }), f.num('percent', 'Score %', { computed: true, list: true }),
    f.num('rank', 'Rank', { computed: true, list: true }), f.long('notes', 'Feedback')],
  dependsOn: ['coaching.coachingtests', 'coaching.coachingenrolments'],
  uniqueTogether: [{ keys: ['test', 'learner'], message: 'A result already exists for this learner and assessment.' }],
  ...publication,
  rules: (data, ctx) => {
    const test = ctx.related.coachingtests?.find((row) => row.id === data.test);
    const learner = ctx.related.coachingenrolments?.find((row) => row.id === data.learner);
    if (!test || !learner || test.data.batch !== learner.data.batch) return 'Choose a learner enrolled in the assessment batch.';
    return Number(data.score) > Number(test.data.maximum) ? 'The score exceeds the assessment maximum.' : null;
  },
  derive: (data, ctx) => {
    const maximum = Number(ctx.related.coachingtests?.find((row) => row.id === data.test)?.data.maximum);
    return maximum > 0 ? { percent: Number((100 * Number(data.score) / maximum).toFixed(2)) } : {};
  },
  project: (rows) => {
    const groups = new Map<string, RecordRow[]>();
    for (const row of rows) {
      if (row.archived || (row.status !== 'reviewed' && row.status !== 'published')) continue;
      const key = String(row.data.test);
      const entries = groups.get(key) ?? [];
      entries.push(row);
      groups.set(key, entries);
    }
    const ranks = new Map<string, number>();
    for (const entries of groups.values()) {
      const ordered = entries.sort((a, b) => Number(b.data.score) - Number(a.data.score));
      let rank = 1;
      ordered.forEach((row, index) => {
        if (index > 0 && Number(row.data.score) < Number(ordered[index - 1].data.score)) rank = index + 1;
        ranks.set(row.id, rank);
      });
    }
    return rows.map((row) => ranks.has(row.id) ? { ...row, data: { ...row.data, rank: ranks.get(row.id) } } : row);
  },
};

const trainingModules: CollectionDef = {
  module: 'coaching', key: 'trainingmodules', screenId: 'COA-08', title: 'Training modules', singular: 'Training module',
  description: 'Plan module hours, learning outcomes and practical activities by batch.', titleField: 'name',
  fields: [f.text('name', 'Module name', { required: true, list: true }), f.ref('batch', 'Batch', batches.key, batches.titleField, { required: true, list: true }),
    f.num('hours', 'Learning hours', { required: true, min: 0.5, list: true }), f.long('outcomes', 'Learning outcomes', { required: true }), f.long('practical', 'Practical activity')],
  dependsOn: ['coaching.coachingbatches'],
  uniqueTogether: [{ keys: ['name', 'batch'], message: 'This module already exists for the batch.' }],
};

const certificates: CollectionDef = {
  module: 'coaching', key: 'trainingcertificates', screenId: 'COA-09', title: 'Training completion certificates', singular: 'Certificate record',
  description: 'Review completion evidence and record approved certificate issuance.', titleField: 'number',
  fields: [f.text('number', 'Certificate number', { required: true, unique: true, list: true, fixed: true }),
    f.ref('learner', 'Enrolment', coachingEnrolments.key, coachingEnrolments.titleField, { required: true, list: true, fixed: true }),
    f.date('completed', 'Completion date', { required: true, list: true }), f.long('evidence', 'Completion evidence', { required: true })],
  dependsOn: ['coaching.coachingenrolments'], ...publication,
  printPublished: true,
};

const coachingCounselling: CollectionDef = {
  module: 'coaching', key: 'coachingcounselling', screenId: 'COA-10', title: 'Counselling and follow-ups', singular: 'Counselling session',
  description: 'Assign a counsellor, schedule a session and track any agreed follow-up.', titleField: 'date',
  sensitive: 'Keep notes limited to agreed academic actions and follow-up arrangements.',
  fields: [
    f.ref('learner', 'Enrolment', coachingEnrolments.key, coachingEnrolments.titleField, { required: true, list: true, fixed: true }),
    f.staff('counsellor', 'Counsellor', { required: true, list: true }),
    f.date('date', 'Session date', { required: true, list: true }),
    f.date('followup', 'Next follow-up', { list: true }),
    f.long('actions', 'Agreed actions'),
  ],
  dependsOn: ['coaching.coachingenrolments'], dueField: 'followup',
  statuses: [st('scheduled', 'Scheduled', 'info'), st('held', 'Held', 'success'), closed],
  initialStatus: 'scheduled', transitions: { scheduled: ['held', 'closed'], held: ['closed'] },
  rules: (data, ctx) => {
    if (data.followup && String(data.followup) < String(data.date)) return 'The follow-up must be on or after the session date.';
    return ctx.status === 'held' && String(data.date) > ctx.today ? 'Mark the session as held on or after the session date.' : null;
  },
};

const collegeAdmissions: CollectionDef = {
  module: 'highereducation', key: 'higherapplications', screenId: 'HE-01', title: 'Higher education admissions', singular: 'Application',
  description: 'Manage applications, reviews, offers and enrolment decisions.', titleField: 'name',
  fields: [f.text('name', 'Applicant name', { required: true, list: true }), f.text('number', 'Application number', { required: true, unique: true, fixed: true, list: true }),
    f.text('programme', 'Programme', { required: true, list: true }), f.text('intake', 'Academic intake', { required: true, list: true }),
    f.email('email', 'Applicant email'), f.sel('entry', 'Entry route', ['Direct application', 'Entrance exam', 'Transfer', 'Other']),
    f.num('merit', 'Merit score', { min: 0 }), f.date('interview', 'Interview date'), f.long('decision', 'Decision notes')],
  statuses: [draft, submitted, st('waitlisted', 'Waitlisted', 'warning'), st('offered', 'Offer made', 'brand', { needs: 'approve' }), st('enrolled', 'Enrolled', 'success', { needs: 'approve', final: true }), rejected],
  initialStatus: 'draft', transitions: { draft: ['submitted'], submitted: ['waitlisted', 'offered', 'rejected'], waitlisted: ['offered', 'rejected'], offered: ['enrolled', 'rejected'], rejected: ['draft'] },
};

const semesters: CollectionDef = {
  module: 'highereducation', key: 'highersemesters', screenId: 'HE-02', title: 'Semesters and credit limits', singular: 'Semester',
  description: 'Configure programme terms, registration dates and credit limits.', titleField: 'name',
  fields: [f.text('name', 'Semester name', { required: true, unique: true, list: true }), f.text('programme', 'Programme', { required: true, list: true }),
    f.date('start', 'Term starts', { required: true, list: true }), f.date('end', 'Term ends', { required: true }),
    f.date('registration', 'Registration closes', { required: true, list: true }), f.num('creditLimit', 'Maximum credits', { required: true, min: 0.5, list: true })],
  statuses: [draft, active, closed], initialStatus: 'draft', transitions: flow(['draft', 'active', 'closed']),
  rules: (data) => dateOrder(data, 'start', 'end') ?? dateOrder(data, 'registration', 'end'),
};

const registrations: CollectionDef = {
  module: 'highereducation', key: 'higherregistrations', screenId: 'HE-03', title: 'Course registrations', singular: 'Registration',
  description: 'Review semester course loads and approve registrations within the credit limit.', titleField: 'course',
  fields: [f.ref('student', 'Student application', collegeAdmissions.key, collegeAdmissions.titleField, { required: true, list: true, fixed: true }),
    f.ref('semester', 'Semester', semesters.key, semesters.titleField, { required: true, list: true, fixed: true }),
    f.text('course', 'Course code', { required: true, list: true }), f.num('credits', 'Credits', { required: true, min: 0.5, list: true })],
  dependsOn: ['highereducation.higherapplications', 'highereducation.highersemesters'],
  uniqueTogether: [{ keys: ['student', 'semester', 'course'], message: 'This student already has a registration for the course in this semester.' }],
  statuses: [draft, submitted, reviewed, rejected], initialStatus: 'draft', transitions: { draft: ['submitted'], submitted: ['reviewed', 'rejected'], rejected: ['draft'] },
  rules: (data, ctx) => {
    if (ctx.status !== 'submitted' && ctx.status !== 'reviewed') return null;
    const student = ctx.related.higherapplications?.find((row) => row.id === data.student);
    const semester = ctx.related.highersemesters?.find((row) => row.id === data.semester);
    if (student?.status !== 'enrolled' || semester?.status !== 'active') return 'Choose an enrolled student and an active semester.';
    if (student.data.programme !== semester.data.programme) return 'The student and semester must belong to the same programme.';
    if (ctx.status === 'submitted' && ctx.today > String(semester.data.registration)) return 'Registration for this semester has closed.';
    const credits = ctx.others.filter((row) => row.status === 'reviewed' && row.data.student === data.student && row.data.semester === data.semester)
      .reduce((total, row) => total + Number(row.data.credits), Number(data.credits));
    return credits > Number(semester.data.creditLimit) ? 'This registration exceeds the semester credit limit.' : null;
  },
};

const courseResults: CollectionDef = {
  module: 'highereducation', key: 'higherresults', screenId: 'HE-04', title: 'Course results', singular: 'Course result',
  description: 'Review and publish credit-bearing course grades for approved registrations.', titleField: 'registration',
  fields: [f.ref('registration', 'Course registration', registrations.key, registrations.titleField, { required: true, list: true, fixed: true, unique: true }),
    f.text('grade', 'Grade', { required: true, list: true }), f.num('points', 'Grade points earned', { required: true, min: 0, list: true }),
    f.num('maximum', 'Grade scale maximum', { required: true, min: 1 }), f.long('remarks', 'Moderation notes')],
  dependsOn: ['highereducation.higherregistrations'], ...publication,
  rules: (data, ctx) => {
    if (Number(data.points) > Number(data.maximum)) return 'Grade points exceed the scale maximum.';
    const registration = ctx.related.higherregistrations?.find((row) => row.id === data.registration);
    return (ctx.status === 'reviewed' || ctx.status === 'published') && registration?.status !== 'reviewed' ? 'Approve the course registration first.' : null;
  },
};

const transcripts: CollectionDef = {
  module: 'highereducation', key: 'highertranscripts', screenId: 'HE-05', title: 'Transcript register', singular: 'Transcript',
  description: 'Calculate the semester GPA from published course results and review the record before issue.', titleField: 'number',
  fields: [f.text('number', 'Transcript reference', { required: true, unique: true, list: true, fixed: true }),
    f.ref('student', 'Student application', collegeAdmissions.key, collegeAdmissions.titleField, { required: true, list: true, fixed: true }),
    f.ref('semester', 'Semester', semesters.key, semesters.titleField, { required: true, list: true, fixed: true }),
    f.num('credits', 'Registered credits', { computed: true, list: true }), f.num('gpa', 'Semester GPA', { computed: true, list: true }),
    f.num('scale', 'GPA scale', { computed: true }), f.long('breakdown', 'Course grades and credits', { computed: true })],
  printPublished: true,
  dependsOn: ['highereducation.higherresults'], ...publication,
  uniqueTogether: [{ keys: ['student', 'semester'], message: 'A transcript already exists for this student and semester.' }],
  rules: (data, ctx) => {
    const registrations = transcriptCourses(data, ctx);
    if (!registrations.length) return 'Approve at least one course registration for this semester.';
    const grades = transcriptGrades(registrations, ctx);
    if (grades.length !== registrations.length) return 'Publish every registered course result before saving or issuing a transcript.';
    return new Set(grades.map(({ result }) => result.data.maximum)).size > 1 ? 'The published grades use different scales. Reconcile the grades before issuing a transcript.' : null;
  },
  derive: (data, ctx) => {
    const grades = transcriptGrades(transcriptCourses(data, ctx), ctx);
    const credits = grades.reduce((total, { course }) => total + Number(course.data.credits), 0);
    const points = grades.reduce((total, { course, result }) => total + Number(course.data.credits) * Number(result.data.points), 0);
    return credits ? {
      credits, gpa: Number((points / credits).toFixed(2)), scale: Number(grades[0].result.data.maximum),
      breakdown: grades.map(({ course, result }) => `${course.data.course} · ${course.data.credits} credits · ${result.data.grade} (${result.data.points} / ${result.data.maximum})`).join('\n'),
    } : {};
  },
};

function transcriptCourses(data: Record<string, unknown>, ctx: Parameters<NonNullable<CollectionDef['rules']>>[1]) {
  return ctx.related.higherregistrations?.filter((row) => row.status === 'reviewed' && row.data.student === data.student && row.data.semester === data.semester) ?? [];
}

function transcriptGrades(courses: RecordRow[], ctx: Parameters<NonNullable<CollectionDef['rules']>>[1]) {
  const published = new Map((ctx.related.higherresults ?? [])
    .filter((row) => row.status === 'published').map((row) => [row.data.registration, row]));
  return courses.flatMap((course) => {
    const result = published.get(course.id);
    return result ? [{ course, result }] : [];
  });
}

const authorityReferences: CollectionDef = {
  module: 'academicsetup', key: 'authorityreferences', screenId: 'ACD-03', title: 'Academic authority references', singular: 'Authority reference',
  description: 'Keep the original name, official evidence and review outcome for a board, qualification or higher education institution.',
  titleField: 'name',
  fields: [
    f.text('name', 'Name as provided', { required: true, list: true }),
    f.sel('kind', 'Entry type', ['School board', 'Curriculum provider', 'Qualification', 'University', 'College', 'Campus', 'Statutory institution'], { required: true, list: true }),
    f.text('jurisdiction', 'Country or jurisdiction', { required: true, list: true }),
    f.text('canonical', 'Canonical name', { hint: 'Use the name shown in the official source.' }),
    f.text('authorityId', 'Official reference or identifier'), f.text('source', 'Official source URL'),
    f.date('checked', 'Evidence checked on'), f.long('notes', 'Review notes'),
  ],
  uniqueTogether: [{ keys: ['name', 'kind', 'jurisdiction'], message: 'This reference is already recorded for the jurisdiction.' }],
  actions: ['import'],
  statuses: [draft, submitted, reviewed, rejected],
  initialStatus: 'draft', transitions: { draft: ['submitted'], submitted: ['reviewed', 'rejected'], rejected: ['draft'] },
  rules: (data, ctx) => {
    if (!data.source && ctx.status === 'draft') return null;
    let official = false;
    try { official = new URL(String(data.source)).protocol === 'https:'; } catch { /* field error below */ }
    if (!official) return 'Enter an HTTPS source URL.';
    if (ctx.status === 'reviewed' && (!data.canonical || !data.checked || String(data.checked) > ctx.today || !data.notes)) {
      return 'Record the canonical name, evidence check date and review notes first.';
    }
    return null;
  },
};

const academicTracks: CollectionDef = {
  module: 'academicsetup', key: 'academictracks', screenId: 'ACD-01', title: 'Academic tracks and curricula', singular: 'Track',
  description: 'Set up school board tracks and qualifications by academic year.', titleField: 'name',
  fields: [f.text('name', 'Track name', { required: true, unique: true, list: true }), f.text('authority', 'Board or provider', { required: true, list: true }),
    f.text('qualification', 'Qualification', { required: true, list: true }), f.text('jurisdiction', 'Jurisdiction', { required: true }),
    f.text('year', 'Academic year', { required: true, list: true }), f.text('source', 'Official source URL', { required: true })],
  statuses: [draft, reviewed, active, closed, rejected], initialStatus: 'draft', transitions: { draft: ['reviewed'], reviewed: ['active', 'rejected'], active: ['closed'], rejected: ['draft'] },
  rules: (data) => { try { return new URL(String(data.source)).protocol === 'https:' ? null : 'Enter an HTTPS source URL.'; } catch { return 'Enter an HTTPS source URL.'; } },
};

const gradingRules: CollectionDef = {
  module: 'academicsetup', key: 'academicrules', screenId: 'ACD-02', title: 'Academic rule versions', singular: 'Rule version',
  description: 'Record source-backed grading rules and review evidence for an academic track.', titleField: 'version',
  fields: [f.ref('track', 'Academic track', academicTracks.key, academicTracks.titleField, { required: true, list: true, fixed: true }),
    f.text('version', 'Version', { required: true, list: true, fixed: true }), f.date('effective', 'Effective from', { required: true, list: true }),
    f.sel('scheme', 'Grading scheme', ['Marks', 'Grades', 'Competency', 'Credit and GPA'], { required: true, list: true }),
    f.long('rules', 'Assessment and promotion rules', { required: true }), f.long('evidence', 'Review and sample calculations', { required: true }),
    f.long('gradeBands', 'Percentage grade bands', { hint: 'Optional. Enter one minimum percentage and grade per line, for example 90 = A. Include a band starting at 0.' })],
  dependsOn: ['academicsetup.academictracks'], uniqueTogether: [{ keys: ['track', 'version'], message: 'This version is already recorded for the academic track.' }],
  statuses: [draft, reviewed, rejected, st('active', 'Approved for use', 'success', { needs: 'publish', final: true })], initialStatus: 'draft', transitions: { draft: ['reviewed'], reviewed: ['active', 'rejected'], rejected: ['draft'] },
  rules: (data) => parseGradeBands(data.gradeBands) === null
    ? 'Use distinct percentages from 0 to 100, one per line, and include a grade at 0.' : null,
};

const affiliations: CollectionDef = {
  module: 'univaffairs', key: 'affiliationcases', screenId: 'UNI-01', title: 'Affiliation applications and renewals', singular: 'Affiliation case',
  description: 'Track intake, review and decisions for college affiliation and renewal.', titleField: 'number',
  fields: [f.text('number', 'Case reference', { required: true, unique: true, list: true, fixed: true }), f.inst('college', 'College', { required: true, list: true, fixed: true }),
    f.sel('type', 'Request type', ['New affiliation', 'Renewal', 'Scope change'], { required: true, list: true }), f.text('campus', 'Campus'),
    f.date('starts', 'Effective from'), f.date('ends', 'Valid until', { list: true }), f.long('evidence', 'Verification and decision notes')],
  statuses: [draft, submitted, reviewed, rejected, st('approved', 'Approved', 'success', { needs: 'approve', final: true })],
  initialStatus: 'draft', transitions: { draft: ['submitted'], submitted: ['reviewed', 'rejected'], reviewed: ['approved', 'rejected'], rejected: ['draft'] },
  rules: (data, ctx) => {
    const college = ctx.institutions.find((inst) => inst.id === data.college);
    if (college?.profile !== 'college') return 'Choose a college in the university directory.';
    if (ctx.status === 'approved' && (!data.starts || !data.ends || !data.evidence)) return 'Enter the effective dates and verification notes before approval.';
    return dateOrder(data, 'starts', 'ends');
  },
};

const programmeApprovals: CollectionDef = {
  module: 'univaffairs', key: 'affiliationprogrammes', screenId: 'UNI-02', title: 'Affiliated programme approvals', singular: 'Programme approval',
  description: 'Review the programme, capacity and academic intake attached to an affiliation case.', titleField: 'programme',
  fields: [f.ref('affiliation', 'Affiliation case', affiliations.key, affiliations.titleField, { required: true, list: true, fixed: true }),
    f.text('programme', 'Programme', { required: true, list: true }), f.text('intake', 'Academic intake', { required: true, list: true }),
    f.num('seats', 'Approved capacity', { required: true, min: 1, list: true }), f.long('conditions', 'Approval conditions')],
  dependsOn: ['univaffairs.affiliationcases'], uniqueTogether: [{ keys: ['affiliation', 'programme', 'intake'], message: 'This programme and intake already exist for this affiliation.' }],
  statuses: [draft, submitted, reviewed, rejected, st('approved', 'Approved', 'success', { needs: 'approve', final: true })],
  initialStatus: 'draft', transitions: { draft: ['submitted'], submitted: ['reviewed', 'rejected'], reviewed: ['approved', 'rejected'], rejected: ['draft'] },
  rules: (data, ctx) => ctx.status === 'approved' && ctx.related.affiliationcases?.find((row) => row.id === data.affiliation)?.status !== 'approved' ? 'Approve the affiliation case first.' : null,
};

const examSubmissions: CollectionDef = {
  module: 'univaffairs', key: 'centralexamsubmissions', screenId: 'UNI-03', title: 'Central examination submissions', singular: 'Exam submission',
  description: 'Review college examination submissions and publish moderated outcomes.', titleField: 'session',
  fields: [f.ref('programme', 'Programme approval', programmeApprovals.key, programmeApprovals.titleField, { required: true, list: true, fixed: true }),
    f.text('session', 'Examination session', { required: true, list: true }), f.num('appeared', 'Candidates who appeared', { required: true, min: 1, list: true }),
    f.num('passed', 'Candidates who passed', { required: true, min: 0, list: true }), f.long('remarks', 'Moderation notes')],
  dependsOn: ['univaffairs.affiliationprogrammes'], uniqueTogether: [{ keys: ['programme', 'session'], message: 'This programme already has a submission for the examination session.' }],
  statuses: [draft, submitted, reviewed, rejected, published],
  initialStatus: 'draft', transitions: { draft: ['submitted'], submitted: ['reviewed', 'rejected'], reviewed: ['published', 'rejected'], rejected: ['draft'] },
  rules: (data, ctx) => {
    if (!Number.isInteger(Number(data.appeared)) || !Number.isInteger(Number(data.passed))) return 'Candidate counts must be whole numbers.';
    if (Number(data.passed) > Number(data.appeared)) return 'The number of passes cannot exceed the number who appeared.';
    return ctx.status !== 'draft' && ctx.related.affiliationprogrammes?.find((row) => row.id === data.programme)?.status !== 'approved' ? 'Approve the programme before submitting examination results.' : null;
  },
};

const collegeTimetable: CollectionDef = {
  module: 'highereducation', key: 'higherclasses', screenId: 'HE-06', title: 'College timetable', singular: 'Teaching period',
  description: 'Set recurring teaching periods and check for faculty or room conflicts.', titleField: 'course',
  fields: [
    f.ref('semester', 'Semester', semesters.key, semesters.titleField, { required: true, list: true }),
    f.text('course', 'Course code', { required: true, list: true }), f.staff('faculty', 'Faculty', { required: true, list: true }),
    f.sel('day', 'Day', ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], { required: true, list: true }),
    f.text('start', 'Starts at', { required: true, list: true, hint: '24-hour time, for example 09:30' }),
    f.text('end', 'Ends at', { required: true, list: true }), f.text('room', 'Room', { list: true }),
  ],
  dependsOn: ['highereducation.highersemesters'],
  rules: (data, ctx) => {
    const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
    const start = String(data.start), end = String(data.end);
    if (!time.test(start) || !time.test(end) || start >= end) return 'Enter a valid start and end in 24-hour time.';
    const clash = ctx.others.find((row) => row.data.semester === data.semester && row.data.day === data.day
      && start < String(row.data.end) && end > String(row.data.start)
      && (row.data.faculty === data.faculty || (data.room && String(row.data.room).toLowerCase() === String(data.room).toLowerCase())));
    return clash ? 'The room or faculty already has a teaching period at that time.' : null;
  },
};

const collegeAttendance: CollectionDef = {
  module: 'highereducation', key: 'higherattendance', screenId: 'HE-07', title: 'College course attendance', singular: 'Attendance entry',
  description: 'Mark attendance for a student registered in a course.', titleField: 'registration',
  fields: [
    f.ref('registration', 'Course registration', registrations.key, registrations.titleField, { required: true, list: true, fixed: true }),
    f.date('date', 'Class date', { required: true, list: true, fixed: true }), f.text('period', 'Period or session', { required: true, list: true, fixed: true, hint: 'For example Lecture 1' }),
    f.sel('mark', 'Attendance', ['Present', 'Absent', 'Late', 'Excused'], { required: true, list: true }), f.long('notes', 'Remarks'),
  ],
  dependsOn: ['highereducation.higherregistrations'],
  uniqueTogether: [{ keys: ['registration', 'date', 'period'], message: 'Attendance is already recorded for this student and session.' }],
  rules: (data, ctx) => {
    const registration = ctx.related.higherregistrations?.find((row) => row.id === data.registration);
    const semester = ctx.related.highersemesters?.find((row) => row.id === registration?.data.semester);
    if (!semester || registration?.status !== 'reviewed') return 'Choose an approved course registration.';
    return String(data.date) < String(semester.data.start) || String(data.date) > String(semester.data.end) || String(data.date) > ctx.today
      ? 'Choose a class date within the semester that has already occurred.' : null;
  },
};

const centralCalendar: CollectionDef = {
  module: 'univaffairs', key: 'centralacademicevents', screenId: 'UNI-04', title: 'Central academic calendar', singular: 'Academic calendar entry',
  description: 'Publish university registration, exam and result windows.', titleField: 'title',
  fields: [
    f.text('title', 'Window title', { required: true, list: true }), f.sel('kind', 'Window type', ['Registration', 'Examinations', 'Results', 'Academic term'], { required: true, list: true }),
    f.text('year', 'Academic year', { required: true, list: true }), f.date('start', 'Start date', { required: true, list: true }),
    f.date('end', 'End date', { required: true, list: true }), f.long('notes', 'Instructions for colleges'),
  ],
  ...publication,
  rules: (data) => dateOrder(data, 'start', 'end'),
};

const centralRegistrations: CollectionDef = {
  module: 'univaffairs', key: 'centralregistrationreturns', screenId: 'UNI-05', title: 'Central registration returns', singular: 'Registration return',
  description: 'Review programme intake counts submitted for the university registration window.', titleField: 'reference',
  fields: [
    f.text('reference', 'Submission reference', { required: true, unique: true, list: true, fixed: true }),
    f.ref('programme', 'Programme approval', programmeApprovals.key, programmeApprovals.titleField, { required: true, list: true, fixed: true }),
    f.ref('window', 'Calendar window', centralCalendar.key, centralCalendar.titleField, { required: true, list: true, fixed: true }),
    f.num('count', 'Registered students', { required: true, min: 0, list: true }), f.long('remarks', 'Review notes'),
  ],
  dependsOn: ['univaffairs.affiliationprogrammes', 'univaffairs.centralacademicevents'],
  statuses: [draft, submitted, reviewed, rejected],
  initialStatus: 'draft', transitions: { draft: ['submitted'], submitted: ['reviewed', 'rejected'], rejected: ['draft'] },
  uniqueTogether: [{ keys: ['programme', 'window'], message: 'This programme already has a return for the registration window.' }],
  rules: (data, ctx) => {
    const programme = ctx.related.affiliationprogrammes?.find((row) => row.id === data.programme);
    const window = ctx.related.centralacademicevents?.find((row) => row.id === data.window);
    if (window?.data.kind !== 'registration') return 'Choose a registration window from the academic calendar.';
    if (ctx.status !== 'draft' && (programme?.status !== 'approved' || window.status !== 'published')) return 'Approve the programme and publish the registration window first.';
    if (!Number.isInteger(Number(data.count))) return 'Enter a whole number of students.';
    return programme && Number(data.count) > Number(programme.data.seats) ? 'The registered student count exceeds the approved capacity.' : null;
  },
};

export const UNIVERSITY_WORKFLOWS = [affiliations, programmeApprovals, examSubmissions, centralCalendar, centralRegistrations];
export const EDUCATION_MODULES: ModuleGroup[] = [
  { key: 'coaching', label: 'Tuition and training', description: 'Enquiries, batches, enrolment, attendance, assessments and completion.', profiles: ['institute'], scope: 'inst', nav: 'Academics',
    collections: [leads, batches, coachingEnrolments, coachingAttendance, instalments, tests, scores, trainingModules, certificates, coachingCounselling] },
  { key: 'highereducation', label: 'Higher education', description: 'Admissions, semesters, registrations, course results and transcripts.', profiles: [...institutions], scope: 'inst', nav: 'Academics',
    collections: [collegeAdmissions, semesters, registrations, courseResults, transcripts, collegeTimetable, collegeAttendance] },
  { key: 'academicsetup', label: 'Academic rules and tracks', description: 'Academic tracks and source-backed rule versions.', profiles: 'all', scope: 'inst', nav: 'Academics', collections: [authorityReferences, academicTracks, gradingRules] },
];
