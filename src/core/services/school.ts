/**
 * School service interface and types
 */

export interface School {
  id: string;
  name: string;
  code?: string;
  type: 'school' | 'college' | 'university' | 'institute';
  boardAffiliation?: string;
  logo?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode?: string;
  phone: string;
  email: string;
  website?: string;
  principalId?: string;
  established?: string;
  status: 'active' | 'inactive';
  hasHostel: boolean;
  branchOfId?: string;
}

export interface SchoolFilter {
  type?: School['type'];
  status?: School['status'];
  country?: string;
  city?: string;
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

export interface ISchoolService {
  /**
   * List schools with optional filters and pagination
   */
  list(filters?: SchoolFilter & PaginationParams): Promise<ListResponse<School>>;

  /**
   * Get a single school by ID
   */
  get(id: string): Promise<School>;

  /**
   * Add a new school
   */
  add(data: Omit<School, 'id'>): Promise<School>;

  /**
   * Update an existing school
   */
  update(id: string, data: Partial<School>): Promise<School>;

  /**
   * Delete a school
   */
  delete(id: string): Promise<void>;

  /**
   * Get total count of schools (with optional filters)
   */
  count(filters?: SchoolFilter): Promise<number>;
}
