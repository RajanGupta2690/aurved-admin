import React, { useState, useEffect } from 'react';
import { Printer, Download } from 'lucide-react';
import Button from '../../shared/ui/Button';
import { strings } from '../../strings/en';

interface ReportCardData {
  schoolName: string;
  studentName: string;
  class: string;
  section: string;
  rollNumber: string;
  academicSession: string;
  marks: Array<{
    subject: string;
    marks: number;
    grade: string;
  }>;
  attendance: {
    daysPresent: number;
    totalDays: number;
    percentage: number;
  };
  overallGrade: string;
  position: number;
  totalStudents: number;
  classTeacherName: string;
  principalName: string;
}

const gradeColors: Record<string, string> = {
  'A+': '#16a34a',
  'A': '#86efac',
  'B': '#fbbf24',
  'C': '#fb923c',
  'D': '#dc2626',
};

export const ReportCard: React.FC<{ studentId?: string }> = ({ studentId = '1' }) => {
  const [data, setData] = useState<ReportCardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setData({
        schoolName: 'Aurved Academy',
        studentName: 'Arjun Kumar',
        class: 'Class 10',
        section: 'A',
        rollNumber: '01',
        academicSession: '2024-2025',
        marks: [
          { subject: 'Mathematics', marks: 92, grade: 'A+' },
          { subject: 'Science', marks: 85, grade: 'A' },
          { subject: 'English', marks: 78, grade: 'B' },
          { subject: 'Social Studies', marks: 88, grade: 'A' },
          { subject: 'Hindi', marks: 82, grade: 'A' },
        ],
        attendance: {
          daysPresent: 182,
          totalDays: 190,
          percentage: 95.8,
        },
        overallGrade: 'A',
        position: 3,
        totalStudents: 45,
        classTeacherName: 'Mrs. Verma',
        principalName: 'Dr. Sharma',
      });
      setLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [studentId]);

  const handlePrint = () => {
    window.print();
  };

  if (loading || !data) {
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
      <div className="print:hidden bg-white border-b border-warm-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex gap-4">
          <Button variant="primary" onClick={handlePrint} icon={<Printer size={20} />}>
            Print
          </Button>
          <Button variant="secondary" icon={<Download size={20} />}>
            Download PDF
          </Button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-8 print:p-0">
        <div className="bg-white p-8 print:p-0">
          <div className="text-center border-b-2 border-copper pb-6 mb-6">
            <h1 className="text-3xl font-bold text-dark">{data.schoolName}</h1>
            <p className="text-lg font-semibold text-copper mt-2">STUDENT REPORT CARD</p>
            <p className="text-sm text-charcoal-600 mt-1">Academic Session: {data.academicSession}</p>
          </div>

          <div className="grid grid-cols-2 gap-6 mb-8 print:mb-6">
            <div>
              <p className="text-xs font-semibold text-charcoal-600 uppercase">Student Name</p>
              <p className="text-lg font-bold text-dark">{data.studentName}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-charcoal-600 uppercase">Class</p>
              <p className="text-lg font-bold text-dark">
                {data.class} - {data.section}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-charcoal-600 uppercase">Roll Number</p>
              <p className="text-lg font-bold text-dark">{data.rollNumber}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-charcoal-600 uppercase">Position</p>
              <p className="text-lg font-bold text-dark">
                {data.position}/{data.totalStudents}
              </p>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-xl font-bold text-dark mb-4">Academic Performance</h2>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-copper text-white">
                    <th className="border border-charcoal-200 px-4 py-2 text-left text-sm">Subject</th>
                    <th className="border border-charcoal-200 px-4 py-2 text-center text-sm">Marks</th>
                    <th className="border border-charcoal-200 px-4 py-2 text-center text-sm">Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {data.marks.map((mark, index) => (
                    <tr key={index} className="hover:bg-app">
                      <td className="border border-charcoal-200 px-4 py-3 text-sm">{mark.subject}</td>
                      <td className="border border-charcoal-200 px-4 py-3 text-center text-sm font-semibold">
                        {mark.marks}/100
                      </td>
                      <td className="border border-charcoal-200 px-4 py-3 text-center">
                        <span
                          className="inline-flex items-center justify-center h-8 w-8 rounded-full font-bold text-white text-sm"
                          style={{ backgroundColor: gradeColors[mark.grade] || '#6d6d6d' }}
                        >
                          {mark.grade}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-8 print:mb-6">
            <div className="bg-app p-4 rounded-lg border border-warm-200">
              <p className="text-xs font-semibold text-charcoal-600 uppercase">Days Present</p>
              <p className="text-2xl font-bold text-copper">{data.attendance.daysPresent}</p>
            </div>
            <div className="bg-app p-4 rounded-lg border border-warm-200">
              <p className="text-xs font-semibold text-charcoal-600 uppercase">Total Days</p>
              <p className="text-2xl font-bold text-copper">{data.attendance.totalDays}</p>
            </div>
            <div className="bg-app p-4 rounded-lg border border-warm-200">
              <p className="text-xs font-semibold text-charcoal-600 uppercase">Attendance %</p>
              <p className="text-2xl font-bold text-copper">{data.attendance.percentage.toFixed(1)}%</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8 print:mb-6">
            <div className="bg-copper text-white p-4 rounded-lg">
              <p className="text-xs font-semibold uppercase">Overall Grade</p>
              <p className="text-3xl font-bold">{data.overallGrade}</p>
            </div>
            <div className="bg-copper text-white p-4 rounded-lg">
              <p className="text-xs font-semibold uppercase">Class Position</p>
              <p className="text-3xl font-bold">
                {data.position}/{data.totalStudents}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 mt-12 print:mt-8 border-t border-warm-200 pt-8 print:pt-4">
            <div className="text-center">
              <div className="h-16 print:h-12 mb-2"></div>
              <p className="text-sm font-semibold text-dark">{data.classTeacherName}</p>
              <p className="text-xs text-charcoal-600">Class Teacher</p>
            </div>
            <div className="text-center">
              <div className="h-16 print:h-12 mb-2"></div>
              <p className="text-sm font-semibold text-dark">{data.principalName}</p>
              <p className="text-xs text-charcoal-600">Principal</p>
            </div>
            <div className="text-center">
              <div className="h-16 print:h-12 mb-2"></div>
              <p className="text-sm font-semibold text-dark">Parent/Guardian</p>
              <p className="text-xs text-charcoal-600">Signature</p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          body {
            background: white;
            margin: 0;
            padding: 0;
          }
          @page {
            margin: 0.5in;
            size: A4;
          }
        }
      `}</style>
    </main>
  );
};

export default ReportCard;
