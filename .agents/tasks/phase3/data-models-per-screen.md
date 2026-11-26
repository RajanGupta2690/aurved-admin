# Data Models for Aurved Admin - 6 UI Screens

This document specifies the exact data fields, calculations, validations, and dependencies for each of the 6 primary screens in the Aurved admin dashboard.

---

## Screen 1: Principal Dashboard

### Overview
The Principal Dashboard aggregates key metrics and trends across the institution. It displays institution-level metrics, 30-day attendance trends, marks distribution, and fee collection status. Data is computed from Attendance, Marks, Fee, Student, and Staff records.

### Data Model

```typescript
// Raw data sources
interface StudentRecord {
  id: string;
  fullName: string;
  classId: string;
  sectionId: string;
  status: 'active' | 'inactive' | 'transferred' | 'graduated';
  academicSessionId: string;
}

interface AttendanceRecord {
  id: string;
  studentId: string;
  date: string; // ISO date YYYY-MM-DD
  status: 'present' | 'absent' | 'late' | 'half_day' | 'on_leave' | 'holiday';
  markedAt: string; // ISO timestamp
}

interface MarksRecord {
  id: string;
  studentId: string;
  subjectId: string;
  marks: number; // 0-100
  examId: string;
  recordedDate: string; // ISO date
}

interface FeeRecord {
  id: string;
  studentId: string;
  academicSessionId: string;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  dueDate: string;
  status: 'paid' | 'pending' | 'overdue' | 'partial';
}

interface StaffRecord {
  id: string;
  fullName: string;
  employeeId: string;
  status: 'active' | 'inactive' | 'on_leave';
}

// Calculated dashboard data
interface PrincipalDashboardData {
  // Institution metadata
  institutionId: string;
  institutionName: string;
  institutionLogo?: string;
  asOfDate: string; // ISO timestamp when data was calculated

  // Aggregated metrics
  metrics: {
    // Count of active students in current academic session
    totalStudents: number;
    
    // Count of active staff members (status = 'active')
    totalStaff: number;
    
    // Count of unique sections with students
    totalSections: number;
    
    // Average attendance % across all active students for current date
    // Calculation: (present + late) / (present + absent + late) * 100
    // Excludes: on_leave, holiday, half_day entries
    attendancePercentageToday: number;
    
    // Rolling 30-day average attendance
    // Calculation: sum(daily_attendance_%) / 30 days
    attendancePercentage30Day: number;
    
    // Average of all marks across all students in current session
    // Calculation: sum(all_marks) / count(all_marks)
    averageMarks: number;
    
    // Total fees collected (sum of paidAmount across all active students)
    totalFeesCollected: number;
    
    // Total fees pending (sum of pendingAmount across all active students)
    totalFeesPending: number;
    
    // Count of overdue fees (count of Fee records with status = 'overdue')
    overdueFeesCount: number;
  };

  // Time series data for 30-day attendance trend
  attendanceTrend: Array<{
    date: string; // ISO date YYYY-MM-DD
    dayOfWeek: string; // 'Monday', 'Tuesday', etc.
    attendancePercentage: number; // (present + late) / (present + absent + late) * 100
    presentCount: number;
    absentCount: number;
    lateCount: number;
    totalExpected: number; // students expected (excluding holidays/on_leave)
  }>;

  // Marks distribution histogram (last exam/month)
  marksDistribution: Array<{
    gradeRange: string; // 'A+ (90-100)', 'A (80-89)', 'B (70-79)', 'C (60-69)', 'D (<60)'
    count: number; // number of students in this grade range
    percentage: number; // (count / totalStudents) * 100
  }>;

  // Fee collection vs pending breakdown
  feeCollection: Array<{
    status: 'collected' | 'pending' | 'overdue';
    amount: number;
    count: number; // number of students in this category
    percentage: number; // (amount / totalDue) * 100
  }>;

  // Data quality indicators
  dataQuality: {
    lastUpdatedAt: string; // ISO timestamp
    attendanceDataCompleteness: number; // percentage of students with today's attendance
    marksDataRecency: string; // 'last_updated' ISO date
  };
}

// Caching strategy
interface CacheMetadata {
  cacheKey: `dashboard_${institutionId}_${date}`;
  cachedAt: string; // ISO timestamp
  expiresAt: string; // ISO timestamp (cached for 1 hour from cachedAt)
  invalidationTriggers: string[]; // 'attendance_recorded', 'marks_entered', 'fee_payment'
}

// Aggregation queries
interface DashboardAggregationQueries {
  // Query 1: Get active students count
  // SELECT COUNT(*) FROM Student WHERE status = 'active' AND academicSessionId = current
  
  // Query 2: Get 30-day attendance trend
  // SELECT date, COUNT(CASE WHEN status IN ('present', 'late') THEN 1 END) as present,
  //         COUNT(CASE WHEN status = 'absent' THEN 1 END) as absent, 
  //         COUNT(CASE WHEN status NOT IN ('holiday', 'on_leave') THEN 1 END) as total
  // FROM Attendance 
  // WHERE date >= TODAY - 30 AND date <= TODAY
  // GROUP BY date ORDER BY date
  
  // Query 3: Get marks distribution
  // SELECT CASE 
  //   WHEN marks >= 90 THEN 'A+' 
  //   WHEN marks >= 80 THEN 'A'
  //   ... etc ...
  // END as grade,
  // COUNT(*) as count
  // FROM Marks WHERE academicSessionId = current
  // GROUP BY grade
  
  // Query 4: Get fee statistics
  // SELECT status, SUM(paidAmount) as totalCollected, SUM(pendingAmount) as totalPending,
  //        COUNT(*) as studentCount
  // FROM Fee WHERE academicSessionId = current
  // GROUP BY status
}

// Performance considerations
interface PerformanceNotes {
  cacheRefreshInterval: 3600000; // 1 hour in milliseconds
  batchAttendanceQuery: true; // fetch 30-day data in one query, not 30 separate queries
  indexOnDate: 'Attendance.date, Marks.recordedDate, Fee.dueDate'; // required indexes
  estimatedQueryTime: '< 500ms'; // with proper indexing
  memoryCache: true; // cache computed aggregates in memory, invalidate on data change
}
```

### Calculations Detail

