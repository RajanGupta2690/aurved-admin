import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Award, TrendingUp, User, BookOpen } from 'lucide-react';
import { strings } from '../../strings/en';
import { cn } from '../../shared/ui/cn';

// Types
interface StudentMark {
  id: string;
  subject: string;
  marks: number;
  classAverage: number;
  grade: string;
  percentage: number;
}

interface StudentResultsData {
  studentId: string;
  studentName: string;
  class: string;
  section: string;
  academicSession: string;
  marks: StudentMark[];
  attendancePercentage: number;
  overallGrade: string;
  position?: number;
  totalStudents?: number;
}

// Grade color mapping
const gradeColors: Record<string, string> = {
  'A+': '#16a34a',
  'A': '#86efac',
  'B': '#fbbf24',
  'C': '#fb923c',
  'D': '#dc2626',
};

const GradeBadge: React.FC<{ grade: string }> = ({ grade }) => (
  <span
    className={cn(
      'inline-flex items-center justify-center',
      'h-10 w-10 rounded-full font-bold text-sm',
      'text-white transition-transform duration-300'
    )}
    style={{
      backgroundColor: gradeColors[grade] || '#6d6d6d',
    }}
    role="status"
    aria-label={`Grade: ${grade}`}
  >
    {grade}
  </span>
);

const ChartFallback = () => (
  <div className="bg-white p-6 rounded-lg shadow-card h-80 flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-copper mx-auto mb-2"></div>
      <p className="text-charcoal-600">{strings.common.loading}</p>
    </div>
  </div>
);

// Lazy loaded comparison chart
const ComparisonChart = React.lazy(() =>
  Promise.resolve({
    default: ({ data }: { data: StudentMark[] }) => (
      <div className="bg-white p-6 rounded-lg shadow-card">
        <h3 className="text-lg font-semibold text-dark mb-4">{strings.panel.marksVsClassAverage}</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
            <XAxis dataKey="subject" stroke="#2d2d2d" />
            <YAxis stroke="#2d2d2d" />
            <Tooltip contentStyle={{ backgroundColor: '#f7f2ea', border: '1px solid #a05a3c' }} />
            <Legend />
            <Bar dataKey="marks" fill="#a05a3c" name="Your Marks" />
            <Bar dataKey="classAverage" fill="#c08968" name="Class Average" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    ),
  })
);

const PerformanceTrendChart = React.lazy(() =>
  Promise.resolve({
    default: ({ data }: { data: Array<{ term: string; average: number }> }) => (
      <div className="bg-white p-6 rounded-lg shadow-card">
        <h3 className="text-lg font-semibold text-dark mb-4">{strings.panel.performanceTrend}</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
            <XAxis dataKey="term" stroke="#2d2d2d" />
            <YAxis stroke="#2d2d2d" domain={[0, 100]} />
            <Tooltip contentStyle={{ backgroundColor: '#f7f2ea', border: '1px solid #a05a3c' }} />
            <Line
              type="monotone"
              dataKey="average"
              stroke="#a05a3c"
              strokeWidth={2}
              dot={{ fill: '#a05a3c', r: 5 }}
              activeDot={{ r: 7 }}
              name="Average"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    ),
  })
);

