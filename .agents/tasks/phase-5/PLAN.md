# Phase 5 Implementation Plan: Group-Level Management, Student Transfer & Compliance

## Overview

Phase 5 delivers 8 interconnected screens for multi-branch organization management, student transfer workflows, compliance tracking, and audit capabilities. This phase extends the existing Phase 1–4 architecture (core services, mock adapters, design tokens, component patterns) into the organization (org) scope rather than institution (inst) scope.

**Scope:** Organization-wide group management, addressing regulatory compliance (DPDP data minimization), data retention, audit trails, and inter-branch operations.

**Key Deliverables:**
1. Component/page architecture (file structure)
2. Service interface requirements (GroupService, TransferService, ComplianceService, AuditService)
3. Mock data and adapter patterns
4. Test strategy
5. Priority decomposition into features

---

## Architecture Decisions

### Scope & Routing
- All 8 screens are **org-scoped** (not inst-scoped) to manage branches at the organization level
- Routing registered in `src/core/routing/registry.ts` following existing RouteDef pattern
- Pages live in feature modules: `src/features/organization/` (group, transfer, compliance, audit subdirectories)

### Service Layer
- **4 new service interfaces** in `src/core/services/` (GroupService, TransferService, ComplianceService, AuditService)
- Mock adapter implementations in `src/core/services/mock-adapter.ts` using in-memory collections
- Mock data seeds in `src/data/demo/` following existing pattern (tenants.ts, staffData.ts, orgData.ts)
- Realistic data: 3–5 branches per org, 20–50 transfer records, compliance records per branch

### Design & UX
- **Beige + copper** theme from Phase 1 tokens (src/shared/design/tokens.ts)
  - Primary: `#a05a3c` (copper-700) for buttons, focus states
  - Background: `#f7f2ea` (beige)
  - Accents: `#c08968` (copper-500) for highlights