| Metric | Formula | Data Source | Frequency |
|--------|---------|-------------|-----------|
| Average Attendance % | (Present + Late) / (Present + Absent + Late) × 100 | Attendance | Daily, cached 1hr |
| Average Marks | Sum of all marks / Count of marks | Marks | Per exam period |
| Fees Collected | Sum of paidAmount | Fee.paidAmount | Real-time |
| Fees Pending | Sum of pendingAmount | Fee.pendingAmount | Real-time |
| Grade Distribution | Marks bucketed into ranges | Marks | Per exam period |

### Validations & Edge Cases

- **Attendance includes non-holidays only**: Exclude 'holiday' and 'on_leave' statuses from percentage calculations
- **Future dates**: Trend should not include dates beyond today
- **Missing attendance data**: If a date has no attendance entries, treat as 0% for that day
- **Zero students**: If totalStudents = 0, return 0 for all percentage metrics, not NaN
- **Leap year dates**: Ensure date arithmetic handles February 29 correctly

---

## Screen 2: Student Results

### Overview
The Student Results screen displays a student's marks by subject, calculated grades, percentages, and comparisons against class and section averages. Data is filtered by class, section, and date range, with sorting by marks, name, or rank.

### Data Model

```typescript
// Raw data sources
interface StudentResultRecord {
  id: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  academicSessionId: string;
  examId: string;
  examName: string;
  examDate: string;
}

interface SubjectMarkRecord {
  id: string;
  studentId: string;
  subjectId: string;
  subjectName: string;
  marks: number; // 0-100
  maxMarks: number; // e.g., 100
  recordedDate: string;
}

interface AttendancePerStudent {
  studentId: string;
  totalDays: number;
  presentDays: number;
  lateDays: number;
  absentDays: number;
}

// Calculated result per subject
interface StudentSubjectResult {
  subjectId: string;
  subjectName: string;
  marks: number; // 0-100
  percentage: number; // (marks / maxMarks) * 100
  
  // Grade based on percentage ranges
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  
  // Comparison metrics
  classAverage: number; // average marks of all students in class for this subject
  sectionAverage: number; // average marks of all students in section for this subject
  studentVsClassDiff: number; // marks - classAverage (can be negative)
  studentVsSectionDiff: number; // marks - sectionAverage
  
  // Ranking
  classRank: number; // 1st, 2nd, 3rd place in class
  sectionRank: number; // 1st, 2nd, 3rd place in section
  
  // Performance indicator
  performanceLevel: 'above_average' | 'average' | 'below_average';
}

interface StudentResultsData {
  // Student metadata
  studentId: string;
  studentName: string;
  rollNumber: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  academicSessionId: string;
  
  // Result summary
  results: StudentSubjectResult[];
  
  // Aggregated result metrics
  summary: {
    // Total marks across all subjects
    totalMarksObtained: number;
    totalMaxMarks: number;
    
    // Overall percentage
    overallPercentage: number; // (totalMarksObtained / totalMaxMarks) * 100
    
    // Overall grade based on percentage ranges
    overallGrade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
    
    // Pass/Fail: Pass if all subjects >= 40 or overall percentage >= 50
    passFailStatus: 'pass' | 'fail';
    
    // Rank in section
    positionInSection: number; // 1st, 2nd, 3rd...
    totalStudentsInSection: number;
    percentileRank: number; // percentage of students below this student
    
    // Rank in class
    positionInClass: number;
    totalStudentsInClass: number;
    
    // Comparison with class average
    classAveragePercentage: number;
    differenceThanClass: number; // studentPercentage - classAverage (can be negative)
    
    // Comparison with section average
    sectionAveragePercentage: number;
    differenceThanSection: number; // studentPercentage - sectionAverage
    
    // Attendance summary
    attendancePercentage: number; // (presentDays + lateDays) / totalDays * 100
    presentDays: number;
    absentDays: number;
    lateDays: number;
  };

  // Performance trends over multiple exams
  trends: Array<{
    examId: string;
    examName: string;
    examDate: string;
    marksObtained: number;
    percentageScored: number;
    grade: string;
  }>;

  // Subject-wise performance visualization data
  chartData: Array<{
    subject: string;
    studentMarks: number;
    classAverage: number;
    sectionAverage: number;
  }>;

  // Filter metadata
  filters: {
    selectedClass: string;
    selectedSection: string;
    selectedExam: string;
    dateRangeStart?: string;
    dateRangeEnd?: string;
  };

  // Sorting applied
  sortBy: 'marks_desc' | 'marks_asc' | 'name_asc' | 'name_desc' | 'rank_asc' | 'grade_asc';
  sortOrder: 'ascending' | 'descending';
}

interface GradeScaleDefinition {
  range: { min: number; max: number };
  grade: string;
  description: string;
}

// Standard grading scale (configurable per institution)
const DEFAULT_GRADING_SCALE: GradeScaleDefinition[] = [
  { range: { min: 90, max: 100 }, grade: 'A+', description: 'Excellent' },
  { range: { min: 80, max: 89 }, grade: 'A', description: 'Very Good' },
  { range: { min: 70, max: 79 }, grade: 'B', description: 'Good' },
  { range: { min: 60, max: 69 }, grade: 'C', description: 'Average' },
  { range: { min: 50, max: 59 }, grade: 'D', description: 'Pass' },
  { range: { min: 0, max: 49 }, grade: 'F', description: 'Fail' },
];

// Aggregation queries
interface ResultsAggregationQueries {
  // Query 1: Get all marks for a student by exam
  // SELECT s.name, sub.name, m.marks, sub.maxMarks, e.name as exam
  // FROM Marks m
  // JOIN Student s ON m.studentId = s.id
  // JOIN Subject sub ON m.subjectId = sub.id
  // JOIN Exam e ON m.examId = e.id
  // WHERE s.id = :studentId AND e.academicSessionId = :sessionId
  
  // Query 2: Get class and section averages per subject
  // SELECT sub.name, AVG(m.marks) as avg, 
  //        COUNT(*) as totalCount,
  //        RANK() OVER (ORDER BY AVG(m.marks) DESC) as rank
  // FROM Marks m
  // JOIN Student s ON m.studentId = s.id
  // JOIN Subject sub ON m.subjectId = sub.id
  // WHERE s.classId = :classId AND s.sectionId = :sectionId
  // GROUP BY sub.name
  
  // Query 3: Get student rank in section/class
  // SELECT RANK() OVER (ORDER BY SUM(marks) DESC) as rank
  // FROM Marks
  // WHERE studentId = :studentId
  // GROUP BY studentId
}
```

### Grade Calculation Logic

