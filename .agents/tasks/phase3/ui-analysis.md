# Phase 2 UI Screens: Backend Data Requirements Analysis

**Document Purpose:** Extract and map backend data requirements from all Phase 2 UI screens to identify missing data entities, relationships, and backend API contracts needed for Phase 3 implementation.

**Analysis Date:** 2024-11-25  
**UI Screens Analyzed:** 6  
**Screens Status:** 4 UI screens implemented, 2 pending (Teacher Panel, Parent View)

---

## Executive Summary

Phase 2 UI screens require backend support for academic data management across six key workflows: principal metrics/analytics, student results viewing, marks entry and batch operations, report card generation, teacher-side operations, and parent-side result viewing. 

**Key Data Gaps:**
- No `Marks` entity in types/index.ts (critical missing type)
- No `Grade` calculation/mapping entity
- No historical marks tracking across terms
- Incomplete attendance calculation fields
- Missing percentile/ranking computation data
- Incomplete teacher assignment relationships

---

## Screen-by-Screen Analysis

### 1. Principal Dashboard

**File:** `/src/screens/dashboard/PrincipalDashboard.tsx`  
**Status:** ✅ Implemented (UI only, mock data)  
**Purpose:** High-level metrics and trends for school leadership decision-making

#### Display Data Fields
- School name and logo
- **Metrics (4 KPIs):**
  - Total Students (count)
  - Attendance Percentage (calculated)
  - Average Marks (calculated)
  - Fees Collected (amount in currency)
  - Trend indicators (% change) for each metric

- **Charts Data:**
  - **Attendance Trend:** Monthly attendance % over 6 months
  - **Marks Distribution:** Student count by grade (A+, A, B, C, D)
  - **Fee Collection:** Amount breakdown by status (Paid, Pending, Overdue)

#### Calculations Required
| Field | Formula | Computed By |
|-------|---------|------------|
| Attendance % | (Present Days / Total Days) × 100 | Backend aggregation |
| Average Marks | Sum(All Student Marks) / Count(Students) | Backend aggregation |
| Trend % | ((Current - Previous) / Previous) × 100 | Backend comparison |
| Grade Distribution | Count(Students) grouped by Grade | Backend aggregation |
| Fee Collection Status | Group(Fee) by payment status | Database query |

#### Relationships & Entities Needed
- `Institution` (1) → School metadata
- `Academic Session` (1) → Current active session
- `Student` (n) → For attendance & marks aggregation
- `Attendance` (n) → For attendance % calculation
- `Marks` (n) → For average marks, grade distribution
- `Fee` (n) → For fee collection tracking
- `Class/Section` (optional) → For drill-down filtering

#### Filters & Sorting
- **Filter by:** Academic Session (required), Class (optional), Date Range (optional for trends)
- **Sorting:** N/A (dashboard metrics are sorted by business logic)

#### Read vs. Write Operations
| Operation | Type | Data |
|-----------|------|------|
| Load dashboard metrics | READ | Aggregated stats only |
| View attendance trend | READ | Historical attendance data |
| View marks distribution | READ | Student marks and grades |
| View fee collection | READ | Fee payment records |

#### Pagination Needs
None (dashboard shows aggregated summary only)

---

### 2. Student Results

**File:** `/src/screens/results/StudentResults.tsx`  
**Status:** ✅ Implemented (UI + mock data)  
**Purpose:** Individual student view of academic results with comparisons and trends

#### Display Data Fields
- Student details:
  - Student ID, Name, Class, Section, Roll Number, Academic Session
- **Results summary:**
  - Average Marks (calculated)
  - Overall Grade (calculated)
  - Attendance Percentage
  - Class Position (rank / total students)

- **Subject-wise marks table:**
  - Subject name
  - Marks (out of 100)
  - Percentage (calculated)
  - Grade (derived from marks)
  - Class Average (for comparison)

- **Charts:**
  - **Comparison Chart:** Student marks vs. class average by subject (bar chart)
  - **Performance Trend:** Average marks across 4 quarters (line chart)
  - **Percentile View:** Subject-wise performance as percentile bars

#### Calculations Required
| Field | Formula | Computed By |
|-------|---------|------------|
| Average Marks | Sum(All Subject Marks) / Count(Subjects) | Backend or Frontend |
| Percentage | (Marks / 100) × 100 | Frontend (simple) |
| Grade | Map(Marks) to grade scale (90+=A+, etc.) | Backend (grade table lookup) |
| Class Average | Sum(All Student Marks for Subject) / Count(Students) | Backend aggregation |
| Class Position | Rank(Student Total Marks) among all students | Backend sorting |
| Percentile | (Marks / 100) × 100 | Frontend calculation |

