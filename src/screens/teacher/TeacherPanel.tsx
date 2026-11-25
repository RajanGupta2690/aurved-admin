import React, { useState, useEffect, useMemo } from 'react';
import { CheckCircle2, XCircle, Clock, Users, BookOpen, Calendar } from 'lucide-react';
import Button from '../../shared/ui/Button';
import { strings } from '../../strings/en';
import { cn } from '../../shared/ui/cn';

interface Class {
  id: string;
  name: string;
  section: string;
  studentCount: number;
}

interface Student {
  id: string;
  name: string;
  rollNumber: string;
  attendance: 'present' | 'absent' | 'leave';
}

export const TeacherPanel: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState<string>('1');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const classes: Class[] = [
    { id: '1', name: 'Class 10', section: 'A', studentCount: 45 },
    { id: '2', name: 'Class 10', section: 'B', studentCount: 42 },
  ];

  const students: Record<string, Student[]> = {
    '1': [
      { id: '1', name: 'Arjun Kumar', rollNumber: '01', attendance: 'present' },
      { id: '2', name: 'Priya Singh', rollNumber: '02', attendance: 'present' },
      { id: '3', name: 'Raj Patel', rollNumber: '03', attendance: 'absent' },
    ],
    '2': [
      { id: '4', name: 'Vikram Kumar', rollNumber: '01', attendance: 'present' },
      { id: '5', name: 'Anjali Roy', rollNumber: '02', attendance: 'present' },
    ],
  };

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  const classStudents = useMemo(() => students[selectedClass] || [], [selectedClass]);
  const selectedClassData = classes.find((c) => c.id === selectedClass);

  if (loading) {
    return (
      <div className="min-h-screen bg-app flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-copper mx-auto mb-4"></div>
          <p className="text-dark text-lg">{strings.common.loading}</p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-app">
      <div className="bg-white border-b border-warm-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-3xl font-bold text-dark">Mrs. Verma</h1>
          <p className="text-sm text-charcoal-600">Teacher Panel</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-card border-l-4 border-copper">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-charcoal-600">Classes Today</span>
              <BookOpen size={20} className="text-copper" />
            </div>
            <p className="text-3xl font-bold text-dark">2</p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-card border-l-4 border-copper">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-charcoal-600">Students Marked</span>
              <Users size={20} className="text-copper" />
            </div>
            <p className="text-3xl font-bold text-dark">7</p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-card border-l-4 border-copper">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-charcoal-600">Marks Entered</span>
              <Calendar size={20} className="text-copper" />
            </div>
            <p className="text-3xl font-bold text-dark">15</p>
          </div>
        </section>

        <section className="bg-white rounded-lg shadow-card p-6 mb-8">
          <h2 className="text-xl font-bold text-dark mb-4">Assigned Classes</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {classes.map((cls) => (
              <button
                key={cls.id}
                onClick={() => setSelectedClass(cls.id)}
                className={cn(
                  'p-4 rounded-lg border-2 transition-all duration-300 text-left',
                  selectedClass === cls.id ? 'border-copper bg-app' : 'border-warm-200 bg-white'
                )}
              >
                <p className="font-semibold text-dark">
                  {cls.name} - {cls.section}
                </p>
                <p className="text-sm text-charcoal-600">{cls.studentCount} students</p>
              </button>
            ))}
          </div>
        </section>

        {selectedClassData && (
          <section className="bg-white rounded-lg shadow-card p-6 mb-8">
            <h2 className="text-xl font-bold text-dark mb-4">
              Attendance - {selectedClassData.name} {selectedClassData.section}
            </h2>

            <div className="mb-6">
              <label htmlFor="date" className="block text-sm font-medium text-charcoal-700 mb-2">
                {strings.common.date}
              </label>
              <input
                id="date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-4 py-2 rounded-lg border border-warm-200 focus:outline-none focus:ring-2 focus:ring-copper"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-app border-b border-warm-200">
                    <th className="px-6 py-3 text-left text-sm font-semibold text-charcoal-700">Roll No.</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-charcoal-700">Student Name</th>
                    <th className="px-6 py-3 text-center text-sm font-semibold text-charcoal-700">Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {classStudents.map((student) => (
                    <tr key={student.id} className="border-b border-warm-100 hover:bg-app">
                      <td className="px-6 py-4 text-sm font-medium text-dark">{student.rollNumber}</td>
                      <td className="px-6 py-4 text-sm text-charcoal-700">{student.name}</td>
                      <td className="px-6 py-4 text-center">
                        <select className="px-3 py-2 rounded-lg border border-warm-200 text-sm">
                          <option>Present</option>
                          <option>Absent</option>
                          <option>Leave</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex gap-4">
              <Button variant="primary">{strings.common.save} Attendance</Button>
              <Button variant="secondary">{strings.common.reset}</Button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
};

export default TeacherPanel;