```typescript
function calculateGrade(percentage: number, gradingScale = DEFAULT_GRADING_SCALE): string {
  for (const scale of gradingScale) {
    if (percentage >= scale.range.min && percentage <= scale.range.max) {
      return scale.grade;
    }
  }
  return 'F'; // Default to fail if out of range
}

function calculatePassFail(subjectGrades: string[], overallPercentage: number): 'pass' | 'fail' {
  // Rule 1: All subjects must have grade >= D (50%)
  // Rule 2: Overall percentage must be >= 50%
  const allSubjectsPass = subjectGrades.every(g => g !== 'F');
  return allSubjectsPass && overallPercentage >= 50 ? 'pass' : 'fail';
}
```

### Filtering & Sorting

| Filter | Type | Default | Validation |
|--------|------|---------|-----------|
| Class | Select | Current class | Must have students |
| Section | Select | Current section | Must be in selected class |
| Exam/Term | Select | Latest exam | Must be in current session |
| Date Range | Date picker | Last 90 days | End >= Start |

| Sort Option | Order | Implementation |
|-------------|-------|-----------------|
| By Marks | Descending (highest first) | ORDER BY marks DESC |
| By Name | Alphabetical | ORDER BY studentName ASC |
| By Rank | Ascending (rank 1 first) | ORDER BY rank ASC |

---

## Screen 3: Marks Entry

### Overview
The Marks Entry screen allows teachers to record marks for a class + section. It supports batch operations (apply same marks to all, copy from previous, clear and re-enter) and validates marks within configured ranges per subject.

### Data Model

```typescript
// Raw data sources
interface Section {
  id: string;
  classId: string;
  name: string;
  capacity: number;
}

interface StudentInSection {
  id: string;
  fullName: string;
  rollNumber: string;
  admissionNumber: string;
  classId: string;
  sectionId: string;
}

interface SubjectConfiguration {
  id: string;
  name: string;
  code: string;
  classId: string;
  maxMarks: number; // e.g., 100
  passingMarks: number; // e.g., 40
  isCompulsory: boolean;
}

interface PreviousMarksRecord {
  id: string;
  studentId: string;
  subjectId: string;
  examId: string;
  marks: number;
  recordedDate: string;
  recordedBy: string;
}

// Marks entry form state
interface MarksEntryForm {
  // Selection context
  classId: string;
  sectionId: string;
  academicSessionId: string;
  examId: string;
  examName: string;
  examDate: string;
  
  // Marks configuration for this exam
  marksConfiguration: Array<{
    subjectId: string;
    subjectName: string;
    maxMarks: number;
    passingMarks: number;
    isCompulsory: boolean;
    isCompleted: boolean; // whether marks are already entered for this subject
  }>;

  // Current marks entries (mutable state)
  entries: MarksEntry[];

  // Batch operation support
  batchOperation?: {
    type: 'apply_all' | 'copy_previous' | 'clear_section' | 'clear_subject';
    affectedStudents: string[]; // student IDs
    affectedSubjects: string[]; // subject IDs
    value?: number; // for 'apply_all' operation
  };

  // Form metadata
  savedAt?: string; // ISO timestamp when last saved
  lastModified: string; // ISO timestamp
  modifiedBy: string; // user ID
}

interface MarksEntry {
  id: string; // composite key: studentId_subjectId
  studentId: string;
  studentName: string;
  rollNumber: string;
  
  // Per-subject marks
  entries: Array<{
    subjectId: string;
    subjectName: string;
    maxMarks: number;
    marks: number | null; // null if not entered yet
    isValid: boolean; // whether marks pass validation
    validationError?: string; // e.g., 'Marks exceed max (105 > 100)'
    status: 'pending' | 'entered' | 'validated' | 'saved';
    previousMarks?: number; // for copy functionality
  }>;

  // Entry-level metadata
  isComplete: boolean; // all required subjects have valid marks
  completionPercentage: number; // (subjects_with_marks / total_subjects) * 100
}

interface MarksValidationRule {
  ruleId: string;
  ruleType: 'range' | 'required' | 'unique' | 'consistency';
  
  // Range validation
  minValue?: number;
  maxValue?: number;
  
  // Required validation
  isRequired?: boolean;
  
  // Unique validation
  preventDuplicate?: boolean;
  
  // Consistency validation (e.g., subject must be in class curriculum)
  mustExistIn?: string[];
  
  errorMessage: string;
}

interface MarksEntryValidation {
  // Field-level validation
  fieldValidations: Array<{
    studentId: string;
    subjectId: string;
    isValid: boolean;
    errors: string[];
  }>;

  // Form-level validation
  formValidation: {
    isComplete: boolean; // all required marks entered
    isValid: boolean; // all entries pass validation
    errors: Array<{
      level: 'field' | 'row' | 'form';
      message: string;
      affectedFields?: string[];
    }>;
  };

  // Cross-entry validation
  duplicateCheck: {
    hasDuplicates: boolean;
    duplicateEntries: Array<{
      studentId: string;
      subjectId: string;
      count: number;
    }>;
  };
}

// Batch operation details
interface BatchOperation {
  operationType: 'apply_all' | 'copy_previous' | 'clear_and_reenter' | 'clear_subject';

  // For 'apply_all': set same marks for all students in a subject
  applyAllConfig?: {
    subjectId: string;
    marksValue: number;
    affectStudentIds: string[];
  };

  // For 'copy_previous': copy marks from previous exam for selected students
  copyPreviousConfig?: {
    fromExamId: string;
    toExamId: string;
    affectStudentIds: string[];
    affectSubjectIds: string[];
  };

  // For 'clear_and_reenter': delete all marks and start fresh
  clearConfig?: {
    affectStudentIds?: string[]; // if null, affect all
    affectSubjectIds?: string[]; // if null, affect all
    confirmRequired: true;
  };

  // Result of batch operation
  result: {
    operationId: string;
    executedAt: string;
    affectedRecords: number;
    changedValues: Array<{
      studentId: string;
      subjectId: string;
      oldValue?: number;
      newValue: number;
    }>;
  };
}

// Marks entry history (audit trail)
interface MarksEntryAuditLog {
  id: string;
  examId: string;
  studentId: string;
  subjectId: string;
  
  oldValue?: number;
  newValue: number;
  
  changeType: 'created' | 'updated' | 'batch_applied' | 'cleared';
  changedBy: string; // user ID
  changedAt: string; // ISO timestamp
  
  batchOperationId?: string; // if part of batch operation
  deviceInfo?: string; // for verification
}

// Aggregation queries
interface MarksEntryAggregationQueries {
  // Query 1: Get students in a section
  // SELECT s.id, s.fullName, s.rollNumber
  // FROM Student s
  // WHERE s.classId = :classId AND s.sectionId = :sectionId AND s.status = 'active'
  // ORDER BY s.rollNumber
  
  // Query 2: Get subjects assigned to a class
  // SELECT subj.id, subj.name, subj.maxMarks, subj.passingMarks
  // FROM Subject subj
  // WHERE subj.classId = :classId
  // ORDER BY subj.name
  
  // Query 3: Get previous marks for copy operation
  // SELECT m.studentId, m.subjectId, m.marks
  // FROM Marks m
  // JOIN Exam e ON m.examId = e.id
  // WHERE e.id = :previousExamId AND m.studentId IN (:studentIds)
  
  // Query 4: Check for existing marks
  // SELECT COUNT(*) as count
  // FROM Marks
  // WHERE examId = :examId AND classId = :classId AND sectionId = :sectionId
}
```