#### Relationships & Entities Needed
- `Student` (1) → Core entity
- `Academic Session` (1) → Session context
- `Class/Section` (1) → For class average comparison
- `Marks` (n) → Subject-wise marks records
- `Subject` (n) → Subject metadata
- `Attendance` (n) → For attendance % calculation
- **New Entity Needed:** `Grade Scale` (lookup table for mark-to-grade mapping)

#### Filters & Sorting
- **Filter by:** Academic Session, Class, Section
- **Sort by:** Subject name, Marks (ascending/descending)

#### Read vs. Write Operations
| Operation | Type | Data |
|-----------|------|------|
| Load student results | READ | Student marks, attendance, grades |
| View comparison data | READ | Class average marks |
| View performance trend | READ | Historical quarter-wise marks |
| View percentile | READ | Subject-wise percentile calculation |

#### Pagination Needs
None (single student, subject list typically <20 items)

---

### 3. Marks Entry

**File:** `/src/screens/marks/MarksEntry.tsx`  
**Status:** ✅ Implemented (UI + mock form)  
**Purpose:** Bulk marks entry with validation and batch operations

#### Display Data Fields
- **Form inputs:**
  - Student ID/Name/Roll Number (dropdown)
  - Subject (dropdown)
  - Marks (0-100 input)
  - Remarks (optional text)

- **Entered marks list (table):**
  - Student Name, Subject, Marks, Remarks
  - Delete action per row
  - Batch count indicator

#### Calculations Required
None (data entry screen, validation only)

#### Validation Rules
| Field | Rule | Behavior on Failure |
|-------|------|-------------------|
| Student | Required, must exist | Error message, focus field |
| Subject | Required, must exist | Error message, focus field |
| Marks | Required, 0-100 range | Error message, red border |
| Remarks | Optional | None |
| Duplicate | Check student-subject combo | Error toast, don't add |

#### Relationships & Entities Needed
- `Student` (n) → Dropdown options (for selected class/section)
- `Subject` (n) → Dropdown options (for selected class)
- `Class/Section` (implicit) → Filter students and subjects
- **New Entity:** `Marks` (insert records for batch save)
- **Optional:** `Examination` (associate marks with exam if applicable)

#### User Actions
| Action | Type | Data Written |
|--------|------|-------------|
| Add entry | CREATE | Single mark record (cached locally) |
| Delete entry | DELETE | Remove from local list |
| Save all | BULK INSERT | All entered marks to database |
| Clear form | RESET | Local form state only |

#### Filters & Sorting
- **Implicit Filter:** Class and Section (must be selected context)
- **Student list:** Sorted by roll number
- **Subject list:** Sorted by name or code

#### Pagination Needs
- **Student dropdown:** Paginate if >50 students (lazy load)
- **Entered marks table:** No pagination (temp local list, typically <100 entries)

---

### 4. Report Card

**File:** `/src/screens/report-card/ReportCard.tsx`  
**Status:** ✅ Implemented (UI + mock data)  
**Purpose:** Formal document view/print for student academic record

#### Display Data Fields
- **School branding:**
  - School Name, Logo
- **Student info:**
  - Student Name, Class, Section, Roll Number, Academic Session
- **Academic performance table:**
  - Subject, Marks (out of 100), Grade
- **Attendance summary:**
  - Days Present, Total Days, Attendance %
- **Summary boxes:**
  - Overall Grade, Class Position (rank/total)
- **Signature section:**
  - Class Teacher Name, Principal Name, Parent/Guardian (blank for signature)

#### Calculations Required
| Field | Formula | Computed By |
|-------|---------|------------|
| Attendance % | (Days Present / Total Days) × 100 | Backend pre-calculated |
| Grade | Map(Marks) to grade scale | Backend (lookup) |
| Overall Grade | Average grade from all subjects | Backend (calculation) |
| Position | Rank among all students | Backend (sorting) |

#### Relationships & Entities Needed
- `Institution` (1) → School details, branding
- `Student` (1) → Student info
- `Academic Session` (1) → Session context
- `Class/Section` (1) → Class info
- `Marks` (n) → Subject marks
- `Attendance` (n) → For attendance calculation
- `Teacher` (1) → Class teacher, principal names
- **Lookup:** `Grade Scale` (mark-to-grade mapping)

