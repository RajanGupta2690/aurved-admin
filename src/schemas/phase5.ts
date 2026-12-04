/**
 * Zod schemas for Phase 5 features
 */

import { z } from 'zod';

// Branch management schemas
export const BranchSchema = z.object({
  name: z.string().min(2, 'Branch name is required').max(100),
  code: z.string().min(2, 'Code is required').max(20),
  city: z.string().min(2, 'City is required').max(50),
  region: z.string().min(2, 'Region is required').max(50),
  principalId: z.string().optional(),
});

export type BranchFormData = z.infer<typeof BranchSchema>;

// CSV import schemas
export const StudentCSVSchema = z.object({
  admissionNumber: z.string().min(1, 'Admission number required'),
  name: z.string().min(2, 'Name required'),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  email: z.string().email('Invalid email address').optional(),
  phone: z.string().regex(/^[\d\s\-\+()]+$/, 'Invalid phone format').optional(),
});

export type StudentCSVRow = z.infer<typeof StudentCSVSchema>;

export const StaffCSVSchema = z.object({
  name: z.string().min(2, 'Name required'),
  designation: z.string().min(2, 'Designation required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().regex(/^[\d\s\-\+()]+$/, 'Invalid phone format').optional(),
});

export type StaffCSVRow = z.infer<typeof StaffCSVSchema>;
