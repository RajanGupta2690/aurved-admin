/**
 * Form Select Component
 * Dropdown select with validation and error handling
 */

import { forwardRef, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from './cn';

interface FormSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: any;
  hint?: string;
  options: Array<{ value: string; label: string }>;
  fullWidth?: boolean;
}

export const FormSelect = forwardRef<HTMLSelectElement, FormSelectProps>(
  ({ label, error, hint, options, fullWidth = true, className, ...props }, ref) => {
    const id = props.id || `select-${Math.random().toString(36).substr(2, 9)}`;
    const errorMessage = error ? (typeof error === 'string' ? error : error.message) : undefined;

    return (
      <div className={fullWidth ? 'w-full' : ''}>
        <label htmlFor={id} className="block text-sm font-medium text-charcoal-800 mb-2">
          {label}
          {props.required && <span className="text-danger-600 ml-0.5">*</span>}
        </label>

        <div className="relative">
          <select
            ref={ref}
            id={id}
            {...props}
            className={cn(
              'w-full px-4 py-2.5 pr-10 rounded-lg border-2 border-charcoal-200',
              'text-charcoal-900 placeholder-charcoal-400',
              'appearance-none bg-white',
              'transition-colors duration-200',
              'focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20',
              'disabled:bg-charcoal-100 disabled:text-charcoal-500 disabled:cursor-not-allowed',
              errorMessage && 'border-danger-500 focus:border-danger-500 focus:ring-danger-500/20',
              'min-h-[44px]', // 44px tap target
              className,
            )}
            aria-invalid={!!errorMessage}
            aria-describedby={errorMessage ? `${id}-error` : hint ? `${id}-hint` : undefined}
          >
            <option value="" disabled>
              Please select
            </option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <ChevronDown
            className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-400 pointer-events-none"
            size={20}
            aria-hidden="true"
          />
        </div>

        {errorMessage && (
          <p id={`${id}-error`} className="mt-1.5 text-sm text-danger-600 flex items-start">
            <span className="mr-1">⚠</span>
            {errorMessage}
          </p>
        )}

        {!errorMessage && hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-xs text-charcoal-500">
            {hint}
          </p>
        )}
      </div>
    );
  },
);

FormSelect.displayName = 'FormSelect';