#### Read vs. Write Operations
| Operation | Type | Data |
|-----------|------|------|
| Load report card | READ | Student, marks, attendance, teacher details |
| Print | PRINT | Generate PDF or use browser print |
| Download PDF | EXPORT | PDF file generation |

#### Pagination Needs
None (single student record per report)

#### Print/Export Considerations
- **Print layout:** A4 page size, properly formatted for official document
- **PDF export:** Include school logo, signatures (placeholder)
- **No web elements:** Hide buttons in print view

---

### 5. Teacher Panel *(Pending Implementation)*

**File:** `/src/screens/teacher-panel/` (placeholder, .keep file only)  
**Status:** ❌ Not Implemented  
**Purpose:** Teacher-focused interface for class management and quick operations

#### Expected Display Data Fields (based on requirements)
- **Teacher's classes:**
  - Class Name, Section, Total Students, Class Teacher indicator
- **Quick actions:**
  - Mark attendance, Record marks, View results
- **Attendance log:**
  - Class, Date, Present/Absent count, Status indicator
- **Marks entry shortcuts:**
  - Recent subjects, Quick add button

#### Expected Calculations
| Field | Formula | Computed By |
|-------|---------|------------|
| Class Average | Sum(All Marks) / Count(Students) | Backend |
| Attendance Summary | Present/Absent counts by date | Backend aggregation |

#### Expected Relationships
- `Teacher` (1) → Current logged-in teacher
- `Class/Section` (n) → Teacher's assigned classes
- `Student` (n) → Students in each class
- `Marks` (n) → Subject marks for quick view
- `Attendance` (n) → Attendance records

#### Expected Operations
| Operation | Type | Data |
|-----------|------|------|
| Load assigned classes | READ | Teacher's class assignments |
| View attendance log | READ | Daily attendance records |
| Record marks (shortcut) | CREATE | Quick entry to marks screen |
| Mark attendance | CREATE | Bulk attendance entry |

---

### 6. Parent View *(Pending Implementation)*

**File:** `/src/screens/parent-view/` (placeholder, .keep file only)  
**Status:** ❌ Not Implemented  
**Purpose:** Read-only parent interface to monitor child's academic progress

#### Expected Display Data Fields
- **Student performance dashboard:**
  - Student Name, Class, Section
  - Current marks (all subjects)
  - Attendance percentage
  - Overall grade and position
- **Performance trends:**
  - Charts showing quarter-wise average marks
  - Attendance trend (monthly)
  - Subject-wise comparison
- **Performance alerts:**
  - Low marks warning, Attendance warning, Improvement notice

#### Expected Calculations
| Field | Formula | Computed By |
|-------|---------|------------|
| Average Marks | Sum(All Subject Marks) / Count(Subjects) | Backend |
| Attendance % | (Present Days / Total Days) × 100 | Backend |
| Grade | Map(Average Marks) to grade scale | Backend |
| Trend Alert | Compare current vs. previous term | Backend logic |

#### Expected Relationships
- `Parent` (1) → Current logged-in parent
- `Student` (n) → Parent's children (read-only)
- `Marks` (n) → Child's marks (read-only)
- `Attendance` (n) → Child's attendance (read-only)
- `Academic Session` (1) → Current session context

#### Expected Operations
| Operation | Type | Data |
|-----------|------|------|
| Load child results | READ | Student marks, attendance, grades |
| View performance trends | READ | Historical marks and attendance |
| View alerts | READ | Performance warnings |

#### Access Control
- **Visibility:** Child's data only (filtered by parent-student relationship)
- **Restrictions:** No edit, delete, or export operations

---

## Data Entity Mapping

### Existing Entities (from types/index.ts)
| Entity | Fields | Used By Screens | Status |
|--------|--------|-----------------|--------|
| Institution | id, name, type, logo, address, contact, email, enabledModules | All | ✅ Complete |
| AcademicSession | id, name, startDate, endDate, isCurrent | All | ✅ Complete |
| Class | id, name, academicSessionId, sections[] | All | ✅ Complete |
| Section | id, name, classId, capacity, classTeacherId | All | ✅ Complete |
| Subject | id, name, code, classId | Marks Entry, Student Results, Report Card | ✅ Complete |
| Student | id, admissionNumber, firstName, lastName, fullName, dateOfBirth, gender, address, city, state, pincode, email, phone, admissionDate, academicSessionId, classId, sectionId, rollNumber, status, parentId, photo | All | ✅ Complete |
| Parent | id, fatherName, motherName, guardianName, contact info, address, studentIds, feePayer, emergencyContact, restrictedNote | Parent View (pending) | ✅ Complete |
| Teacher | id, employeeId, firstName, lastName, fullName, email, phone, dateOfBirth, gender, joiningDate, qualification, experience, departmentId, designationId, subjects[], address, status, photo | Report Card, Teacher Panel | ⚠️ Partial (missing designation, subject mapping) |
| Attendance | id, studentId, date, status, remarks, markedBy, markedAt | Principal Dashboard, Student Results, Report Card, Parent View | ✅ Complete |
| Fee | id, studentId, academicSessionId, totalAmount, paidAmount, pendingAmount, dueDate, status, installments[] | Principal Dashboard | ✅ Complete |
| Examination | id, name, academicSessionId, examType, startDate, endDate, classIds[], status | Optional for marks context | ✅ Complete |

