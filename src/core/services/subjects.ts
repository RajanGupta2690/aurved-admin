/**
 * Subject service interface and types
 */

export interface Subject {
  id: string;
  name: string;
  code: string;
  classId: string;
  description?: string;
  maxMarks?: number;
  minMarks?: number;
  status: 'active' | 'inactive';
}

export interface SubjectFilter {
  classId?: string;
  status?: Subject['status'];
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

export interface ISubjectService {
  /**
   * List subjects with optional filters and pagination
   */
  list(filters?: SubjectFilter & PaginationParams): Promise<ListResponse<Subject>>;

  /**
   * Get a single subject by ID
   */
  get(id: string): Promise<Subject>;

  /**
   * Add a new subject
   */
  add(data: Omit<Subject, 'id'>): Promise<Subject>;

  /**
   * Update an existing subject
   */
  update(id: string, data: Partial<Subject>): Promise<Subject>;

  /**
   * Delete a subject
   */
  delete(id: string): Promise<void>;

  /**
   * Get total count of subjects (with optional filters)
   */
  count(filters?: SubjectFilter): Promise<number>;
}
