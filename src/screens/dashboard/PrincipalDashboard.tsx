import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Users, TrendingUp, BookOpen, Percent, Plus, FileText, GraduationCap } from 'lucide-react';
import Button from '../../shared/ui/Button';
import { strings } from '../../strings/en';
import { cn } from '../../shared/ui/cn';

// Types
interface MetricCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: number;
  onClick?: () => void;
}

interface DashboardData {
  schoolName: string;
  schoolLogo?: string;
  metrics: {
    totalStudents: number;
    attendancePercentage: number;
    averageMarks: number;
    feesCollected: number;
  };
  attendanceTrend: Array<{ month: string; percentage: number }>;
  marksDistribution: Array<{ grade: string; count: number }>;
  feeCollection: Array<{ status: string; amount: number }>;
}

// Design tokens
const colors = {
  beige: '#f7f2ea',
  copper: '#a05a3c',
  copperLight: '#c08968',
  dark: '#2d2d2d',
  success: '#16a34a',
  warning: '#d97706',
  danger: '#dc2626',
};

// Metric Card Component
const MetricCard: React.FC<MetricCardProps> = ({ label, value, icon, trend, onClick }) => (
  <div
    onClick={onClick}
    className={cn(
      'flex flex-col p-6 rounded-lg transition-all duration-300',
      'bg-white border-l-4 border-copper',
      'hover:shadow-card-hover hover:scale-105 cursor-pointer',
      'focus:outline-none focus:ring-2 focus:ring-copper focus:ring-offset-2'
    )}
    role="button"
    tabIndex={0}
    onKeyDown={(e) => {
      if ((e.key === 'Enter' || e.key === ' ') && onClick) {
        e.preventDefault();
        onClick();
      }
    }}
  >
    <div className="flex items-start justify-between mb-4">
      <div
        className="p-3 rounded-lg"
        style={{ backgroundColor: '#f7f2ea' }}
      >
        <div className="text-copper">{icon}</div>
      </div>
    </div>
    <p className="text-sm font-medium text-charcoal-600 mb-2">{label}</p>
    <p className="text-3xl font-bold text-dark mb-2">{value}</p>
    {trend !== undefined && (
      <div className="flex items-center gap-1">
        <TrendingUp size={16} className={trend >= 0 ? 'text-success' : 'text-danger'} />
        <span className={cn('text-xs font-medium', trend >= 0 ? 'text-success' : 'text-danger')}>
          {trend > 0 ? '+' : ''}{trend}%
        </span>
      </div>
    )}
  </div>
);

// Lazy loaded chart component
const AttendanceChart = React.lazy(() =>
  Promise.resolve({
    default: ({ data }: { data: DashboardData['attendanceTrend'] }) => (
      <div className="bg-white p-6 rounded-lg shadow-card">
        <h3 className="text-lg font-semibold text-dark mb-4">{strings.panel.attendanceTrend}</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
            <XAxis dataKey="month" stroke={colors.dark} />
            <YAxis stroke={colors.dark} />
            <Tooltip
              contentStyle={{ backgroundColor: colors.beige, border: `1px solid ${colors.copper}` }}
              cursor={{ stroke: colors.copper }}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="percentage"
              stroke={colors.copper}
              strokeWidth={2}
              dot={{ fill: colors.copper, r: 5 }}
              activeDot={{ r: 7 }}
              name="Attendance %"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    ),
  })
);

const MarksChart = React.lazy(() =>
  Promise.resolve({
    default: ({ data }: { data: DashboardData['marksDistribution'] }) => (
      <div className="bg-white p-6 rounded-lg shadow-card">
        <h3 className="text-lg font-semibold text-dark mb-4">{strings.panel.marksDistribution}</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
            <XAxis dataKey="grade" stroke={colors.dark} />
            <YAxis stroke={colors.dark} />
            <Tooltip
              contentStyle={{ backgroundColor: colors.beige, border: `1px solid ${colors.copper}` }}
            />
            <Legend />
            <Bar dataKey="count" fill={colors.copper} name="Students" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    ),
  })
);

const FeeChart = React.lazy(() =>
  Promise.resolve({
    default: ({ data }: { data: DashboardData['feeCollection'] }) => {
      const COLORS = [colors.success, colors.warning, colors.danger];
      return (
        <div className="bg-white p-6 rounded-lg shadow-card">
          <h3 className="text-lg font-semibold text-dark mb-4">{strings.panel.feeCollection}</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent = 0 }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="amount"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: colors.beige, border: `1px solid ${colors.copper}` }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      );
    },
  })
);

