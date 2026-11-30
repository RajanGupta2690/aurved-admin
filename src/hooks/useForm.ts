/**
 * Custom useForm hook
 * Wrapper around react-hook-form for consistent validation and error handling
 */

import { useForm as useHookForm, type UseFormProps, type UseFormReturn, type FieldValues } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ZodType } from 'zod';

interface UseFormOptions<T extends FieldValues = FieldValues> extends Omit<UseFormProps<T>, 'resolver'> {
  schema: ZodType<T>;
}

export function useForm<T extends FieldValues = FieldValues>({
  schema,
  ...rest
}: UseFormOptions<T>): UseFormReturn<T, any, T> {
  return useHookForm<T>({
    resolver: zodResolver(schema) as any,
    mode: 'onChange',
    ...rest,
  }) as UseFormReturn<T, any, T>;
}

/**
 * Hook to get formatted error message for a form field
 */
export function useFieldError(error: any): string {
  if (!error) return '';
  if (typeof error === 'string') return error;
  if (error.message) return error.message;
  return 'Invalid field';
}