### Missing/Incomplete Entities

#### 1. **Marks** ⚠️ CRITICAL MISSING
```typescript
export interface Marks {
  id: string;
  studentId: string;
  subjectId: string;
  examinationId?: string;  // Optional: link to exam
  classId: string;         // For context
  academicSessionId: string;
  marks: number;           // Raw score (0-100)
  percentage?: number;     // Auto-calculated
  grade?: string;          // Auto-calculated or selected
  remarks?: string;        // Teacher comments
  createdBy: string;       // Teacher ID
  createdAt: string;       // ISO timestamp
  updatedAt?: string;
}
```
- **Used by:** All 6 screens
- **Priority:** CRITICAL
- **Relationships:** student, subject, examination, teacher
- **Indexes needed:** studentId, classId, academicSessionId, examinationId

#### 2. **GradeScale** ⚠️ MISSING
```typescript
export interface GradeScale {
  id: string;
  institutionId: string;
  academicSessionId?: string;  // Institution-wide or session-specific
  gradeLabel: string;          // 'A+', 'A', 'B', etc.
  minMarks: number;            // Minimum marks for this grade
  maxMarks: number;            // Maximum marks for this grade
  description?: string;        // 'Excellent', 'Very Good', etc.
  sortOrder: number;           // For sorting in UI
}
```
- **Used by:** Principal Dashboard, Student Results, Report Card, Parent View
- **Purpose:** Lookup table for mark-to-grade conversion
- **Priority:** HIGH
- **Indexes needed:** institutionId, gradeLabel

#### 3. **StudentAttendanceSummary** ⚠️ OPTIMIZATION
```typescript
export interface StudentAttendanceSummary {
  id: string;
  studentId: string;
  academicSessionId: string;
  month?: number;           // If monthly summary
  daysPresent: number;
  daysAbsent: number;
  daysLate: number;
  daysHalfDay: number;
  daysLeave: number;
  daysHoliday: number;
  attendancePercentage: number;  // Calculated
  lastUpdated: string;
}
```
- **Used by:** Principal Dashboard (aggregated), Student Results, Report Card, Parent View
- **Purpose:** Pre-calculated summary to avoid expensive queries
- **Priority:** MEDIUM (optimization)
- **Indexes needed:** studentId, academicSessionId, month

#### 4. **StudentRanking** ⚠️ MISSING (for position/rank)
```typescript
export interface StudentRanking {
  id: string;
  studentId: string;
  examinationId?: string;        // Exam-specific or overall
  academicSessionId: string;
  rank: number;                  // Position in class
  totalStudentsInClass: number;
  scorePercentage: number;       // For tie-breaking
  lastUpdated: string;           // Recalculated after marks entry
}
```
- **Used by:** Student Results, Report Card, Parent View
- **Purpose:** Rank/position calculation
- **Priority:** MEDIUM
- **Indexes needed:** studentId, academicSessionId, examinationId

#### 5. **TeacherAssignment** ⚠️ ENHANCEMENT
Extend `Teacher` or create new entity:
```typescript
export interface TeacherAssignment {
  id: string;
  teacherId: string;
  academicSessionId: string;
  classIds: string[];            // Classes teacher teaches
  classTeacherId?: string;        // If class teacher role
  subjects: Array<{
    subjectId: string;
    classIds: string[];          // Subject taught in which classes
  }>;
  startDate: string;
  endDate?: string;              // If assignment ends mid-session
}
```
- **Used by:** Teacher Panel
- **Purpose:** Track which teacher teaches which class/subject
- **Priority:** MEDIUM
- **Indexes needed:** teacherId, academicSessionId

---

## API Contracts (Backend Endpoints Required)

