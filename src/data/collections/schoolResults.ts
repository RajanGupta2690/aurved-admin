import type { CollectionDef, ModuleGroup, RuleContext } from '../../core/records/types';
import { parseGradeBands } from '../../core/education/gradeBands';
import { f, st } from './helpers';

const draft = st('draft', 'Draft', 'neutral');
const submitted = st('submitted', 'Submitted for review', 'info', { locked: true });
const reviewed = st('reviewed', 'Reviewed', 'brand', { needs: 'approve', locked: true });
const published = st('published', 'Published', 'success', { needs: 'publish', final: true });
const returned = st('returned', 'Returned', 'warning', { needs: 'reject', reason: true });
const resultStates = [draft, reviewed, published, returned];
const resultTransitions = { draft: ['reviewed'], reviewed: ['published', 'returned'], returned: ['draft'] };

const assessments: CollectionDef = {
  module: 'schoolresults', key: 'schoolassessments', screenId: 'RES-01', title: 'School assessments', singular: 'Assessment',
  description: 'Set maximum marks and link each assessment to an approved academic rule version.', titleField: 'name',
  fields: [
    f.text('name', 'Assessment name', { required: true, list: true }), f.text('subject', 'Subject', { required: true, list: true }),
    f.text('term', 'Academic term', { required: true, list: true }), f.date('date', 'Assessment date', { required: true, list: true }),
    f.num('maximum', 'Maximum marks', { required: true, min: 0.01, fixed: true }),
    f.ref('rules', 'Academic rule version', 'academicrules', 'version', { required: true, fixed: true, list: true }),
  ],
  dependsOn: ['academicsetup.academicrules'],
  statuses: [draft, st('open', 'Open for marks entry', 'success', { needs: 'approve' }), st('closed', 'Closed for marks entry', 'neutral', { final: true })],
  initialStatus: 'draft', transitions: { draft: ['open'], open: ['closed'] },
  uniqueTogether: [{ keys: ['name', 'subject', 'term'], message: 'This assessment is already recorded for this subject and term.' }],
  rules: (data, ctx) => {
    if (ctx.status !== 'open') return null;
    const rules = ctx.related.academicrules?.find((row) => row.id === data.rules);
    return rules?.status !== 'active' || String(rules.data.effective) > String(data.date)
      ? 'Choose a rule version approved and effective on the assessment date.' : null;
  },
};

const marks: CollectionDef = {
  module: 'schoolresults', key: 'schoolmarks', screenId: 'RES-02', title: 'Marks entry and review', singular: 'Mark entry',
  description: 'Enter and submit marks for review before publication.', titleField: 'student',
  fields: [
    f.student('student', 'Student', { required: true, list: true, fixed: true }),
    f.ref('assessment', 'Assessment', assessments.key, assessments.titleField, { required: true, list: true, fixed: true }),
    f.num('score', 'Marks earned', { required: true, min: 0, list: true }), f.long('feedback', 'Teacher feedback'),
  ],
  dependsOn: ['schoolresults.schoolassessments', 'students.directory'],
  statuses: [draft, submitted, reviewed, published, returned], initialStatus: 'draft',
  transitions: { ...resultTransitions, draft: ['submitted', 'reviewed'], submitted: ['reviewed', 'returned'] },
  uniqueTogether: [{ keys: ['student', 'assessment'], message: 'This student already has a mark for the assessment.' }],
  rules: (data, ctx) => {
    const assessment = ctx.related.schoolassessments?.find((row) => row.id === data.assessment);
    if (!assessment || assessment.status === 'draft') return 'Open this assessment for marks entry first.';
    if ((ctx.isNew || ctx.status === 'draft' || ctx.status === 'submitted' || ctx.status === 'returned') && assessment.status === 'closed') return 'Marks entry is closed for this assessment.';
    return Number(data.score) > Number(assessment.data.maximum) ? 'The score exceeds the maximum marks.' : null;
  },
};

