/**
 * Form Checkbox Component
 * Checkbox with label and optional error handling
 */

import { forwardRef, type InputHTMLAttributes } from 'react';
import { Check } from 'lucide-react';
import { cn } from './cn';

interface FormCheckboxProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export const FormCheckbox = forwardRef<HTMLInputElement, FormCheckboxProps>(
  ({ label, error, hint, className, ...props }, ref) => {
    const id = props.id || `checkbox-${Math.random().toString(36).substr(2, 9)}`;

    return (
      <div>
        <div className="flex items-start">
          <div className="flex items-center h-6">
            <input
              ref={ref}
              id={id}
              type="checkbox"
              {...props}
              className="sr-only"
              aria-invalid={!!error}
              aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
            />
            <label
              htmlFor={id}
              className={cn(
                'relative inline-flex items-center justify-center',
                'w-5 h-5 rounded border-2 cursor-pointer',
                'transition-colors duration-200',
                'border-charcoal-300 bg-white',
                'hover:border-primary-400',
                'focus-within:ring-2 focus-within:ring-primary-500 focus-within:ring-offset-2',
                error && 'border-danger-500 bg-danger-50',
              )}
            >
              {/* Use a hidden checkbox to track state */}
              <input type="hidden" ref={ref} {...props} className="sr-only" />
              <input
                type="checkbox"
                {...props}
                ref={ref}
                className={cn(
                  'sr-only peer',
                )}
              />
              <div
                className={cn(
                  'absolute inset-0 rounded bg-primary-500 opacity-0 transition-opacity',
                  'peer-checked:opacity-100',
                )}
              />
              <Check
                size={16}
                className={cn(
                  'relative text-white opacity-0 transition-opacity pointer-events-none',
                  'peer-checked:opacity-100',
                )}
              />
            </label>
          </div>
          <label htmlFor={id} className="ml-3 text-sm text-charcoal-800 cursor-pointer select-none">
            {label}
          </label>
        </div>

        {error && (
          <p id={`${id}-error`} className="mt-1.5 ml-8 text-sm text-danger-600 flex items-start">
            <span className="mr-1">⚠</span>
            {error}
          </p>
        )}

        {!error && hint && (
          <p id={`${id}-hint`} className="mt-1.5 ml-8 text-xs text-charcoal-500">
            {hint}
          </p>
        )}
      </div>
    );
  },
);

FormCheckbox.displayName = 'FormCheckbox';
