/**
 * Form Input Component
 * Text input with validation and error handling
 */

import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from './cn';

interface FormInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: any;
  hint?: string;
  helperText?: string;
  fullWidth?: boolean;
  endAdornment?: React.ReactNode;
}

export const FormInput = forwardRef<HTMLInputElement, FormInputProps>(
  ({ label, error, hint, helperText, fullWidth = true, endAdornment, className, ...props }, ref) => {
    const id = props.id || `input-${Math.random().toString(36).substr(2, 9)}`;
    const errorMessage = error ? (typeof error === 'string' ? error : error.message) : undefined;

    return (
      <div className={fullWidth ? 'w-full' : ''}>
        <label htmlFor={id} className="block text-sm font-medium text-charcoal-800 mb-2">
          {label}
          {props.required && <span className="text-danger-600 ml-0.5">*</span>}
        </label>

        <div className="relative">
          <input
            ref={ref}
            id={id}
            {...props}
            className={cn(
              'w-full px-4 py-2.5 rounded-lg border-2 border-charcoal-200',
              'text-charcoal-900 placeholder-charcoal-400',
              'transition-colors duration-200',
              'focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20',
              'disabled:bg-charcoal-100 disabled:text-charcoal-500 disabled:cursor-not-allowed',
              errorMessage && 'border-danger-500 focus:border-danger-500 focus:ring-danger-500/20',
              'min-h-[44px]', // 44px tap target
              className,
            )}
            aria-invalid={!!errorMessage}
            aria-describedby={errorMessage ? `${id}-error` : hint ? `${id}-hint` : undefined}
          />
          {endAdornment && <div className="absolute right-4 top-1/2 -translate-y-1/2">{endAdornment}</div>}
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

        {helperText && (
          <p className="mt-1.5 text-xs text-charcoal-500">{helperText}</p>
        )}
      </div>
    );
  },
);

FormInput.displayName = 'FormInput';
