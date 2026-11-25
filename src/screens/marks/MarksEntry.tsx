import React, { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Check, AlertCircle, Plus, Trash2 } from 'lucide-react';
import Button from '../../shared/ui/Button';
import { TextField } from '../../shared/ui/Field';
import { strings } from '../../strings/en';
import { cn } from '../../shared/ui/cn';

// Validation schema
const marksEntrySchema = z.object({
  studentId: z.string().min(1, strings.validation.required),
  subject: z.string().min(1, strings.validation.required),
  marks: z.coerce
    .number()
    .min(0, strings.validation.minValue(0))
    .max(100, strings.validation.maxValue(100)),
  remarks: z.string().optional(),
});

type MarksEntryFormData = z.infer<typeof marksEntrySchema>;

interface StudentOption {
  id: string;
  name: string;
  rollNumber: string;
}

interface SubjectOption {
  id: string;
  name: string;
}

interface EnteredMarks {
  id: string;
  studentName: string;
  subject: string;
  marks: number;
  remarks?: string;
}

// Toast component
interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

const ToastNotification: React.FC<Toast & { onClose: () => void }> = ({ id, message, type, onClose }) => {
  React.useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bgColor = {
    success: 'bg-success-50 border-success-200 text-success-800',
    error: 'bg-danger-50 border-danger-200 text-danger-800',
    info: 'bg-warning-50 border-warning-200 text-warning-800',
  }[type];

  const icon = type === 'success' ? <Check size={20} /> : <AlertCircle size={20} />;

  return (
    <div className={cn('flex items-center gap-3 p-4 rounded-lg border', bgColor)} role="alert">
      {icon}
      <span className="text-sm font-medium">{message}</span>
    </div>
  );
};

// Confirmation Modal
interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  isLoading = false,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full mx-4 p-6 animate-scale-in">
        <h2 className="text-xl font-bold text-dark mb-2">{title}</h2>
        <p className="text-charcoal-600 mb-6">{message}</p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={onCancel} disabled={isLoading}>
            {strings.common.cancel}
          </Button>
          <Button variant="primary" onClick={onConfirm} loading={isLoading}>
            {strings.common.confirm}
          </Button>
        </div>
      </div>
    </div>
  );
};

// Mock data
const mockStudents: StudentOption[] = [
  { id: '1', name: 'Arjun Kumar', rollNumber: '01' },
  { id: '2', name: 'Priya Singh', rollNumber: '02' },
  { id: '3', name: 'Raj Patel', rollNumber: '03' },
  { id: '4', name: 'Neha Sharma', rollNumber: '04' },
];

const mockSubjects: SubjectOption[] = [
  { id: '1', name: 'Mathematics' },
  { id: '2', name: 'Science' },
  { id: '3', name: 'English' },
  { id: '4', name: 'Social Studies' },
];