### Validation Rules

| Rule | Condition | Error Message | Recoverable |
|------|-----------|---------------|------------|
| Range | marks < minMarks OR marks > maxMarks | Marks exceed max (X > Y) | Yes |
| Required | marks IS NULL for compulsory subject | This subject is required | Yes |
| Format | marks is not numeric | Enter a valid number | Yes |
| Duplicates | same studentId_subjectId combo already exists | Mark already entered for this subject | Yes, overwrite |
| Session | exam not in current session | Invalid exam for this session | No |
| Subject coverage | subject not assigned to class | Subject not applicable to this class | No |

### Batch Operations

```typescript
// Apply same marks to all students in a subject
async function applyMarksToAll(
  subjectId: string,
  marksValue: number,
  studentIds: string[],
  examId: string
): Promise<BatchOperation> {
  // 1. Validate marksValue is within range
  // 2. For each student:
  //    - Delete existing marks (if any)
  //    - Create new marks record
  //    - Log audit trail
  // 3. Return operation summary
}

// Copy marks from previous exam
async function copyFromPreviousExam(
  fromExamId: string,
  toExamId: string,
  studentIds: string[],
  subjectIds: string[]
): Promise<BatchOperation> {
  // 1. Fetch marks from fromExamId for specified students/subjects
  // 2. For each fetched mark:
  //    - Validate it still applies to new exam (subject still exists, etc.)
  //    - Create new marks record for toExamId
  //    - Log audit trail
  // 3. Handle missing source marks gracefully
  // 4. Return operation summary
}

// Clear marks (requires confirmation)
async function clearMarks(
  studentIds: string[],
  subjectIds: string[],
  examId: string,
  requiresConfirmation: true
): Promise<BatchOperation> {
  // 1. If requiresConfirmation, require explicit confirmation
  // 2. Delete all matching marks records
  // 3. Log audit trail with reason
  // 4. Return operation summary
}
```

---

## Screen 4: Report Card

### Overview
The Report Card screen generates a printable A4-formatted report showing student details, marks table, grades, cumulative percentage, performance remarks, and attendance summary with signature fields for school branding.

### Data Model

```typescript
// Raw data sources
interface Institution {
  id: string;
  name: string;
  logo?: string; // URL or base64
  address: string;
  city: string;
  state: string;
  pincode: string;
  email: string;
  phone: string;
  website?: string;
  affiliationNumber?: string; // e.g., CBSE, ICSE, State Board
}

interface ReportCardStudent {
  id: string;
  fullName: string;
  rollNumber: string;
  admissionNumber: string;
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other';
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  classTeacherName: string;
  classTeacherSignature?: string;
}

interface ReportCardMarks {
  id: string;
  studentId: string;
  subjectId: string;
  subjectName: string;
  marks: number;
  maxMarks: number;
  percentage: number;
  grade: string;
  passFailStatus: 'pass' | 'fail';
}

interface ReportCardMetadata {
  academicSessionId: string;
  academicSessionName: string; // e.g., '2024-25'
  examId: string;
  examName: string; // e.g., 'Final Term Exam'
  examDate: string;
  reportGeneratedDate: string;
  reportGeneratedBy: string; // user ID
  principalName: string;
  principalSignature?: string;
  accountantName?: string;
  accountantSignature?: string;
}

// Generated report card data
interface ReportCardData {
  // Institution branding (header)
  institution: Institution;

  // Student details (top section)
  student: ReportCardStudent;

  // Marks table
  marks: Array<{
    subject: string;
    marks: number;
    maxMarks: number;
    percentage: number;
    grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  }>;

  // Summary section
  summary: {
    // Total calculation
    totalMarksObtained: number;
    totalMaxMarks: number;
    aggregatePercentage: number; // (totalMarksObtained / totalMaxMarks) * 100
    
    // Grade summary
    aggregateGrade: string;
    
    // Performance indicators
    performanceRemark: string; // e.g., 'Excellent', 'Good', 'Average', 'Needs Improvement'
    
    // Attendance summary
    totalDaysPresent: number;
    totalDaysAbsent: number;
    totalDaysLate: number;
    attendancePercentage: number;
    
    // Position in class
    positionInClass: number;
    totalStudentsInClass: number;
    
    // Position in section
    positionInSection: number;
    totalStudentsInSection: number;
  };

  // Remarks
  remarks: {
    academicRemark: string; // text field, teacher input
    conductRemark: string; // text field, teacher input
    specialAchievements?: string[]; // array of achievements (sports, art, academics, etc.)
    areasOfImprovement?: string[]; // array of areas to improve
  };

  // Signature section (layout only, no digital signature here)
  signatures: {
    classTeacherName: string;
    classTeacherSignatureField: 'signature_placeholder'; // physical space on print
    
    principalName: string;
    principalSignatureField: 'signature_placeholder';
    
    parentSignatureField?: 'signature_placeholder'; // parent to sign after receiving
  };

  // Print metadata
  printMetadata: {
    pageFormat: 'A4'; // 210mm × 297mm
    margins: { top: 15, right: 15, bottom: 15, left: 15 }; // mm
    orientation: 'portrait' | 'landscape';
    printDpi: 300; // for quality printing
    colorMode: 'color' | 'grayscale'; // support both
    fileName: `report_card_${studentName}_${className}_${academicSession}.pdf`;
  };

  // Data quality
  dataQuality: {
    generatedAt: string; // ISO timestamp
    allFieldsComplete: boolean;
    missingFields?: string[]; // which fields are incomplete
  };
}

// Performance remark logic
interface PerformanceRemarkScale {
  percentage: number;
  remark: string;
  recommendation: string;
}

const PERFORMANCE_REMARK_SCALE: PerformanceRemarkScale[] = [
  { percentage: 90, remark: 'Excellent', recommendation: 'Continue the excellent work' },
  { percentage: 80, remark: 'Very Good', recommendation: 'Maintain the momentum' },
  { percentage: 70, remark: 'Good', recommendation: 'Keep improving' },
  { percentage: 60, remark: 'Average', recommendation: 'Need more focus' },
  { percentage: 50, remark: 'Pass', recommendation: 'Requires attention' },
  { percentage: 0, remark: 'Needs Improvement', recommendation: 'Extra support needed' },
];

// Print formatting for A4 layout
interface ReportCardLayout {
  headerHeight: 60; // mm
  studentDetailsHeight: 40; // mm
  marksTableHeight: 120; // mm
  summaryHeight: 50; // mm
  remarksHeight: 50; // mm
  signaturesHeight: 40; // mm
  
  pageNumbering: boolean;
  headerOnEveryPage: boolean;
  footerOnEveryPage: boolean;
}

// HTML/CSS for print rendering
interface ReportCardPrintTemplate {
  htmlTemplate: string; // HTML structure for report
  cssStyles: string; // CSS for print layout (A4, margins, fonts)
  jsScripts?: string; // any JS for interactivity (optional)
}

// Aggregation queries
interface ReportCardAggregationQueries {
  // Query 1: Get student details with class teacher
  // SELECT s.id, s.fullName, s.rollNumber, s.admissionNumber, s.dateOfBirth,
  //        c.name as className, sec.name as sectionName,
  //        t.fullName as classTeacherName
  // FROM Student s
  // JOIN Class c ON s.classId = c.id
  // JOIN Section sec ON s.sectionId = sec.id
  // LEFT JOIN Teacher t ON sec.classTeacherId = t.id
  // WHERE s.id = :studentId
  
  // Query 2: Get marks for student in exam
  // SELECT subj.name, m.marks, subj.maxMarks,
  //        CASE WHEN m.marks >= 90 THEN 'A+' ... END as grade
  // FROM Marks m
  // JOIN Subject subj ON m.subjectId = subj.id
  // WHERE m.studentId = :studentId AND m.examId = :examId
  // ORDER BY subj.name
  
  // Query 3: Get attendance for student in session
  // SELECT COUNT(CASE WHEN status = 'present' THEN 1 END) as presentDays,
  //        COUNT(CASE WHEN status = 'absent' THEN 1 END) as absentDays,
  //        COUNT(CASE WHEN status = 'late' THEN 1 END) as lateDays
  // FROM Attendance
  // WHERE studentId = :studentId AND date >= :sessionStart AND date <= :sessionEnd
  
  // Query 4: Get student rank
  // SELECT RANK() OVER (ORDER BY SUM(marks) DESC) as rank
  // FROM Marks
  // WHERE classId = :classId AND examId = :examId
  // GROUP BY studentId
}
```

