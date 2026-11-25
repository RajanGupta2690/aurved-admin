/**
 * Class service interface and types
 */

export interface Section {
  id: string;
  name: string;
  classId: string;
  capacity: number;
  classTeacherId?: string;
}

export interface Class {
  id: string;
  name: string;
  academicSessionId: string;
  sections: Section[];
  level?: number;
  status: 'active' | 'inactive';
}

export interface ClassFilter {
  academicSessionId?: string;
  status?: Class['status'];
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

export interface IClassService {
  /**
   * List classes with optional filters and pagination
   */
  list(filters?: ClassFilter & PaginationParams): Promise<ListResponse<Class>>;

  /**
   * Get a single class by ID
   */
  get(id: string): Promise<Class>;

  /**
   * Add a new class
   */
  add(data: Omit<Class, 'id'>): Promise<Class>;

  /**
   * Update an existing class
   */
  update(id: string, data: Partial<Class>): Promise<Class>;

  /**
   * Delete a class
   */
  delete(id: string): Promise<void>;

  /**
   * Get total count of classes (with optional filters)
   */
  count(filters?: ClassFilter): Promise<number>;
}
