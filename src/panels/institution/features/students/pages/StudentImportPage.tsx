import { randomRecordId } from '../../../../../core/api/recordId';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { isValidPhone } from '../../../../../core/api/familyLogic';
import { studentActions, useArchivedStudents, useStudents } from '../../../../../core/api/studentQueries';
import { usePortal, useInstitution } from '../../../../../core/context/portalContext';
import { parseCsv } from '../../../../../core/staff/csv';
import type { Student } from '../../../../../types';
import PageContainer from '../../../../../shared/layout/PageContainer';
import Button from '../../../../../shared/ui/Button';
import { TextareaField } from '../../../../../shared/ui/Field';
import { Alert } from '../../../../../shared/ui/Feedback';
import { Card, PageHeader } from '../../../../../shared/ui/Layout';
import { useCurrentSessionId } from '../../staff/hooks';
import { useAcademicGroups } from '../academicGroups';

const requiredColumns = ['student_id', 'first_name', 'last_name', 'date_of_birth', 'gender', 'group', 'section'];
const columns = [...requiredColumns, 'roll_number', 'email', 'phone', 'address'];

export default function StudentImportPage() {
  const inst = useInstitution();
  const { can, path } = usePortal();
  const { groups, group, section, setupPath } = useAcademicGroups();
  const students = useStudents();
  const archivedStudents = useArchivedStudents();
  const sessionId = useCurrentSessionId();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<{ students: Student[]; issues: string[] } | null>(null);
  const [summary, setSummary] = useState('');
  const canImport = can('students.directory.import').allowed;
  const updateText = (value: string) => { setText(value); setPreview(null); setError(''); setSummary(''); };

  const check = () => {
    setError('');
    setSummary('');
    const csv = parseCsv(text);
    const missing = requiredColumns.filter((column) => !csv.header.includes(column));
    if (csv.error || missing.length || !csv.rows.length || csv.rows.length > 500 || new Set(csv.header).size !== csv.header.length) {
      setPreview(null);
      setError(csv.error ?? (missing.length ? `Missing columns: ${missing.join(', ')}.` : 'Provide 1 to 500 rows with unique column names.'));
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const codes = new Set([...students, ...archivedStudents].map((student) => student.admissionNumber.trim().toLowerCase()));
    const valid: Student[] = [];
    const issues: string[] = [];
    for (const [index, row] of csv.rows.entries()) {
      const matchedGroup = groups.find((item) => item.name.toLowerCase() === row.group.toLowerCase());
      const placement = matchedGroup?.sections.find((item) => item.name.toLowerCase() === row.section.toLowerCase());
      const date = new Date(row.date_of_birth);
      const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(row.date_of_birth) && Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === row.date_of_birth && row.date_of_birth <= today;
      const gender = row.gender.toLowerCase();
      const problem = !row.student_id || !row.first_name || !row.last_name ? 'Enter the student ID, first name and last name.'
        : codes.has(row.student_id.toLowerCase()) ? 'This student ID is already in the institution or import.'
          : !dateValid ? 'Enter a valid date of birth using YYYY-MM-DD.'
            : !['male', 'female', 'other'].includes(gender) ? 'Enter male, female or other in the gender column.'
              : !matchedGroup || !placement ? `Choose a ${group.toLowerCase()} and ${section.toLowerCase()} that exist here.`
                : row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email) ? 'Enter a valid email address.'
                  : row.phone && !isValidPhone(row.phone) ? 'Enter a valid phone number.'
                    : '';
      if (problem || !matchedGroup || !placement) {
        issues.push(`Record ${index + 1}: ${problem}`);
        continue;
      }
      const roll = row.roll_number ?? '';
      if (roll && [...students, ...valid].some((student) => student.sectionId === placement.id && student.rollNumber === roll && student.status === 'active')) {
        issues.push(`Record ${index + 1}: This roll number is already in use in the selected group.`);
        continue;
      }
      codes.add(row.student_id.toLowerCase());
      valid.push({
        id: `student-${randomRecordId()}`, admissionNumber: row.student_id, firstName: row.first_name, lastName: row.last_name,
        fullName: `${row.first_name} ${row.last_name}`, gender: gender as Student['gender'], dateOfBirth: row.date_of_birth, address: row.address ?? '',
        city: '', state: '', pincode: '', email: row.email || undefined, phone: row.phone || undefined, rollNumber: roll,
        classId: matchedGroup.id, sectionId: placement.id, status: 'active', academicSessionId: sessionId, admissionDate: today, parentId: '',
      });
    }
    setPreview({ students: valid, issues });
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([`${columns.join(',')}\n`], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'student-import-template.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PageContainer>
      <PageHeader title="Import students" description={inst.name} breadcrumbs={[{ label: 'Students', to: path('students') }, { label: 'Import' }]} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Student CSV" className="space-y-4 lg:col-span-2">
          <label className="block text-sm font-medium">Choose a CSV file
            <input type="file" accept=".csv,text/csv" disabled={!canImport} className="mt-2 block w-full text-sm" onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              if (file.size > 1024 * 1024) { updateText(''); setError('Choose a CSV smaller than 1 MB.'); return; }
              try { updateText(await file.text()); } catch { updateText(''); setError('This file could not be read.'); }
            }} />
          </label>
          <TextareaField label="Or paste CSV" rows={9} value={text} onChange={updateText} disabled={!canImport} />
          {error && <Alert tone="danger">{error}</Alert>}
          {summary && <Alert tone="success">{summary}</Alert>}
          {preview && (
            <Alert tone={preview.issues.length ? 'warning' : 'success'} title={`${preview.students.length} ready to import · ${preview.issues.length} need changes`}>
              {preview.issues.length > 0 && <ul className="mt-2 max-h-60 list-disc overflow-auto pl-5">{preview.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>}
            </Alert>
          )}
          <div className="flex flex-wrap gap-2">
            <Button disabled={!canImport || !text.trim()} onClick={check}>Check rows</Button>
            <Button variant="primary" disabled={!canImport || !preview?.students.length} onClick={() => {
              if (!preview) return;
              const count = studentActions.addMany(inst.id, preview.students);
              const skipped = preview.students.length - count;
              const imported = `Imported ${count} ${count === 1 ? 'student' : 'students'}.`;
              setSummary(skipped ? `${imported} Skipped ${skipped} IDs that are already in use.` : imported);
              setPreview({ ...preview, students: [] });
            }}>Import valid rows</Button>
          </div>
        </Card>
        <Card title="CSV format" className="space-y-3">
          <p className="text-sm">Use the exact {group.toLowerCase()} and {section.toLowerCase()} names configured for this institution. Enter dates as YYYY-MM-DD.</p>
          <p className="break-words rounded-lg bg-warm-50 p-3 font-mono text-xs">{columns.join(', ')}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={download}>Download template</Button>
            <Link to={setupPath} className="btn-secondary">Academic setup</Link>
          </div>
        </Card>
      </div>
    </PageContainer>
  );
}
