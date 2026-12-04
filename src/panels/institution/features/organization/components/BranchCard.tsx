import { MapPin, Users, UserCheck } from 'lucide-react';
import type { Branch, BranchMetrics } from '../types/group';
import { cn } from '../../../../../shared/ui/cn';

interface BranchCardProps {
  branch: Branch;
  metrics?: BranchMetrics;
  onClick?: () => void;
  className?: string;
}

export default function BranchCard({
  branch,
  metrics,
  onClick,
  className,
}: BranchCardProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left p-4 rounded-lg border border-warm-200 bg-white hover:shadow-card-hover hover:border-primary-300 transition-all focus:outline-2 focus:outline-offset-2 focus:outline-primary-700',
        className
      )}
      aria-label={`${branch.name} branch in ${branch.city}`}
    >
      <div className="space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold text-charcoal-900">{branch.name}</h3>
            <p className="text-sm text-charcoal-600">{branch.code}</p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-charcoal-700 bg-warm-100 px-2 py-1 rounded">
            <MapPin size={12} aria-hidden="true" />
            {branch.city}
          </span>
        </div>

        {/* Divider */}
        <div className="h-px bg-warm-200" />

        {/* Metrics */}
        <div className="grid grid-cols-3 gap-3 text-sm">
          <div>
            <p className="text-charcoal-600">Students</p>
            <p className="font-semibold text-charcoal-900">{branch.studentCount}</p>
          </div>
          <div>
            <p className="text-charcoal-600">Staff</p>
            <p className="font-semibold text-charcoal-900">{branch.staffCount}</p>
          </div>
          {metrics && (
            <div>
              <p className="text-charcoal-600">Compliance</p>
              <p className="font-semibold text-charcoal-900">{metrics.complianceScore}%</p>
            </div>
          )}
        </div>

        {/* Footer */}
        {metrics && (
          <div className="flex items-center gap-2 pt-2 text-xs text-charcoal-600">
            <div className="flex-1 bg-warm-200 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-primary-700 h-full"
                style={{ width: `${metrics.attendancePercentage}%` }}
              />
            </div>
            <span>{metrics.attendancePercentage}%</span>
          </div>
        )}
      </div>
    </button>
  );
}