// ChartSuspense Fallback
const ChartFallback = () => (
  <div className="bg-white p-6 rounded-lg shadow-card h-80 flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-copper mx-auto mb-2"></div>
      <p className="text-charcoal-600">{strings.common.loading}</p>
    </div>
  </div>
);

// Main Component
export const PrincipalDashboard: React.FC = () => {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  // Mock data - Replace with actual service call
  useEffect(() => {
    const timer = setTimeout(() => {
      setDashboardData({
        schoolName: 'Aurved Academy',
        schoolLogo: '🏫',
        metrics: {
          totalStudents: 342,
          attendancePercentage: 94,
          averageMarks: 78,
          feesCollected: 2850000,
        },
        attendanceTrend: [
          { month: 'Jan', percentage: 88 },
          { month: 'Feb', percentage: 91 },
          { month: 'Mar', percentage: 92 },
          { month: 'Apr', percentage: 90 },
          { month: 'May', percentage: 94 },
          { month: 'Jun', percentage: 94 },
        ],
        marksDistribution: [
          { grade: 'A+', count: 45 },
          { grade: 'A', count: 78 },
          { grade: 'B', count: 120 },
          { grade: 'C', count: 65 },
          { grade: 'D', count: 25 },
        ],
        feeCollection: [
          { status: 'Paid', amount: 2850000 },
          { status: 'Pending', amount: 450000 },
          { status: 'Overdue', amount: 150000 },
        ],
      });
      setLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  const handleQuickAction = (action: string) => {
    console.log(`Quick action: ${action}`);
    // Add navigation or modal opening logic
  };

  if (loading || !dashboardData) {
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
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="text-4xl">{dashboardData.schoolLogo}</div>
              <div>
                <h1 className="text-3xl font-bold text-dark">{dashboardData.schoolName}</h1>
                <p className="text-sm text-charcoal-600">Principal Dashboard</p>
              </div>
            </div>
            <div className="text-sm text-charcoal-500">
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Metrics Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10 animate-fade-in">
          <MetricCard
            label={strings.stats.totalStudents}
            value={dashboardData.metrics.totalStudents}
            icon={<Users size={24} />}
            trend={5}
            onClick={() => handleQuickAction('view-students')}
          />
          <MetricCard
            label={strings.stats.attendancePercentage}
            value={`${dashboardData.metrics.attendancePercentage}%`}
            icon={<Percent size={24} />}
            trend={2}
          />
          <MetricCard
            label={strings.stats.averageMarks}
            value={dashboardData.metrics.averageMarks}
            icon={<TrendingUp size={24} />}
            trend={3}
          />
          <MetricCard
            label={strings.stats.feesCollected}
            value={`₹${(dashboardData.metrics.feesCollected / 100000).toFixed(1)}L`}
            icon={<BookOpen size={24} />}
            trend={8}
          />
        </section>

        {/* Quick Actions */}
        <section className="mb-10 animate-slide-up">
          <h2 className="text-2xl font-bold text-dark mb-4">{strings.panel.quickActions}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Button
              variant="primary"
              onClick={() => handleQuickAction('add-student')}
              icon={<Plus size={20} />}
              className="w-full justify-center"
            >
              {strings.navigation.addStudent}
            </Button>
            <Button
              variant="primary"
              onClick={() => handleQuickAction('record-marks')}
              icon={<FileText size={20} />}
              className="w-full justify-center"
            >
              Record Marks
            </Button>
            <Button
              variant="primary"
              onClick={() => handleQuickAction('view-reports')}
              icon={<GraduationCap size={20} />}
              className="w-full justify-center"
            >
              View Reports
            </Button>
          </div>
        </section>

        {/* Charts Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
          <Suspense fallback={<ChartFallback />}>
            <AttendanceChart data={dashboardData.attendanceTrend} />
          </Suspense>
          <Suspense fallback={<ChartFallback />}>
            <MarksChart data={dashboardData.marksDistribution} />
          </Suspense>
        </section>

        <section className="mb-10">
          <Suspense fallback={<ChartFallback />}>
            <div className="lg:col-span-2">
              <FeeChart data={dashboardData.feeCollection} />
            </div>
          </Suspense>
        </section>
      </div>
    </main>
  );
};

export default PrincipalDashboard;
