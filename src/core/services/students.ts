/**
 * Student service interface and types
 */

export interface Student {
  id: string;
  admissionNumber: string;
  firstName: string;
  lastName: string;
  fullName: string;
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other';
  bloodGroup?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  email?: string;
  phone?: string;
  admissionDate: string;
  academicSessionId: string;
  classId: string;
  sectionId: string;
  rollNumber: string;
  status: 'active' | 'inactive' | 'transferred' | 'graduated';
  parentId: string;
  photo?: string;
}

export interface StudentFilter {
  classId?: string;
  sectionId?: string;
  status?: Student['status'];
  academicSessionId?: string;
  search?: string;
}

export interface PaginationParams {
  limit?: number;
  offset?: number;
}

export interface ListResponse<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface ServiceError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface IStudentService {
  /**
   * List students with optional filters and pagination
   */
  list(filters?: StudentFilter & PaginationParams): Promise<ListResponse<Student>>;

  /**
   * Get a single student by ID
   */
  get(id: string): Promise<Student>;

  /**
   * Add a new student
   */
  add(data: Omit<Student, 'id'>): Promise<Student>;

  /**
   * Update an existing student
   */
  update(id: string, data: Partial<Student>): Promise<Student>;

  /**
   * Delete a student
   */
  delete(id: string): Promise<void>;

  /**
   * Get total count of students (with optional filters)
   */
  count(filters?: StudentFilter): Promise<number>;
}
