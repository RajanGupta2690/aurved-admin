import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Bell, TrendingUp, Award, User, Calendar } from 'lucide-react';
import { strings } from '../../strings/en';
import { cn } from '../../shared/ui/cn';

interface StudentMark {
  subject: string;
  marks: number;
  grade: string;
  percentage: number;
}

interface Notification {
  id: string;
  type: 'marks' | 'attendance' | 'progress' | 'update';
  title: string;
  message: string;
  date: string;
  read: boolean;
}

interface ParentViewData {
  studentName: string;
  class: string;
  section: string;
  academicSession: string;
  currentMarks: StudentMark[];
  attendancePercentage: number;
  overallGrade: string;
  position: number;
  totalStudents: number;
  performanceTrend: Array<{ term: string; average: number }>;
  notifications: Notification[];
}

const gradeColors: Record<string, string> = {
  'A+': '#16a34a',
  'A': '#86efac',
  'B': '#fbbf24',
  'C': '#fb923c',
  'D': '#dc2626',
};

const GradeBadge: React.FC<{ grade: string }> = ({ grade }) => (
  <span
    className="inline-flex items-center justify-center h-10 w-10 rounded-full font-bold text-sm text-white"
    style={{ backgroundColor: gradeColors[grade] || '#6d6d6d' }}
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

const PerformanceChart = React.lazy(() =>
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
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    ),
  })
);

const SubjectChart = React.lazy(() =>
  Promise.resolve({
    default: ({ data }: { data: StudentMark[] }) => (
      <div className="bg-white p-6 rounded-lg shadow-card">
        <h3 className="text-lg font-semibold text-dark mb-4">{strings.panel.subjectWisePerformance}</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
            <XAxis dataKey="subject" stroke="#2d2d2d" />
            <YAxis stroke="#2d2d2d" />
            <Tooltip contentStyle={{ backgroundColor: '#f7f2ea', border: '1px solid #a05a3c' }} />
            <Bar dataKey="percentage" fill="#a05a3c" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    ),
  })
);

export const ParentView: React.FC<{ studentId?: string }> = ({ studentId = '1' }) => {
  const [data, setData] = useState<ParentViewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      const mockData: ParentViewData = {
        studentName: 'Arjun Kumar',
        class: 'Class 10',
        section: 'A',
        academicSession: '2024-2025',
        currentMarks: [
          { subject: 'Mathematics', marks: 92, grade: 'A+', percentage: 92 },
          { subject: 'Science', marks: 85, grade: 'A', percentage: 85 },
          { subject: 'English', marks: 78, grade: 'B', percentage: 78 },
          { subject: 'Social Studies', marks: 88, grade: 'A', percentage: 88 },
        ],
        attendancePercentage: 96,
        overallGrade: 'A',
        position: 3,
        totalStudents: 45,
        performanceTrend: [
          { term: 'Q1', average: 75 },
          { term: 'Q2', average: 78 },
          { term: 'Q3', average: 82 },
          { term: 'Q4', average: 85 },
        ],
        notifications: [
          {
            id: '1',
            type: 'marks',
            title: 'Marks Published',
            message: 'Mathematics marks for Term 4 have been published',
            date: new Date().toISOString(),
            read: false,
          },
        ],
      };
      setData(mockData);
      setUnreadCount(mockData.notifications.filter((n) => !n.read).length);
      setLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [studentId]);

  const averageMarks = useMemo(() => {
    if (!data) return 0;
    const sum = data.currentMarks.reduce((acc, mark) => acc + mark.marks, 0);
    return Math.round(sum / data.currentMarks.length);
  }, [data]);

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
      <div className="bg-white border-b border-warm-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-app">
                <User size={32} className="text-copper" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-dark">{strings.panel.yourChildsProgress}</h1>
                <p className="text-sm text-charcoal-600">
                  {data.studentName} • {data.class} {data.section}
                </p>
              </div>
            </div>
            <div className="relative">
              <Bell size={28} className="text-copper" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-danger-600 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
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
            <p className="text-3xl font-bold text-dark">{data.overallGrade}</p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-card border-l-4 border-copper">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-charcoal-600">Attendance</span>
              <Calendar size={20} className="text-copper" />
            </div>
            <p className="text-3xl font-bold text-dark">{data.attendancePercentage}%</p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-card border-l-4 border-copper">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-charcoal-600">Class Position</span>
              <Award size={20} className="text-copper" />
            </div>
            <p className="text-3xl font-bold text-dark">
              {data.position}/{data.totalStudents}
            </p>
          </div>
        </section>

        <section className="bg-white rounded-lg shadow-card mb-8 overflow-hidden">
          <div className="p-6 border-b border-warm-200">
            <h2 className="text-xl font-bold text-dark">{strings.panel.currentSubjectMarks}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-app border-b border-warm-200">
                  <th className="px-6 py-3 text-left text-sm font-semibold text-charcoal-700">Subject</th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-charcoal-700">Marks</th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-charcoal-700">Percentage</th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-charcoal-700">Grade</th>
                </tr>
              </thead>
              <tbody>
                {data.currentMarks.map((mark, index) => (
                  <tr key={index} className="border-b border-warm-100 hover:bg-app">
                    <td className="px-6 py-4 text-sm font-medium text-dark">{mark.subject}</td>
                    <td className="px-6 py-4 text-center text-sm font-semibold text-dark">{mark.marks}/100</td>
                    <td className="px-6 py-4 text-center text-sm text-charcoal-700">{mark.percentage}%</td>
                    <td className="px-6 py-4 text-center">
                      <GradeBadge grade={mark.grade} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Suspense fallback={<ChartFallback />}>
            <PerformanceChart data={data.performanceTrend} />
          </Suspense>
          <Suspense fallback={<ChartFallback />}>
            <SubjectChart data={data.currentMarks} />
          </Suspense>
        </section>

        <section className="bg-white rounded-lg shadow-card p-6">
          <h2 className="text-xl font-bold text-dark mb-4 flex items-center gap-2">
            <Bell size={24} className="text-copper" />
            {strings.panel.recentUpdates}
          </h2>
          <div className="space-y-3">
            {data.notifications.map((notification) => (
              <div
                key={notification.id}
                className="p-4 rounded-lg border-2 border-warm-200 bg-app"
              >
                <h3 className="font-semibold text-sm text-dark">{notification.title}</h3>
                <p className="text-sm mt-1 text-charcoal-600">{notification.message}</p>
                <p className="text-xs mt-2 text-charcoal-500">
                  {new Date(notification.date).toLocaleDateString('en-IN')}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
};

export default ParentView;
