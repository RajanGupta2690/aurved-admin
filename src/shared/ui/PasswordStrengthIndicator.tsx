/**
 * Password Strength Indicator
 * Visual feedback for password strength during form entry
 */

import { useMemo } from 'react';

interface PasswordStrengthIndicatorProps {
  password: string;
  className?: string;
}

function getPasswordStrength(password: string): {
  score: number;
  level: 'weak' | 'fair' | 'good' | 'strong';
  feedback: string[];
} {
  let score = 0;
  const feedback: string[] = [];

  if (!password) {
    return { score: 0, level: 'weak', feedback };
  }

  // Length check
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (password.length >= 16) score += 1;

  // Character type checks
  if (/[a-z]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Add lowercase letters');
  }

  if (/[A-Z]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Add uppercase letters');
  }

  if (/[0-9]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Add numbers');
  }

  if (/[^A-Za-z0-9]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Add special characters');
  }

  // Determine level
  let level: 'weak' | 'fair' | 'good' | 'strong' = 'weak';
  if (score >= 2 && score < 4) level = 'fair';
  if (score >= 4 && score < 6) level = 'good';
  if (score >= 6) level = 'strong';

  return { score: Math.min(score, 7), level, feedback };
}

export function PasswordStrengthIndicator({ password, className = '' }: PasswordStrengthIndicatorProps) {
  const { score, level, feedback } = useMemo(() => getPasswordStrength(password), [password]);

  if (!password) {
    return null;
  }

  const percentage = (score / 7) * 100;

  const colorMap = {
    weak: 'bg-danger-500',
    fair: 'bg-warning-500',
    good: 'bg-primary-500',
    strong: 'bg-success-500',
  };

  const textMap = {
    weak: 'text-danger-600',
    fair: 'text-warning-600',
    good: 'text-primary-600',
    strong: 'text-success-600',
  };

  const labelMap = {
    weak: 'Weak',
    fair: 'Fair',
    good: 'Good',
    strong: 'Strong',
  };

  return (
    <div className={className}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-charcoal-600">Password strength</span>
        <span className={`text-sm font-medium ${textMap[level]}`}>{labelMap[level]}</span>
      </div>

      {/* Strength bar */}
      <div className="w-full bg-charcoal-200 rounded-full h-2 overflow-hidden mb-3">
        <div
          className={`h-full ${colorMap[level]} transition-all duration-300 ease-out`}
          style={{ width: `${percentage}%` }}
          role="progressbar"
          aria-valuenow={score}
          aria-valuemin={0}
          aria-valuemax={7}
          aria-label="Password strength progress"
        />
      </div>

      {/* Feedback */}
      {feedback.length > 0 && (
        <ul className="text-xs text-charcoal-600 space-y-1">
          {feedback.map((item) => (
            <li key={item} className="flex items-start">
              <span className="mr-2">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