- **Multi-select & bulk operations** enabled by form patterns in src/shared/ui/form-field
- **Approval workflows** using existing status enums (pending, approved, rejected)
- **Smooth animations** (fadeIn, slideUp, scaleIn from tokens.ts)
- **Keyboard navigation & ARIA labels** following accessibility tokens (focus color #a05a3c, outline 2px)

### UI Text
- All strings from `src/strings/en.ts` with new keys added for Phase 5 screens
- No hardcoded text in components

### Testing
- Unit tests for services using `vitest` (already in devDependencies)
- Component tests for critical UI (filtering, multi-select, approval states)
- No snapshot tests initially; focus on behavior and state

---

## File Structure

```
src/
├── features/
│   └── organization/
│       ├── pages/
│       │   ├── GroupDashboardPage.tsx         # M12-01: Multi-branch metrics
│       │   ├── BranchManagementPage.tsx       # M12-02: CRUD branches
│       │   ├── BulkAddStudentsStaffPage.tsx   # M12-03: CSV upload & batch
│       │   ├── StudentTransferPage.tsx        # M12-04: 5-step transfer UI
│       │   ├── TransferApprovalQueuePage.tsx  # M12-05: Pending transfers & approvals
│       │   ├── ComplianceDashboardPage.tsx    # M12-06: DPDP & retention tracking
│       │   ├── AuditLogViewerPage.tsx         # M12-07: Filtering & search
│       │   └── CityRegionManagementPage.tsx   # M12-08: Org by city/region
│       ├── components/
│       │   ├── BranchCard.tsx                 # Reusable branch summary
│       │   ├── TransferStepperDialog.tsx      # 5-step wizard UI
│       │   ├── BulkUploadDialog.tsx           # CSV validation & preview
│       │   ├── ApprovalWorkflowCard.tsx       # Pending → approved/rejected
│       │   ├── ComplianceStatusBadge.tsx      # Visual compliance indicator
│       │   ├── AuditFilterPanel.tsx           # Filter + search controls
│       │   └── CityRegionHierarchy.tsx        # Tree/grid view of org
│       ├── hooks/
│       │   ├── useGroupManagement.ts          # Group CRUD state
│       │   ├── useTransferWorkflow.ts         # Transfer 5-step state machine
│       │   ├── useComplianceTracking.ts       # Compliance query & alerts
│       │   └── useAuditSearch.ts              # Audit filtering & export
│       └── types/
│           ├── group.ts                       # Group, Branch, BranchMetrics types
│           ├── transfer.ts                    # TransferRequest, TransferStep types
│           ├── compliance.ts                  # ComplianceRecord, DPDPConsent types
│           └── audit.ts                       # AuditEntry, AuditFilter types
│
├── core/
│   └── services/
│       ├── group.ts                           # IGroupService interface
│       ├── transfer.ts                        # ITransferService interface
│       ├── compliance.ts                      # IComplianceService interface
│       ├── audit.ts                           # IAuditService interface
│       └── mock-adapter.ts                    # (extend with 4 service impls)
│
├── data/
│   └── demo/
│       ├── groupData.ts                       # Mock branches, orgs, metrics
│       ├── transferData.ts                    # Mock transfer requests (20–50 per org)
│       ├── complianceData.ts                  # Mock DPDP & retention records
│       └── auditData.ts                       # Mock audit log entries
│
├── schemas/
│   └── phase5.ts                              # Zod schemas for forms & validation
│
└── strings/
    └── en.ts                                  # (extend with Phase 5 keys)
```

---

## Service Interfaces

### IGroupService
Manages branches (child institutions) of an organization.

```typescript
// src/core/services/group.ts
export interface Branch {
  id: string;
  name: string;
  code: string;                // e.g., "BRANCH-NYC-001"
  city: string;
  region: string;
  principalId?: string;        // staff.id of branch principal
  students: number;
  staff: number;
  createdAt: string;
  updatedAt: string;
}

export interface BranchMetrics {
  branchId: string;
  activeStudents: number;
  maleStudents: number;
  femaleStudents: number;
  activeStaff: number;
  teachingStaff: number;
  supportStaff: number;
  attendancePercentage: number;
  complianceScore: number;      // 0–100
  lastUpdated: string;
}

export interface IGroupService {
  listBranches(filters?: { orgId: string; city?: string; region?: string }): Promise<Branch[]>;
  getBranch(id: string): Promise<Branch>;
  createBranch(data: Partial<Branch>): Promise<Branch>;
  updateBranch(id: string, data: Partial<Branch>): Promise<Branch>;
  deleteBranch(id: string): Promise<void>;
  getBranchMetrics(branchId: string): Promise<BranchMetrics>;
  compareBranches(branchIds: string[]): Promise<{ [key: string]: BranchMetrics }>;
  bulkAddStudents(branchId: string, csvData: StudentCSV[]): Promise<{ success: number; failed: StudentImportError[] }>;
  bulkAddStaff(branchId: string, csvData: StaffCSV[]): Promise<{ success: number; failed: StaffImportError[] }>;
}
```

### ITransferService
Manages student transfers between branches with multi-step clearance workflow.

```typescript
// src/core/services/transfer.ts
export type TransferStep = 'initiated' | 'clearance_check' | 'approved' | 'transferred' | 'completed';
export interface TransferRequest {
  id: string;
  studentId: string;
  fromBranchId: string;
  toBranchId: string;
  step: TransferStep;
  initiatedAt: string;
  initiatedBy: string;        // staff.id
  approvedBy?: string;        // principal.id of destination branch
  approvedAt?: string;
  clearanceStatus?: 'pending' | 'cleared' | 'hold';
  clearanceNotes?: string;
  reason?: string;
  transferredAt?: string;
  completedAt?: string;
}

export interface ITransferService {
  listPendingTransfers(principalId: string): Promise<TransferRequest[]>;
  listTransfers(filters?: { branchId?: string; status?: TransferStep }): Promise<TransferRequest[]>;
  initiateTransfer(data: { studentId: string; fromBranchId: string; toBranchId: string; reason: string }): Promise<TransferRequest>;
  checkClearance(transferId: string): Promise<{ cleared: boolean; notes?: string }>;
  approveTransfer(id: string, approvedBy: string): Promise<TransferRequest>;
  rejectTransfer(id: string, reason: string): Promise<TransferRequest>;
  completeTransfer(id: string): Promise<TransferRequest>;
  getTransferHistory(studentId: string): Promise<TransferRequest[]>;
}
```

### IComplianceService
Tracks DPDP (Digital Personal Data Protection) consent, data retention, and compliance alerts.

```typescript
// src/core/services/compliance.ts
export interface DPDPConsent {
  id: string;
  branchId: string;
  consentType: 'student_data' | 'staff_data' | 'parent_data' | 'biometric';
  status: 'obtained' | 'pending' | 'withdrawn';
  consentDate?: string;
  expiryDate?: string;
  recordCount: number;
  lastUpdated: string;
}

export interface DataRetentionPolicy {
  id: string;
  branchId: string;
  dataCategory: 'student_records' | 'staff_records' | 'admission_inquiries' | 'audit_logs';
  retentionDays: number;
  autoDeleteAt: string;
  lastReviewedAt: string;
}

export interface ComplianceAlert {
  id: string;
  branchId: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  category: 'consent' | 'retention' | 'policy_update';
  createdAt: string;
  resolved: boolean;
}

export interface IComplianceService {
  listDPDPConsents(branchId?: string): Promise<DPDPConsent[]>;
  updateDPDPConsent(id: string, data: Partial<DPDPConsent>): Promise<DPDPConsent>;
  listRetentionPolicies(branchId?: string): Promise<DataRetentionPolicy[]>;
  updateRetentionPolicy(id: string, data: Partial<DataRetentionPolicy>): Promise<DataRetentionPolicy>;
  listComplianceAlerts(branchId?: string): Promise<ComplianceAlert[]>;
  getComplianceScore(branchId: string): Promise<{ score: number; details: { [key: string]: number } }>;
  generateComplianceReport(branchId: string, fromDate: string, toDate: string): Promise<{ pdf_url: string }>;
}
```

### IAuditService
Retrieves, filters, and exports audit log entries for compliance and debugging.

```typescript
// src/core/services/audit.ts
export interface AuditEntry {
  id: string;
  timestamp: string;
  userId: string;
  action: string;                      // e.g., 'student_added', 'transfer_approved'
  resourceType: string;               // e.g., 'student', 'branch', 'transfer'
  resourceId: string;
  details: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  branchId?: string;
}

export interface AuditFilter {
  fromDate?: string;
  toDate?: string;
  userId?: string;
  action?: string;
  resourceType?: string;
  branchId?: string;
  search?: string;
}

export interface AuditExport {
  format: 'csv' | 'json' | 'pdf';
  entries: AuditEntry[];
  generatedAt: string;
}

export interface IAuditService {
  listAuditEntries(filter?: AuditFilter & { limit?: number; offset?: number }): Promise<{ data: AuditEntry[]; total: number }>;
  getAuditEntry(id: string): Promise<AuditEntry>;
  searchAuditLog(query: string, filter?: AuditFilter): Promise<AuditEntry[]>;
  exportAuditLog(filter: AuditFilter, format: 'csv' | 'json' | 'pdf'): Promise<AuditExport>;
  listUserActivity(userId: string, limit?: number): Promise<AuditEntry[]>;
}
```

---

## Mock Data Strategy

### Data Seeds (src/data/demo/)

**groupData.ts:**
- 3–5 branches per org (e.g., NYC-Main, NYC-East, NYC-West)
- Branch metrics with realistic ratios (e.g., 60% attendance, 45% compliance score)
- Branch principal assignments

**transferData.ts:**
- 20–50 transfer records across all branches
- Mix of steps: initiated (30%), clearance_check (20%), approved (25%), transferred (15%), completed (10%)
- Real-world scenarios: clearance holds (bullying concerns, fees pending), fast-track approvals

**complianceData.ts:**
- DPDP consents: student_data (all obtained), staff_data (all obtained), parent_data (95% obtained), biometric (pending or withdrawn)
- Data retention policies: student_records (7 years), staff_records (5 years), admission_inquiries (1 year), audit_logs (3 years)
- Compliance alerts: mix of severities, some resolved, some active

**auditData.ts:**
- 100–200 entries spanning 30 days
- Actions: student_added, student_transferred, transfer_approved, branch_created, compliance_policy_updated, audit_log_exported
- Realistic timestamps and user IDs

### Mock Adapter Implementation
Extend `src/core/services/mock-adapter.ts` with 4 new service implementations:
- GroupServiceImpl (compose Branch[] collection + BranchMetrics[] collection)
- TransferServiceImpl (compose TransferRequest[] collection + state machine logic)
- ComplianceServiceImpl (compose DPDPConsent[], DataRetentionPolicy[], ComplianceAlert[] collections)
- AuditServiceImpl (compose AuditEntry[] collection + filtering logic)

Each service uses existing pattern:
```typescript
class ServiceImpl implements IService {
  data: T[];
  constructor(data: T[]) { this.data = data; }
  async list(filters?: Filter): Promise<ListResponse<T>> { ... }
  async get(id: string): Promise<T> { ... }
  async create(data: Partial<T>): Promise<T> { ... }
}
```

---

## Screen Specifications

### 1. GroupDashboard (M12-01)
**Purpose:** Org-level overview with multi-branch metrics, comparison charts, alerts.

**Layout:**
- Header: Org name, branch count, total students/staff KPIs
- Comparison grid: Branch name | Active students | Active staff | Attendance % | Compliance score
- Charts: 
  - Bar chart: Student count by branch
  - Line chart: Attendance % trend over 30 days by branch
  - Pie chart: Compliance breakdown (obtained/pending/withdrawn)
- Alert box: Critical compliance issues, pending transfers, policy updates

**Interactions:**
- Click branch row to drill into BranchManagementPage
- Multi-select branches for comparison detail
- Filter by city/region
- Refresh metrics button

**Accessibility:**
- ARIA labels for all metrics and charts
- Keyboard navigation: Tab through branches, Enter to select, Arrow keys to compare
- Focus color: copper (#a05a3c)

### 2. BranchManagement (M12-02)
**Purpose:** CRUD operations on branches; add, edit, delete with validation.

**Layout:**
- Header: "Branches" with "+ Add Branch" button
- Table: Branch name | Code | City/Region | Principal | Student count | Staff count | Actions
- Columns sortable by name, city, student count
- Filter: By city, by region, by principal
- Bulk delete checkbox column

**Interactions:**
- "+ Add Branch" opens modal form with:
  - Branch name (required)
  - Code (auto-generated or manual, unique)
  - City, Region (dropdowns)
  - Principal (staff search/dropdown)
  - Capacity info (seats available)
- Click row or "Edit" icon to edit existing branch
- "Delete" with confirmation dialog, shows impact (e.g., "This will affect 150 students")
- Multi-select + "Delete selected" action
- Toast on save/delete success

**Validation:**
- Branch name: required, 2–100 chars
- Code: required, unique, format: [A-Z0-9-]{5,20}
- City/Region: required
- Capacity: numeric, > 0

**Accessibility:**
- Form labels with required indicators (*)
- Error messages inline, associatedwith fields (aria-describedby)
- Keyboard-navigable table (Tab through cells, Enter to edit)
- Modal dialog trapped focus

### 3. BulkAddStudentsStaff (M12-03)
**Purpose:** CSV upload with validation, preview, and batch create.

**Layout:**
- Header: "Bulk Add" with tabs: Students | Staff
- Upload area (drag-drop or file picker)
- Preview table: First 10 rows, columns match CSV
- Validation results: Green ✓ for valid rows, Red ✗ for errors with reason
- Action row: "Import" button, "Clear" button

**Workflow:**
1. Upload CSV file (students.csv or staff.csv)
2. Parse and validate rows against Zod schema
3. Show preview with status (valid/invalid)
4. User selects which branch to import to (dropdown)
5. Click "Import" → Creates records, shows toast "Imported 48 students, 2 errors"
6. Show summary of created IDs and failed rows

**CSV Templates:**
- Students: School Student ID | First Name | Last Name | DOB | Gender | Class | Section | Email | Phone | Address
- Staff: Staff Name | Designation | Department | Join Date | Email | Phone | Qualification | Employment Type

**Validation:**
- Zod schemas for each CSV format
- Duplicate checking (by admission number for students, email for staff)
- Required field checks
- Format validation (email, phone, date)

**Accessibility:**
- File input labeled clearly
- Status table rows announce validation errors with aria-live
- Download template button
- Keyboard navigable (Tab through upload, preview, actions)

### 4. StudentTransferWorkflow (M12-04)
**Purpose:** 5-step wizard for student transfers with clearance checks.

**Steps:**
1. **Select Student & Destination:** Student search | Current branch | Select destination branch
2. **Clearance Check:** System checks for holds (fees, discipline), displays result
3. **Transfer Reason:** Dropdown (parent relocation, sibling transfer, performance, etc.) + optional notes
4. **Review & Approve:** Summary of transfer, warning if clearance held, approve/cancel buttons
5. **Confirmation:** "Transfer initiated" message, reference number, next steps

**Interactions:**
- Stepper header shows current step (1-5)
- "Next" button enabled only if current step valid
- "Previous" button always enabled (except step 1)
- "Cancel" closes dialog with confirmation
- If clearance check shows hold, alert box warns (yellow background, warning icon)
- Summary shows affected student name, photo, ID, current branch, destination branch

**State Machine:**
- Step 1: Collect input, validate selection
- Step 2: Async clearance check, show loading spinner
- Step 3: Collect reason
- Step 4: Display summary, enable approve
- Step 5: Create transfer record, show ref number

**Accessibility:**
- Each step in its own section with aria-label (e.g., "Step 2 of 5: Clearance Check")
- Form fields clearly labeled
- Read-only summary fields (not editable)
- Stepper navigation with keyboard (Tab, Arrow keys)

### 5. TransferApprovalQueue (M12-05)
**Purpose:** Show pending transfers awaiting destination principal approval.

**Layout:**
- Header: "Pending Approvals" (badge shows count, e.g., "5")
- Table: Student name | From branch | To branch | Initiated date | Initiated by | Clearance status | Actions
- Filter: By destination branch, by clearance status (pending/cleared/hold)
- Sort: By initiated date (newest first), by student name
- Approval modal on click

**Approval Modal:**
- Left: Student details (photo, ID, name, current/destination branch)
- Right: Transfer info (reason, initiated by, initiated date, clearance notes)
- Bottom: Approve (green) | Reject (red) | Comment field (required if reject)
- After approval, show toast "Transfer approved" and remove from queue

**Interactions:**
- Click row to open approval modal
- Click "Approve" → state: approved, transfer record updated, row removed from queue
- Click "Reject" → opens reason dialog, marks transfer rejected, removes from queue, notifies origin principal
- Multi-select rows + "Approve selected" batch action
- Status badge: Clearance "Cleared" (green), "Pending" (yellow), "Hold" (red)

**Accessibility:**
- Table aria-label: "Pending transfers awaiting approval"
- Modal button labels: "Approve transfer", "Reject transfer"
- Required fields indicated (*)
- Focus trap in modal

### 6. ComplianceDashboard (M12-06)
**Purpose:** DPDP consent tracking, data retention policies, compliance score per branch.

**Layout:**
- Header: "Compliance & Data Protection" with org compliance score (e.g., "92/100")
- Tabs: Consents | Retention Policies | Alerts | Report
- **Consents tab:**
  - Cards: Student Data | Staff Data | Parent Data | Biometric
  - Each card: Status badge (Obtained/Pending/Withdrawn), count of records, last updated
  - Click card to edit consent record
- **Retention Policies tab:**
  - Table: Data category | Retention (days) | Auto-delete date | Last reviewed | Actions
  - Filter by branch
  - Edit modal to adjust retention days
- **Alerts tab:**
  - List of compliance alerts (severity icon: info/warning/critical)
  - Alert text, branch affected, created date, resolved toggle
  - Filter by severity, by resolved status
- **Report tab:**
  - Date range picker (from/to)
  - "Generate PDF" button
  - Shows last generated report with download link

**Color Coding:**
- Obtained: Green (#16a34a)
- Pending: Yellow (#f59e0b)
- Withdrawn: Red (#dc2626)
- Compliance Score 90+: Green, 70–89: Yellow, <70: Red

**Accessibility:**
- Status badges have aria-label describing meaning
- Alert items announce severity (info/warning/critical)
- Form controls clearly labeled
- Keyboard navigable tabs (Tab, Arrow keys)

### 7. AuditLogViewer (M12-07)
**Purpose:** Searchable, filterable audit log with export capability.

**Layout:**
- Header: "Audit Log"
- Filter panel (left sidebar, 25% width):
  - Date range (from/to date pickers)
  - User (staff search/dropdown or free text)
  - Action (dropdown: student_added, transfer_approved, branch_created, etc.)
  - Resource type (dropdown: student, staff, branch, transfer, etc.)
  - Branch (multi-select dropdown)
  - Search box (free-text search across details)
- Results table (75% width):
  - Columns: Timestamp | User | Action | Resource | Details | IP Address | Actions
  - Sortable by timestamp, user
  - 20 entries per page, pagination controls
  - "Show details" icon expands row to show full JSON/details

**Interactions:**
- Apply filters: "Apply" button or auto-apply on change
- Clear filters: "Reset" button
- Export button: Opens dialog with format choice (CSV | JSON | PDF), date range, fields to include
- Click row to expand details
- Click timestamp to show entry in full modal

**Export Format:**
- CSV: Timestamp, User ID, User Name, Action, Resource Type, Resource ID, Branch ID, Details (truncated)
- JSON: Full entry objects as array
- PDF: Table layout matching filtered results

**Accessibility:**
- Filter panel has aria-label: "Audit log filters"
- Table aria-live region announces pagination changes
- Sortable column headers have aria-sort attribute
- Expandable rows have aria-expanded
- Export dialog properly labeled

### 8. CityRegionManagement (M12-08)
**Purpose:** Organize and manage branches hierarchically by city/region; bulk operations.

**Layout:**
- Header: "City & Region Management"
- Left sidebar (30%): Tree view of cities (expandable) → regions → branches
- Right panel (70%): Details and actions for selected city/region/branch
  - If city selected: Show all regions in city, region count, branch count, student count
  - If region selected: Show all branches in region, branch details, student/staff count per branch
  - If branch selected: Show branch details (address, principal, etc.), quick actions
- Bottom action bar: Bulk operations on selected branches

**Tree View Interaction:**
- City rows expandable → shows regions
- Region rows expandable → shows branches
- Click to select, left panel highlights
- Right panel updates based on selection
- Checkbox on each row for multi-select

**Bulk Operations (on selected branches):**
- Send notification to principals (email/SMS)
- Schedule maintenance window (date/time picker)
- Export branch roster (CSV)
- Update compliance policy (opens dialog to edit policy for all selected)

**Right Panel Details:**
- For city: Total branches, total students, map visualization (placeholder), actions: manage regions
- For region: Address, branches list, branch metrics (avg attendance, avg compliance)
- For branch: Full details (address, phone, email, principal), quick links to transfer queue, compliance status, actions: edit, delete, view transfers

**Accessibility:**
- Tree view keyboard navigation: Arrow keys to expand/collapse and move between items, Enter to select
- Selected row has aria-selected="true"
- Action buttons in right panel clearly labeled

---

## Zod Schemas (src/schemas/phase5.ts)

```typescript
import { z } from 'zod';

// Branch schema
export const BranchSchema = z.object({
  id: z.string(),
  name: z.string().min(2).max(100),
  code: z.string().regex(/^[A-Z0-9-]{5,20}$/),
  city: z.string().min(1),
  region: z.string().min(1),
  principalId: z.string().optional(),
  students: z.number().min(0),
  staff: z.number().min(0),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

// Student CSV schema
export const StudentCSVSchema = z.object({
  admissionNumber: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  dob: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid date'),
  gender: z.enum(['male', 'female', 'other']),
  class: z.string().min(1),
  section: z.string().min(1),
  email: z.string().email(),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/),
  address: z.string().min(1),
});

// Transfer schema
export const TransferSchema = z.object({
  studentId: z.string().min(1),
  fromBranchId: z.string().min(1),
  toBranchId: z.string().min(1),
  reason: z.string().min(5),
  approvedBy: z.string().optional(),
  rejectReason: z.string().optional(),
});

// Compliance schema
export const ComplianceSchema = z.object({
  consentType: z.enum(['student_data', 'staff_data', 'parent_data', 'biometric']),
  status: z.enum(['obtained', 'pending', 'withdrawn']),
  consentDate: z.string().datetime().optional(),
  expiryDate: z.string().datetime().optional(),
});

// Audit filter schema
export const AuditFilterSchema = z.object({
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  userId: z.string().optional(),
  action: z.string().optional(),
  resourceType: z.string().optional(),
  branchId: z.string().optional(),
  search: z.string().optional(),
});
```

---

## Strings Extension (src/strings/en.ts)

New keys to add:

```typescript
phase5: {
  group: {
    dashboard: 'Group Dashboard',
    branches: 'Branches',
    addBranch: 'Add Branch',
    branchMetrics: 'Branch Metrics',
    comparison: 'Branch Comparison',
    noAlerts: 'No active alerts',
    complianceScore: 'Compliance Score',
  },
  transfer: {
    studentTransfer: 'Student Transfer',
    initiateTransfer: 'Initiate Transfer',
    pendingApprovals: 'Pending Approvals',
    clearanceCheck: 'Clearance Check',
    transferReason: 'Transfer Reason',
    approveTransfer: 'Approve Transfer',
    rejectTransfer: 'Reject Transfer',
    transferApproved: 'Transfer approved successfully',
    clearanceHold: 'Clearance hold detected. Review notes before proceeding.',
  },
  bulk: {
    bulkAdd: 'Bulk Add Students and Staff',
    uploadCSV: 'Upload CSV File',
    dragDrop: 'Drag and drop or click to upload',
    preview: 'Preview',
    import: 'Import',
    recordsImported: (count: number) => `${count} records imported successfully`,
  },
  compliance: {
    compliance: 'Compliance & Data Protection',
    dpdpConsent: 'DPDP Consent',
    dataRetention: 'Data Retention',
    alerts: 'Compliance Alerts',
    report: 'Compliance Report',
    obtained: 'Obtained',
    pending: 'Pending',
    withdrawn: 'Withdrawn',
    consentDate: 'Consent Date',
    expiryDate: 'Expiry Date',
  },
  audit: {
    auditLog: 'Audit Log',
    filters: 'Filters',
    action: 'Action',
    resourceType: 'Resource Type',
    ipAddress: 'IP Address',
    userAgent: 'User Agent',
    exportLog: 'Export Audit Log',
    exportFormat: 'Export Format',
  },
  city: {
    cityRegion: 'City & Region Management',
    cities: 'Cities',
    regions: 'Regions',
    selectCity: 'Select City',
    selectRegion: 'Select Region',
    bulkOperations: 'Bulk Operations',
    sendNotification: 'Send Notification',
    scheduleMaintenance: 'Schedule Maintenance',
  },
}
```

---

## Test Strategy

### Unit Tests (Vitest)

**Service Layer (src/core/services/__tests__/):**
- `group.test.ts`: Test listBranches filtering, getBranchMetrics calculations, bulkAdd with errors
- `transfer.test.ts`: Test transfer state machine (initiated → clearance_check → approved → transferred → completed), clearance logic
- `compliance.test.ts`: Test DPDP consent update, retention policy calculation, alert generation
- `audit.test.ts`: Test audit entry creation, filtering, export format generation

**Hooks (src/features/organization/__tests__/):**
- `useGroupManagement.test.ts`: Test branch CRUD state, delete with confirm, multi-select
- `useTransferWorkflow.test.ts`: Test stepper state progression, validation per step
- `useComplianceTracking.test.ts`: Test alert filtering, score calculation
- `useAuditSearch.test.ts`: Test filter application, search result count

**Components (src/features/organization/components/__tests__/):**
- `BranchCard.test.tsx`: Render card with metrics, test click handlers
- `TransferStepperDialog.test.tsx`: Test stepper progression, next/previous, validation messages
- `ApprovalWorkflowCard.test.tsx`: Test approve/reject buttons, approval state transition
- `AuditFilterPanel.test.tsx`: Test filter submission, reset, search input

### Component Integration Tests

**Pages (src/features/organization/pages/__tests__/):**
- `BranchManagement.test.tsx`: Test table render, edit dialog, delete with confirmation
- `StudentTransferPage.test.tsx`: Test full 5-step workflow, state progression
- `TransferApprovalQueue.test.tsx`: Test queue population, approval action, batch approve

### Manual Testing Checklist

1. **GroupDashboard:**
   - [ ] Metrics display correctly (students/staff counts aggregate from all branches)
   - [ ] Charts render without errors (Recharts integration)
   - [ ] Filtering by city/region updates table
   - [ ] Multi-select branches enables comparison detail
   - [ ] Keyboard navigation: Tab through branches, Enter to drill in
   - [ ] Focus color copper (#a05a3c) visible on all interactive elements

2. **BranchManagement:**
   - [ ] Add branch form validation (required fields, unique code)
   - [ ] Edit updates existing branch
   - [ ] Delete with confirmation shows impact message
   - [ ] Bulk delete works, toast shows count
   - [ ] Sorting by columns (name, city, student count)
   - [ ] Mobile responsive: table becomes card layout on mobile

3. **BulkAddStudentsStaff:**
   - [ ] File upload triggers parsing and preview
   - [ ] Invalid rows show red with error reason
   - [ ] Import creates records, shows success toast with counts
   - [ ] Duplicate detection (admission number for students)
   - [ ] Keyboard accessible: Tab through upload, preview, actions

4. **StudentTransferWorkflow:**
   - [ ] Stepper advances on Next, goes back on Previous
   - [ ] Clearance check async (shows spinner) and displays result
   - [ ] Hold status shows warning (yellow, warning icon)
   - [ ] Summary displays correct student, branches
   - [ ] Approve creates transfer record (verify in mock data)
   - [ ] Keyboard navigation: Tab through form, Enter to advance

5. **TransferApprovalQueue:**
   - [ ] Pending transfers load from mock data
   - [ ] Click row opens approval modal
   - [ ] Approve removes row from queue
   - [ ] Reject requires comment, removes row, shows toast
   - [ ] Multi-select + batch approve works
   - [ ] Filter by branch/clearance status updates table

6. **ComplianceDashboard:**
   - [ ] Tabs switch content (Consents, Retention, Alerts, Report)
   - [ ] Consent cards show correct status badge (green/yellow/red)
   - [ ] Edit consent modal updates on save
   - [ ] Retention policy table shows auto-delete dates
   - [ ] Alerts list sorted by severity (critical first)
   - [ ] Generate report button with date range picker works

7. **AuditLogViewer:**
   - [ ] Filters apply and results update (date, user, action, resource type)
   - [ ] Search box finds entries by text
   - [ ] Export opens dialog with format choice
   - [ ] Table pagination controls work
   - [ ] Row expand shows full details
   - [ ] Sortable columns (timestamp, user)

8. **CityRegionManagement:**
   - [ ] Tree view city/region/branch hierarchy renders
   - [ ] Expand/collapse tree nodes works
   - [ ] Right panel updates on selection
   - [ ] Multi-select branches enables bulk operations
   - [ ] Bulk operation (send notification, export) works
   - [ ] Keyboard navigation: Arrow keys expand/collapse, Enter selects

---

## Routing Registry Updates

Add to `src/core/routing/registry.ts` STATIC_ROUTES:

```typescript
{ id: 'group-dashboard', screenId: 'M12-01', path: 'groups', scope: 'org', title: 'Group Dashboard', group: 'Organization', icon: BarChart3, feature: 'org.groups', nav: true, component: page(() => import('../../features/organization/pages/GroupDashboardPage')) },
{ id: 'branch-management', screenId: 'M12-02', path: 'branches', scope: 'org', title: 'Branch Management', group: 'Organization', icon: MapPin, feature: 'org.branches', nav: true, component: page(() => import('../../features/organization/pages/BranchManagementPage')) },
{ id: 'bulk-add', screenId: 'M12-03', path: 'bulk-add', scope: 'org', title: 'Bulk Add Students & Staff', group: 'Organization', icon: UserPlus, feature: 'org.bulkadd', nav: false, component: page(() => import('../../features/organization/pages/BulkAddStudentsStaffPage')) },
{ id: 'student-transfer', screenId: 'M12-04', path: 'transfers/initiate', scope: 'org', title: 'Student Transfer', group: 'Organization', icon: Share2, feature: 'org.transfers', nav: false, component: page(() => import('../../features/organization/pages/StudentTransferPage')) },
{ id: 'transfer-approvals', screenId: 'M12-05', path: 'transfers/approvals', scope: 'org', title: 'Transfer Approvals', group: 'Organization', icon: CheckCircle, feature: 'org.transfers', nav: true, component: page(() => import('../../features/organization/pages/TransferApprovalQueuePage')) },
{ id: 'compliance', screenId: 'M12-06', path: 'compliance', scope: 'org', title: 'Compliance Dashboard', group: 'Administration', icon: KeyRound, feature: 'org.compliance', nav: true, component: page(() => import('../../features/organization/pages/ComplianceDashboardPage')) },
{ id: 'audit-log', screenId: 'M12-07', path: 'audit-detailed', scope: 'org', title: 'Audit Log Viewer', group: 'Administration', icon: History, feature: 'org.audit', nav: true, component: page(() => import('../../features/organization/pages/AuditLogViewerPage')) },
{ id: 'city-region', screenId: 'M12-08', path: 'city-region', scope: 'org', title: 'City & Region Management', group: 'Organization', icon: MapPin, feature: 'org.cityregion', nav: true, component: page(() => import('../../features/organization/pages/CityRegionManagementPage')) },
```

---

## Decomposition into Features

This work decomposes into **3 independent features** (can be developed in parallel by separate teams):

### FEAT-001: Group Management & Bulk Operations
- GroupDashboard + BranchManagement + BulkAddStudentsStaff
- Depends on: GroupService, mock group data
- Deliverables: 3 pages + 2 services + mock data

### FEAT-002: Student Transfer Workflow
- StudentTransferWorkflow + TransferApprovalQueue
- Depends on: TransferService, mock transfer data
- Deliverables: 2 pages + 1 service + mock data + state machine

### FEAT-003: Compliance & Audit
- ComplianceDashboard + AuditLogViewer + CityRegionManagement
- Depends on: ComplianceService + AuditService, mock compliance/audit data
- Deliverables: 3 pages + 2 services + mock data

**Ordering:** FEAT-001 → FEAT-002 → FEAT-003 (each can run tests independently; final integration step combines all 3)

---

## Build & Test Commands

**Existing commands (from package.json):**
- `npm run dev`: Start dev server (Vite)
- `npm run build`: Production build
- `npm run lint`: Run oxlint
- `npx vitest run`: Run all unit tests
- `npx vitest run src/features/organization/`: Run org-specific tests

**New commands to verify:**
- `npx vitest run src/core/services/__tests__/`: Run service layer tests
- `npx vitest run src/features/organization/__tests__/`: Run org feature tests

---

## Verification Checklist

- [ ] All 8 screens render without console errors (dev server runs clean)
- [ ] Service mock adapters initialize without errors (services export correctly)
- [ ] Routing registry updated, no conflicts in paths
- [ ] All UI text from strings/en.ts (no hardcoded text)
- [ ] Design tokens applied (beige + copper colors, focus states)
- [ ] Forms validate using Zod schemas
- [ ] Keyboard navigation functional (Tab, Arrow keys, Enter)
- [ ] Focus color visible on all interactive elements (copper #a05a3c)
- [ ] Mobile responsive (tested on 375px mobile viewport)
- [ ] Unit tests pass: `npx vitest run`
- [ ] Build succeeds: `npm run build` (no TypeScript errors)
- [ ] Lint passes: `npm run lint` (oxlint clean)

---

## Implementation Priority

**Phase 5 is best completed as 3 sequential features:**

1. **FEAT-001: Group Management** (Weeks 1–2)
   - Foundation for all other features
   - GroupService, branch CRUD, bulk import patterns
   - Enables team to test service architecture early

2. **FEAT-002: Student Transfer** (Weeks 2–3)
   - Medium complexity (5-step state machine)
   - Builds on group management (branch references)
   - Approval workflow pattern reusable in FEAT-003

3. **FEAT-003: Compliance & Audit** (Weeks 3–4)
   - Highest complexity (filtering, export, hierarchical tree)
   - Independent of FEAT-002 (can start after FEAT-001 complete)
   - Integrates all prior services

**Parallel work possible:** FEAT-002 & FEAT-003 can start simultaneously after FEAT-001 mocks and service interfaces are locked.

---

## Success Criteria

✓ All 8 screens functional with mock data  
✓ All service interfaces implemented and unit tested  
✓ Forms validate with Zod schemas  
✓ Keyboard navigation + ARIA labels passing accessibility checks  
✓ Responsive design (desktop 1920px, mobile 375px, tablet 768px)  
✓ Build & tests passing (`npm run build`, `npx vitest run`)  
✓ Type-safe (TypeScript strict mode)  
✓ No console errors or warnings in dev

---

## Notes

- **Mock data TTL:** All mock seeds are deterministic (not randomized per session) for consistent testing
- **State persistence:** No localStorage/sessionStorage; refresh resets state to mock data (expected for Phase 5 prototype)
- **Backend integration:** All service interfaces structured for easy REST API adapter swap in Phase 6
- **Accessibility first:** Beige + copper theme with #a05a3c focus color meets WCAG AA for all UI elements