### Grading Remark Logic

```typescript
function getPerformanceRemark(percentage: number): string {
  for (const scale of PERFORMANCE_REMARK_SCALE) {
    if (percentage >= scale.percentage) {
      return scale.remark;
    }
  }
  return 'Needs Improvement';
}

function getRecommendation(percentage: number, hasFailedSubjects: boolean): string {
  if (hasFailedSubjects) return 'The student should focus on the failed subjects.';
  const scale = PERFORMANCE_REMARK_SCALE.find(s => percentage >= s.percentage);
  return scale?.recommendation || 'Extra support needed';
}
```

### Print Considerations

- **Page format**: A4 (210mm × 297mm)
- **Margins**: 15mm on all sides
- **Font**: Use web-safe fonts (Arial, Calibri) for consistent PDF rendering
- **Colors**: Support both color and grayscale modes
- **DPI**: 300 DPI for quality printing
- **Orientation**: Portrait (default), landscape if more subjects

---

## Screen 5: Teacher Panel

### Overview
The Teacher Panel shows the teacher's assigned classes and sections, provides quick links to marks entry, displays attendance logs with presence/absence status per student, and allows viewing of attendance records by date range.

### Data Model

```typescript
// Raw data sources
interface TeacherAssignment {
  id: string;
  teacherId: string;
  teacherName: string;
  teacherEmail: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  subjects: Array<{
    subjectId: string;
    subjectName: string;
  }>;
  isClassTeacher: boolean;
  assignmentStartDate: string;
  assignmentEndDate?: string; // null if ongoing
}

interface StudentRecord {
  id: string;
  fullName: string;
  rollNumber: string;
  classId: string;
  sectionId: string;
  status: 'active' | 'inactive' | 'transferred' | 'graduated';
}

interface AttendanceLogRecord {
  id: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  date: string; // ISO date
  status: 'present' | 'absent' | 'late' | 'half_day' | 'on_leave' | 'holiday';
  remarks?: string;
  markedBy: string; // teacher ID
  markedAt: string; // ISO timestamp
}

interface MarksRecordForTeacher {
  examId: string;
  examName: string;
  classId: string;
  classContent: string;
  sectionId: string;
  sectionName: string;
  subjects: Array<{
    subjectId: string;
    subjectName: string;
    isTeacherResponsible: boolean;
    marksEntered?: boolean;
    entryCount?: number; // how many students have marks entered
  }>;
  examDate: string;
  dueDate: string;
  status: 'upcoming' | 'ongoing' | 'completed' | 'review';
}

// Teacher dashboard view
interface TeacherPanelData {
  // Teacher metadata
  teacherId: string;
  teacherName: string;
  teacherEmail: string;
  teacherPhone: string;
  profilePhoto?: string;
  
  academicSessionId: string;

  // Assigned classes and sections
  assignments: Array<{
    id: string;
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
    studentCount: number;
    subjects: string[];
    isClassTeacher: boolean;
    
    // Quick action links
    quickActions: {
      marksEntry: { href: string; label: string; };
      attendanceEntry: { href: string; label: string; };
      attendanceLog: { href: string; label: string; };
      studentList: { href: string; label: string; };
    };
  }>;

  // Attendance log (filtered by teacher's assigned classes)
  attendanceLogs: Array<{
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
    
    // Attendance entries for selected date range
    entries: Array<{
      studentId: string;
      studentName: string;
      rollNumber: string;
      
      // Daily status for each day in range
      dailyStatus: Array<{
        date: string; // ISO date
        status: 'present' | 'absent' | 'late' | 'half_day' | 'on_leave' | 'holiday';
        remarks?: string;
      }>;
      
      // Summary for date range
      presentCount: number;
      absentCount: number;
      lateCount: number;
      halfDayCount: number;
      onLeaveCount: number;
      totalExpectedDays: number; // excluding holidays
      attendancePercentage: number; // (present + late + half_day) / totalExpectedDays * 100
    }>;
  }>;

  // Date range filter for attendance
  attendanceFilter: {
    startDate: string; // ISO date
    endDate: string; // ISO date, default is today
    selectedClass: string; // classId
    selectedSection: string; // sectionId
  };

  // Upcoming exams for marks entry
  upcomingExams: Array<{
    examId: string;
    examName: string;
    examDate: string;
    dueDate: string;
    
    // For this exam, which subjects does this teacher need to enter marks for
    marksToEnter: Array<{
      subjectId: string;
      subjectName: string;
      classId: string;
      sectionId: string;
      studentCount: number;
      marksEnteredCount: number; // how many students already have marks
    }>;
    
    // Status
    status: 'upcoming' | 'ongoing' | 'pending_entry' | 'completed';
  }>;

  // Recent activity (last 7 days)
  recentActivity: Array<{
    activityType: 'marks_entered' | 'attendance_marked' | 'exam_created';
    timestamp: string;
    details: string; // e.g., 'Entered marks for Class 10-A for Maths'
  }>;

  // Data quality
  dataQuality: {
    lastLoadedAt: string;
    attendanceDataComplete: boolean;
    marksDataComplete: boolean;
  };
}

// Attendance log detail view
interface AttendanceLogDetail {
  teacherId: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  
  // Date range
  dateRange: {
    startDate: string;
    endDate: string;
    totalDays: number;
    workingDays: number; // excluding weekends and holidays
  };

  // Students with daily attendance
  students: Array<{
    id: string;
    name: string;
    rollNumber: string;
    dailyAttendance: Array<{
      date: string;
      dayOfWeek: string;
      status: 'present' | 'absent' | 'late' | 'half_day' | 'on_leave' | 'holiday';
      remarks?: string;
      markedAt: string; // ISO timestamp
      markedBy: string; // teacher name
    }>;
    
    // Statistics
    statistics: {
      presentDays: number;
      absentDays: number;
      lateDays: number;
      halfDayCount: number;
      onLeaveDays: number;
      totalExpected: number; // working days only
      attendancePercentage: number;
    };
  }>;

  // Export options
  exportOptions: {
    canExportCSV: boolean;
    canExportPDF: boolean;
    fileName: `attendance_${className}_${sectionName}_${dateStart}_to_${dateEnd}`;
  };
}

// Aggregation queries
interface TeacherPanelAggregationQueries {
  // Query 1: Get teacher assignments
  // SELECT ta.id, t.id as teacherId, t.fullName, c.id as classId, c.name as className,
  //        s.id as sectionId, s.name as sectionName, ta.isClassTeacher,
  //        COUNT(st.id) as studentCount
  // FROM TeacherAssignment ta
  // JOIN Teacher t ON ta.teacherId = t.id
  // JOIN Class c ON ta.classId = c.id
  // JOIN Section s ON ta.sectionId = s.id
  // LEFT JOIN Student st ON st.classId = c.id AND st.sectionId = s.id AND st.status = 'active'
  // WHERE ta.teacherId = :teacherId AND ta.assignmentEndDate IS NULL
  // GROUP BY ta.id, c.id, s.id
  
  // Query 2: Get attendance log for date range
  // SELECT a.id, s.id as studentId, s.fullName, s.rollNumber, a.date, a.status,
  //        a.remarks, t.fullName as markedByName, a.markedAt
  // FROM Attendance a
  // JOIN Student s ON a.studentId = s.id
  // JOIN Teacher t ON a.markedBy = t.id
  // WHERE s.classId = :classId AND s.sectionId = :sectionId 
  //   AND a.date >= :startDate AND a.date <= :endDate
  // ORDER BY s.rollNumber, a.date
  
  // Query 3: Get exam and marks status
  // SELECT e.id as examId, e.name as examName, e.startDate, e.dueDate,
  //        s.id as subjectId, s.name as subjectName,
  //        COUNT(m.id) as marksEntered
  // FROM Exam e
  // JOIN Subject s ON s.classId = e.classIds (need to handle array/JSON)
  // LEFT JOIN Marks m ON m.examId = e.id AND m.subjectId = s.id
  // WHERE e.academicSessionId = :sessionId
  // GROUP BY e.id, s.id
}
```