// Main Component
export const StudentResults: React.FC<{ studentId?: string }> = ({ studentId = '1' }) => {
  const [results, setResults] = useState<StudentResultsData | null>(null);
  const [loading, setLoading] = useState(true);

  // Mock data - Replace with actual service call
  useEffect(() => {
    const timer = setTimeout(() => {
      setResults({
        studentId,
        studentName: 'Arjun Kumar',
        class: 'Class 10-A',
        section: 'A',
        academicSession: '2024-2025',
        marks: [
          { id: '1', subject: 'Mathematics', marks: 92, classAverage: 78, grade: 'A+', percentage: 92 },
          { id: '2', subject: 'Science', marks: 85, classAverage: 75, grade: 'A', percentage: 85 },
          { id: '3', subject: 'English', marks: 78, classAverage: 72, grade: 'B', percentage: 78 },
          { id: '4', subject: 'Social Studies', marks: 88, classAverage: 76, grade: 'A', percentage: 88 },
          { id: '5', subject: 'Hindi', marks: 82, classAverage: 74, grade: 'A', percentage: 82 },
        ],
        attendancePercentage: 96,
        overallGrade: 'A',
        position: 3,
        totalStudents: 45,
      });
      setLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [studentId]);

  const averageMarks = useMemo(() => {
    if (!results) return 0;
    const sum = results.marks.reduce((acc, mark) => acc + mark.marks, 0);
    return Math.round(sum / results.marks.length);
  }, [results]);

  const performanceTrend = useMemo(() => {
    return [
      { term: 'Q1', average: 75 },
      { term: 'Q2', average: 78 },
      { term: 'Q3', average: 82 },
      { term: 'Q4', average: 85 },
    ];
  }, []);

  if (loading || !results) {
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
      {/* Header */}
      <div className="bg-white border-b border-warm-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 rounded-lg bg-app">
              <User size={32} className="text-copper" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-dark">{results.studentName}</h1>
              <p className="text-sm text-charcoal-600">{results.class} • {results.academicSession}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 animate-fade-in">
          <div className="bg-white p-6 rounded-lg shadow-card border-l-4 border-copper">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-charcoal-600">Average Marks</span>
              <TrendingUp size={20} className="text-copper" />
            </div>
            <p className="text-3xl font-bold text-dark">{averageMarks}</p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-card border-l-4 border-copper">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-charcoal-600">Overall Grade</span>
              <Award size={20} className="text-copper" />
            </div>
            <p className="text-3xl font-bold text-dark">{results.overallGrade}</p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-card border-l-4 border-copper">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-charcoal-600">Attendance</span>
              <BookOpen size={20} className="text-copper" />
            </div>
            <p className="text-3xl font-bold text-dark">{results.attendancePercentage}%</p>
          </div>

          {results.position && results.totalStudents && (
            <div className="bg-white p-6 rounded-lg shadow-card border-l-4 border-copper">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-charcoal-600">Class Position</span>
                <Award size={20} className="text-copper" />
              </div>
              <p className="text-3xl font-bold text-dark">{results.position}/{results.totalStudents}</p>
            </div>
          )}
        </section>

        {/* Marks Table */}
        <section className="bg-white rounded-lg shadow-card mb-8 overflow-hidden animate-slide-up">
          <div className="p-6 border-b border-warm-200">
            <h2 className="text-xl font-bold text-dark">{strings.panel.subjectWiseMarks}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-app border-b border-warm-200">
                  <th className="px-6 py-3 text-left text-sm font-semibold text-charcoal-700">Subject</th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-charcoal-700">Marks (Out of 100)</th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-charcoal-700">Percentage</th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-charcoal-700">Grade</th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-charcoal-700">Class Avg</th>
                </tr>
              </thead>
              <tbody>
                {results.marks.map((mark) => (
                  <tr
                    key={mark.id}
                    className="border-b border-warm-100 hover:bg-app transition-colors duration-200"
                  >
                    <td className="px-6 py-4 text-sm text-dark font-medium">{mark.subject}</td>
                    <td className="px-6 py-4 text-center text-sm font-semibold text-dark">{mark.marks}</td>
                    <td className="px-6 py-4 text-center text-sm text-charcoal-700">{mark.percentage}%</td>
                    <td className="px-6 py-4 text-center">
                      <GradeBadge grade={mark.grade} />
                    </td>
                    <td className="px-6 py-4 text-center text-sm text-charcoal-700">{mark.classAverage}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Charts */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Suspense fallback={<ChartFallback />}>
            <ComparisonChart data={results.marks} />
          </Suspense>
          <Suspense fallback={<ChartFallback />}>
            <PerformanceTrendChart data={performanceTrend} />
          </Suspense>
        </section>

        {/* Percentile View */}
        <section className="bg-white rounded-lg shadow-card p-6 mb-8">
          <h2 className="text-xl font-bold text-dark mb-4">{strings.panel.performancePercentile}</h2>
          <div className="space-y-4">
            {results.marks.map((mark) => {
              const percentile = Math.min(100, Math.round((mark.marks / 100) * 100));
              return (
                <div key={mark.id}>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium text-dark">{mark.subject}</span>
                    <span className="text-sm font-semibold text-copper">{percentile}%</span>
                  </div>
                  <div className="w-full bg-warm-200 rounded-full h-2">
                    <div
                      className="bg-copper rounded-full h-2 transition-all duration-300"
                      style={{ width: `${percentile}%` }}
                      role="progressbar"
                      aria-valuenow={percentile}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
};

export default StudentResults;
