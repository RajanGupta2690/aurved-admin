import { Link, useParams } from 'react-router-dom';
import { useFamily } from '../../../../core/api/familyStore';
import { parentFullLabel } from '../../../../core/api/familyLogic';
import { useStore } from '../../../../core/api/persistedStore';
import { recordsStore } from '../../../../core/api/stores';
import { useStudents } from '../../../../core/api/studentQueries';
import { useInstitution, usePortal } from '../../../../core/context/portalContext';
import { academicGroupsFor } from '../../../../core/education/academicGroups';
import type { Student } from '../../../../types';
import PageContainer from '../../../../shared/layout/PageContainer';
import { Alert, EmptyState } from '../../../../shared/ui/Feedback';
import { Card, DescriptionList, PageHeader } from '../../../../shared/ui/Layout';

export default function LearnerPortalPreview({ audience }: { audience: 'student' | 'family' }) {
  const { id } = useParams();
  const { can, path } = usePortal();
  const inst = useInstitution();
  const records = useStore(recordsStore);
  const students = useStudents();
  const { family } = useFamily();
  const parent = audience === 'family' ? family.parents.find((item) => item.id === id) : undefined;
  const visible = audience === 'student'
    ? students.filter((item) => item.id === id)
    : students.filter((item) => parent?.studentIds.includes(item.id));
  const home = audience === 'student' ? path(id ? `students/${id}` : 'students') : path('parents');
  const title = audience === 'student' ? 'Student portal preview' : 'Parent portal preview';
  const { groups, group, section } = academicGroupsFor(inst, records);
  const canSeeReports = can('schoolresults.schoolreports.view').allowed;
  const reports = canSeeReports ? (records.schoolreports ?? []).filter((row) => row.scopeId === inst.id && row.status === 'published' && !row.archived) : [];

  const details = (student: Student) => {
    const assigned = groups.find((item) => item.id === student.classId);
    return [
      { label: 'Student ID', value: student.admissionNumber },
      { label: group, value: assigned?.name },
      { label: section, value: assigned?.sections.find((item) => item.id === student.sectionId)?.name },
      { label: 'Enrolment status', value: student.status.charAt(0).toUpperCase() + student.status.slice(1) },
    ];
  };

  if ((audience === 'family' && !parent) || (audience === 'student' && !visible.length)) {
    return <PageContainer><EmptyState asPageTitle title="Record unavailable" description="This record is unavailable at the current institution."
      action={<Link to={audience === 'student' ? path('students') : home} className="btn-secondary">Back to directory</Link>} /></PageContainer>;
  }

  return (
    <PageContainer>
      <PageHeader title={title} description={inst.name} breadcrumbs={[{ label: audience === 'student' ? 'Student record' : 'Parents and guardians', to: home }, { label: title }]} />
      <Alert tone="info" className="mb-5">Staff preview. Student and guardian sign-in requires an identity service.</Alert>
      {parent && <h2 className="mb-4 text-lg font-semibold">{parentFullLabel(parent)}</h2>}
      {visible.length === 0 && <EmptyState title="No accessible student records" description="Student details appear here when a record is linked to this family." />}
      <div className="grid gap-5 lg:grid-cols-2">
        {visible.map((item) => {
          const published = reports.filter((row) => row.data.student === item.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          return (
            <Card key={item.id} title={item.fullName} className="space-y-5">
              <DescriptionList items={details(item)} />
              {canSeeReports && (
                <section aria-label={`Published term reports for ${item.fullName}`}>
                  <h3 className="mb-2 font-semibold">Published term reports</h3>
                  {published.length === 0 ? <p className="text-sm text-charcoal-600">No published term reports yet.</p> : (
                    <ul className="divide-y divide-warm-200 rounded-lg border border-warm-200">
                      {published.map((row) => (
                        <li key={row.id} className="px-4 py-3">
                          <div className="flex flex-wrap justify-between gap-2 font-medium">
                            <span>{String(row.data.term)}</span><span>Grade {String(row.data.overallGrade ?? row.data.grade)}</span>
                          </div>
                          <p className="mt-1 text-sm">{String(row.data.earned)} of {String(row.data.maximum)} marks</p>
                          {typeof row.data.remarks === 'string' && <p className="mt-1 whitespace-pre-wrap text-sm text-charcoal-700">{row.data.remarks}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}
            </Card>
          );
        })}
      </div>
    </PageContainer>
  );
}