### Quick Actions

| Action | Link | Description |
|--------|------|-------------|
| Marks Entry | `/marks-entry?classId=X&sectionId=Y` | Direct to marks entry form for the class/section |
| Attendance Log | `/attendance-log?classId=X&sectionId=Y` | View attendance records for date range |
| Student List | `/students?classId=X&sectionId=Y` | List of students in the class |

### Date Range Filter

- **Default**: Last 30 days
- **Min range**: 1 day
- **Max range**: 1 academic session
- **Holidays excluded** from working day count

---

## Screen 6: Parent View

### Overview
The Parent View is a read-only interface showing child's marks, grades, percentages, attendance, and performance trends over time (line chart), with comparisons to class average and filtering by term/semester and subject.

### Data Model

```typescript
// Parent authentication context
interface ParentContext {
  parentId: string;
  parentName: string;
  email: string;
  phone: string;
  childrenIds: string[]; // which students this parent has access to
}

// Raw data sources
interface StudentForParent {
  id: string;
  fullName: string;
  rollNumber: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  academicSessionId: string;
  profilePhoto?: string;
}

interface StudentMarksForParent {
  id: string;
  studentId: string;
  examId: string;
  examName: string;
  examDate: string;
  term: string; // 'Term 1', 'Semester 1', etc.
  
  subjectMarks: Array<{
    subjectId: string;
    subjectName: string;
    marks: number;
    maxMarks: number;
    percentage: number;
    grade: string;
    classAverage: number;
  }>;
  
  // Session aggregates
  totalMarksObtained: number;
  totalMaxMarks: number;
  aggregatePercentage: number;
  aggregateGrade: string;
  position: number;
  totalStudents: number;
}

interface StudentAttendanceForParent {
  studentId: string;
  academicSessionId: string;
  
  // By month statistics
  monthlyStats: Array<{
    month: string; // 'November 2024'
    presentDays: number;
    absentDays: number;
    lateDays: number;
    totalExpectedDays: number;
    attendancePercentage: number;
  }>;
  
  // Session total
  totalPresentDays: number;
  totalAbsentDays: number;
  totalLateDays: number;
  totalExpectedDays: number;
  sessionAttendancePercentage: number;
}

// Parent dashboard for one child
interface ParentViewData {
  // Context
  parentId: string;
  studentId: string;
  studentName: string;
  studentClass: string;
  studentSection: string;
  studentPhoto?: string;
  academicSessionId: string;
  academicSessionName: string; // '2024-25'

  // Child's marks and performance
  performance: {
    // Current term/semester marks
    currentTermMarks: Array<{
      subject: string;
      studentMarks: number;
      maxMarks: number;
      percentage: number;
      grade: string;
      
      // Comparison
      classAverage: number;
      studentVsClassDiff: number; // positive = above average
      performanceIndicator: 'above_average' | 'average' | 'below_average';
    }>;

    // Overall term/semester summary
    termSummary: {
      totalMarksObtained: number;
      totalMaxMarks: number;
      overallPercentage: number;
      overallGrade: string;
      positionInClass: number;
      totalStudentsInClass: number;
      
      // Performance vs class
      classAveragePercentage: number;
      studentVsClassDiff: number;
    };

    // Trend over previous exams (up to 4 previous exams)
    marksHistory: Array<{
      examId: string;
      examName: string;
      examDate: string;
      term: string;
      
      // Aggregate for this exam
      marksObtained: number;
      percentage: number;
      grade: string;
      
      // Position
      position: number;
    }>;

    // Trend visualization data
    trendChartData: Array<{
      examName: string;
      studentPercentage: number;
      classAveragePercentage: number;
    }>;
  };

  // Attendance
  attendance: {
    // Current month
    currentMonthStats: {
      presentDays: number;
      absentDays: number;
      lateDays: number;
      totalExpectedDays: number;
      attendancePercentage: number;
      monthName: string;
    };

    // Session total
    sessionTotal: {
      totalPresentDays: number;
      totalAbsentDays: number;
      totalLateDays: number;
      totalExpectedDays: number;
      sessionAttendancePercentage: number;
    };

    // Trend over months (visualize as line chart)
    monthlyTrend: Array<{
      month: string; // 'Nov', 'Dec', etc.
      attendancePercentage: number;
    }>;

    // Status indicator
    attendanceStatus: 'good' | 'warning' | 'critical'; // based on percentage threshold
  };

  // Filters (parent can filter view)
  filters: {
    selectedTerm?: string; // 'Term 1', 'Term 2', etc., or specific exam
    selectedSubjects?: string[]; // filter marks view by subject
    dateRange?: {
      start: string;
      end: string;
    };
  };

  // Notifications / alerts
  alerts: Array<{
    type: 'attendance_low' | 'marks_low' | 'subject_weak' | 'improvement';
    severity: 'info' | 'warning' | 'critical';
    message: string;
    actionableItem?: string; // e.g., 'Consider additional math tuition'
  }>;

  // Print/export capabilities
  exportOptions: {
    canExportPDF: boolean;
    canPrintMarksSlip: boolean;
  };

  // Data freshness
  dataQuality: {
    lastUpdatedAt: string;
    marksDataSource: string; // e.g., 'Latest exam on 2024-11-25'
    attendanceDataSource: string; // e.g., 'Updated today'
  };
}

// Performance comparison view
interface PerformanceComparison {
  studentId: string;
  examId: string;
  subject: string;
  
  // Student vs Class vs Section vs School
  studentMarks: number;
  classAverageMarks: number;
  sectionAverageMarks: number;
  
  // Percentiles
  studentPercentile: number; // e.g., 75th percentile
  classAveragePercentile: number;
  
  // Trend indicators
  comparedToLastExam: number; // e.g., +5 marks
  trend: 'improving' | 'stable' | 'declining';
}

// Alert generation logic
interface AlertRule {
  condition: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  action?: string;
}

const ALERT_RULES: AlertRule[] = [
  {
    condition: 'attendancePercentage < 75',
    severity: 'critical',
    message: 'Your child\'s attendance is low.',
    action: 'Please contact the school immediately.',
  },
  {
    condition: 'attendancePercentage < 85',
    severity: 'warning',
    message: 'Your child\'s attendance needs improvement.',
  },
  {
    condition: 'studentPercentage < 50',
    severity: 'critical',
    message: 'Your child is struggling in {subject}.',
    action: 'Consider additional tuition.',
  },
  {
    condition: 'studentPercentage < 60 AND subject = "major"',
    severity: 'warning',
    message: 'Your child\'s performance in {subject} needs attention.',
  },
  {
    condition: 'studentPercentage > classAverage + 10',
    severity: 'info',
    message: 'Your child is performing well in {subject}!',
  },
];

// Aggregation queries
interface ParentViewAggregationQueries {
  // Query 1: Get child's marks by exam
  // SELECT e.id as examId, e.name as examName, e.startDate as examDate,
  //        s.name as term,
  //        sub.id as subjectId, sub.name as subjectName,
  //        m.marks, sub.maxMarks,
  //        (m.marks / sub.maxMarks * 100) as percentage,
  //        CASE WHEN percentage >= 90 THEN 'A+' ... END as grade,
  //        AVG(m2.marks) OVER (PARTITION BY m.subjectId, e.id) as classAverage
  // FROM Marks m
  // JOIN Student st ON m.studentId = st.id
  // JOIN Exam e ON m.examId = e.id
  // JOIN Subject sub ON m.subjectId = sub.id
  // LEFT JOIN Marks m2 ON m2.examId = e.id AND m2.subjectId = sub.id
  // WHERE st.id = :studentId AND st.parentId = :parentId
  
  // Query 2: Get child's attendance
  // SELECT DATE_TRUNC('month', a.date) as month,
  //        COUNT(CASE WHEN status = 'present' THEN 1 END) as presentDays,
  //        COUNT(CASE WHEN status = 'absent' THEN 1 END) as absentDays,
  //        COUNT(CASE WHEN status = 'late' THEN 1 END) as lateDays,
  //        COUNT(CASE WHEN status NOT IN ('holiday', 'on_leave') THEN 1 END) as expectedDays
  // FROM Attendance a
  // JOIN Student st ON a.studentId = st.id
  // WHERE st.id = :studentId
  // GROUP BY month
  // ORDER BY month DESC
  
  // Query 3: Get performance trends
  // SELECT e.name, m.marks, AVG(m2.marks) as classAvg
  // FROM Marks m
  // JOIN Exam e ON m.examId = e.id
  // LEFT JOIN Marks m2 ON m2.examId = e.id
  // WHERE m.studentId = :studentId
  // ORDER BY e.startDate DESC
  // LIMIT 5
}
```

