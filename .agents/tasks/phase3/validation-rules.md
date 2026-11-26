# Backend Validation Rules - Aurved Admin

**Document Version:** 1.0  
**Created:** 2024-11-26  
**Purpose:** Comprehensive server-side validation rules for all backend entities, based on react-hook-form + zod patterns from the frontend  
**Technology Stack:** Node.js/Express with Zod or Joi for schema validation  
**Database:** PostgreSQL with CHECK constraints and UNIQUE indexes  

---

## Table of Contents

1. [Overview & Design Principles](#overview--design-principles)
2. [Student Entity](#student-entity)
3. [Parent Entity](#parent-entity)
4. [Teacher Entity](#teacher-entity)
5. [Marks Entity](#marks-entity)
6. [Attendance Entity](#attendance-entity)
7. [Fee Entity](#fee-entity)
8. [Class & Section Entities](#class--section-entities)
9. [Subject Entity](#subject-entity)
10. [Examination Entity](#examination-entity)
11. [Cross-Entity Validations](#cross-entity-validations)
12. [Shared Validation Utilities](#shared-validation-utilities)
13. [Implementation Examples](#implementation-examples)

---

## Overview & Design Principles

### Validation Layers

Backend validation is **independent** of frontend validation and enforces business rules at three levels:

1. **Schema Validation**: Type, format, length checks (Zod/Joi)
2. **Database Constraints**: CHECK, UNIQUE, NOT NULL, FOREIGN KEY constraints
3. **Business Logic**: Cross-entity validations, state transitions, duplicate detection

### Reusable Patterns

All validation rules follow these patterns from frontend form logic:

- **Type Validation**: Strict type checks (string, number, date, enum)
- **Range/Length**: Min/max length for strings, min/max values for numbers
- **Format**: Email, phone, date patterns
- **Uniqueness**: Per-institution, per-section, or per-entity scope
- **Conditional Logic**: Rules that depend on other field values
- **Cross-Field**: Validations involving multiple entities

### Error Handling

For each validation failure:
- **HTTP Status**: 400 Bad Request for input validation, 409 Conflict for uniqueness/state conflicts
- **Error Response**: JSON with field names and human-readable messages
- **Logging**: All validation failures logged at WARN level with sanitized PII
- **Idempotency**: Validation must be side-effect free

---

## Student Entity

**Type Definition:**
```typescript
interface Student {
  id: UUID;
  admissionNumber: string;      // Unique per institution
  firstName: string;
  lastName: string;
  fullName?: string;              // Computed or combined
  dateOfBirth: string;            // ISO 8601 date
  gender: 'male' | 'female' | 'other';
  bloodGroup?: string;            // Optional: A+, A-, B+, B-, AB+, AB-, O+, O-
  address: string;
  city: string;
  state: string;
  pincode: string;
  email?: string;                 // Optional, unique per institution
  phone?: string;                 // Optional, 7-15 digits
  admissionDate: string;          // ISO 8601 date
  academicSessionId: UUID;        // FK to AcademicSession
  classId: UUID;                  // FK to Class
  sectionId: UUID;                // FK to Section
  rollNumber: string;             // Unique per class+section
  status: 'active' | 'inactive' | 'transferred' | 'graduated';
  parentId: UUID;                 // FK to Parent
  photo?: string;                 // Optional: URL/base64
  createdAt: timestamp;
  updatedAt: timestamp;
}
```

### Field-Level Validations

| Field | Type | Required | Validation Rules | Error Message |
|-------|------|----------|------------------|----------------|
| **admissionNumber** | string | ✓ | • Pattern: alphanumeric with `/` and numbers only (e.g., SUN/2026/005)<br>• Length: 5-20 chars<br>• Unique per institution<br>• Immutable after creation | "Admission number must match pattern PREFIX/YYYY/NNN and be unique in institution" |
| **firstName** | string | ✓ | • Length: 2-100 chars<br>• Pattern: letters, spaces, hyphens only<br>• Trimmed before storage<br>• Not all whitespace | "First name must be 2-100 characters with only letters, spaces, or hyphens" |
| **lastName** | string | ✓ | • Length: 2-100 chars<br>• Pattern: letters, spaces, hyphens only<br>• Trimmed before storage<br>• Not all whitespace | "Last name must be 2-100 characters with only letters, spaces, or hyphens" |
| **dateOfBirth** | date | ✓ | • Format: ISO 8601 (YYYY-MM-DD)<br>• Past date only (< today)<br>• Minimum age: 5 years old<br>• Maximum age: 25 years old (for school context) | "Student must be between 5 and 25 years old; birth date cannot be today or future" |
| **gender** | enum | ✓ | • Value: 'male' \| 'female' \| 'other'<br>• Cannot be null | "Gender must be male, female, or other" |
| **bloodGroup** | string | ✗ | • Optional<br>• If provided: must be one of ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] | "Blood group must be a valid blood type" |
| **address** | string | ✓ | • Length: 10-500 chars<br>• Trimmed before storage<br>• Not all whitespace | "Address must be 10-500 characters" |
| **city** | string | ✓ | • Length: 2-100 chars<br>• Pattern: letters and spaces only<br>• Trimmed | "City must be 2-100 characters with letters and spaces only" |
| **state** | string | ✓ | • Length: 2-100 chars<br>• Trimmed | "State must be 2-100 characters" |
| **pincode** | string | ✓ | • Length: 5-10 chars<br>• Pattern: alphanumeric only<br>• If country is India: 6 digits | "Pincode must be 5-10 alphanumeric characters (6 digits for India)" |
| **email** | string | ✗ | • Optional<br>• If provided:<br>&nbsp;&nbsp;• Format: valid email pattern (RFC 5322 simplified)<br>&nbsp;&nbsp;• Length: max 255 chars<br>&nbsp;&nbsp;• Unique per institution<br>&nbsp;&nbsp;• Trimmed, lowercased | "Email must be valid and unique in the institution" |
| **phone** | string | ✗ | • Optional<br>• If provided:<br>&nbsp;&nbsp;• Length: 7-15 digits (after removing spaces, dashes, brackets, +)<br>&nbsp;&nbsp;• Pattern: `^\+?\d{7,15}$` after normalization<br>&nbsp;&nbsp;• Trimmed | "Phone must be 7-15 digits with optional leading +; spaces, dashes, and brackets are ignored" |
| **admissionDate** | date | ✓ | • Format: ISO 8601<br>• Must be >= institution founded date<br>• Must be <= today<br>• Must be within academicSessionId.startDate to .endDate | "Admission date must be between institution founding and today, within the academic session" |
| **academicSessionId** | UUID | ✓ | • Must reference a valid, existing AcademicSession<br>• Session must be 'active' or 'completed'<br>• FK constraint enforced | "Academic session must exist and be active or completed" |
| **classId** | UUID | ✓ | • Must reference a valid, existing Class<br>• Class must be in the same academicSessionId<br>• FK constraint enforced | "Class must exist in the selected academic session" |
| **sectionId** | UUID | ✓ | • Must reference a valid, existing Section<br>• Section must belong to the selected classId<br>• Section.capacity not exceeded (soft check)<br>• FK constraint enforced | "Section must exist and belong to the selected class" |
| **rollNumber** | string | ✗ | • Optional<br>• If provided:<br>&nbsp;&nbsp;• Length: 1-20 chars<br>&nbsp;&nbsp;• Pattern: alphanumeric only<br>&nbsp;&nbsp;• Unique per (classId, sectionId) for 'active' students only<br>&nbsp;&nbsp;• Trimmed | "Roll number must be unique within the class and section" |
| **status** | enum | ✓ | • Value: 'active' \| 'inactive' \| 'transferred' \| 'graduated'<br>• Default: 'active'<br>• State transitions validated (see Cross-Entity) | "Status must be active, inactive, transferred, or graduated" |
| **parentId** | UUID | ✓ | • Must reference a valid Parent record<br>• Parent must exist in the same institution<br>• FK constraint enforced | "Parent must exist in the institution" |
| **photo** | string | ✗ | • Optional<br>• If provided:<br>&nbsp;&nbsp;• Must be valid URL or base64 data URI<br>&nbsp;&nbsp;• Max size: 5 MB (checked before storage)<br>&nbsp;&nbsp;• Allowed MIME types: image/jpeg, image/png | "Photo must be a valid image URL or data URI, max 5 MB" |

### Business Logic Validations

#### 1. Age Eligibility
```
IF dateOfBirth is provided:
  - Calculate age from dateOfBirth to today
  - Age >= 5 and Age <= 25 (school context)
  - Reject if outside range
  - Log with student ID and calculated age
```

#### 2. Unique Roll Number per Section
```
WHEN creating or updating rollNumber:
  - Check all Student records where:
    - classId == this.classId
    - sectionId == this.sectionId
    - status == 'active'
    - id != this.id (exclude self on update)
  - If any match and rollNumber matches: REJECT
  - If updating: allow change to new unique value
```

#### 3. Unique Email per Institution
```
WHEN email is provided:
  - Normalize: trim, lowercase
  - Check all Student and User records in institution where:
    - email == normalized email
    - id != this.id
  - If match found: REJECT with "Email already in use"
  - Case-insensitive comparison
```

#### 4. Unique Admission Number per Institution
```
WHEN creating admission number or importing:
  - Check all Student records where:
    - institution_id == this.institution_id
    - admissionNumber == provided
    - deleted_at IS NULL (soft delete check)
  - If match found: REJECT
  - Admission number is immutable
```

#### 5. Academic Session Validity
```
BEFORE accepting student record:
  - Fetch AcademicSession by academicSessionId
  - Verify admissionDate is within [session.startDate, session.endDate]
  - If session.status != 'active' and operation != 'read':
    - Warn or reject based on business rules
```

#### 6. Section Capacity (Soft Check)
```
WHEN assigning student to section:
  - Count active students in target section
  - If count >= section.capacity:
    - Log warning but allow (soft constraint)
    - Return warning in response: "Section at capacity"
```

---

## Parent Entity

**Type Definition:**
```typescript
interface Parent {
  id: UUID;
  fatherName: string;              // At least one parent required
  fatherPhone: string;             // 7-15 digits if father present
  fatherEmail?: string;            // Optional
  fatherOccupation?: string;       // Optional
  motherName: string;              // At least one parent required
  motherPhone?: string;            // Optional but recommended
  motherEmail?: string;            // Optional
  motherOccupation?: string;       // Optional
  guardianName?: string;           // Optional if no father/mother
  guardianPhone?: string;          // 7-15 digits if guardian present
  guardianRelation?: string;       // Required if guardian provided
  address: string;                 // Required for all families
  studentIds: UUID[];              // Students in this family (computed)
  feePayer?: 'father' | 'mother' | 'guardian';  // Who pays fees
  emergencyName?: string;          // Optional emergency contact
  emergencyPhone?: string;         // 7-15 digits if provided
  emergencyRelation?: string;      // Required if emergency contact
  contactPreference?: 'call' | 'sms' | 'whatsapp' | 'email';  // Channel preference
  restrictedNote?: string;         // Custody/custody restrictions
  createdAt: timestamp;
  updatedAt: timestamp;
}
```

### Field-Level Validations

| Field | Type | Required | Validation Rules | Error Message |
|-------|------|----------|------------------|----------------|
| **fatherName** | string | Conditional | • If any father field filled: required, min 2 chars, max 100 chars<br>• Letters, spaces, hyphens only<br>• If no father filled but mother/guardian empty: REJECT | "Father's name must be 2-100 characters with letters, spaces, or hyphens; at least one parent is required" |
| **fatherPhone** | string | Conditional | • If fatherName provided: required<br>• If fatherName not provided: optional<br>• If provided: 7-15 digits, pattern `^\+?\d{7,15}$` after normalization<br>• Normalize (remove spaces, dashes, brackets)<br>• Trimmed | "Father's phone must be 7-15 digits with optional leading +" |
| **fatherEmail** | string | ✗ | • Optional<br>• If provided: valid email format<br>• RFC 5322 simplified pattern<br>• Trimmed, lowercased | "Father's email must be valid format" |
| **fatherOccupation** | string | ✗ | • Optional<br>• If provided: max 100 chars | "Occupation must be max 100 characters" |
| **motherName** | string | Conditional | • If any mother field filled: required, min 2 chars, max 100 chars<br>• Letters, spaces, hyphens only<br>• If no mother filled but father/guardian empty: REJECT | "Mother's name must be 2-100 characters; at least one parent required" |
| **motherPhone** | string | ✗ | • Optional<br>• If provided: 7-15 digits, normalized<br>• Same validation as fatherPhone | "Mother's phone must be 7-15 digits with optional leading +" |
| **motherEmail** | string | ✗ | • Optional<br>• If provided: valid email format | "Mother's email must be valid format" |
| **motherOccupation** | string | ✗ | • Optional, max 100 chars | "Occupation must be max 100 characters" |
| **guardianName** | string | Conditional | • If any guardian field filled: required, min 2 chars, max 100 chars<br>• Letters, spaces, hyphens only | "Guardian's name must be 2-100 characters" |
| **guardianPhone** | string | Conditional | • If guardianName provided: required<br>• 7-15 digits, normalized<br>• Same as fatherPhone validation | "Guardian's phone must be 7-15 digits" |
| **guardianRelation** | string | Conditional | • If guardianName provided: required<br>• Min 2 chars, max 50 chars<br>• Common values: 'Grandfather', 'Grandmother', 'Uncle', 'Aunt', 'Brother', 'Sister', 'Step-parent', 'Legal guardian' | "Guardian relation must be 2-50 characters" |
| **address** | string | ✓ | • Required: min 10, max 500 chars<br>• Trimmed<br>• Not all whitespace | "Address must be 10-500 characters" |
| **feePayer** | enum | ✗ | • Optional<br>• If provided: 'father' \| 'mother' \| 'guardian'<br>• If value is 'father': fatherName must be filled<br>• If value is 'mother': motherName must be filled<br>• If value is 'guardian': guardianName must be filled | "Fee payer must be a person who is on this record" |
| **emergencyName** | string | Conditional | • If any emergency field filled: required, min 2 chars, max 100 chars<br>• Letters, spaces, hyphens only | "Emergency contact name must be 2-100 characters" |
| **emergencyPhone** | string | Conditional | • If emergencyName provided: required<br>• 7-15 digits, normalized | "Emergency phone must be 7-15 digits" |
| **emergencyRelation** | string | ✗ | • Optional (depends on emergency context)<br>• If provided: 2-50 chars | "Emergency relation must be 2-50 characters" |
| **contactPreference** | enum | ✗ | • Optional<br>• If provided: 'call' \| 'sms' \| 'whatsapp' \| 'email' | "Contact preference must be call, sms, whatsapp, or email" |
| **restrictedNote** | string | ✗ | • Optional<br>• If provided: max 500 chars<br>• Trimmed | "Custody note must be max 500 characters" |

### Business Logic Validations

#### 1. At Least One Parent Required
```
WHEN validating family record:
  - hasFather = fatherName.trim().length > 0
  - hasMother = motherName.trim().length > 0
  - hasGuardian = guardianName.trim().length > 0
  - IF NOT (hasFather OR hasMother OR hasGuardian):
    - REJECT: "Add at least one parent or guardian"
```

#### 2. Conditional Fields for Each Person
```
FOR each person (father, mother, guardian):
  - If name filled: phone is required
  - If name not filled: ignore all other fields for that person
  - If email filled: format must be valid
  - If only phone/email filled without name: REJECT (incomplete)
```

#### 3. Fee Payer Validation
```
WHEN feePayer is set:
  - IF feePayer == 'father': fatherName must be non-empty
  - IF feePayer == 'mother': motherName must be non-empty
  - IF feePayer == 'guardian': guardianName must be non-empty
  - Reject if payer person is not on record
```

#### 4. Duplicate Phone/Email Detection
```
WHEN creating or updating parent:
  - Collect all phones: [fatherPhone, motherPhone, guardianPhone]
  - Collect all emails: [fatherEmail, motherEmail]
  - Query all Parent records where:
    - institution_id == this.institution_id
    - id != this.id (exclude self on update)
  - Normalize phone numbers (remove non-digits)
  - For each existing parent:
    - If normalized phone matches: flag as duplicate
    - If normalized email matches (case-insensitive): flag as duplicate
  - If duplicates found:
    - Log warning: "Duplicate parent detected"
    - Return in response: list of matching names and phone/emails
    - Allow creation but warn user
```

#### 5. Emergency Contact Conditional
```
IF emergencyName is provided:
  - emergencyPhone is required
  - Format and normalization same as parent phones
  - If emergencyPhone not provided: REJECT
```

---

## Teacher Entity

**Type Definition:**
```typescript
interface Teacher {
  id: UUID;
  employeeId: string;             // Unique per institution
  firstName: string;
  lastName: string;
  fullName?: string;              // Computed or combined
  email: string;                  // Unique per institution
  phone: string;                  // 7-15 digits
  dateOfBirth: string;            // ISO 8601
  gender: 'male' | 'female' | 'other';
  joiningDate: string;            // ISO 8601
  qualification: string;          // E.g., "B.Ed, M.Sc"
  experience: number;             // Years (0+)
  departmentId: UUID;             // FK to Department
  designationId: UUID;            // FK to Designation
  subjects: string[];             // Array of subject IDs
  address: string;
  status: 'active' | 'inactive' | 'on_leave';
  photo?: string;
  createdAt: timestamp;
  updatedAt: timestamp;
}
```

### Field-Level Validations

| Field | Type | Required | Validation Rules | Error Message |
|-------|------|----------|------------------|----------------|
| **employeeId** | string | ✓ | • Pattern: alphanumeric with optional `-` (e.g., EMP-2024-001)<br>• Length: 5-20 chars<br>• Unique per institution<br>• Immutable after creation<br>• Trimmed | "Employee ID must be unique in the institution, 5-20 alphanumeric characters" |
| **firstName** | string | ✓ | • Min 2, max 100 chars<br>• Letters, spaces, hyphens only<br>• Trimmed | "First name must be 2-100 characters with letters, spaces, or hyphens" |
| **lastName** | string | ✓ | • Min 2, max 100 chars<br>• Letters, spaces, hyphens only<br>• Trimmed | "Last name must be 2-100 characters" |
| **email** | string | ✓ | • Valid email format<br>• Unique per institution<br>• Max 255 chars<br>• Trimmed, lowercased | "Email must be valid and unique in the institution" |
| **phone** | string | ✓ | • 7-15 digits after normalization<br>• Pattern: `^\+?\d{7,15}$`<br>• Trimmed | "Phone must be 7-15 digits with optional leading +" |
| **dateOfBirth** | date | ✓ | • ISO 8601 format<br>• Past date only (< today)<br>• Age range: 18-70 years old<br>• Cannot be in future | "Date of birth must be between 18 and 70 years ago" |
| **gender** | enum | ✓ | • Value: 'male' \| 'female' \| 'other' | "Gender must be male, female, or other" |
| **joiningDate** | date | ✓ | • ISO 8601 format<br>• Must be <= today<br>• Must be >= institution.established_date (if known)<br>• Should be >= departmentId.created_date | "Joining date must be today or earlier, within department's existence" |
| **qualification** | string | ✓ | • Min 3, max 255 chars<br>• Common: "B.Ed", "M.Sc", "B.A, B.Ed"<br>• Trimmed | "Qualification must be 3-255 characters" |
| **experience** | number | ✓ | • Integer >= 0<br>• Typically <= 50 (years)<br>• Soft check: if experience > 60, log warning | "Experience must be a non-negative number (0 or more)" |
| **departmentId** | UUID | ✓ | • Must reference valid Department<br>• Department must be in same institution<br>• FK constraint | "Department must exist in the institution" |
| **designationId** | UUID | ✓ | • Must reference valid Designation<br>• Designation must be in same institution<br>• FK constraint | "Designation must exist in the institution" |
| **subjects** | UUID[] | ✓ | • Array of subject IDs<br>• Each ID must reference valid Subject<br>• Subjects must be in institution's classes<br>• Min 1 subject required | "Teacher must teach at least one subject" |
| **address** | string | ✓ | • Min 10, max 500 chars<br>• Trimmed | "Address must be 10-500 characters" |
| **status** | enum | ✓ | • Value: 'active' \| 'inactive' \| 'on_leave'<br>• Default: 'active' | "Status must be active, inactive, or on_leave" |
| **photo** | string | ✗ | • Optional<br>• Valid URL or base64 data URI<br>• Max 5 MB | "Photo must be valid image URL or data URI, max 5 MB" |

### Business Logic Validations

#### 1. Unique Employee ID and Email
```
employeeId: Unique per institution, immutable
email: Unique per institution (normalized: lowercase, trimmed)
```

#### 2. Subject Assignment Validation
```
WHEN assigning subjects to teacher:
  - Each subjectId must exist in database
  - Each subject must belong to institution's class offerings
  - Min 1 subject required
  - If subject not found: REJECT with subject ID
```

#### 3. Date Consistency
```
WHEN creating/updating teacher:
  - joiningDate must be <= today
  - joiningDate should be >= designationId.created_date (if known)
  - Age check: dateOfBirth results in age 18-70
  - If joiningDate > today: REJECT "Cannot be future date"
```

---

## Marks Entity

**Type Definition:**
```typescript
interface Marks {
  id: UUID;
  studentId: UUID;                // FK to Student
  examinationId: UUID;            // FK to Examination
  subjectId: UUID;                // FK to Subject
  marks: number;                  // Actual marks scored
  maxMarks: number;               // Out of value (e.g., 100)
  percentage?: number;            // Computed: (marks / maxMarks) * 100
  grade?: string;                 // Computed: A+, A, B, C, D, F based on marks
  gradeScaleId?: UUID;            // FK to GradeScale for grade calculation
  remarks?: string;               // Teacher's remarks
  recordedAt: timestamp;          // When marks were entered
  recordedBy: UUID;               // Teacher/admin who entered marks
  isValid: boolean;               // Validation flag
  createdAt: timestamp;
  updatedAt: timestamp;
}
```

### Field-Level Validations

| Field | Type | Required | Validation Rules | Error Message |
|-------|------|----------|------------------|----------------|
| **studentId** | UUID | ✓ | • Must reference valid Student<br>• Student must exist in institution<br>• Student.status must be 'active' or 'transferred'<br>• FK constraint | "Student must exist and be active or transferred" |
| **examinationId** | UUID | ✓ | • Must reference valid Examination<br>• Examination.status must be 'completed'<br>• Current date must be within exam dates or after endDate<br>• FK constraint | "Examination must exist and be completed" |
| **subjectId** | UUID | ✓ | • Must reference valid Subject<br>• Subject must be assigned to student's class<br>• FK constraint | "Subject must exist and be assigned to student's class" |
| **marks** | number | ✓ | • Integer >= 0<br>• marks <= maxMarks<br>• If institution uses decimal marks: allow decimals with max 2 places (e.g., 95.5)<br>• Precision: DECIMAL(5,2) or similar in DB | "Marks must be between 0 and max marks" |
| **maxMarks** | number | ✓ | • Integer > 0<br>• Typically 100, but configurable per institution<br>• Must be >= marks value<br>• Cannot exceed 999 (soft check) | "Max marks must be greater than 0" |
| **percentage** | number | ✗ | • Computed: (marks / maxMarks) * 100<br>• Range: 0-100<br>• Precision: DECIMAL(5,2)<br>• Calculated server-side, not accepted from client | "Percentage is computed automatically" |
| **grade** | string | ✗ | • Computed from grade scale<br>• Typical values: 'A+', 'A', 'B', 'C', 'D', 'F'<br>• Retrieved from GradeScale entity<br>• Not accepted from client | "Grade is computed from marks and grade scale" |
| **gradeScaleId** | UUID | ✗ | • Optional<br>• If not provided: use institution default scale<br>• Must reference valid GradeScale<br>• GradeScale.institution_id must match | "Grade scale must be valid for the institution" |
| **remarks** | string | ✗ | • Optional<br>• If provided: max 500 chars<br>• Trimmed | "Remarks must be max 500 characters" |
| **recordedBy** | UUID | ✓ | • Must reference valid User (teacher/admin)<br>• User must have permission to record marks<br>• FK constraint | "Recorder must be a valid authorized user" |
| **isValid** | boolean | ✓ | • Default: true<br>• Set to false if marks are under review<br>• Cannot reject valid marks without reason (audit) | "Validity flag must be boolean" |

### Business Logic Validations

#### 1. Grade Calculation
```
WHEN marks are saved:
  - Fetch GradeScale for institution/session
  - Calculate grade based on percentage:
    - A+: 90-100%
    - A: 80-89%
    - B: 70-79%
    - C: 60-69%
    - D: 50-59%
    - F: <50%
  - Store grade for performance tracking
  - If GradeScale not found: use hardcoded defaults
```

#### 2. Duplicate Entry Prevention
```
WHEN creating marks record:
  - Check existing records where:
    - studentId == this.studentId
    - examinationId == this.examinationId
    - subjectId == this.subjectId
  - If record exists: REJECT with "Marks already recorded for this student-subject-exam"
  - Allow UPDATE of existing record (audit trail updated_at)
```

#### 3. Exam Completion Validation
```
BEFORE accepting marks:
  - Fetch Examination by examinationId
  - Check examination.status:
    - If status != 'completed': allow entry if 'ongoing', warn if 'upcoming'
    - If status == 'cancelled': REJECT
  - Check exam.endDate <= today (soft rule, warn if not)
```

#### 4. Student Active Status
```
BEFORE accepting marks:
  - Fetch Student by studentId
  - If student.status == 'graduated' or 'transferred': 
    - Allow marks entry but log warning
  - If student.status == 'inactive': REJECT
```

#### 5. Subject Eligibility
```
WHEN validating marks:
  - Fetch Subject by subjectId
  - Verify subject.classId matches student.classId
  - If mismatch: REJECT "Subject not taught in student's class"
```

#### 6. Percentage and Grade Consistency
```
AFTER storing marks:
  - Calculate percentage = (marks / maxMarks) * 100
  - Look up grade from GradeScale
  - Store both for denormalization (denormalization allowed for performance)
  - Both computed server-side, never accepted from client
```

---

## Attendance Entity

**Type Definition:**
```typescript
interface Attendance {
  id: UUID;
  studentId: UUID;                // FK to Student
  date: string;                   // ISO 8601 date
  status: 'present' | 'absent' | 'late' | 'half_day' | 'on_leave' | 'holiday';
  remarks?: string;               // Reason for absence/late/etc
  markedBy: UUID;                 // Teacher/admin who marked
  markedAt: timestamp;            // When attendance was marked
  createdAt: timestamp;
  updatedAt: timestamp;
}
```

### Field-Level Validations

| Field | Type | Required | Validation Rules | Error Message |
|-------|------|----------|------------------|----------------|
| **studentId** | UUID | ✓ | • Must reference valid Student<br>• Student must be active/transferred in institution<br>• FK constraint | "Student must exist and be active" |
| **date** | date | ✓ | • ISO 8601 format<br>• Must be within academic session dates<br>• Cannot be future date<br>• Cannot be weekend/holiday (validate, warn only) | "Attendance date must be within academic session, not future" |
| **status** | enum | ✓ | • Value: 'present' \| 'absent' \| 'late' \| 'half_day' \| 'on_leave' \| 'holiday'<br>• Default: none (required)<br>• Case-sensitive | "Status must be one of: present, absent, late, half_day, on_leave, holiday" |
| **remarks** | string | ✗ | • Optional<br>• If status == 'absent' or 'late': encouraged (not required)<br>• If provided: max 500 chars<br>• Trimmed | "Remarks must be max 500 characters" |
| **markedBy** | UUID | ✓ | • Must reference valid User (teacher/admin)<br>• User must have permission to mark attendance<br>• FK constraint | "Attendance marker must be a valid authorized user" |

### Business Logic Validations

#### 1. Date Within Academic Session
```
WHEN validating attendance:
  - Fetch AcademicSession by student.academicSessionId
  - Check: session.startDate <= date <= session.endDate
  - If date outside range: REJECT "Attendance date outside academic session"
  - If date > today: REJECT "Cannot mark future attendance"
```

#### 2. Duplicate Attendance Prevention
```
WHEN creating attendance:
  - Check existing records where:
    - studentId == this.studentId
    - date == this.date
  - If record exists: 
    - Allow UPDATE (audit trail preserved)
    - Reject CREATE with "Attendance already marked for this date"
```

#### 3. Weekend/Holiday Validation (Warning Only)
```
WHEN marking attendance:
  - Check if date is in institution's holiday list
  - If holiday: allow entry but log warning
  - Return in response: "This is a holiday, attendance marked anyway"
  - Check if date is weekend (Saturday/Sunday for India):
    - Log warning but allow
```

#### 4. Status-Dependent Remarks
```
IF status == 'absent' OR status == 'late':
  - Remarks field should be encouraged in UI
  - But allow NULL (soft validation)
  - If remarks provided: max 500 chars
```

---

## Fee Entity

**Type Definition:**
```typescript
interface Fee {
  id: UUID;
  studentId: UUID;                // FK to Student
  academicSessionId: UUID;        // FK to AcademicSession
  totalAmount: number;            // DECIMAL(10,2)
  paidAmount: number;             // DECIMAL(10,2)
  pendingAmount: number;          // Computed: totalAmount - paidAmount
  dueDate: string;                // ISO 8601
  status: 'paid' | 'pending' | 'overdue' | 'partial';  // Computed
  installments: FeeInstallment[]; // Array of installment records
  createdAt: timestamp;
  updatedAt: timestamp;
}

interface FeeInstallment {
  id: UUID;
  feeId: UUID;
  amount: number;                 // DECIMAL(10,2)
  dueDate: string;                // ISO 8601
  paidDate?: string;              // ISO 8601, when paid
  status: 'paid' | 'pending' | 'overdue';  // Computed
}
```

### Field-Level Validations

| Field | Type | Required | Validation Rules | Error Message |
|-------|------|----------|------------------|----------------|
| **studentId** | UUID | ✓ | • Must reference valid Student<br>• Student must be active<br>• FK constraint | "Student must exist and be active" |
| **academicSessionId** | UUID | ✓ | • Must reference valid AcademicSession<br>• Session must be 'active' or 'completed'<br>• Unique per (studentId, academicSessionId)<br>• FK constraint | "Academic session must exist and be active" |
| **totalAmount** | number | ✓ | • DECIMAL(10,2) format<br>• > 0<br>• Max 999999.99<br>• Cannot be negative | "Total amount must be greater than 0" |
| **paidAmount** | number | ✓ | • DECIMAL(10,2)<br>• >= 0<br>• paidAmount <= totalAmount<br>• Updated on payment recording | "Paid amount cannot exceed total amount" |
| **pendingAmount** | number | ✗ | • Computed: totalAmount - paidAmount<br>• Auto-calculated, not from client<br>• Always >= 0 | "Pending amount is computed automatically" |
| **dueDate** | date | ✓ | • ISO 8601 format<br>• >= today (future or today)<br>• Typically: start of academic session | "Due date must be today or later" |
| **status** | enum | ✗ | • Computed from paidAmount and dueDate:<br>• 'paid': paidAmount == totalAmount<br>• 'pending': paidAmount == 0 AND dueDate > today<br>• 'partial': paidAmount > 0 AND paidAmount < totalAmount<br>• 'overdue': paidAmount < totalAmount AND dueDate < today<br>• Auto-calculated, not from client | "Status is computed based on payment state" |
| **installments** | array | ✗ | • Optional array of FeeInstallment objects<br>• If provided: sum of installments == totalAmount<br>• Each installment has valid amount and dueDate | "Sum of installments must equal total amount" |

### FeeInstallment Validations

| Field | Type | Required | Validation Rules | Error Message |
|-------|------|----------|------------------|----------------|
| **amount** | number | ✓ | • DECIMAL(10,2)<br>• > 0<br>• Cannot exceed fee.totalAmount | "Installment amount must be positive" |
| **dueDate** | date | ✓ | • ISO 8601<br>• > today (future)<br>• Should be sequential (each next due > previous) | "Installment due date must be in the future" |
| **paidDate** | date | ✗ | • Optional<br>• If provided: must be <= today<br>• Cannot be future date | "Paid date cannot be in the future" |
| **status** | enum | ✗ | • Computed:<br>• 'paid': paidDate != NULL<br>• 'pending': paidDate == NULL AND dueDate >= today<br>• 'overdue': paidDate == NULL AND dueDate < today | "Status is computed automatically" |

### Business Logic Validations

#### 1. Unique Fee per Student per Session
```
WHEN creating fee:
  - Check existing records where:
    - studentId == this.studentId
    - academicSessionId == this.academicSessionId
  - If record exists: REJECT "Fee record already exists for this student-session"
```

#### 2. Installment Sum Validation
```
IF installments are provided:
  - Calculate sum = SUM(installment.amount for all installments)
  - If sum != totalAmount:
    - REJECT: "Sum of installments must equal total amount"
```

#### 3. Status Computation
```
WHEN reading or updating fee:
  - If paidAmount == totalAmount: status = 'paid'
  - Else if paidAmount == 0 AND dueDate > today: status = 'pending'
  - Else if 0 < paidAmount < totalAmount: status = 'partial'
  - Else if paidAmount < totalAmount AND dueDate < today: status = 'overdue'
  - Store computed status for indexing/filtering
```

#### 4. Paid Amount Update
```
WHEN recording a payment:
  - Fetch current fee.paidAmount
  - Add payment amount: paidAmount += paymentAmount
  - Verify: paidAmount <= totalAmount
  - Update fee.updatedAt
  - Create audit log entry
```

---

## Class & Section Entities

**Type Definition:**
```typescript
interface Class {
  id: UUID;
  institutionId: UUID;            // FK to Institution
  name: string;                   // "Class 10", "Grade 5", etc
  academicSessionId: UUID;        // FK to AcademicSession
  sections: Section[];            // Related sections
  createdAt: timestamp;
  updatedAt: timestamp;
}

interface Section {
  id: UUID;
  classId: UUID;                  // FK to Class
  name: string;                   // "A", "B", "C"
  capacity: number;               // Max students
  classTeacherId?: UUID;          // FK to Teacher
  createdAt: timestamp;
  updatedAt: timestamp;
}
```

### Field-Level Validations

| Field | Type | Required | Validation Rules | Error Message |
|-------|------|----------|------------------|----------------|
| **Class.name** | string | ✓ | • Pattern: alphanumeric with spaces, hyphens<br>• Min 2, max 50 chars<br>• Unique per (institutionId, academicSessionId)<br>• Trimmed | "Class name must be unique in session, 2-50 characters" |
| **Section.name** | string | ✓ | • Pattern: single or double letter, number, or predefined: A-Z, 1-10, or 'A1'-'Z10'<br>• Max 10 chars<br>• Unique per classId<br>• Trimmed | "Section name must be unique in class (e.g., A, B, C, 1, 2)" |
| **Section.capacity** | number | ✓ | • Integer > 0<br>• Typically 30-60<br>• Max 999 | "Capacity must be a positive number" |
| **Section.classTeacherId** | UUID | ✗ | • Optional<br>• If provided: must reference valid Teacher<br>• Teacher must be in institution<br>• FK constraint | "Class teacher must be a valid teacher in the institution" |

### Business Logic Validations

#### 1. Class Uniqueness per Session
```
WHEN creating class:
  - Check where institutionId == this.institutionId AND academicSessionId == this.academicSessionId AND name == this.name
  - If exists: REJECT "Class already exists in this session"
```

#### 2. Section Uniqueness per Class
```
WHEN creating section:
  - Check where classId == this.classId AND name == this.name
  - If exists: REJECT "Section already exists in this class"
```

#### 3. Section Capacity Soft Check
```
WHEN assigning student to section:
  - Count active students in section
  - If count >= section.capacity:
    - Log warning but allow
    - Return warning: "Section is at capacity"
```

---

## Subject Entity

**Type Definition:**
```typescript
interface Subject {
  id: UUID;
  institutionId: UUID;            // FK to Institution
  classId: UUID;                  // FK to Class
  name: string;                   // "Mathematics", "English", etc
  code: string;                   // Unique: "MATH", "ENG", etc
  createdAt: timestamp;
  updatedAt: timestamp;
}
```

### Field-Level Validations

| Field | Type | Required | Validation Rules | Error Message |
|-------|------|----------|------------------|----------------|
| **name** | string | ✓ | • Min 3, max 100 chars<br>• Letters and spaces only<br>• Unique per classId<br>• Trimmed | "Subject name must be unique in class, 3-100 characters" |
| **code** | string | ✓ | • Pattern: uppercase letters and numbers only (e.g., "MATH", "ENG01")<br>• Min 3, max 20 chars<br>• Unique per institutionId<br>• Trimmed, uppercased | "Subject code must be unique in institution, 3-20 alphanumeric characters (uppercase)" |
| **classId** | UUID | ✓ | • Must reference valid Class<br>• Class must be in institution<br>• FK constraint | "Class must exist" |

---

## Examination Entity

**Type Definition:**
```typescript
interface Examination {
  id: UUID;
  institutionId: UUID;            // FK to Institution
  academicSessionId: UUID;        // FK to AcademicSession
  name: string;                   // "Midterm Exam", "Unit Test 1"
  examType: 'unit_test' | 'midterm' | 'final' | 'practical';
  startDate: string;              // ISO 8601
  endDate: string;                // ISO 8601
  classIds: UUID[];               // Classes participating
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  createdAt: timestamp;
  updatedAt: timestamp;
}
```

### Field-Level Validations

| Field | Type | Required | Validation Rules | Error Message |
|-------|------|----------|------------------|----------------|
| **name** | string | ✓ | • Min 5, max 100 chars<br>• Unique per academicSessionId<br>• Trimmed | "Examination name must be unique in session, 5-100 characters" |
| **examType** | enum | ✓ | • Value: 'unit_test' \| 'midterm' \| 'final' \| 'practical' | "Exam type must be valid" |
| **startDate** | date | ✓ | • ISO 8601<br>• > today OR >= today (allow present day)<br>• < endDate | "Start date must be before end date" |
| **endDate** | date | ✓ | • ISO 8601<br>• > startDate<br>• Should be <= session.endDate | "End date must be after start date and within session" |
| **classIds** | UUID[] | ✓ | • Array of valid Class IDs<br>• Min 1 class<br>• All classes in institution<br>• FK constraint | "Must include at least one class" |
| **status** | enum | ✓ | • Value: 'upcoming' \| 'ongoing' \| 'completed' \| 'cancelled'<br>• Auto-computed from dates if not provided<br>• Can be manually set | "Status must be valid" |

### Business Logic Validations

#### 1. Exam Uniqueness per Session
```
WHEN creating exam:
  - Check where academicSessionId == this.academicSessionId AND name == this.name
  - If exists: REJECT
```

#### 2. Status Auto-Computation
```
IF status not explicitly set:
  - If today < startDate: status = 'upcoming'
  - If startDate <= today <= endDate: status = 'ongoing'
  - If today > endDate: status = 'completed'
```

---

## Cross-Entity Validations

### 1. Student-Parent Relationship
```
WHEN creating/updating student:
  - Verify parentId references valid Parent
  - Parent must be in same institution
  - Parent must not be "orphaned" (no students) if newly assigned
```

### 2. Academic Session Temporal Consistency
```
WHEN creating marks/attendance/exam within a session:
  - Fetch session.startDate, session.endDate
  - Validate that exam/marks/attendance dates are within session range
  - Reject if dates outside range
```

### 3. Class-Section-Student Hierarchy
```
WHEN assigning student to section:
  - Fetch section.classId
  - Fetch class.academicSessionId
  - Verify consistency: student.classId == section.classId
  - Verify consistency: student.academicSessionId == class.academicSessionId
```

### 4. Subject-Class-Marks Consistency
```
WHEN recording marks for a subject:
  - Fetch subject.classId
  - Fetch student.classId
  - Verify subject.classId == student.classId
  - If mismatch: REJECT "Subject not taught in student's class"
```

### 5. Teacher Assignment Validation
```
WHEN assigning teacher to class/section:
  - Fetch teacher
  - Verify teacher.status == 'active'
  - Verify subject is in teacher.subjects
  - Verify teacher is in same institution
```

### 6. Date Order Validations
```
FOR all date fields:
  - admissionDate <= today
  - dateOfBirth + min_age <= today
  - examStartDate < examEndDate
  - sessionStartDate < sessionEndDate
  - sessionEndDate >= today (if session is current)
```

---

## Shared Validation Utilities

### Phone Number Normalization
```typescript
function normalizePhone(raw: string): string {
  // Remove all non-digit characters except leading +
  return raw.replace(/[^\d+]/g, '').replace(/^(\+)?/, (match) => match || '');
}

function isValidPhone(phone: string): boolean {
  const normalized = normalizePhone(phone);
  // 7-15 digits with optional leading +
  return /^\+?\d{7,15}$/.test(normalized);
}

// Examples:
// "+91-98765-43210" -> "+919876543210" ✓
// "0 9876543210" -> "09876543210" ✓
// "+1 (555) 234-5678" -> "+15552345678" ✓
// "12345" -> invalid (< 7 digits)
```

### Email Normalization
```typescript
function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return pattern.test(normalizeEmail(email));
}

// Examples:
// "User@Example.COM " -> "user@example.com" ✓
// "invalid.email" -> invalid (no @domain)
```

### Date Validation
```typescript
function isValidDate(dateStr: string): boolean {
  const d = new Date(dateStr);
  return d instanceof Date && !isNaN(d.getTime());
}

function isFutureDate(dateStr: string): boolean {
  return new Date(dateStr) > new Date();
}

function isPastDate(dateStr: string): boolean {
  return new Date(dateStr) < new Date();
}

function isDateInRange(dateStr: string, startDate: string, endDate: string): boolean {
  const d = new Date(dateStr);
  const s = new Date(startDate);
  const e = new Date(endDate);
  return d >= s && d <= e;
}

function getAge(dateOfBirth: string): number {
  const today = new Date();
  const dob = new Date(dateOfBirth);
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}
```

### String Normalization
```typescript
function normalizeString(str: string): string {
  return str.trim();
}

function normalizeNameField(name: string): string {
  // Allow letters, spaces, hyphens; remove extra whitespace
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^a-zA-Z\s-]/g, '');
}

// Validation pattern for name fields
const NAME_PATTERN = /^[a-zA-Z\s-]{2,100}$/;

function isValidName(name: string): boolean {
  return NAME_PATTERN.test(normalizeNameField(name));
}
```

---

## Implementation Examples

### Example 1: Zod Schema for Student (Node.js/Express)

```typescript
import { z } from 'zod';

const StudentSchema = z.object({
  admissionNumber: z
    .string()
    .min(5, 'Min 5 characters')
    .max(20, 'Max 20 characters')
    .regex(/^[A-Z0-9/]{5,20}$/, 'Alphanumeric and / only')
    .transform((val) => val.toUpperCase()),
    
  firstName: z
    .string()
    .min(2, 'Min 2 characters')
    .max(100, 'Max 100 characters')
    .regex(/^[a-zA-Z\s-]+$/, 'Letters, spaces, hyphens only')
    .transform((val) => val.trim()),
    
  lastName: z
    .string()
    .min(2, 'Min 2 characters')
    .max(100, 'Max 100 characters')
    .regex(/^[a-zA-Z\s-]+$/, 'Letters, spaces, hyphens only')
    .transform((val) => val.trim()),
    
  dateOfBirth: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), 'Invalid date format')
    .refine((val) => new Date(val) < new Date(), 'Date must be in past')
    .refine((val) => {
      const age = getAge(val);
      return age >= 5 && age <= 25;
    }, 'Age must be between 5 and 25 years'),
    
  gender: z.enum(['male', 'female', 'other']),
  
  email: z
    .string()
    .email('Valid email required')
    .optional()
    .transform((val) => val?.trim().toLowerCase()),
    
  phone: z
    .string()
    .optional()
    .refine(
      (val) => !val || isValidPhone(val),
      'Phone must be 7-15 digits with optional +'
    ),
    
  classId: z.string().uuid('Invalid class ID'),
  sectionId: z.string().uuid('Invalid section ID'),
  rollNumber: z
    .string()
    .optional()
    .regex(/^[a-zA-Z0-9]*$/, 'Alphanumeric only'),
});

type Student = z.infer<typeof StudentSchema>;

// Usage in route
app.post('/students', async (req, res) => {
  try {
    const validated = StudentSchema.parse(req.body);
    // Check uniqueness in database
    const existing = await db.student.findUnique({
      where: { admissionNumber: validated.admissionNumber },
    });
    if (existing) {
      return res.status(409).json({ error: 'Admission number already exists' });
    }
    // Save to database
    const created = await db.student.create({ data: validated });
    res.status(201).json(created);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.flatten() });
    }
    res.status(500).json({ error: 'Server error' });
  }
});
```

### Example 2: Database Constraints (PostgreSQL)

```sql
-- Student table with constraints
CREATE TABLE student (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  admission_number VARCHAR(20) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  date_of_birth DATE NOT NULL,
  gender VARCHAR(10) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20),
  class_id UUID NOT NULL,
  section_id UUID NOT NULL,
  roll_number VARCHAR(20),
  status VARCHAR(20) DEFAULT 'active',
  parent_id UUID NOT NULL,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Constraints
  CONSTRAINT email_format CHECK (email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  CONSTRAINT phone_format CHECK (phone ~ '^\+?\d{7,15}$' OR phone IS NULL),
  CONSTRAINT valid_dob CHECK (date_of_birth < CURRENT_DATE),
  CONSTRAINT valid_age CHECK (EXTRACT(YEAR FROM AGE(date_of_birth)) BETWEEN 5 AND 25),
  CONSTRAINT valid_gender CHECK (gender IN ('male', 'female', 'other')),
  CONSTRAINT valid_status CHECK (status IN ('active', 'inactive', 'transferred', 'graduated')),
  
  -- Unique constraints
  UNIQUE(institution_id, admission_number),
  UNIQUE(institution_id, email),
  UNIQUE(class_id, section_id, roll_number, status) WHERE status = 'active',
  
  -- Foreign keys
  FOREIGN KEY (institution_id) REFERENCES institution(id),
  FOREIGN KEY (class_id) REFERENCES class(id),
  FOREIGN KEY (section_id) REFERENCES section(id),
  FOREIGN KEY (parent_id) REFERENCES parent(id)
);

-- Indexes
CREATE INDEX idx_student_institution ON student(institution_id);
CREATE INDEX idx_student_email ON student(email) WHERE email IS NOT NULL;
CREATE INDEX idx_student_status ON student(status);
```

### Example 3: Custom Validation Logic (Node.js)

```typescript
async function validateStudentUniqueness(
  data: Partial<Student>,
  institutionId: string,
  excludeId?: string
): Promise<ValidationError[]> {
  const errors: ValidationError[] = [];
  
  // Check admission number uniqueness
  if (data.admissionNumber) {
    const exists = await db.student.findFirst({
      where: {
        institutionId,
        admissionNumber: data.admissionNumber,
        id: excludeId ? { not: excludeId } : undefined,
      },
    });
    if (exists) {
      errors.push({
        field: 'admissionNumber',
        message: 'Admission number already exists in institution',
      });
    }
  }
  
  // Check email uniqueness
  if (data.email) {
    const normalized = data.email.trim().toLowerCase();
    const exists = await db.student.findFirst({
      where: {
        institutionId,
        email: normalized,
        id: excludeId ? { not: excludeId } : undefined,
      },
    });
    if (exists) {
      errors.push({
        field: 'email',
        message: 'Email already in use',
      });
    }
  }
  
  // Check roll number uniqueness per section
  if (data.rollNumber && data.classId && data.sectionId) {
    const exists = await db.student.findFirst({
      where: {
        classId: data.classId,
        sectionId: data.sectionId,
        rollNumber: data.rollNumber,
        status: 'active',
        id: excludeId ? { not: excludeId } : undefined,
      },
    });
    if (exists) {
      errors.push({
        field: 'rollNumber',
        message: 'Roll number already exists in this class and section',
      });
    }
  }
  
  return errors;
}

// Usage
app.post('/students', async (req, res) => {
  try {
    const validated = StudentSchema.parse(req.body);
    const uniqueErrors = await validateStudentUniqueness(
      validated,
      req.user.institutionId
    );
    if (uniqueErrors.length > 0) {
      return res.status(409).json({ errors: uniqueErrors });
    }
    const created = await db.student.create({
      data: { ...validated, institutionId: req.user.institutionId },
    });
    res.status(201).json(created);
  } catch (error) {
    // Handle error
  }
});
```

---

## Summary

This validation rules document provides:

1. **Comprehensive field-level rules** for all core entities (Student, Parent, Teacher, Marks, Attendance, Fee, etc.)
2. **Business logic validations** including uniqueness, state transitions, and cross-entity consistency
3. **Reusable patterns** for phone, email, date, and name normalization
4. **Database constraints** that enforce rules at the persistence layer
5. **Implementation examples** using Zod + PostgreSQL
6. **Error handling** with appropriate HTTP status codes and messages
7. **Audit trail** considerations for compliance and debugging

All validations are **independent of frontend logic** and can be applied by any client accessing the API. The backend acts as the single source of truth for all business rules.
