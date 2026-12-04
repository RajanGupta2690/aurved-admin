import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { learnerSession, onboardingStore } from '../../../../core/api/onboardingStore';
import { useStore } from '../../../../core/api/persistedStore';
import { featureConfigStore, orgStore, recordsStore } from '../../../../core/api/stores';
import { academicGroupsFor } from '../../../../core/education/academicGroups';
import { effectiveConfig } from '../../../../core/features/effective';
import { resolveFeature } from '../../../../core/features/resolve';
import { formatMoney } from '../../../../core/i18n/format';
import { institutionRows, learnerRecords, learnerSections } from '../../../../core/learners/workspace';
import { DEFAULT_INSTITUTION_ID } from '../../../../data/demo/tenants';
import { attendanceRecords, fees } from '../../../../data/mockData';
import Button from '../../../../shared/ui/Button';
import { EmptyState } from '../../../../shared/ui/Feedback';
import { Card, DescriptionList, PageHeader } from '../../../../shared/ui/Layout';
import PageContainer from '../../../../shared/layout/PageContainer';

type Item = { id: string; title: string; detail: string };
function RecordList({ title, items, empty }: { title: string; items: Item[]; empty: string }) {
  return (
    <Card title={title}>
      {items.length === 0 ? <p className="text-sm text-charcoal-600">{empty}</p> : (
        <ul className="divide-y divide-warm-200">
          {items.map((item) => (
            <li key={item.id} className="py-3 first:pt-0 last:pb-0">
              <h3 className="font-medium">{item.title}</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-charcoal-700">{item.detail}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function LearnerWorkspacePage() {
  const navigate = useNavigate();
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const session = useStore(learnerSession);
  const requests = useStore(onboardingStore);
  const records = useStore(recordsStore);
  const configs = useStore(featureConfigStore);
  const { organizations, institutions } = useStore(orgStore);
  const approved = requests.find((item) => item.id === session && item.role === 'student');
  const review = approved?.role === 'student' ? approved.review : undefined;
  const inst = approved?.role === 'student' ? institutions.find((item) => item.id === approved.instId && item.status === 'active') : undefined;
  const roster = inst ? learnerRecords(inst, records) : [];
  const learner = review?.status === 'approved' ? roster.find((item) => item.id === review.studentId) : undefined;

  function leave() {
    learnerSession.set('');
    navigate('/auth/login', { replace: true });
  }

  if (!inst || !learner) {
    return (
      <PageContainer>
        <EmptyState asPageTitle title="Student workspace unavailable" description="Open a student workspace from an approved access request."
          action={<div className="flex flex-wrap justify-center gap-2"><Link to="/auth/request-status" className="btn-primary">Track a request</Link><Button onClick={leave}>Back to login</Button></div>} />
      </PageContainer>
    );
  }

  const config = effectiveConfig(configs, organizations, inst);
  const visible = learnerSections(inst.profile).filter((section) => review?.sections?.includes(section.id)
    && resolveFeature(config, inst.profile, section.feature).available).map((section) => section.id);
  const rows = (key: string) => institutionRows(records, inst.id, key);
  const school = inst.profile === 'school';
  const higher = inst.profile === 'college' || inst.profile === 'university';
  const { groups, group, section } = academicGroupsFor(inst, records);
  const assignedClass = school ? groups.find((item) => item.id === learner.classId) : undefined;
  const assignedSection = assignedClass?.sections.find((item) => item.id === learner.sectionId);
  const className = assignedClass?.name.toLowerCase() ?? '';
  const sectionName = assignedSection?.name.toLowerCase() ?? '';
  const groupName = sectionName.startsWith(className) ? sectionName : `${className}-${sectionName}`;
  const inGroup = (value: unknown) => Boolean(assignedClass && assignedSection && String(value).trim().toLowerCase() === groupName);
  const published = (key: string) => rows(key).filter((row) => row.status === 'published');

  const registrations = higher ? rows('higherregistrations').filter((row) => row.status === 'reviewed' && row.data.student === learner.id) : [];
  const enrolledIds = new Set(roster.filter((item) => item.code.toLowerCase() === learner.code.toLowerCase()
    && item.name.toLowerCase() === learner.name.toLowerCase()).map((item) => item.id));
  const enrolments = !school && !higher ? rows('coachingenrolments').filter((row) => enrolledIds.has(row.id)) : [];
  const attendance: Item[] = school
    ? (inst.id === DEFAULT_INSTITUTION_ID ? attendanceRecords : []).filter((row) => row.studentId === learner.id)
      .map((row) => ({ id: row.id, title: row.date, detail: row.status.replace(/_/g, ' ') }))
    : (higher ? rows('higherattendance').filter((row) => registrations.some((registered) => registered.id === row.data.registration))
      : rows('coachingattendance').filter((row) => enrolledIds.has(String(row.data.learner))))
      .map((row) => ({ id: row.id, title: String(row.data.date), detail: String(row.data.mark) }));
  const results: Item[] = school
    ? published('schoolreports').filter((row) => row.data.student === learner.id)
      .map((row) => ({ id: row.id, title: String(row.data.term), detail: `Grade ${row.data.overallGrade ?? row.data.grade} · ${row.data.earned} of ${row.data.maximum} marks` }))
    : higher
      ? published('highertranscripts').filter((row) => row.data.student === learner.id)
        .map((row) => ({ id: row.id, title: String(row.data.number), detail: `GPA ${row.data.gpa} / ${row.data.scale} · ${row.data.credits} credits` }))
      : published('coachingscores').filter((row) => enrolledIds.has(String(row.data.learner)))
        .map((row) => ({ id: row.id, title: String(rows('coachingtests').find((test) => test.id === row.data.test)?.data.name ?? 'Assessment'), detail: `Score ${row.data.score} · ${row.data.percent}%` }));
  const schedule: Item[] = school ? rows('classes').filter((row) => inGroup(row.data.group))
    .map((row) => ({ id: row.id, title: String(row.data.subject), detail: `${row.data.day} · Period ${row.data.period}${row.data.room ? ` · Room ${row.data.room}` : ''}` }))
    : higher ? rows('higherclasses').filter((row) => registrations.some((registered) => registered.data.semester === row.data.semester && registered.data.course === row.data.course))
      .map((row) => ({ id: row.id, title: String(row.data.course), detail: `${row.data.day} · ${row.data.start}–${row.data.end}${row.data.room ? ` · Room ${row.data.room}` : ''}` }))
      : rows('coachingbatches').filter((row) => row.status === 'active' && enrolments.some((enrolment) => enrolment.data.batch === row.id))
        .map((row) => ({ id: row.id, title: String(row.data.name), detail: String(row.data.schedule) }));
  const homework = rows('homework').filter((row) => inGroup(row.data.group))
    .map((row) => ({
      id: row.id, title: String(row.data.title),
      detail: `${row.data.subject} · Due ${row.data.due}${row.data.instructions ? `\n${row.data.instructions}` : ''}`,
    }));
  const feeSummary = school
    ? (inst.id === DEFAULT_INSTITUTION_ID ? fees : []).filter((row) => row.studentId === learner.id).map((row) => ({
      id: row.id, title: `Due ${row.dueDate}`, detail: `${formatMoney(row.paidAmount)} paid · ${formatMoney(row.pendingAmount)} outstanding`,
    }))
    : rows('coachinginstalments').filter((row) => enrolledIds.has(String(row.data.learner))).map((row) => ({
      id: row.id, title: String(row.data.code),
      detail: `${formatMoney(Number(row.data.amount))} · ${row.status}${row.data.receipt ? ` · Receipt ${row.data.receipt}` : ''}`,
    }));
  const notices = published('notices').filter((row) => ['students', 'everyone'].includes(String(row.data.audience).toLowerCase())
    && (!row.data.publishOn || String(row.data.publishOn) <= today) && (!row.data.expires || String(row.data.expires) >= today));

  return (
    <PageContainer>
      <PageHeader title="Student workspace" description={inst.name} actions={<Button onClick={leave}>Log out</Button>} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title={learner.name}>
          <DescriptionList items={[
            { label: 'Student ID', value: learner.code },
            ...(school ? [{ label: group, value: assignedClass?.name }, { label: section, value: assignedSection?.name }] : []),
          ]} />
        </Card>
        {visible.includes('schedule') &&
          <RecordList title="Schedule" items={schedule} empty="No scheduled classes or batches." />}
        {visible.includes('attendance') &&
          <RecordList title="Attendance" items={attendance.sort((a, b) => b.title.localeCompare(a.title))} empty="No attendance entries yet." />}
        {visible.includes('results') &&
          <RecordList title="Published results" items={results} empty="No published results yet." />}
        {visible.includes('homework') && <RecordList title="Homework" items={homework} empty="No homework assigned." />}
        {visible.includes('fees') && <RecordList title="Fee summary" items={feeSummary} empty="No fee entries yet." />}
        {visible.includes('notices') && <RecordList title="Notices" empty="No current notices." items={notices.map((row) => ({
          id: row.id, title: String(row.data.title), detail: String(row.data.body),
        }))} />}
      </div>
    </PageContainer>
  );
}
