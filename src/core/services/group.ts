/**
 * Group service interface and types
 * Manages branch/campus operations, group metrics, and bulk operations
 */

export interface Branch {
  id: string;
  orgId: string;
  name: string;
  code: string;
  city: string;
  region: string;
  principalId?: string;
  studentCount: number;
  staffCount: number;
  createdAt: string;
}

export interface BranchMetrics {
  branchId: string;
  studentCount: number;
  staffCount: number;
  attendancePercentage: number;
  complianceScore: number;
}

export interface BranchMetricsComparison {
  branches: Array<{
    id: string;
    name: string;
    metrics: BranchMetrics;
  }>;
}

export interface BranchFilter {
  city?: string;
  region?: string;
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

export interface BulkAddResult {
  successCount: number;
  failureCount: number;
  failedRows?: Array<{
    rowIndex: number;
    record: Record<string, unknown>;
    error: string;
  }>;
}

export interface ServiceError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface IGroupService {
  /**
   * List branches with optional filters and pagination
   */
  listBranches(filters?: BranchFilter & PaginationParams): Promise<ListResponse<Branch>>;

  /**
   * Get a single branch by ID
   */
  getBranch(id: string): Promise<Branch>;

  /**
   * Create a new branch
   */
  createBranch(data: Omit<Branch, 'id' | 'createdAt'>): Promise<Branch>;

  /**
   * Update an existing branch
   */
  updateBranch(id: string, data: Partial<Branch>): Promise<Branch>;

  /**
   * Delete a branch
   */
  deleteBranch(id: string): Promise<void>;

  /**
   * Get metrics for a branch
   */
  getBranchMetrics(branchId: string): Promise<BranchMetrics>;

  /**
   * Compare metrics across multiple branches
   */
  compareBranches(branchIds: string[]): Promise<BranchMetricsComparison>;

  /**
   * Bulk add students to a branch
   */
  bulkAddStudents(branchId: string, records: Array<Record<string, unknown>>): Promise<BulkAddResult>;

  /**
   * Bulk add staff to a branch
   */
  bulkAddStaff(branchId: string, records: Array<Record<string, unknown>>): Promise<BulkAddResult>;
}
