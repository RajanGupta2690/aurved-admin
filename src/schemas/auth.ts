/**
 * Authentication & Settings Form Schemas
 * Using zod for runtime validation
 */

import { z } from 'zod';

// Email validation
const emailSchema = z.string().email('Invalid email address').min(1, 'Email is required');

// Password validation with strength requirements
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

// Simple password (for fields that don't need strength)
const simplePasswordSchema = z.string().min(8, 'Password must be at least 8 characters');

// Login form schema
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().default(false),
});

export type LoginFormData = z.infer<typeof loginSchema>;

// Signup form schema (step-based)
export const signupEmailSchema = z.object({
  email: emailSchema,
});

export type SignupEmailData = z.infer<typeof signupEmailSchema>;

export const signupPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type SignupPasswordData = z.infer<typeof signupPasswordSchema>;

export const signupInstitutionSchema = z.object({
  institution: z.string().min(1, 'Institution is required'),
});

export type SignupInstitutionData = z.infer<typeof signupInstitutionSchema>;

export const signupRoleSchema = z.object({
  role: z.enum(['teacher', 'admin', 'principal']),
});

export type SignupRoleData = z.infer<typeof signupRoleSchema>;

// Combined signup schema
export const signupSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    institution: z.string().min(1, 'Institution is required'),
    role: z.enum(['teacher', 'admin', 'principal']),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type SignupFormData = z.infer<typeof signupSchema>;

// Password reset form schemas
export const resetEmailSchema = z.object({
  email: emailSchema,
});

export type ResetEmailData = z.infer<typeof resetEmailSchema>;

export const otpSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits'),
});

export type OtpData = z.infer<typeof otpSchema>;

export const resetPasswordSchema = z
  .object({
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type ResetPasswordData = z.infer<typeof resetPasswordSchema>;

// Profile form schema
export const profileSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
  email: emailSchema,
  phone: z
    .string()
    .optional()
    .refine((val) => !val || /^[\d\s+\-()]+$/.test(val), 'Invalid phone number'),
  bio: z.string().max(500, 'Bio must be less than 500 characters').optional(),
});

export type ProfileFormData = z.infer<typeof profileSchema>;

// Change password form schema
export const changePasswordSchema = z
  .object({
    oldPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.oldPassword !== data.newPassword, {
    message: 'New password must be different from current password',
    path: ['newPassword'],
  });

export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

// Settings schema
export const settingsSchema = z.object({
  account: z.object({
    notifyEmail: z.boolean(),
    notifyPhone: z.boolean(),
  }),
  institution: z.object({
    autoSync: z.boolean(),
    reportFrequency: z.enum(['daily', 'weekly', 'monthly']),
  }),
  notifications: z.object({
    classUpdates: z.boolean(),
    marksPosted: z.boolean(),
    staffMessages: z.boolean(),
  }),
  security: z.object({
    twoFactor: z.boolean(),
    sessionTimeout: z.number().min(5).max(480), // 5 to 480 minutes
  }),
});

export type SettingsFormData = z.infer<typeof settingsSchema>;