### View Permissions & Security

- **Read-only**: Parent can view only child's data, cannot modify anything
- **Data visibility**:
  - ✅ Marks, grades, percentages
  - ✅ Attendance
  - ✅ Position in class
  - ✅ Performance trends
  - ❌ Other students' data
  - ❌ Teacher remarks (privacy consideration)
  - ❌ Disciplinary records
- **Export**: Can export marks slips and attendance reports for record-keeping

### Alert Thresholds

| Alert Type | Threshold | Severity |
|------------|-----------|----------|
| Low Attendance | < 75% | Critical |
| Attendance Warning | 75-85% | Warning |
| Low Marks | < 50% | Critical |
| Weak Performance | 50-60% | Warning |
| Excellent Performance | > Class Avg + 10% | Info |

---

## Cross-Screen Data Dependencies

### Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    Master Data Sources                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  Student     │  │  Attendance  │  │    Marks     │          │
│  │  Records     │  │   Records    │  │   Records    │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│         │                   │                │                   │
│         └───────────────────┼───────────────┘                   │
│                             │                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Fee        │  │   Teacher    │  │    Class     │          │
│  │   Records    │  │  Assignment  │  │   Config     │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
           ┌──────────────────┼──────────────────┬─────────────────┐
           │                  │                  │                 │
           ▼                  ▼                  ▼                 ▼
      ┌────────────┐    ┌──────────────┐  ┌─────────────┐  ┌──────────────┐
      │ Principal  │    │   Student    │  │   Teacher   │  │    Parent    │
      │ Dashboard  │    │   Results    │  │    Panel    │  │     View     │
      └────────────┘    └──────────────┘  └─────────────┘  └──────────────┘
           │                  │                  │                 │
           └──────────────────┼──────────────────┴─────────────────┘
                              │
                    ┌─────────┴─────────┐
                    │                   │
                    ▼                   ▼
              ┌────────────────┐  ┌─────────────┐
              │  Marks Entry   │  │ Report Card │
              └────────────────┘  └─────────────┘