const termReports: CollectionDef = {
  module: 'schoolresults', key: 'schoolreports', screenId: 'RES-03', title: 'Term report cards', singular: 'Term report',
  description: 'Build a term score summary from published marks and the approved grading rules.', titleField: 'student',
  fields: [
    f.student('student', 'Student', { required: true, list: true, fixed: true }), f.text('term', 'Academic term', { required: true, list: true, fixed: true }),
    f.ref('rules', 'Academic rule version', 'academicrules', 'version', { required: true, list: true, fixed: true }),
    f.text('grade', 'Reviewed grade', { hint: 'Enter a grade when the rule version has no percentage grade bands.' }), f.long('remarks', 'Teacher remarks'),
    f.text('overallGrade', 'Overall grade', { computed: true, list: true }),
    f.num('count', 'Assessments with published marks', { computed: true, list: true }),
    f.num('earned', 'Total marks earned', { computed: true }), f.num('maximum', 'Total maximum marks', { computed: true }),
    f.long('breakdown', 'Assessment breakdown', { computed: true }),
  ],
  printPublished: true,
  dependsOn: ['schoolresults.schoolmarks'], statuses: resultStates, initialStatus: 'draft', transitions: resultTransitions,
  uniqueTogether: [{ keys: ['student', 'term', 'rules'], message: 'A term report already exists for this student and rule version.' }],
  rules: (data, ctx) => {
    const rules = ctx.related.academicrules?.find((row) => row.id === data.rules);
    if (rules?.status !== 'active') return 'Choose an approved academic rule version.';
    const bands = parseGradeBands(rules.data.gradeBands);
    if (!bands?.length && !String(data.grade ?? '').trim()) return 'Enter a reviewed grade or choose a rule version with percentage grade bands.';
    const grades = termGrades(data, ctx);
    if (!grades.length) return 'Publish at least one assessment mark for the selected term and rule version first.';
    return ctx.status === 'published' && grades.some((entry) => entry.assessment.status !== 'closed')
      ? 'Close the listed assessments before publishing the term report.' : null;
  },
  derive: (data, ctx) => {
    const grades = termGrades(data, ctx);
    const earned = grades.reduce((sum, entry) => sum + Number(entry.mark.data.score), 0);
    const maximum = grades.reduce((sum, entry) => sum + Number(entry.assessment.data.maximum), 0);
    const rules = ctx.related.academicrules?.find((row) => row.id === data.rules);
    const band = parseGradeBands(rules?.data.gradeBands)?.find(({ minimum }) => maximum > 0 && (100 * earned) / maximum >= minimum);
    return {
      count: grades.length,
      earned,
      maximum,
      overallGrade: band?.grade ?? data.grade,
      breakdown: grades.map(({ mark, assessment }) => `${assessment.data.subject} · ${assessment.data.name} — ${mark.data.score} / ${assessment.data.maximum}`).join('\n'),
    };
  },
  project: (rows) => rows.map((row) => row.data.overallGrade || !row.data.grade ? row : { ...row, data: { ...row.data, overallGrade: row.data.grade } }),
};

function termGrades(data: Record<string, unknown>, ctx: RuleContext) {
  const assessmentsById = new Map((ctx.related.schoolassessments ?? [])
    .filter((row) => row.data.term === data.term && row.data.rules === data.rules).map((row) => [row.id, row]));
  return (ctx.related.schoolmarks ?? []).flatMap((mark) => {
    const assessment = assessmentsById.get(String(mark.data.assessment));
    return mark.status === 'published' && mark.data.student === data.student && assessment ? [{ assessment, mark }] : [];
  });
}

export const SCHOOL_RESULT_MODULES: ModuleGroup[] = [
  { key: 'schoolresults', label: 'Marks and report cards', description: 'Assessment setup, marks review, publication and term reports.', profiles: ['school'], scope: 'inst', nav: 'Academics',
    collections: [assessments, marks, termReports] },
];