### For Principal Dashboard
```
GET /api/v1/dashboard/metrics?academicSessionId=&classId=&dateRange=
  Response: { totalStudents, attendancePercentage, averageMarks, feesCollected }

GET /api/v1/analytics/attendance-trend?academicSessionId=
  Response: [{ month, percentage }, ...]

GET /api/v1/analytics/marks-distribution?academicSessionId=
  Response: [{ grade, count }, ...]

GET /api/v1/analytics/fee-collection?academicSessionId=
  Response: [{ status, amount }, ...]
```

### For Student Results
```
GET /api/v1/students/:studentId/results?academicSessionId=
  Response: { studentData, marks[], attendancePercentage, overallGrade, position }

GET /api/v1/students/:studentId/marks/comparison?academicSessionId=&classId=
  Response: [{ subject, studentMarks, classAverage }, ...]

GET /api/v1/students/:studentId/performance-trend?academicSessionId=
  Response: [{ term, average }, ...]
```

### For Marks Entry
```
GET /api/v1/classes/:classId/sections/:sectionId/students?academicSessionId=
  Response: [{ id, name, rollNumber }, ...]

GET /api/v1/classes/:classId/subjects?academicSessionId=
  Response: [{ id, name }, ...]

POST /api/v1/marks/batch
  Request: { marks: [{ studentId, subjectId, marks, remarks }, ...] }
  Response: { created: n, errors: [] }

POST /api/v1/marks
  Request: { studentId, subjectId, marks, remarks }
  Response: { id, ... }
```

### For Report Card
```
GET /api/v1/report-card/:studentId?academicSessionId=
  Response: { 
    studentData, 
    marks[], 
    attendance, 
    overallGrade, 
    position, 
    classTeacher, 
    principal 
  }
```

### For Teacher Panel (Pending)
```
GET /api/v1/teachers/:teacherId/assigned-classes?academicSessionId=
  Response: [{ classId, sectionId, totalStudents }, ...]

GET /api/v1/attendance-log?classId=&dateFrom=&dateTo=
  Response: [{ date, present, absent, lateCount }, ...]
```

### For Parent View (Pending)
```
GET /api/v1/parents/:parentId/children?academicSessionId=
  Response: [{ studentId, name, class, results }, ...]

GET /api/v1/parents/:parentId/children/:studentId/results?academicSessionId=
  Response: { marks[], attendance, grade, alerts }
```

---

## Data Flow & Access Patterns

### Principal Dashboard Flow
```
Institution → AcademicSession (current)
           → Students (filtered)
                    → Attendance (aggregated by date)
                    → Marks (for avg and grade distribution)
                    → Fee (grouped by status)
```
**Access Pattern:** Bulk read, pre-aggregated data optimal

### Student Results Flow
```
Student → AcademicSession
        → Marks (by subject)
              → Grade (via lookup)
              → Subject metadata
              → Attendance (daily records)
        → Class context (for average comparison)
              → Marks (all students, same subject/exam)
```
**Access Pattern:** Single-record read + related aggregations

### Marks Entry Flow
```
Class/Section → Students (dropdown)
             → Subjects (dropdown)
                  ↓
             Marks (insert batch)
                  ↓
             GradeScale (lookup for grade assignment)
                  ↓
             StudentRanking (recalculate if needed)
```
**Access Pattern:** Batch insert with cascade calculations

### Report Card Flow
```
Student → Marks (all subjects)
       → Attendance (sum present/absent)
       → GradeScale (lookup)
       → Teacher (class teacher, principal)
       → Institution (branding)
```
**Access Pattern:** Read-only, single document generation

---

## Filtering, Sorting, and Pagination Strategy

### Principal Dashboard
- **Filter:** Academic Session (required), Class (optional), Date Range (optional)
- **Sort:** N/A (computed metrics)
- **Pagination:** N/A (summary view)

### Student Results
- **Filter:** Academic Session, Class, Subject (optional in results view)
- **Sort:** By subject name, marks (ascending/descending toggle)
- **Pagination:** N/A (typically <20 subjects)

### Marks Entry
- **Filter:** Class, Section (required context), Subject (dropdown)
- **Sort:** Student list by roll number; subjects by name
- **Pagination:** Yes if >50 students (lazy-load dropdown)

### Report Card
- **Filter:** Student ID (required), Academic Session
- **Sort:** N/A (formal document, fixed layout)
- **Pagination:** N/A (single-page or multi-page print)

### Teacher Panel (Pending)
- **Filter:** Academic Session, Class (optional for multi-class teachers)
- **Sort:** Class by name, students by roll number
- **Pagination:** Yes for student lists if >50

