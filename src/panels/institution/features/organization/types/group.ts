/**
 * Type definitions for Group Management feature
 */

export type Branch = {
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
};

export type BranchMetrics = {
  branchId: string;
  studentCount: number;
  staffCount: number;
  attendancePercentage: number;
  complianceScore: number;
};

export type BranchMetricsComparison = {
  branches: Array<{
    id: string;
    name: string;
    metrics: BranchMetrics;
  }>;
};