// Main Component
export const MarksEntry: React.FC = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
  } = useForm<MarksEntryFormData>({
    resolver: async (data) => {
      try {
        const validated = marksEntrySchema.parse(data);
        return { values: validated, errors: {} };
      } catch (error) {
        if (error instanceof z.ZodError) {
          const errorMap: Record<string, any> = {};
          (error as z.ZodError).issues.forEach((issue: any) => {
            const path = issue.path[0] as string;
            errorMap[path] = { message: issue.message };
          });
          return { values: {}, errors: errorMap };
        }
        return { values: {}, errors: {} };
      }
    },
  });

  const [enteredMarks, setEnteredMarks] = useState<EnteredMarks[]>([]);
  const [showConfirm, setShowConfirm] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const marks = watch('marks');
  const studentId = watch('studentId');
  const subject = watch('subject');

  const selectedStudent = useMemo(
    () => mockStudents.find((s) => s.id === studentId),
    [studentId]
  );

  const selectedSubject = useMemo(
    () => mockSubjects.find((s) => s.id === subject),
    [subject]
  );

  const addToast = (message: string, type: 'success' | 'error' | 'info') => {
    const id = `${Date.now()}_${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const onSubmit = (data: MarksEntryFormData) => {
    if (!selectedStudent || !selectedSubject) {
      addToast(strings.validation.required, 'error');
      return;
    }

    // Check for duplicate entry
    const isDuplicate = enteredMarks.some(
      (m) => m.studentName === selectedStudent.name && m.subject === selectedSubject.name
    );

    if (isDuplicate) {
      addToast('This student-subject combination already exists', 'error');
      return;
    }

    // Add to list
    const newEntry: EnteredMarks = {
      id: `${Date.now()}_${Math.random()}`,
      studentName: selectedStudent.name,
      subject: selectedSubject.name,
      marks: data.marks,
      remarks: data.remarks,
    };

    setEnteredMarks((prev) => [...prev, newEntry]);
    addToast(`Marks added for ${selectedStudent.name}`, 'success');
    reset();
  };

  const handleRemoveEntry = (id: string) => {
    setEnteredMarks((prev) => prev.filter((m) => m.id !== id));
    addToast(strings.messages.deletedSuccessfully, 'success');
  };

  const handleSaveAll = async () => {
    if (enteredMarks.length === 0) {
      addToast('Please add at least one mark entry', 'error');
      return;
    }
    setShowConfirm(true);
  };

  const handleConfirmSave = async () => {
    setIsSaving(true);
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));
      addToast(strings.messages.savedSuccessfully, 'success');
      setEnteredMarks([]);
      setShowConfirm(false);
    } catch (error) {
      addToast(strings.messages.errorSavingData, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const isFormValid = !!(studentId && subject && marks !== undefined && marks !== null && Number(marks) > -1);

  return (
    <main className="min-h-screen bg-app">
      {/* Header */}
      <div className="bg-white border-b border-warm-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-3xl font-bold text-dark">{strings.panel.recordStudentMarks}</h1>
          <p className="text-sm text-charcoal-600 mt-1">{strings.navigation.recordMarksDescription}</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Toast Container */}
        <div className="fixed top-4 right-4 space-y-2 z-40 max-w-md">
          {toasts.map((toast) => (
            <ToastNotification
              key={toast.id}
              {...toast}
              onClose={() => removeToast(toast.id)}
            />
          ))}
        </div>

        {/* Form Section */}
        <section className="bg-white rounded-lg shadow-card p-8 mb-8 animate-fade-in">
          <h2 className="text-2xl font-bold text-dark mb-6">{strings.panel.addMarksEntry}</h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Student Select */}
              <div>
                <label htmlFor="studentId" className="block text-sm font-medium text-charcoal-700 mb-2">
                  {strings.forms.personalInformation}
                  <span className="text-danger-700">*</span>
                </label>
                <select
                  id="studentId"
                  {...register('studentId')}
                  className={cn(
                    'w-full px-4 py-2 rounded-lg border transition-colors',
                    'focus:outline-none focus:ring-2 focus:ring-copper focus:ring-offset-2',
                    errors.studentId
                      ? 'border-danger-300 bg-danger-50'
                      : 'border-warm-200 bg-white hover:border-warm-300'
                  )}
                  aria-describedby={errors.studentId ? 'studentId-error' : undefined}
                  disabled={false}
                  aria-label="Select student"
                >
                  <option value="">{strings.common.pleaseSelect}</option>
                  {mockStudents.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name} ({student.rollNumber})
                    </option>
                  ))}
                </select>
                {errors.studentId && (
                  <p id="studentId-error" className="mt-1 text-xs text-danger-700">
                    {errors.studentId.message}
                  </p>
                )}
              </div>

              {/* Subject Select */}
              <div>
                <label htmlFor="subject" className="block text-sm font-medium text-charcoal-700 mb-2">
                  {strings.common.category}
                  <span className="text-danger-700">*</span>
                </label>
                <select
                  id="subject"
                  {...register('subject')}
                  className={cn(
                    'w-full px-4 py-2 rounded-lg border transition-colors',
                    'focus:outline-none focus:ring-2 focus:ring-copper focus:ring-offset-2',
                    errors.subject
                      ? 'border-danger-300 bg-danger-50'
                      : 'border-warm-200 bg-white hover:border-warm-300'
                  )}
                  aria-describedby={errors.subject ? 'subject-error' : undefined}
                  aria-label="Select subject"
                >
                  <option value="">{strings.common.pleaseSelect}</option>
                  {mockSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                {errors.subject && (
                  <p id="subject-error" className="mt-1 text-xs text-danger-700">
                    {errors.subject.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Marks Input */}
              <div>
                <label htmlFor="marks" className="block text-sm font-medium text-charcoal-700 mb-2">
                  Marks (Out of 100)
                  <span className="text-danger-700">*</span>
                </label>
                <input
                  id="marks"
                  type="number"
                  min="0"
                  max="100"
                  {...register('marks', { required: true })}
                  className={cn(
                    'w-full px-4 py-2 rounded-lg border transition-colors',
                    'focus:outline-none focus:ring-2 focus:ring-copper focus:ring-offset-2',
                    errors.marks
                      ? 'border-danger-300 bg-danger-50'
                      : 'border-warm-200 bg-white hover:border-warm-300'
                  )}
                  aria-describedby={errors.marks ? 'marks-error' : undefined}
                  aria-label="Enter marks"
                  placeholder="0-100"
                />
                {errors.marks && (
                  <p id="marks-error" className="mt-1 text-xs text-danger-700">
                    {errors.marks.message || strings.validation.required}
                  </p>
                )}
              </div>

              {/* Remarks Input */}
              <div>
                <label htmlFor="remarks" className="block text-sm font-medium text-charcoal-700 mb-2">
                  Remarks (Optional)
                </label>
                <input
                  id="remarks"
                  type="text"
                  {...register('remarks')}
                  className={cn(
                    'w-full px-4 py-2 rounded-lg border transition-colors',
                    'focus:outline-none focus:ring-2 focus:ring-copper focus:ring-offset-2',
                    'border-warm-200 bg-white hover:border-warm-300'
                  )}
                  aria-label="Enter remarks"
                  placeholder="Optional remarks..."
                />
              </div>
            </div>

            <div className="flex gap-4 pt-4">
              <Button
                type="submit"
                variant="primary"
                disabled={!isFormValid}
                icon={<Plus size={20} />}
              >
                Add Another Entry
              </Button>
              <Button type="button" variant="secondary" onClick={() => reset()}>
                {strings.common.clear}
              </Button>
            </div>
          </form>
        </section>

        {/* Entered Marks List */}
        {enteredMarks.length > 0 && (
          <section className="bg-white rounded-lg shadow-card mb-8 overflow-hidden animate-slide-up">
            <div className="p-6 border-b border-warm-200">
              <h2 className="text-2xl font-bold text-dark">Entered Marks ({enteredMarks.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-app border-b border-warm-200">
                    <th className="px-6 py-3 text-left text-sm font-semibold text-charcoal-700">Student</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-charcoal-700">Subject</th>
                    <th className="px-6 py-3 text-center text-sm font-semibold text-charcoal-700">Marks</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-charcoal-700">Remarks</th>
                    <th className="px-6 py-3 text-center text-sm font-semibold text-charcoal-700">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {enteredMarks.map((entry) => (
                    <tr key={entry.id} className="border-b border-warm-100 hover:bg-app transition-colors">
                      <td className="px-6 py-4 text-sm font-medium text-dark">{entry.studentName}</td>
                      <td className="px-6 py-4 text-sm text-charcoal-700">{entry.subject}</td>
                      <td className="px-6 py-4 text-center text-sm font-semibold text-dark">{entry.marks}</td>
                      <td className="px-6 py-4 text-sm text-charcoal-600">{entry.remarks || '-'}</td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleRemoveEntry(entry.id)}
                          className="p-2 hover:bg-danger-50 rounded-lg transition-colors inline-flex items-center justify-center"
                          aria-label="Delete entry"
                          title="Delete this entry"
                        >
                          <Trash2 size={18} className="text-danger-600" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Save All Button */}
        {enteredMarks.length > 0 && (
          <section className="flex gap-4 justify-end">
            <Button variant="secondary" onClick={() => setEnteredMarks([])}>
              {strings.common.cancel}
            </Button>
            <Button variant="primary" onClick={handleSaveAll} loading={isSaving}>
              {strings.common.save} All ({enteredMarks.length})
            </Button>
          </section>
        )}
      </div>

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={showConfirm}
        title="Confirm Save"
        message={`Are you sure you want to save ${enteredMarks.length} mark entries?`}
        onConfirm={handleConfirmSave}
        onCancel={() => setShowConfirm(false)}
        isLoading={isSaving}
      />
    </main>
  );
};

export default MarksEntry;
