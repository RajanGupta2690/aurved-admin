/**
 * Staff service interface and types
 */

export interface Staff {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other';
  joiningDate: string;
  qualification: string;
  experience: number;
  departmentId: string;
  designationId: string;
  subjects?: string[];
  address: string;
  status: 'active' | 'inactive' | 'on_leave';
  photo?: string;
}

export interface StaffFilter {
  departmentId?: string;
  designationId?: string;
  status?: Staff['status'];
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

export interface IStaffService {
  /**
   * List staff members with optional filters and pagination
   */
  list(filters?: StaffFilter & PaginationParams): Promise<ListResponse<Staff>>;

  /**
   * Get a single staff member by ID
   */
  get(id: string): Promise<Staff>;

  /**
   * Add a new staff member
   */
  add(data: Omit<Staff, 'id'>): Promise<Staff>;

  /**
   * Update an existing staff member
   */
  update(id: string, data: Partial<Staff>): Promise<Staff>;

  /**
   * Delete a staff member
   */
  delete(id: string): Promise<void>;

  /**
   * Get total count of staff members (with optional filters)
   */
  count(filters?: StaffFilter): Promise<number>;
}