```

### Common Calculations Used Across Screens

```typescript
// Grade calculation (used by Student Results, Report Card, Parent View)
function calculateGrade(percentage: number): 'A+' | 'A' | 'B' | 'C' | 'D' | 'F' {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B';
  if (percentage >= 60) return 'C';
  if (percentage >= 50) return 'D';
  return 'F';
}

// Attendance percentage (used by Dashboard, Teacher Panel, Parent View)
function calculateAttendancePercentage(
  presentDays: number,
  absentDays: number,
  lateDays: number,
  halfDays: number = 0
): number {
  const totalExpected = presentDays + absentDays + lateDays + halfDays;
  if (totalExpected === 0) return 0;
  const totalPresent = presentDays + lateDays + (halfDays * 0.5); // half day = 0.5
  return (totalPresent / totalExpected) * 100;
}

// Average marks calculation (used by Dashboard, Student Results, Parent View)
function calculateAverageMarks(marks: number[]): number {
  if (marks.length === 0) return 0;
  return marks.reduce((a, b) => a + b, 0) / marks.length;
}

// Rank calculation (used by Student Results, Report Card, Parent View)
function calculateRank(studentMarks: number, allMarks: number[]): number {
  const betterCount = allMarks.filter(m => m > studentMarks).length;
  return betterCount + 1;
}

// Performance level (used by Student Results, Parent View)
function getPerformanceLevel(
  studentMarks: number,
  classAverage: number
): 'above_average' | 'average' | 'below_average' {
  const diff = studentMarks - classAverage;
  if (diff > 5) return 'above_average';
  if (diff < -5) return 'below_average';
  return 'average';
}
```

### Caching Strategy

| Screen | Data Cache | TTL | Invalidation Triggers |
|--------|-----------|-----|----------------------|
| Principal Dashboard | Metrics, Charts | 1 hour | attendance_recorded, marks_entered, fee_payment |
| Student Results | Student marks, rankings | 15 min | marks_entered, exam_completed |
| Teacher Panel | Assignments, attendance | 30 min | assignment_changed, attendance_marked |
| Parent View | Child marks, attendance | 1 hour | marks_released, attendance_updated |
| Report Card | Generated PDF | 1 day | marks_changed, student_transferred |

### API Response Format (Common)

All aggregation queries should return structured responses:

```typescript
interface AggregatedDataResponse<T> {
  data: T;
  metadata: {
    generatedAt: string; // ISO timestamp
    cacheHit: boolean; // whether this was served from cache
    cacheExpiresAt?: string; // when cache expires
    dataSource: string; // e.g., 'live_query', 'cached'
  };
  errors?: Array<{
    field: string;
    message: string;
  }>;
}
```

---

## Implementation Roadmap

### Phase 1: Data Models & Validation
1. Define TypeScript interfaces for all 6 screens
2. Create validation schemas (Zod/Yup)
3. Set up mock data generators for testing

### Phase 2: Aggregation Queries
1. Implement database queries for each screen
2. Add indexing on frequently queried fields
3. Set up query performance testing

### Phase 3: Caching Layer
1. Implement Redis cache for dashboard metrics
2. Set up invalidation triggers
3. Add cache monitoring

### Phase 4: API Layer
1. Create REST endpoints for each screen's data
2. Add error handling and response formatting
3. Implement rate limiting

### Phase 5: Frontend Integration
1. Connect each screen to API endpoints
2. Add data loading and error states
3. Implement filters and sorting

---

## Assumptions & Notes

1. **Academic session scope**: All calculations are within current academic session unless specified
2. **Timezone**: All dates/timestamps in ISO format, server assumes UTC
3. **Grading scale**: Institution can configure custom grading scales
4. **Attendance definition**: "Present" = present + late + half_day (excluding absences, leave, holidays)
5. **Fee categories**: Fees are categorized as "paid", "pending", or "overdue" (not customizable per institution)
6. **Performance percentiles**: Calculated relative to entire class, not globally
7. **Privacy**: Parent View is completely read-only; teacher data is restricted to their assigned classes
8. **Historical data**: Dashboard shows last 30 days; other screens can filter by custom date range
