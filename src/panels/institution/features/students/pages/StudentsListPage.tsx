import { csvCell } from '../../../../../shared/ui/csvCell';
import { randomRecordId } from '../../../../../core/api/recordId';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, ArchiveRestore, Plus, Search, Download, Eye } from 'lucide-react';
import { useInstitution, usePortal } from '../../../../../core/context/portalContext';
import { useCurrentSessionId } from '../../staff/hooks';
import { useAcademicGroups } from '../academicGroups';
import { studentActions, useArchivedStudents, useStudents } from '../../../../../core/api/studentQueries';
import { useFamily } from '../../../../../core/api/familyStore';
import { formToParentFields } from '../../../../../core/api/familyLogic';
import StudentForm from '../components/StudentForm';
import type { ParentChoice, StudentFormValues } from '../components/StudentForm';
import type { Student } from '../../../../../types';
import Modal from '../../../../../shared/components/Modal';
import DeleteConfirmation from '../../../../../shared/components/DeleteConfirmation';
import Toast from '../../../../../shared/components/Toast';

export default function StudentsListPage() {
  const inst = useInstitution();
  const { can, path } = usePortal();
  const { actions: familyActions } = useFamily();
  const { groups: classes, group, section } = useAcademicGroups();
  const yearId = useCurrentSessionId();
  const students = useStudents();
  const archivedStudents = useArchivedStudents();
  const studentIdLabel = inst.profile === 'school' ? 'School student ID' : 'Student ID';
  const canCreate = can('students.directory.create').allowed;
  const canArchive = can('students.directory.archive').allowed;
  const canExport = can('students.directory.export').allowed;
  const canView = can('students.profile.view').allowed;
  const [year] = useState(() => new Date().getFullYear());
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('all');
  const [showArchived, setShowArchived] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [toast, setToast] = useState({ show: false, type: 'success' as 'success' | 'error', message: '' });

  const viewingArchive = canArchive && showArchived;
  const visibleStudents = viewingArchive ? archivedStudents : students;
  const filteredStudents = visibleStudents.filter(student => {
    const matchesSearch =
      student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.admissionNumber.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesClass = selectedClass === 'all' || student.classId === selectedClass;
    return matchesSearch && matchesClass;
  });

  const getClassName = (classId: string) => {
    return classes.find(c => c.id === classId)?.name || 'Unknown';
  };

  const getSectionName = (classId: string, sectionId: string) => {
    const cls = classes.find(c => c.id === classId);
    return cls?.sections.find(s => s.id === sectionId)?.name || '';
  };

  const handleAddStudent = (form: StudentFormValues, parent: ParentChoice) => {
    if (!canCreate) return;
    const fullName = `${form.firstName} ${form.lastName}`.trim();
    const id = `student-${randomRecordId()}`;
    const today = new Date().toISOString().slice(0, 10);
    const added = studentActions.addMany(inst.id, [{
      id,
      admissionNumber: form.admissionNumber,
      firstName: form.firstName,
      lastName: form.lastName,
      fullName,
      dateOfBirth: form.dateOfBirth,
      gender: form.gender as Student['gender'],
      bloodGroup: form.bloodGroup || undefined,
      address: form.address,
      city: '',
      state: '',
      pincode: '',
      email: form.email.trim() || undefined,
      phone: form.phone.trim() || undefined,
      admissionDate: today,
      academicSessionId: yearId,
      classId: form.classId,
      sectionId: form.sectionId,
      rollNumber: form.rollNumber,
      status: 'active',
      parentId: '',
    }]);
    if (!added) {
      setToast({ show: true, type: 'error', message: 'This student ID is already in use.' });
      return;
    }
    let note = '';
    if (parent.kind === 'new') {
      familyActions.createAndLink(id, formToParentFields(parent.values));
      note = ' Parents were added and linked.';
    } else if (parent.kind === 'existing') {
      familyActions.link(id, parent.parentId);
      note = ' Linked to the chosen family.';
    }
    setShowAddModal(false);
    setToast({ show: true, type: 'success', message: `${fullName} was added with student ID ${form.admissionNumber}.${note}` });
  };
  const handleDeleteStudent = () => {
    if (!selectedStudent || !canArchive) return;
    studentActions.remove(inst.id, selectedStudent.id);
    setToast({ show: true, type: 'success', message: `${selectedStudent.fullName} was archived.` });
    setSelectedStudent(null);
  };
  const handleExport = () => {
    if (!canExport) return;
    const header = [studentIdLabel, 'Name', group, section, 'Roll number', 'Gender', 'Status'];
    const rows = filteredStudents.map((student) => [student.admissionNumber, student.fullName, getClassName(student.classId), getSectionName(student.classId, student.sectionId), student.rollNumber, student.gender, student.status]);
    const text = [header, ...rows].map((row) => row.map((cell) => csvCell(String(cell ?? ''))).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'students.csv';
    link.click();
    URL.revokeObjectURL(url);
    setToast({ show: true, type: 'success', message: `Exported ${filteredStudents.length} students.` });
  };
  return (
    <div className="p-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-charcoal-950">Students</h1>
          <p className="text-sm text-charcoal-600 mt-1">{inst.name}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {can('students.directory.import').allowed && <Link to={path('students/import')} className="btn-secondary">Import students</Link>}
          {canCreate && <button type="button" className="btn-primary flex items-center gap-2" onClick={() => setShowAddModal(true)}>
            <Plus size={20} aria-hidden="true" />
            Add Student
          </button>}
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="md:col-span-2 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal-400" size={20} />
            <input
              type="text"
              aria-label="Search students"
              placeholder="Search by name or student ID…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>

          {/* Class Filter */}
          <select
            aria-label={`Filter by ${group.toLowerCase()}`}
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="input"
          >
            <option value="all">All groups</option>
            {classes.map(cls => (
              <option key={cls.id} value={cls.id}>
                {cls.name}
              </option>
            ))}
          </select>

          {/* Export Button */}
          <button type="button" disabled={!canExport} onClick={handleExport} className="btn-secondary flex items-center justify-center gap-2">
            <Download size={20} />
            Export
          </button>
        </div>
        {canArchive && <label className="mt-4 inline-flex items-center gap-2 text-sm text-charcoal-700">
          <input type="checkbox" checked={viewingArchive} onChange={(event) => setShowArchived(event.target.checked)} />
          Show archived students
        </label>}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card">
          <p className="text-sm text-charcoal-600 mb-1">Total Students</p>
          <p className="text-2xl font-bold text-charcoal-950">{students.length}</p>
        </div>
        <div className="card">
          <p className="text-sm text-charcoal-600 mb-1">Active Students</p>
          <p className="text-2xl font-bold text-emerald-600">
            {students.filter(s => s.status === 'active').length}
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-charcoal-600 mb-1">Boys</p>
          <p className="text-2xl font-bold text-blue-600">
            {students.filter(s => s.gender === 'male').length}
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-charcoal-600 mb-1">Girls</p>
          <p className="text-2xl font-bold text-pink-600">
            {students.filter(s => s.gender === 'female').length}
          </p>
        </div>
      </div>

      {/* Students Table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <caption className="sr-only">Students</caption>
            <thead className="bg-warm-50 border-b border-warm-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-charcoal-700 uppercase tracking-wider">
                  {studentIdLabel}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-charcoal-700 uppercase tracking-wider">
                  Student Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-charcoal-700 uppercase tracking-wider">
                  {group}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-charcoal-700 uppercase tracking-wider">
                  Roll No.
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-charcoal-700 uppercase tracking-wider">
                  Gender
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-charcoal-700 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-charcoal-700 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-warm-200">
              {filteredStudents.map(student => (
                <tr key={student.id} className="hover:bg-warm-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-charcoal-900">
                    {student.admissionNumber}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center text-primary-600 font-semibold">
                        {student.firstName[0]}{student.lastName[0]}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-charcoal-900">{student.fullName}</p>
                        <p className="text-xs text-charcoal-500">{student.email || student.phone}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-charcoal-900">
                    {getClassName(student.classId)} - {getSectionName(student.classId, student.sectionId)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-charcoal-900">
                    {student.rollNumber}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-charcoal-900 capitalize">
                    {student.gender}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`badge ${student.status === 'active' ? 'badge-success' : 'badge-warning'}`}>
                      {student.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex items-center gap-2">
                      {canView && !viewingArchive && <Link
                        to={path(`students/${student.id}`)}
                        className="p-2 hover:bg-warm-100 rounded-lg transition-colors"
                        title="View"
                        aria-label={`View ${student.fullName}`}
                      >
                        <Eye size={16} className="text-charcoal-600" />
                      </Link>}
                      {canArchive && !viewingArchive && <button
                        onClick={() => {
                          setSelectedStudent(student);
                          setShowDeleteConfirm(true);
                        }}
                        className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                        title="Archive"
                        aria-label={`Archive ${student.fullName}`}
                      >
                        <Archive size={16} className="text-red-600" aria-hidden="true" />
                      </button>}
                      {viewingArchive && <button type="button" className="btn-secondary" aria-label={`Restore ${student.fullName}`} onClick={() => {
                        studentActions.restore(inst.id, student.id);
                        setToast({ show: true, type: 'success', message: `${student.fullName} was restored.` });
                      }}><ArchiveRestore size={16} aria-hidden="true" /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-4 border-t border-warm-200 flex items-center justify-between">
          <p className="text-sm text-charcoal-600">
            Showing {filteredStudents.length} of {visibleStudents.length} {viewingArchive ? 'archived ' : ''}students
          </p>
        </div>
      </div>

      {/* Add Student Modal */}
      <Modal
        isOpen={canCreate && showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Student"
        size="lg"
      >
        <StudentForm mode="add" students={students} nextCode={studentActions.nextCode(inst.id, year)} onSubmit={handleAddStudent} onCancel={() => setShowAddModal(false)} />
      </Modal>

      {/* Delete Confirmation */}
      <DeleteConfirmation
        isOpen={canArchive && showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteStudent}
        title="Archive student"
        message="The student will move out of the active directory. You can restore this record later."
        confirmLabel="Archive"
        warning=""
        itemName={selectedStudent?.fullName}
      />

      {/* Toast Notification */}
      <Toast
        show={toast.show}
        onClose={() => setToast({ ...toast, show: false })}
        type={toast.type}
        message={toast.message}
      />
    </div>
  );
}
