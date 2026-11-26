# Aurved Admin - Backend Contract Guide

**Version:** 1.0  
**Created:** 2024-11-26  
**Purpose:** Complete backend specification for implementation without ambiguity  
**Status:** Ready for Development  

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Data Model & Schema](#data-model--schema)
3. [API Specification](#api-specification)
4. [Data Models by Screen](#data-models-by-screen)
5. [Field Usage & Validation](#field-usage--validation)
6. [Authentication & Authorization](#authentication--authorization)
7. [File Handling](#file-handling)
8. [Performance & Scaling](#performance--scaling)
9. [Implementation Checklist](#implementation-checklist)
10. [Quick Reference](#quick-reference)

---

# 1. Executive Summary

## Project Overview

Aurved Admin is a comprehensive academic management system for schools and institutions, providing features for student enrollment, marks entry, attendance tracking, report card generation, and dashboard analytics.

**Key Characteristics:**
- Multi-tenant architecture (single Institution with multi-campus support)
- Academic lifecycle management (enrollment → marks → results → reports)
- Role-based access control (Admin, Teacher, Parent, Student)
- RESTful API with JWT authentication
- PostgreSQL relational database

## Key Principles

1. **Data Minimisation**: Every field serves at least one screen's requirement
2. **RESTful Design**: Standard HTTP methods, resource-oriented endpoints
3. **JWT Authentication**: Stateless tokens for scalability
4. **Soft Deletes**: All transactional records marked deleted, never purged
5. **Audit Trails**: All writes tracked with user, timestamp, and change data
6. **Performance First**: Indexed queries, cached aggregates, batch operations
7. **Multi-Tenant Isolation**: Strict data boundaries by institution

## Success Criteria

✅ Dashboard loads < 800ms with real-time metrics  
✅ Marks batch entry (1000 records) completes in < 2 seconds  
✅ All endpoints include authorization checks  
✅ Soft-deleted records excluded from default queries  
✅ File uploads validated and scanned  
✅ API responses follow standardized envelope  
✅ Error messages actionable and specific  

---

# 2. Data Model & Schema

## Entity-Relationship Overview

```
Institution (1) ──has──> AcademicSession (n)
           ├──has──> Class (n) ──contains──> Section (n) ──enrolls──> Student (n)
           ├──has──> Staff (n) ──assigned_to──> Section (n)
           ├──has──> Grade Scale (n)
           ├──defines──> Designation (n)
           └──has──> Department (n)

Student (1) ──earns──> Marks (n)
         ├──has──> Attendance (n)
         └──owes──> Fee (n) ──divides_into──> FeeInstallment (n)

Academic Session ──has──> Examination (n) ──covers──> ExaminationSubject (n)
                        ──covers──> Marks (n)

Staff ──teaches──> Subject (n) ──in──> Class (n)
     └──assigns──> Section (n)
```

## Core Tables

### INSTITUTION
Master entity defining school/college

| Field | Type | Constraints | Purpose |
|-------|------|-----------|---------|
| id | UUID | PK | Unique identifier |
| name | VARCHAR(255) | NOT NULL, UNIQUE | Institution name |
| type | ENUM | school \| college \| university | Classification |
| logo_url | VARCHAR(500) | Optional | Branding |
| address, city, state, pincode | TEXT/VARCHAR | Required | Location |
| phone, email, website | VARCHAR | Required for contact | Communication |
| registration_number | VARCHAR(100) | Optional | Government ID |
| board_affiliation | VARCHAR(100) | Optional | CBSE, ICSE, etc. |
| enabled_modules | TEXT[] | Default: all | Feature flags |
| created_by, created_at, updated_by, updated_at | UUID/TIMESTAMP | Audit | Tracking |

### ACADEMIC_SESSION
Temporal scope (academic year, term)

| Field | Type | Key Details |
|-------|------|------------|
| id | UUID | PK |
| institution_id | UUID | FK to Institution |
| name | VARCHAR(100) | "2024-2025", unique per institution |
| start_date, end_date | DATE | Valid date range |
| is_current | BOOLEAN | Only one TRUE per institution |
| status | ENUM | upcoming \| active \| completed \| cancelled |
| term_number | INT | Optional: 1, 2, 3 |

### CLASS
Grade/standard (Class X, Class XI, Grade 1, etc.)

| Field | Type | Key Details |
|-------|------|------------|
| id | UUID | PK |
| institution_id | UUID | FK |
| academic_session_id | UUID | FK |
| name, code | VARCHAR | "Class X", "X" |
| level | INT | 1-12 for school |
| curriculum_type | VARCHAR | CBSE, ICSE, State Board |
| capacity | INT | Max students per section |
| deleted_at | TIMESTAMP | Soft delete marker |

### SECTION
Division within class (Class X-A, X-B)

| Field | Type | Key Details |
|-------|------|------------|
| id | UUID | PK |
| class_id | UUID | FK |
| name, code | VARCHAR | "A", "X-A" |
| capacity | INT | Max 50-60 students |
| class_teacher_id | UUID | FK to Staff |
| deleted_at | TIMESTAMP | Soft delete |

### SUBJECT
Academic subject taught in a class

| Field | Type | Key Details |
|-------|------|------------|
| id | UUID | PK |
| class_id | UUID | FK |
| name, code | VARCHAR | "Mathematics", "MATH" |
| description | TEXT | Optional |
| credit_points | DECIMAL(3,1) | Optional |
| is_mandatory | BOOLEAN | Required for all students |
| deleted_at | TIMESTAMP | Soft delete |

### STUDENT
Individual student record

| Field | Type | Constraints | Purpose |
|-------|------|-----------|---------|
| id | UUID | PK | Unique ID |
| institution_id | UUID | FK | Multi-tenant |
| admission_number | VARCHAR(50) | UNIQUE per inst | Official ID |
| first_name, last_name | VARCHAR(100) | Letters/spaces/hyphens only | Name components |
| full_name | VARCHAR(200) | Computed | Display |
| date_of_birth | DATE | Past date, age 5-25 years | Age validation |
| gender | ENUM | male \| female \| other | Classification |
| blood_group | VARCHAR(5) | A+ \| A- \| B+ \| O+, etc. | Optional, health |
| address | TEXT | 10-500 chars | Required location |
| city, state, pincode | VARCHAR | Required | Location details |
| email | VARCHAR(255) | UNIQUE per inst, optional | Communication |
| phone | VARCHAR(20) | 7-15 digits, optional | Emergency contact |
| admission_date | DATE | Within session range | Enrollment date |
| academic_session_id | UUID | FK | Current session |
| class_id, section_id | UUID | FK | Enrollment |
| roll_number | VARCHAR(20) | UNIQUE per section | Class order |
| parent_id | UUID | FK | Required |
| status | ENUM | active \| inactive \| transferred \| graduated | Record state |
| photo_url | VARCHAR(500) | Optional | Identification |
| created_by, updated_by, deleted_at | UUID/TIMESTAMP | Audit | Tracking |

### STAFF
Teachers and administrative staff

| Field | Type | Key Details |
|-------|------|------------|
| id | UUID | PK |
| institution_id | UUID | FK |
| employee_id | VARCHAR(50) | UNIQUE per institution |
| first_name, last_name, full_name | VARCHAR | Name |
| email | VARCHAR(255) | UNIQUE |
| phone | VARCHAR(20) | Required |
| date_of_birth | DATE | Age 18-70 years |
| gender | ENUM | male \| female \| other |
| joining_date | DATE | Required, <= today |
| designation_id | UUID | FK to Designation |
| department_id | UUID | FK to Department |
| qualification | TEXT | "B.Ed, M.Sc" |
| experience_years | INT | 0+ |
| status | ENUM | active \| inactive \| on_leave \| resigned |
| deleted_at | TIMESTAMP | Soft delete |

### PARENT
Parent/guardian contact information

| Field | Type | Requirement | Notes |
|-------|------|-----------|-------|
| id | UUID | PK | Unique ID |
| institution_id | UUID | FK | Multi-tenant |
| father_name, mother_name, guardian_name | VARCHAR | At least one required | Guardian identity |
| father_phone, mother_phone, guardian_phone | VARCHAR | If parent filled | 7-15 digits |
| father_email, mother_email | VARCHAR | Optional | Communication |
| address | TEXT | Required | Mailing |
| fee_payer | ENUM | Optional | father \| mother \| guardian |
| emergency_contact_name | VARCHAR | Conditional | If provided, phone required |
| emergency_contact_phone | VARCHAR | Conditional | 7-15 digits |
| contact_preference | ENUM | Optional | call \| sms \| whatsapp \| email |
| restricted_note | TEXT | Optional | Custody restrictions |
| deleted_at | TIMESTAMP | Soft delete | Hidden from lists |

### EXAMINATION
Exam configuration (Midterm, Final, Unit Test, etc.)

| Field | Type | Key Details |
|-------|------|------------|
| id | UUID | PK |
| institution_id | UUID | FK |
| academic_session_id | UUID | FK |
| name | VARCHAR(100) | "Midterm Exam", unique per session |
| exam_type | ENUM | unit_test \| midterm \| final \| practical |
| start_date, end_date | DATE | Valid range |
| status | ENUM | upcoming \| ongoing \| completed \| cancelled |
| total_marks | INT | Default 100 |
| passing_marks | INT | Default 35 |
| deleted_at | TIMESTAMP | Soft delete |

### MARKS ⭐ CRITICAL ENTITY
Student marks in subjects

| Field | Type | Constraints | Purpose |
|-------|------|-----------|---------|
| id | UUID | PK | Unique record |
| institution_id, student_id, subject_id | UUID | FK | Relationships |
| examination_id | UUID | Optional FK | Exam association |
| academic_session_id, class_id, section_id | UUID | FK | Context |
| marks_obtained | DECIMAL(5,2) | 0 to total_marks | Score |
| total_marks | INT | Default 100 | Out of |
| percentage | DECIMAL(5,2) | Computed (marks/total*100) | Percentage |
| grade | VARCHAR(10) | Computed from grade scale | A+, A, B, C, D, F |
| teacher_remarks | TEXT | Optional | Feedback |
| entered_by | UUID | FK to Staff | Accountability |
| marked_date | DATE | Required | Entry timestamp |
| UNIQUE | (student_id, subject_id, examination_id, academic_session_id) | No duplicates | Prevents re-entry |
| created_by, updated_by, deleted_at | UUID/TIMESTAMP | Audit | Tracking |

### ATTENDANCE
Daily attendance records

| Field | Type | Key Details |
|-------|------|------------|
| id | UUID | PK |
| institution_id, student_id, section_id | UUID | FK |
| academic_session_id | UUID | FK |
| date | DATE | No future dates |
| status | ENUM | present \| absent \| late \| half_day \| on_leave \| holiday \| sick_leave |
| teacher_remarks | TEXT | Optional |
| marked_by | UUID | FK to Staff |
| marked_at | TIMESTAMP | When marked |
| UNIQUE | (student_id, date, academic_session_id) | One per day | No duplicates |
| deleted_at | TIMESTAMP | Soft delete |

### FEE
Fee structure and payment tracking

| Field | Type | Key Details |
|-------|------|------------|
| id | UUID | PK |
| institution_id, student_id | UUID | FK |
| academic_session_id | UUID | FK |
| total_amount | DECIMAL(10,2) | Total obligation |
| paid_amount | DECIMAL(10,2) | Amount paid |
| pending_amount | DECIMAL(10,2) | Computed: total - paid |
| due_date | DATE | Payment deadline |
| status | ENUM | Computed: paid \| pending \| overdue \| partial |
| installments | JSONB/Array | Installment breakdown |
| deleted_at | TIMESTAMP | Soft delete |

### GRADE_SCALE
Lookup table: marks to grade mapping

| Field | Type | Key Details |
|-------|------|------------|
| id | UUID | PK |
| institution_id | UUID | FK |
| academic_session_id | UUID | Optional FK (NULL = default) |
| grade_label | VARCHAR(10) | A+, A, B, C, D, F |
| min_marks | DECIMAL(5,2) | Minimum score for grade |
| max_marks | DECIMAL(5,2) | Maximum score for grade |
| description | VARCHAR(100) | Excellent, Very Good, etc. |
| sort_order | INT | For UI ordering |
| UNIQUE | (institution_id, academic_session_id, grade_label) | Per institution |

### USER
Authentication and authorization

| Field | Type | Key Details |
|-------|------|------------|
| id | UUID | PK |
| institution_id | UUID | FK |
| username | VARCHAR(100) | UNIQUE per institution |
| email | VARCHAR(255) | UNIQUE globally |
| password_hash | VARCHAR(255) | Bcrypt with salt 12 |
| user_type | ENUM | staff \| student \| parent \| admin |
| role | VARCHAR(50) | principal \| teacher \| student \| parent \| admin |
| staff_id, student_id, parent_id | UUID | Optional FK | Type-specific |
| status | ENUM | active \| inactive \| suspended \| disabled |
| last_login | TIMESTAMP | Last successful login |
| two_factor_enabled | BOOLEAN | Optional |
| deleted_at | TIMESTAMP | Soft delete |

### TEACHER_ASSIGNMENT
Maps teachers to classes/sections

| Field | Type | Key Details |
|-------|------|------------|
| id | UUID | PK |
| staff_id, section_id, academic_session_id | UUID | FK |
| is_class_teacher | BOOLEAN | Main teacher for section |
| start_date, end_date | DATE | Assignment period |
| UNIQUE | (staff_id, section_id, academic_session_id) | No duplicates |

### TEACHER_SUBJECT
Which teacher teaches which subject in which class

| Field | Type | Key Details |
|-------|------|------------|
| id | UUID | PK |
| staff_id, subject_id, class_id, academic_session_id | UUID | FK |
| UNIQUE | (staff_id, subject_id, class_id, academic_session_id) | No duplicates |

## Database Indexing Strategy

**Critical Indexes (P0):**
```sql
-- Student & Class filtering
CREATE INDEX idx_student_class_section ON student(class_id, section_id);
CREATE INDEX idx_student_institution_enrollment ON student(institution_id, admission_number);

-- Attendance queries (dashboard bottleneck)
CREATE INDEX idx_attendance_class_date ON attendance(class_id, date);
CREATE INDEX idx_attendance_student_date ON attendance(student_id, date);

-- Marks queries (dashboard & reports)
CREATE INDEX idx_marks_student_subject_exam ON marks(student_id, subject_id, examination_id);
CREATE INDEX idx_marks_institution_session ON marks(institution_id, academic_session_id);

-- Fee queries
CREATE INDEX idx_fee_student_session ON fee(student_id, academic_session_id);

-- Soft delete filtering (all queries include deleted_at IS NULL)
CREATE INDEX idx_active_students ON student(section_id) WHERE deleted_at IS NULL;
```

---

# 3. API Specification

## Base Configuration

| Property | Value |
|----------|-------|
| Base URL | `/api/v1` |
| Response Format | JSON envelope |
| Authentication | JWT Bearer token (Authorization header) |
| Timestamps | ISO 8601 (UTC) |
| Status Codes | Standard HTTP (200, 201, 400, 401, 403, 404, 409, 422, 500) |

## Standard Response Envelope

**Success (200/201):**
```json
{
  "success": true,
  "data": { /* resource or array */ },
  "meta": {
    "timestamp": "2024-11-26T10:30:45Z",
    "version": "1.0"
  }
}
```

**Paginated Success (200):**
```json
{
  "success": true,
  "data": [ /* array of resources */ ],
  "pagination": {
    "total": 150,
    "page": 1,
    "limit": 20,
    "offset": 0,
    "totalPages": 8,
    "hasNextPage": true,
    "hasPreviousPage": false
  },
  "meta": { "timestamp": "...", "version": "1.0" }
}
```

**Error (4xx/5xx):**
```json
{
  "success": false,
  "error": "Descriptive error message",
  "code": "ERROR_CODE",
  "details": { "field": "value", "issue": "details" }
}
```

## HTTP Status Codes

| Code | Usage | Example |
|------|-------|---------|
| 200 | Successful GET, PUT, PATCH | Student retrieved |
| 201 | Successful POST (create) | Student created |
| 204 | Successful DELETE | Student soft-deleted |
| 400 | Invalid request | Missing required field |
| 401 | No/invalid token | Token expired |
| 403 | Insufficient permissions | Teacher viewing admin data |
| 404 | Resource not found | Student ID not found |
| 409 | Conflict (duplicate/unique) | Admission number exists |
| 422 | Validation failed | Age out of range |
| 429 | Rate limit exceeded | Too many login attempts |
| 500 | Server error | Database connection failed |

## Authentication & Authorization

**All protected endpoints require:**
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**JWT Payload:**
```json
{
  "sub": "user_id_uuid",
  "email": "john@institution.com",
  "role": "teacher",
  "institutionId": "inst_uuid",
  "permissions": ["marks:read:own_classes", "marks:write:own_subjects"],
  "iat": 1734000000,
  "exp": 1734086400
}
```

## Endpoint Reference (Grouped by Resource)

### Authentication Endpoints

**POST /api/v1/auth/login** - User login
```
Request: { "email": "user@example.com", "password": "..." }
Response: 200 OK
{
  "accessToken": "...",
  "refreshToken": "...",
  "user": { "id", "email", "role", "name" }
}
```

**POST /api/v1/auth/refresh** - Refresh access token
```
Request: { "refreshToken": "..." }
Response: 200 OK { "accessToken": "...", "refreshToken": "..." }
```

**POST /api/v1/auth/logout** - Logout
```
Request: {}
Response: 200 OK { "message": "Logged out" }
```

### Institution Endpoints

**GET /api/v1/institutions** - List all institutions (admin only)
```
Query: limit=20, offset=0, search="DPS", type="school", status="active"
Response: Paginated list of institutions
Requires: role=admin
```

**GET /api/v1/institutions/{id}** - Get institution details
```
Response: Institution object with campuses, modules, branding
Requires: User in institution
```

**GET /api/v1/institutions/{id}/campuses** - List campuses
```
Response: Array of campus objects
Requires: User in institution
```

**GET /api/v1/institutions/{id}/metrics** - Dashboard metrics
```
Query: sessionId=uuid, classId=uuid (optional), dateRange=last_30_days
Response: 
{
  "metrics": {
    "totalStudents": 1250,
    "averageAttendance": 94.5,
    "averageMarks": 72.3,
    "totalFeeCollected": 4250000
  },
  "charts": {
    "attendanceTrend": { "type": "line", "labels": [], "datasets": [] },
    "marksDistribution": { "type": "bar", "labels": [], "datasets": [] }
  }
}
Requires: role=principal|admin
```

### Student Endpoints

**GET /api/v1/students** - List students with filtering
```
Query: 
  institutionId=uuid (required)
  sessionId=uuid (required)
  classId=uuid (optional)
  sectionId=uuid (optional)
  status=active|inactive|transferred|graduated (optional)
  search="name or admission number" (optional)
  limit=20, offset=0

Response: Paginated list of students
Requires: role=admin|teacher|principal (teacher sees own class only)
```

**POST /api/v1/students** - Create student
```
Request:
{
  "admissionNumber": "2024-00123",
  "firstName": "Arjun",
  "lastName": "Singh",
  "dateOfBirth": "2010-05-15",
  "gender": "male",
  "address": "123 Main St",
  "city": "Delhi",
  "state": "Delhi",
  "pincode": "110070",
  "admissionDate": "2024-11-01",
  "classId": "uuid",
  "sectionId": "uuid",
  "rollNumber": "5",
  "academicSessionId": "uuid",
  "parentId": "uuid"
}

Response: 201 Created - Student object with generated ID
Requires: role=admin|admission_officer
Validation:
  - Admission number unique per institution
  - Age 5-25 years
  - Class and section must exist and match
  - Parent must exist
```

**GET /api/v1/students/{studentId}** - Get student details
```
Response: Full student object
Requires: Student owner OR parent of student OR teacher/admin
```

**PUT /api/v1/students/{studentId}** - Update student
```
Request: Partial student object (only fields to update)
Response: 200 OK - Updated student
Immutable fields: admissionNumber, admissionDate, dateOfBirth
Requires: role=admin|admission_officer
```

**PATCH /api/v1/students/{studentId}/soft-delete** - Soft delete student
```
Request: { "reason": "Student transferred" }
Response: 200 OK - { "id", "status": "transferred", "deletedAt" }
Requires: role=admin|principal
```

**GET /api/v1/students/{studentId}/marks** - Get student's marks
```
Query: sessionId=uuid (optional), subjectId=uuid (optional)
Response: Array of mark records
Requires: Access permission to student
```

**GET /api/v1/students/{studentId}/attendance** - Get student's attendance
```
Query: sessionId=uuid, fromDate, toDate, status=present|absent|late
Response: Array with summary { totalDays, presentDays, attendance% }
Requires: Access permission
```

### Marks Endpoints

**POST /api/v1/marks** - Record single mark
```
Request:
{
  "studentId": "uuid",
  "subjectId": "uuid",
  "examinationId": "uuid",
  "marks": 85,
  "totalMarks": 100,
  "remarks": "Good performance"
}

Response: 201 Created - Marks object with computed grade & percentage
Requires: role=teacher|admin
Validation:
  - 0 <= marks <= totalMarks
  - Student active/transferred
  - Subject in student's class
  - Duplicate prevention (student-subject-exam)
```

**POST /api/v1/marks/batch** - Bulk marks entry
```
Request:
{
  "marks": [
    { "studentId", "subjectId", "marks", "totalMarks", "remarks" },
    ...
  ]
}

Response: 201 Created
{
  "created": 95,
  "failed": 5,
  "errors": [
    { "index": 2, "error": "Marks exceed max" },
    ...
  ]
}

Requires: role=teacher|admin
Transaction: All-or-nothing within reasonable limits
Performance: < 2 seconds for 1000 records
```

**PUT /api/v1/marks/{markId}** - Update mark
```
Request: Partial mark (marks, remarks, etc.)
Response: 200 OK - Updated mark
Requires: role=teacher|admin (teacher only own subjects)
```

**DELETE /api/v1/marks/{markId}** - Delete mark (soft)
```
Response: 204 No Content
Requires: role=admin
```

### Attendance Endpoints

**GET /api/v1/attendance** - List attendance records
```
Query: 
  sectionId=uuid (or classId)
  date=YYYY-MM-DD
  status=present|absent|late
  limit=100, offset=0

Response: Paginated attendance array
Requires: role=admin|teacher (own class only)|principal
```

**POST /api/v1/attendance** - Record single attendance
```
Request:
{
  "studentId": "uuid",
  "date": "2024-11-26",
  "status": "present",
  "remarks": ""
}

Response: 201 Created - Attendance object
Requires: role=teacher|admin (teacher own class only)
Validation:
  - No future dates
  - Duplicate prevention (student-date)
  - Within academic session dates
```

**POST /api/v1/attendance/batch** - Bulk attendance entry
```
Request:
{
  "sectionId": "uuid",
  "date": "2024-11-26",
  "attendance": [
    { "studentId", "status", "remarks" },
    ...
  ]
}

Response: 201 Created - { created, failed, errors }
Requires: role=teacher|admin
Performance: < 1.5 seconds for 500 records
```

### Results & Report Card Endpoints

**GET /api/v1/students/{studentId}/results** - Student results summary
```
Query: sessionId=uuid, examId=uuid (optional)
Response:
{
  "studentData": { ... },
  "results": [
    {
      "subjectId", "subjectName", "marks", "grade",
      "classAverage", "sectionAverage",
      "positionInClass", "performanceLevel"
    }
  ],
  "summary": {
    "totalMarksObtained": 650,
    "overallPercentage": 72.5,
    "overallGrade": "B",
    "positionInClass": 5,
    "attendancePercentage": 94.5
  }
}

Requires: Student owner OR parent OR teacher/admin
```

**GET /api/v1/report-card/{studentId}** - Generate/retrieve report card
```
Query: academicSessionId=uuid
Response: Formatted report data ready for PDF/print
{
  "institution": { ... },
  "student": { ... },
  "marks": [ ... ],
  "attendance": { ... },
  "summary": { ... }
}

Requires: Access permission
```

**POST /api/v1/students/{studentId}/report-card/export** - Export report card to PDF
```
Request: { "academicSessionId": "uuid", "format": "pdf" }
Response: 201 Created
{
  "fileId": "uuid",
  "downloadUrl": "/api/v1/files/uuid/download",
  "fileSize": 245000
}

Requires: role=teacher|admin|parent (own child)|student (self)
Performance: < 5 seconds for PDF generation
```

### File Endpoints

**POST /api/v1/students/{studentId}/profile-image** - Upload profile photo
```
Request: multipart/form-data { "file": <binary image> }
Response: 201 Created
{
  "fileId": "uuid",
  "urls": { "original": "...", "thumbnail": "..." },
  "dimensions": { "original": {}, "thumbnail": {} }
}

Validation:
  - Format: JPG, PNG only
  - Size: <= 2MB
  - MIME type verified
Requires: role=admin|parent (own child)|student (self)
```

**GET /api/v1/files/{fileId}/download** - Download file
```
Response: 200 OK - Binary file with proper headers
{
  Content-Type: original MIME type
  Content-Disposition: attachment; filename=...
  ETag: file_hash
  Cache-Control: private, max-age=31536000
}

Requires: Authorization (access check)
```

**DELETE /api/v1/files/{fileId}** - Delete file (soft)
```
Response: 204 No Content
Requires: role=admin
Cleanup: Hard-deleted after 90 days via background job
```

### Lookup & Reference Endpoints

**GET /api/v1/classes** - List classes
```
Query: institutionId=uuid, sessionId=uuid, limit=50
Response: Array of classes
Requires: User in institution
```

**GET /api/v1/classes/{classId}/sections** - List sections
```
Response: Array of sections with student counts
Requires: User access
```

**GET /api/v1/sections/{sectionId}/subjects** - List subjects
```
Response: Array of subjects for section
Requires: User access
```

**GET /api/v1/grade-scales** - List grade scales
```
Query: institutionId=uuid, sessionId=uuid (optional)
Response: Array of grade scale entries
Requires: User in institution
```

---

# 4. Data Models by Screen

## Screen 1: Principal Dashboard

**Purpose:** Aggregate institution metrics and trends

**Data Fetched:**
```json
{
  "institutionId": "uuid",
  "institutionName": "Delhi Public School",
  "asOfDate": "2024-11-26T10:30:45Z",
  "metrics": {
    "totalStudents": 1250,
    "totalStaff": 125,
    "totalSections": 30,
    "attendancePercentageToday": 94.2,
    "attendancePercentage30Day": 93.8,
    "averageMarks": 72.3,
    "totalFeesCollected": 4250000,
    "totalFeesPending": 350000,
    "overdueFeesCount": 45
  },
  "attendanceTrend": [
    {
      "date": "2024-11-25",
      "dayOfWeek": "Monday",
      "attendancePercentage": 92.1,
      "presentCount": 1180,
      "absentCount": 70
    }
  ],
  "marksDistribution": [
    {
      "gradeRange": "A+ (90-100)",
      "count": 120,
      "percentage": 9.6
    }
  ],
  "feeCollection": [
    { "status": "collected", "amount": 4250000, "count": 1150, "percentage": 90 },
    { "status": "pending", "amount": 350000, "count": 100, "percentage": 10 }
  ]
}
```

**Calculations:**
- Attendance % = (Present + Late) / (Present + Absent + Late) × 100
- Average Marks = Sum(all_marks) / Count(all_marks)
- Trend comparison = ((Current - Previous) / Previous) × 100

**Caching:** 1-hour TTL, invalidated on attendance/marks/fee write

## Screen 2: Student Results

**Purpose:** Display individual student academic performance

**Data Fetched:**
```json
{
  "studentName": "Arjun Singh",
  "className": "Class X",
  "sectionName": "Section A",
  "academicSessionName": "2024-2025",
  "results": [
    {
      "subjectName": "English",
      "marks": 85,
      "percentage": 85.0,
      "grade": "A",
      "classAverage": 72.0,
      "sectionAverage": 70.5,
      "performanceLevel": "above_average"
    }
  ],
  "summary": {
    "totalMarksObtained": 650,
    "totalMaxMarks": 900,
    "overallPercentage": 72.2,
    "overallGrade": "B",
    "passFailStatus": "pass",
    "positionInClass": 12,
    "totalStudentsInClass": 50,
    "percentileRank": 76.0,
    "attendancePercentage": 94.5,
    "presentDays": 189,
    "absentDays": 10
  }
}
```

**Filters:** Academic session, Class, Section, Exam

## Screen 3: Marks Entry

**Purpose:** Batch marks entry with validation

**UI State:**
```json
{
  "classId": "uuid",
  "sectionId": "uuid",
  "academicSessionId": "uuid",
  "examId": "uuid",
  "marksConfiguration": [
    {
      "subjectId": "uuid",
      "subjectName": "Mathematics",
      "maxMarks": 100,
      "passingMarks": 35,
      "isCompulsory": true,
      "isCompleted": false
    }
  ],
  "entries": [
    {
      "studentId": "uuid",
      "studentName": "Arjun Singh",
      "rollNumber": "5",
      "entries": [
        {
          "subjectId": "uuid",
          "subjectName": "Mathematics",
          "maxMarks": 100,
          "marks": 85,
          "isValid": true,
          "status": "validated"
        }
      ]
    }
  ]
}
```

**Batch Operations:**
- Apply all: Same marks to all students in subject
- Copy previous: From last exam
- Clear and re-enter: Delete all and start fresh

## Screen 4: Report Card

**Purpose:** Formal document printable on A4 size

**Data Fetched:**
```json
{
  "institution": {
    "name": "Delhi Public School",
    "logo": "...",
    "address": "Vasant Kunj, New Delhi",
    "affiliation": "CBSE"
  },
  "student": {
    "fullName": "Arjun Singh",
    "rollNumber": "5",
    "className": "Class X",
    "sectionName": "Section A"
  },
  "marks": [
    {
      "subject": "English",
      "marks": 85,
      "maxMarks": 100,
      "grade": "A"
    }
  ],
  "summary": {
    "overallGrade": "B",
    "attendancePercentage": 94.5,
    "positionInClass": 12
  },
  "signatures": {
    "classTeacherName": "Mr. Ravi Kumar",
    "principalName": "Dr. Sharma"
  }
}
```

**Print Layout:** A4 (210mm × 297mm), portrait, 15mm margins

## Screen 5: Teacher Panel

**Purpose:** Teacher-specific dashboard and quick operations

**Data Fetched:**
```json
{
  "assignedClasses": [
    {
      "className": "Class X",
      "sectionName": "Section A",
      "studentCount": 48,
      "subjects": [
        { "subjectId": "uuid", "subjectName": "Mathematics" }
      ]
    }
  ],
  "recentAttendanceLog": [
    {
      "date": "2024-11-26",
      "presentCount": 48,
      "absentCount": 0,
      "status": "complete"
    }
  ]
}
```

## Screen 6: Parent View

**Purpose:** Child progress monitoring (read-only)

**Data Fetched:**
```json
{
  "children": [
    {
      "studentName": "Arjun Singh",
      "className": "Class X",
      "results": { /* marks, grades, position */ },
      "attendance": { /* attendance % */ }
    }
  ]
}
```

---

# 5. Field Usage & Validation

## Master Field Inventory

### Student Fields

| Field | Required | Type | Validation | Used By |
|-------|----------|------|-----------|---------|
| admissionNumber | ✅ | VARCHAR(50) | Unique per inst, pattern \d+ | All screens |
| firstName | ✅ | VARCHAR(100) | 2-100 chars, letters/spaces/hyphens | All screens |
| dateOfBirth | ✅ | DATE | Past date, age 5-25 years | Results, Report Card |
| gender | ✅ | ENUM | male \| female \| other | Report Card |
| address | ✅ | TEXT | 10-500 chars | Report Card, ParentView |
| city, state, pincode | ✅ | VARCHAR | City: letters/spaces; Pincode: 5-10 alphanumeric | Location display |
| email | ❌ | VARCHAR(255) | Valid email, unique per inst | Communication |
| phone | ❌ | VARCHAR(20) | 7-15 digits, normalized | Emergency contact |
| classId, sectionId | ✅ | UUID | Must exist, section in class | All screens |
| rollNumber | ❌ | VARCHAR(20) | 1-20 chars, unique per section | Marks Entry, Results |
| parentId | ✅ | UUID | Parent must exist | Communication, Fee |
| photo | ❌ | VARCHAR(500) | Valid image URL or base64 | Report Card |
| status | ✅ | ENUM | active \| inactive \| transferred \| graduated | Filtering |

### Parent Fields

| Field | Required | Type | Validation | Usage |
|-------|----------|------|-----------|-------|
| fatherName | Conditional | VARCHAR(100) | 2-100 chars if present | Contact |
| fatherPhone | Conditional | VARCHAR(20) | 7-15 digits if father filled | Communication |
| motherName | Conditional | VARCHAR(100) | 2-100 chars if present | Contact |
| address | ✅ | TEXT | 10-500 chars | Mailing |
| feePayer | ❌ | ENUM | father \| mother \| guardian | Fee receipts |
| restrictedNote | ❌ | TEXT | Max 500 chars | Custody restrictions |

### Marks Fields

| Field | Required | Type | Validation | Usage |
|-------|----------|------|-----------|-------|
| studentId | ✅ | UUID | Active/transferred | Identification |
| subjectId | ✅ | UUID | In student's class | Subject filtering |
| examinationId | ❌ | UUID | Optional | Exam association |
| marks | ✅ | DECIMAL(5,2) | 0 to maxMarks | Scoring |
| percentage | ❌ | DECIMAL(5,2) | Computed | Display |
| grade | ❌ | VARCHAR(10) | Computed from scale | Display, Filtering |
| remarks | ❌ | TEXT | Max 500 chars | Feedback |

### Attendance Fields

| Field | Required | Type | Validation | Usage |
|-------|----------|------|-----------|-------|
| studentId | ✅ | UUID | Active status | Identification |
| date | ✅ | DATE | Past/today only | Filtering |
| status | ✅ | ENUM | present \| absent \| late \| half_day \| on_leave \| holiday | Calculation |
| remarks | ❌ | TEXT | Max 500 chars | Context |

## Validation Rules by Entity

### Student Validation

```
Admission Number:
  - Pattern: alphanumeric with "/" and numbers only (e.g., SUN/2026/005)
  - Length: 5-20 chars
  - Unique per institution
  - Immutable after creation

First Name / Last Name:
  - Pattern: letters, spaces, hyphens only
  - Length: 2-100 chars
  - Trimmed, no leading/trailing spaces

Date of Birth:
  - Format: ISO 8601 (YYYY-MM-DD)
  - Past date only (< today)
  - Age 5-25 years
  - Immutable after creation

Address:
  - Length: 10-500 chars
  - Trimmed

City:
  - Pattern: letters and spaces only
  - Length: 2-100 chars

Pincode:
  - Length: 5-10 alphanumeric
  - For India: exactly 6 digits

Roll Number:
  - Unique per (class, section)
  - Length: 1-20 chars
  - Alphanumeric only

Academic Session:
  - admissionDate within session.startDate to session.endDate

Unique Constraints:
  - admissionNumber per institution
  - email per institution (if provided)
  - (sectionId, rollNumber) for active students
```

### Marks Validation

```
Marks Obtained:
  - 0 <= marks <= maxMarks
  - Decimal (up to 2 places)

Total Marks:
  - Integer > 0
  - Typically 100, configurable

Grade Calculation:
  - From GradeScale: A+ (90-100), A (80-89), B (70-79), C (60-69), D (50-59), F (<50)
  - Automatic calculation on entry

Percentage Calculation:
  - (marks / maxMarks) × 100
  - Automatic calculation

Duplicate Prevention:
  - No duplicate (studentId, subjectId, examinationId, sessionId)

Subject Eligibility:
  - Subject must be in student's class curriculum

Exam Status:
  - Exam status must be 'completed' or allow entry if 'ongoing'
```

### Attendance Validation

```
Date:
  - No future dates
  - Within academic session dates
  - Unique per (studentId, date)

Status:
  - Enum: present, absent, late, half_day, on_leave, holiday, sick_leave

Holiday Check:
  - If date is holiday: allow entry but log warning
  - If weekend: allow entry but log warning

One Entry Per Day:
  - Student can have at most one attendance record per date
```

### Parent Validation

```
At Least One Parent:
  - hasFather OR hasMother OR hasGuardian

Conditional Fields:
  - If fatherName provided: fatherPhone required
  - If motherName provided: motherPhone recommended
  - If guardianName provided: guardianPhone AND guardianRelation required

Phone Validation:
  - Pattern: 7-15 digits
  - Normalize: remove spaces, dashes, brackets, +

Email Validation:
  - RFC 5322 simplified pattern
  - Trimmed, lowercased
  - Case-insensitive duplication check

Fee Payer:
  - If feePayer = 'father': fatherName must be non-empty
  - If feePayer = 'mother': motherName must be non-empty
  - If feePayer = 'guardian': guardianName must be non-empty
```

## Enum Definitions

```
Student.status:
  - active: Currently enrolled
  - inactive: Deactivated but not deleted
  - transferred: Transferred to another school
  - graduated: Completed final year
  - expelled: Terminated enrollment

Staff.status:
  - active: Currently employed
  - inactive: Not working
  - on_leave: Temporary leave
  - resigned: Resigned from position

Attendance.status:
  - present: Attended full day
  - absent: Did not attend
  - late: Late arrival (after class start)
  - half_day: Left early or came late
  - on_leave: Authorized leave
  - holiday: School closed
  - sick_leave: Medical leave

Marks.grade:
  - A+: 90-100%
  - A: 80-89%
  - B: 70-79%
  - C: 60-69%
  - D: 50-59%
  - F: <50%

Examination.examType:
  - unit_test: Short formative assessment
  - midterm: Mid-term summative exam
  - final: End-term final exam
  - practical: Lab or practical exam
  - assignment: Homework/assignment
  - other: Miscellaneous

Fee.status (computed):
  - paid: totalAmount == paidAmount
  - pending: paidAmount == 0
  - partial: 0 < paidAmount < totalAmount
  - overdue: pendingAmount > 0 AND today > dueDate

User.role:
  - admin: Full system access
  - principal: School leadership, all data
  - teacher: Own classes/subjects
  - parent: Own children only
  - student: Own profile only
```

---

# 6. Authentication & Authorization

## Token Specification

**JWT Access Token (24-hour lifespan):**
```json
{
  "sub": "user_uuid",
  "email": "user@institution.com",
  "role": "teacher",
  "institutionId": "inst_uuid",
  "permissions": [
    "marks:read:own_classes",
    "marks:write:own_subjects",
    "attendance:read:own_classes",
    "attendance:write:own_classes",
    "students:read:own_classes"
  ],
  "iat": 1734000000,
  "exp": 1734086400,
  "iss": "aurved-admin",
  "aud": "aurved-api"
}
```

**JWT Refresh Token (7-day lifespan):**
```json
{
  "sub": "user_uuid",
  "type": "refresh",
  "jti": "token_uuid",
  "iat": 1734000000,
  "exp": 1734604800
}
```

## Role Hierarchy & Permissions

### Admin
Full institution access - Create, read, update, delete all records

Permissions:
```
students:*
marks:*
attendance:*
staff:*
classes:*
fees:*
reports:*
dashboard:*
audit:read
```

### Principal
Institution leadership - View all, modify policy/settings

Permissions:
```
students:read
marks:read
attendance:read
staff:read
classes:read
fees:read
reports:*
dashboard:read
```

### Teacher
Own classes/subjects only

Permissions:
```
students:read:own_classes
marks:read:own_subjects
marks:write:own_subjects
attendance:read:own_classes
attendance:write:own_classes
classes:read:assigned
```

### Parent
Own children data only (read-only)

Permissions:
```
students:read:own_children
marks:read:own_children
attendance:read:own_children
results:read:own_children
fees:read:own_children
```

### Student
Own data only (read-only)

Permissions:
```
students:read:self
marks:read:self
attendance:read:self
results:read:self
```

## Endpoint Permission Matrix

### Student Endpoints
| Endpoint | Admin | Teacher | Parent | Student |
|----------|-------|---------|--------|---------|
| GET /students | ✅ | ✅* | ❌ | ❌ |
| POST /students | ✅ | ❌ | ❌ | ❌ |
| GET /students/{id} | ✅ | ✅* | ✅** | ✅*** |
| PUT /students/{id} | ✅ | ❌ | ❌ | ❌ |
| DELETE /students/{id} | ✅ | ❌ | ❌ | ❌ |

### Marks Endpoints
| Endpoint | Admin | Teacher | Parent | Student |
|----------|-------|---------|--------|---------|
| GET /marks | ✅ | ✅* | ❌ | ❌ |
| POST /marks | ✅ | ✅** | ❌ | ❌ |
| GET /students/{id}/marks | ✅ | ✅* | ✅** | ✅*** |
| POST /marks/batch | ✅ | ✅** | ❌ | ❌ |

### Attendance Endpoints
| Endpoint | Admin | Teacher | Parent | Student |
|----------|-------|---------|--------|---------|
| GET /attendance | ✅ | ✅* | ❌ | ❌ |
| POST /attendance | ✅ | ✅* | ❌ | ❌ |
| GET /students/{id}/attendance | ✅ | ✅* | ✅** | ✅*** |

**Legend:**
- `✅` = Full access
- `✅*` = For own classes only (teacher)
- `✅**` = For own children only (parent) OR own class (teacher)
- `✅***` = Self only (student)
- `❌` = No access

## Data Isolation Rules

**Admin Query:**
```sql
SELECT * FROM students 
WHERE institution_id = user.institution_id;
```

**Teacher Query:**
```sql
SELECT * FROM students 
WHERE section_id IN (
  SELECT section_id FROM teacher_assignments 
  WHERE staff_id = user.staff_id 
  AND academic_session_id = current_session
);
```

**Parent Query:**
```sql
SELECT * FROM students 
WHERE id IN (
  SELECT student_id FROM parent_students 
  WHERE parent_id = user.parent_id
);
```

**Student Query:**
```sql
SELECT * FROM students 
WHERE id = user.student_id;
```

## Implementation Security Checklist

✅ JWT tokens over HTTPS only  
✅ Access token: 24-hour expiration  
✅ Refresh token: 7-day expiration, single-use optional  
✅ Passwords: Bcrypt with salt 12+  
✅ Rate limiting: 5 login attempts per 15 minutes  
✅ Authorization middleware: Check permissions on every protected endpoint  
✅ Data filtering: Apply isolation WHERE clauses on all queries  
✅ Audit logging: Track authentication events  
✅ Secrets: Stored in environment variables or secure vault  

---

# 7. File Handling

## Upload Specifications

### Student Profile Image Upload
- **Endpoint:** `POST /api/v1/students/{studentId}/profile-image`
- **Format:** Multipart form-data with binary image file
- **Allowed Types:** JPG, PNG only
- **Max Size:** 2 MB
- **Processing:**
  - Validate MIME type (magic bytes check, not just extension)
  - Generate thumbnail: 200×200px (fit mode: cover)
  - Save original to: `/storage/uploads/students/{institution_id}/{student_id}/original_{uuid}.jpg`
  - Save thumbnail to: `/storage/uploads/students/{institution_id}/{student_id}/thumb_{uuid}.jpg`
  - Calculate SHA-256 checksum
  - Create database record

### Report Card PDF Export
- **Endpoint:** `POST /api/v1/students/{studentId}/report-card/export`
- **Format:** JSON request, PDF response
- **Processing:**
  - Fetch report card data from database
  - Generate PDF with PDFKit or similar
  - Save to: `/storage/reports/{institution_id}/{student_id}/{timestamp}_{uuid}.pdf`
  - Calculate checksum
  - Create database record
  - Return download URL

## File Access & Downloads

**Endpoint:** `GET /api/v1/files/{fileId}/download`

**Authorization:**
- Admin: Can download any file in institution
- Teacher: Can download student reports for own classes
- Parent: Can download own child's reports
- Student: Can download own reports

**Response Headers:**
```
Content-Type: application/pdf (or image/jpeg)
Content-Disposition: attachment; filename="report_card_Student_Class_Session.pdf"
Content-Length: file_size
ETag: sha256_checksum
Last-Modified: creation_date
Cache-Control: private, max-age=31536000
```

## File Storage Structure

```
/storage/
├── reports/
│   └── {institution_id}/
│       └── {student_id}/
│           ├── report_1732600000000_a1b2c3d4.pdf
│           └── report_1732700000000_b2c3d4e5.pdf
│
├── uploads/
│   └── students/
│       └── {institution_id}/
│           └── {student_id}/
│               ├── original_a1b2c3d4.jpg
│               ├── thumb_a1b2c3d4.jpg
│               └── original_b2c3d4e5.jpg (previous, marked soft-deleted)
│
└── temp/
    └── (hourly cleanup)
```

## Soft Delete & Retention

**Soft Delete:**
- File marked with `deleted_at` timestamp
- Not served to users (returns 404)
- Database record retained 90 days

**Hard Delete:**
- Background job runs daily at 2 AM
- Deletes files where `deleted_at > NOW() - 90 days`
- Removes from filesystem
- Updates database: `hard_deleted = true`

**Error Handling:**
- Upload fails: Rollback transaction, delete temp file
- Download fails: Log error, return 500
- Disk full: Return 507 Insufficient Storage

---

# 8. Performance & Scaling

## Database Indexing

**Critical Indexes (Performance P0):**
```sql
-- Student & Class filtering
CREATE INDEX idx_student_class_section ON student(class_id, section_id);
CREATE INDEX idx_student_institution ON student(institution_id, admission_number);

-- Attendance queries (dashboard bottleneck)
CREATE INDEX idx_attendance_student_date ON attendance(student_id, date);
CREATE INDEX idx_attendance_institution_date ON attendance(institution_id, date);

-- Marks queries (dashboard & reports)
CREATE INDEX idx_marks_student_subject_exam ON marks(student_id, subject_id, examination_id);
CREATE INDEX idx_marks_institution_session ON marks(institution_id, academic_session_id);

-- Soft delete filtering (all queries)
CREATE INDEX idx_active_students ON student(section_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_active_marks ON marks(student_id) WHERE deleted_at IS NULL;
```

## Caching Strategy

**Cache Layers:**
1. **Browser Cache:** Static assets, institution branding (1 hour)
2. **Redis Cache:** Dashboard metrics, lookups, frequently accessed data (1-24 hours)
3. **Database Query Cache:** Results stored in cache on read

**Cache TTL by Data Type:**
| Data Type | TTL | Invalidation |
|-----------|-----|--------------|
| Dashboard metrics | 1 hour | Immediate on attendance/marks/fee write |
| Grade scales | 24 hours | On institution settings update |
| Student list | 10 minutes | Immediate on student add/delete |
| Marks data | 5 minutes | Immediate on entry |
| Attendance data | 5 minutes | Immediate on entry |

**Cache Warming:** Preload institution lookups on startup

**Cache Invalidation:** Write-through on all mutations

## Query Optimization

**Anti-Pattern (N+1 queries):**
```typescript
// WRONG
const students = await Student.find({ sectionId });
for (const student of students) {
  student.marks = await Marks.find({ studentId: student.id }); // N queries
}
```

**Solution (JOIN):**
```typescript
// CORRECT
const students = await db
  .select([Student.id, Student.name, Marks.marks])
  .from(Student)
  .leftJoin(Marks, eq(Student.id, Marks.studentId))
  .where(eq(Student.sectionId, sectionId));
```

**Pagination Pattern:**
- Always paginate list endpoints
- Default page size: 20, max: 100
- Use offset-based pagination
- Include `hasNextPage` indicator

## Batch Operations

**Marks Batch Insert:**
- Request up to 1000 records
- Transaction-based (all-or-nothing)
- Performance target: < 2 seconds
- Returns: { created: n, failed: m, errors: [] }

**Attendance Batch Insert:**
- Request up to 500 records per day
- Transaction-based
- Performance target: < 1.5 seconds
- Validation: No future dates, duplicate prevention

**Batch Validation:**
- Validate all records before ANY insert
- If all fail: Return 400 Bad Request
- Partial failures: Insert valid ones, return error list

## Rate Limiting

```
Global: 10,000 requests/hour per IP
User: 1,000 requests/hour per authenticated user
Batch Operations: 50 operations/hour per user
Login Attempts: 5 attempts/15 minutes per email
```

## Response Optimization

**Field Projection (Sparse Fieldsets):**
```
GET /api/v1/students?fields=name,email,admissionNumber
```

**Response Compression:**
- Enable gzip for responses > 1KB
- Compression level: 6

**Pagination Defaults:**
- Default limit: 20
- Max limit: 100
- Default sort: created_at DESC

---

# 9. Implementation Checklist

## Phase 1: Foundation (Week 1-2)

Database Setup:
- [ ] Initialize PostgreSQL with schema
- [ ] Create all tables with indexes
- [ ] Set up audit columns (created_by, updated_by, etc.)
- [ ] Configure soft delete triggers
- [ ] Add sample data (1 institution, 5 classes, 50 students)

Authentication:
- [ ] Implement JWT token generation (access + refresh)
- [ ] Create login endpoint with password hashing (bcrypt)
- [ ] Create refresh endpoint for token rotation
- [ ] Add authentication middleware
- [ ] Implement logout with token revocation

Authorization:
- [ ] Define role-based permissions
- [ ] Implement RBAC engine
- [ ] Add authorization middleware
- [ ] Implement data isolation WHERE clauses
- [ ] Create permission matrix for all endpoints

## Phase 2: API Endpoints (Week 3-4)

Student Management:
- [ ] GET /api/v1/students (list with pagination)
- [ ] POST /api/v1/students (create with validation)
- [ ] GET /api/v1/students/{id} (detail)
- [ ] PUT /api/v1/students/{id} (update)
- [ ] DELETE /api/v1/students/{id} (soft delete)
- [ ] GET /api/v1/students/{id}/marks (filtered marks)
- [ ] GET /api/v1/students/{id}/attendance (filtered attendance)

Marks Management:
- [ ] POST /api/v1/marks (single entry with grade calculation)
- [ ] POST /api/v1/marks/batch (bulk entry with transaction)
- [ ] PUT /api/v1/marks/{id} (update with re-grading)
- [ ] GET /api/v1/students/{id}/results (aggregated results)

Attendance Management:
- [ ] POST /api/v1/attendance (single entry)
- [ ] POST /api/v1/attendance/batch (bulk entry)
- [ ] GET /api/v1/attendance (list with filtering)
- [ ] GET /api/v1/students/{id}/attendance (summary with %)

Dashboard:
- [ ] GET /api/v1/institutions/{id}/metrics (aggregated metrics)
- [ ] Implement Redis caching for dashboard
- [ ] Add cache invalidation on write operations

Lookups:
- [ ] GET /api/v1/classes
- [ ] GET /api/v1/classes/{id}/sections
- [ ] GET /api/v1/sections/{id}/subjects
- [ ] GET /api/v1/grade-scales

## Phase 3: Reports & Files (Week 5)

Report Card:
- [ ] GET /api/v1/report-card/{studentId} (data fetching)
- [ ] POST /api/v1/students/{id}/report-card/export (PDF generation)
- [ ] Implement PDFKit or similar for PDF generation

File Management:
- [ ] POST /api/v1/students/{id}/profile-image (upload with resize)
- [ ] GET /api/v1/files/{id}/download (access with authorization)
- [ ] DELETE /api/v1/files/{id} (soft delete)
- [ ] Implement background job for hard delete after 90 days

Validation & Error Handling:
- [ ] Implement comprehensive input validation (Zod/Joi)
- [ ] Standardize error responses with error codes
- [ ] Add request logging and audit trails
- [ ] Implement rate limiting

## Phase 4: Optimization & Testing (Week 6)

Performance:
- [ ] Verify dashboard < 800ms load time
- [ ] Verify batch marks < 2 seconds for 1000 records
- [ ] Verify batch attendance < 1.5 seconds for 500 records
- [ ] Test database indexes for effectiveness

Testing:
- [ ] Unit tests for validation functions
- [ ] Integration tests for critical endpoints
- [ ] Load tests for batch operations
- [ ] Authorization tests for data isolation

Security:
- [ ] Implement HTTPS enforcement
- [ ] Add request sanitization
- [ ] Enable CORS with specific origins
- [ ] Rotate JWT secrets
- [ ] Audit logging for sensitive operations

Deployment:
- [ ] Environment configuration (.env)
- [ ] Logging setup (Winston/Pino)
- [ ] Error monitoring (Sentry)
- [ ] Database migrations
- [ ] API documentation (Swagger/OpenAPI)

---

# 10. Quick Reference

## Common Workflows

### Workflow 1: Login → View Dashboard

```
1. POST /api/v1/auth/login
   Request: { email, password }
   Response: { accessToken, refreshToken, user }

2. GET /api/v1/institutions/{institutionId}/metrics
   Header: Authorization: Bearer accessToken
   Query: sessionId={sessionId}
   Response: Dashboard metrics + charts

3. Response includes: totalStudents, avgAttendance, avgMarks, feesCollected
```

### Workflow 2: Marks Entry Flow

```
1. GET /api/v1/classes
   Response: List of classes

2. GET /api/v1/classes/{classId}/sections
   Response: List of sections

3. GET /api/v1/sections/{sectionId}/subjects
   Response: Subjects for section

4. POST /api/v1/marks/batch
   Request: { marks: [{ studentId, subjectId, marks }, ...] }
   Response: { created: n, failed: m, errors: [...] }

5. Marks are auto-graded and dashboard cache is invalidated
```

### Workflow 3: Student Results View

```
1. GET /api/v1/students/{studentId}/results
   Query: sessionId={sessionId}
   Response: Student details + marks + summary + position

2. Summary includes:
   - Total marks and percentage
   - Overall grade
   - Position in class/section
   - Attendance percentage
   - Performance trends
```

### Workflow 4: Report Card Export

```
1. GET /api/v1/report-card/{studentId}
   Query: sessionId={sessionId}
   Response: Full report card data

2. POST /api/v1/students/{studentId}/report-card/export
   Request: { academicSessionId, format: "pdf" }
   Response: { fileId, downloadUrl, fileSize }

3. GET /api/v1/files/{fileId}/download
   Response: PDF binary with proper headers
```

## Endpoint Cheat Sheet

| Resource | Method | Endpoint | Purpose |
|----------|--------|----------|---------|
| Auth | POST | /auth/login | Login |
| Auth | POST | /auth/refresh | Refresh token |
| Students | GET | /students | List |
| Students | POST | /students | Create |
| Students | GET | /students/{id} | Detail |
| Students | PUT | /students/{id} | Update |
| Marks | POST | /marks | Single entry |
| Marks | POST | /marks/batch | Bulk entry |
| Marks | GET | /students/{id}/marks | Student marks |
| Marks | GET | /students/{id}/results | Student results |
| Attendance | POST | /attendance | Single entry |
| Attendance | POST | /attendance/batch | Bulk entry |
| Dashboard | GET | /institutions/{id}/metrics | Metrics |
| Reports | GET | /report-card/{id} | Report card |
| Reports | POST | /students/{id}/report-card/export | Export PDF |
| Files | POST | /students/{id}/profile-image | Upload photo |
| Files | GET | /files/{id}/download | Download |

## Common Error Codes

| Code | Scenario | HTTP Status |
|------|----------|------------|
| UNAUTHORIZED | Missing/invalid JWT | 401 |
| FORBIDDEN | Insufficient permissions | 403 |
| NOT_FOUND | Resource doesn't exist | 404 |
| VALIDATION_ERROR | Invalid input | 422 |
| DUPLICATE_ENTRY | Unique constraint violation | 409 |
| RATE_LIMIT_EXCEEDED | Too many requests | 429 |
| INTERNAL_SERVER_ERROR | Server error | 500 |

## Key Calculations

```
Percentage = (marks / maxMarks) × 100

Grade = CASE 
  WHEN percentage >= 90 THEN 'A+'
  WHEN percentage >= 80 THEN 'A'
  WHEN percentage >= 70 THEN 'B'
  WHEN percentage >= 60 THEN 'C'
  WHEN percentage >= 50 THEN 'D'
  ELSE 'F'
END

Attendance % = (presentDays + lateDays) / totalDays × 100

Overall Grade = Grade of average marks

Position = RANK() OVER (ORDER BY totalMarks DESC)

Fee Status = CASE
  WHEN pendingAmount = 0 THEN 'paid'
  WHEN paidAmount = 0 THEN 'pending'
  WHEN recordDate > dueDate THEN 'overdue'
  ELSE 'partial'
END
```

## Pagination Pattern

**Request:**
```
GET /api/v1/students?limit=20&offset=0&sortBy=created_at&sortOrder=desc
```

**Response:**
```json
{
  "success": true,
  "data": [ ... ],
  "pagination": {
    "total": 150,
    "page": 1,
    "limit": 20,
    "offset": 0,
    "totalPages": 8,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

---

## Document Information

**Version:** 1.0  
**Status:** Ready for Development  
**Created:** 2024-11-26  
**Last Updated:** 2024-11-26  

**Key Deliverables:**
✅ Complete database schema with 20+ entities  
✅ RESTful API specification with 40+ endpoints  
✅ Authentication & authorization framework  
✅ Validation rules for all entities  
✅ Performance optimization strategy  
✅ File handling specification  
✅ Implementation roadmap  

**Next Steps:**
1. Backend developer reviews and confirms understanding
2. Database schema creation and testing
3. API endpoint implementation with validation
4. Authentication & authorization setup
5. Performance optimization and load testing
6. QA and deployment

---

**Ready for Backend Implementation** 🚀