### Parent View (Pending)
- **Filter:** Academic Session, Child (if multiple children)
- **Sort:** Subject by name in results view
- **Pagination:** N/A (single child summary)

---

## Data Validation & Business Rules

### Marks Entry Validation
| Rule | Enforcement | Error Handling |
|------|------------|----------------|
| Marks range 0-100 | Frontend + Backend | Reject with error message |
| Student-Subject combo unique | Backend | Reject duplicate entry |
| Subject assigned to class | Backend | Prevent entry if subject not in curriculum |
| Student enrolled in class | Backend | Prevent marks for non-enrolled student |
| Marks entered before deadline | Backend | Warning if past exam date (optional) |

### Grade Assignment
| Rule | Enforcement | Error Handling |
|------|------------|----------------|
| Grade scale exists for session | Backend | Use default if not configured |
| Mark-grade mapping consistent | Backend | Auto-calculate on marks change |
| Grade never null | Backend | Assign default 'F' or 'Incomplete' |

### Attendance Calculation
| Rule | Enforcement | Error Handling |
|------|------------|----------------|
| Holiday not counted as absence | Backend | Filter holidays from calculation |
| Leave marked explicitly | Backend | Mark as 'leave' status, not absence |
| Attendance % accurate | Backend | Recalculate on attendance change |

### Report Card Access
| Rule | Enforcement | Error Handling |
|------|------------|----------------|
| Student data visible to: student, parent, teacher, admin | Backend (ACL) | 403 Forbidden if unauthorized |
| Report card finalized (read-only) | Backend | No edit after publication |

---

## Summary: Missing Data Entities & Priority

| Entity | Priority | Complexity | Impact |
|--------|----------|-----------|--------|
| **Marks** | 🔴 CRITICAL | Low | Blocks all academic screens |
| **GradeScale** | 🟠 HIGH | Low | Grade calculation depends on this |
| **StudentRanking** | 🟡 MEDIUM | Medium | Rank/position display |
| **StudentAttendanceSummary** | 🟡 MEDIUM | Medium | Performance optimization |
| **TeacherAssignment** | 🟡 MEDIUM | Medium | Teacher Panel implementation |

---

## Recommendations for Phase 3

1. **Define Marks entity immediately** – It's blocking all academic screens. Decide on:
   - Exam association (optional or required?)
   - Grade auto-calculation vs. manual entry?
   - Marks history/versioning needed?

2. **Create GradeScale lookup** – Allow per-institution, per-session grade scales for flexibility.

3. **Build batch Marks API** – MarksEntry screen requires efficient bulk insert with grade calculation.

4. **Design TeacherAssignment** – Needed for Teacher Panel; impacts role-based access control.

5. **Plan StudentRanking recalculation** – Decide: real-time, post-exam, or on-demand?

6. **Optimize with aggregation queries** – Principal Dashboard queries need pre-aggregated summaries or efficient database views.

---

## Appendix: Field Mapping Reference

### Principal Dashboard Fields → Backend Data
```
Total Students       ← COUNT(Student WHERE classId IN (...) AND status='active')
Attendance %         ← AGGREGATED(Attendance.status='present') / COUNT(Attendance)
Average Marks        ← AVG(Marks.marks) across all students/subjects
Fees Collected       ← SUM(Fee.paidAmount)
Trend %              ← Compare previous period to current
Grade Distribution   ← GROUP BY GradeScale.gradeLabel, COUNT(Student)
```

### Student Results Fields → Backend Data
```
Average Marks        ← AVG(Marks.marks) for student across subjects
Overall Grade        ← LOOKUP(GradeScale WHERE minMarks <= AVG ≤ maxMarks)
Attendance %         ← SUM(days present) / total days
Position             ← SELECT RANK() FROM StudentRanking
Subject Marks        ← SELECT Marks WHERE studentId = ? AND subject IN (...)
Class Average        ← AVG(Marks.marks) FOR subject FROM all students
Performance Trend    ← TIME_SERIES(Marks) grouped by term/quarter
```

### Report Card Fields → Backend Data
```
All fields same as Student Results + Teacher/Principal names from Institution/Teacher entities
Attendance detail    ← Days present, absent, calculated %
Signatures           ← Placeholder (manual or digital signature integration later)
```

---

**Document Version:** 1.0  
**Next Review:** After Phase 3 Backend Schema Design  
**Owner:** Development Team  
**Last Updated:** 2024-11-25
