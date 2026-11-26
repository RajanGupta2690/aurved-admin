# Aurved Admin - Complete Database Schema Design

**Document Version:** 1.0  
**Created:** 2024-11-25  
**Purpose:** Define the complete relational database schema for the Aurved Admin academic management system  
**Database Type:** PostgreSQL (recommended) / MySQL 8.0+  
**Technology Stack:** Node.js/Express backend with TypeORM or Prisma ORM

---

## Table of Contents

1. [Overview](#overview)
2. [Entity-Relationship Diagram](#entity-relationship-diagram)
3. [Core Entities](#core-entities)
4. [Academic Entities](#academic-entities)
5. [People Entities](#people-entities)
6. [Marks & Attendance Entities](#marks--attendance-entities)
7. [Fee Management](#fee-management)
8. [Audit & Soft Delete Pattern](#audit--soft-delete-pattern)
9. [Indexes & Query Optimization](#indexes--query-optimization)
10. [Data Validation Rules](#data-validation-rules)
11. [Relationships Summary](#relationships-summary)

---

## Overview

The Aurved Admin database supports complete academic lifecycle management with:

- **Multi-tenant architecture**: One Institution with multiple Campuses (future)
- **Organizational hierarchy**: Institution → Class → Section → Student
- **Academic management**: Subjects, Marks, Attendance, Exams, Report Cards
- **Role-based access**: Teacher, Principal, Accountant, Admin
- **Audit compliance**: Soft deletes, audit trails, timestamp tracking
- **Data integrity**: Foreign keys, unique constraints, check constraints

### Design Principles

1. **Soft Deletes**: All transactional entities (Student, Marks, Attendance) support soft deletes via `deleted_at` timestamp
2. **Audit Trail**: All entities track `created_by`, `created_at`, `updated_by`, `updated_at` for compliance
3. **UUID Primary Keys**: All tables use UUID v4 for primary keys (globally unique, non-sequential)
4. **Normalized Structure**: Avoid data redundancy; use foreign keys for relationships
5. **Performance**: Strategic indexes on commonly filtered/joined columns
6. **Type Safety**: Enums for fixed-value fields (status, gender, role, etc.)

---

## Entity-Relationship Diagram

```mermaid
erDiagram
    INSTITUTION ||--o{ ACADEMIC_SESSION : has
    INSTITUTION ||--o{ CLASS : has
    INSTITUTION ||--o{ STAFF : has
    INSTITUTION ||--o{ GRADE_SCALE : defines
    INSTITUTION ||--o{ DESIGNATION : has
    INSTITUTION ||--o{ DEPARTMENT : has
    INSTITUTION ||--o{ USER : has
    
    ACADEMIC_SESSION ||--o{ CLASS : assigns
    ACADEMIC_SESSION ||--o{ EXAMINATION : has
    
    CLASS ||--o{ SECTION : contains
    CLASS ||--o{ SUBJECT : has
    
    SECTION ||--o{ STUDENT : enrolls
    SECTION ||--o{ TEACHER_ASSIGNMENT : assigns
    SECTION ||--o{ ATTENDANCE : records
    
    STUDENT ||--o{ MARKS : earns
    STUDENT ||--o{ ATTENDANCE : has
    STUDENT ||--o{ FEE : owes
    STUDENT ||--o{ STUDENT_RANKING : has
    STUDENT ||--o{ STUDENT_ATTENDANCE_SUMMARY : has
    STUDENT ||--o{ STUDENT_SESSION : enrolls
    
    STAFF ||--o{ TEACHER : is
    STAFF ||--o{ TEACHER_ASSIGNMENT : performs
    STAFF ||--o{ TEACHER_SUBJECT : teaches
    
    SUBJECT ||--o{ MARKS : recorded_in
    SUBJECT ||--o{ TEACHER_SUBJECT : assigned_to
    SUBJECT ||--o{ EXAMINATION_SUBJECT : scheduled_in
    
    EXAMINATION ||--o{ EXAMINATION_SUBJECT : contains
    EXAMINATION ||--o{ MARKS : covers
    
    MARKS ||--o{ GRADE_SCALE : maps_to
    ATTENDANCE ||--o{ USER : marked_by
    MARKS ||--o{ USER : entered_by
    
    TEACHER_ASSIGNMENT ||--o{ SECTION : teaches_to
    TEACHER_ASSIGNMENT ||--o{ STAFF : from
    
    TEACHER_SUBJECT ||--o{ STAFF : from
    TEACHER_SUBJECT ||--o{ SUBJECT : teaches
    TEACHER_SUBJECT ||--o{ CLASS : in_class
    
    FEE ||--o{ ACADEMIC_SESSION : for
    FEE ||--o{ FEE_INSTALLMENT : divides_into
    
    USER ||--o{ STAFF : references
    USER ||--o{ STUDENT : references
```

---

## Core Entities

### 1. INSTITUTION

Master entity defining the school/college.

```sql
CREATE TABLE institution (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL UNIQUE,
  type ENUM('school', 'college', 'university', 'institute') NOT NULL DEFAULT 'school',
  logo_url VARCHAR(500),
  address TEXT NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  pincode VARCHAR(10) NOT NULL,
  country VARCHAR(100) DEFAULT 'India',
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  website VARCHAR(255),
  established_year INT,
  registration_number VARCHAR(100),
  board_affiliation VARCHAR(100),
  curriculum_type VARCHAR(50),
  enabled_modules TEXT[] DEFAULT ARRAY['dashboard', 'admission', 'students', 'academics', 'attendance', 'fees', 'reports'],
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT phone_format CHECK (phone ~ '^\+?[0-9\-\(\) ]{10,}$'),
  CONSTRAINT email_format CHECK (email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$')
);

CREATE INDEX idx_institution_name ON institution(name);
CREATE INDEX idx_institution_email ON institution(email);
```

---

### 2. ACADEMIC_SESSION

Defines academic year/term (e.g., 2024-2025, Sem 1).

```sql
CREATE TABLE academic_session (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  name VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  status ENUM('upcoming', 'active', 'completed', 'cancelled') NOT NULL DEFAULT 'upcoming',
  term_number INT, -- Optional: term 1, 2, 3 within an academic year
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (institution_id) REFERENCES institution(id) ON DELETE CASCADE,
  CONSTRAINT valid_dates CHECK (start_date < end_date),
  UNIQUE(institution_id, name) -- One session name per institution
);

CREATE INDEX idx_academic_session_institution ON academic_session(institution_id);
CREATE INDEX idx_academic_session_is_current ON academic_session(is_current) WHERE is_current = TRUE;
CREATE INDEX idx_academic_session_dates ON academic_session(start_date, end_date);
```

---

### 3. DESIGNATION

Job titles for staff (Principal, Teacher, Accountant, etc.).

```sql
CREATE TABLE designation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(50) NOT NULL,
  level INT, -- 1=Principal, 2=Senior Teacher, 3=Teacher, 4=Junior Staff
  base_salary DECIMAL(10, 2),
  description TEXT,
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (institution_id) REFERENCES institution(id) ON DELETE CASCADE,
  UNIQUE(institution_id, code)
);

CREATE INDEX idx_designation_institution ON designation(institution_id);
```

---

### 4. DEPARTMENT

Departments within institution (Academic, Admin, Non-Academic, etc.).

```sql
CREATE TABLE department (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(50) NOT NULL,
  head_staff_id UUID,
  description TEXT,
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (institution_id) REFERENCES institution(id) ON DELETE CASCADE,
  UNIQUE(institution_id, code)
);

CREATE INDEX idx_department_institution ON department(institution_id);
```

---

### 5. GRADE_SCALE

Lookup table: maps marks (0-100) to grades (A+, A, B, etc.).  
Institution and session-specific for flexibility.

```sql
CREATE TABLE grade_scale (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  academic_session_id UUID, -- NULL = institution-wide default
  grade_label VARCHAR(10) NOT NULL,
  min_marks DECIMAL(5, 2) NOT NULL,
  max_marks DECIMAL(5, 2) NOT NULL,
  description VARCHAR(100),
  sort_order INT NOT NULL,
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (institution_id) REFERENCES institution(id) ON DELETE CASCADE,
  FOREIGN KEY (academic_session_id) REFERENCES academic_session(id) ON DELETE SET NULL,
  CONSTRAINT valid_marks CHECK (min_marks >= 0 AND max_marks <= 100 AND min_marks <= max_marks),
  UNIQUE(institution_id, academic_session_id, grade_label)
);

CREATE INDEX idx_grade_scale_institution ON grade_scale(institution_id);
CREATE INDEX idx_grade_scale_session ON grade_scale(academic_session_id);
CREATE INDEX idx_grade_scale_marks ON grade_scale(min_marks, max_marks);
```

---

## Academic Entities

### 6. CLASS

Represents a grade/standard (e.g., Grade 1, Grade 10, Class XI).

```sql
CREATE TABLE class (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  academic_session_id UUID NOT NULL,
  name VARCHAR(50) NOT NULL,
  code VARCHAR(20) NOT NULL,
  level INT NOT NULL, -- 1-12 for school, 1-4 for college
  curriculum_type VARCHAR(50),
  capacity INT NOT NULL DEFAULT 50,
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP WITH TIME ZONE,
  
  FOREIGN KEY (institution_id) REFERENCES institution(id) ON DELETE CASCADE,
  FOREIGN KEY (academic_session_id) REFERENCES academic_session(id) ON DELETE CASCADE,
  UNIQUE(institution_id, academic_session_id, name)
);

CREATE INDEX idx_class_institution ON class(institution_id);
CREATE INDEX idx_class_session ON class(academic_session_id);
CREATE INDEX idx_class_deleted ON class(deleted_at);
```

---

### 7. SECTION

Divisions within a class (e.g., Class X-A, Class X-B).

```sql
CREATE TABLE section (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL,
  name VARCHAR(50) NOT NULL,
  code VARCHAR(20) NOT NULL,
  capacity INT NOT NULL DEFAULT 50,
  class_teacher_id UUID, -- Foreign key to staff
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP WITH TIME ZONE,
  
  FOREIGN KEY (class_id) REFERENCES class(id) ON DELETE CASCADE,
  UNIQUE(class_id, name)
);

CREATE INDEX idx_section_class ON section(class_id);
CREATE INDEX idx_section_deleted ON section(deleted_at);
```

---

### 8. SUBJECT

Academic subjects taught in a class (Math, English, Science, etc.).

```sql
CREATE TABLE subject (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(20) NOT NULL,
  description TEXT,
  credit_points DECIMAL(3, 1),
  is_mandatory BOOLEAN DEFAULT TRUE,
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP WITH TIME ZONE,
  
  FOREIGN KEY (class_id) REFERENCES class(id) ON DELETE CASCADE,
  UNIQUE(class_id, code)
);

CREATE INDEX idx_subject_class ON subject(class_id);
CREATE INDEX idx_subject_deleted ON subject(deleted_at);
```

---

### 9. EXAMINATION

Represents exams (Unit Test, Midterm, Final, Practical).

```sql
CREATE TABLE examination (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  academic_session_id UUID NOT NULL,
  name VARCHAR(100) NOT NULL,
  exam_type ENUM('unit_test', 'midterm', 'final', 'practical', 'assignment', 'other') NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status ENUM('upcoming', 'ongoing', 'completed', 'cancelled') NOT NULL DEFAULT 'upcoming',
  total_marks INT DEFAULT 100,
  passing_marks INT DEFAULT 35,
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP WITH TIME ZONE,
  
  FOREIGN KEY (institution_id) REFERENCES institution(id) ON DELETE CASCADE,
  FOREIGN KEY (academic_session_id) REFERENCES academic_session(id) ON DELETE CASCADE,
  CONSTRAINT valid_dates CHECK (start_date <= end_date),
  UNIQUE(institution_id, academic_session_id, name, exam_type)
);

CREATE INDEX idx_examination_institution ON examination(institution_id);
CREATE INDEX idx_examination_session ON examination(academic_session_id);
CREATE INDEX idx_examination_dates ON examination(start_date, end_date);
CREATE INDEX idx_examination_deleted ON examination(deleted_at);
```

---

### 10. EXAMINATION_SUBJECT

Junction table: which subjects are covered in which exams.

```sql
CREATE TABLE examination_subject (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  examination_id UUID NOT NULL,
  subject_id UUID NOT NULL,
  total_marks INT DEFAULT 100,
  passing_marks INT DEFAULT 35,
  question_paper_url VARCHAR(500),
  
  -- Audit
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (examination_id) REFERENCES examination(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subject(id) ON DELETE CASCADE,
  UNIQUE(examination_id, subject_id)
);

CREATE INDEX idx_examination_subject_exam ON examination_subject(examination_id);
CREATE INDEX idx_examination_subject_subject ON examination_subject(subject_id);
```

---

## People Entities

### 11. STAFF

All staff members (teachers, admin, accountants, etc.).

```sql
CREATE TABLE staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  employee_id VARCHAR(50) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  full_name VARCHAR(200) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  date_of_birth DATE NOT NULL,
  gender ENUM('male', 'female', 'other') NOT NULL,
  blood_group VARCHAR(10),
  joining_date DATE NOT NULL,
  resignation_date DATE,
  qualification TEXT,
  experience_years INT,
  department_id UUID,
  designation_id UUID NOT NULL,
  address TEXT,
  city VARCHAR(100),
  state VARCHAR(100),
  pincode VARCHAR(10),
  permanent_address TEXT,
  photo_url VARCHAR(500),
  status ENUM('active', 'inactive', 'on_leave', 'resigned') NOT NULL DEFAULT 'active',
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP WITH TIME ZONE,
  
  FOREIGN KEY (institution_id) REFERENCES institution(id) ON DELETE CASCADE,
  FOREIGN KEY (department_id) REFERENCES department(id) ON DELETE SET NULL,
  FOREIGN KEY (designation_id) REFERENCES designation(id) ON DELETE RESTRICT,
  UNIQUE(institution_id, employee_id),
  UNIQUE(email)
);

CREATE INDEX idx_staff_institution ON staff(institution_id);
CREATE INDEX idx_staff_email ON staff(email);
CREATE INDEX idx_staff_designation ON staff(designation_id);
CREATE INDEX idx_staff_status ON staff(status);
CREATE INDEX idx_staff_deleted ON staff(deleted_at);
```

---

### 12. USER

Authentication and authorization for all users (staff, students, parents).

```sql
CREATE TABLE user (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  username VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  user_type ENUM('staff', 'student', 'parent', 'admin') NOT NULL,
  role VARCHAR(50) NOT NULL, -- 'principal', 'teacher', 'student', 'parent', 'admin'
  staff_id UUID, -- If user_type = 'staff'
  student_id UUID, -- If user_type = 'student'
  parent_id UUID, -- If user_type = 'parent'
  status ENUM('active', 'inactive', 'suspended', 'disabled') NOT NULL DEFAULT 'active',
  last_login TIMESTAMP WITH TIME ZONE,
  two_factor_enabled BOOLEAN DEFAULT FALSE,
  two_factor_secret VARCHAR(255),
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP WITH TIME ZONE,
  
  FOREIGN KEY (institution_id) REFERENCES institution(id) ON DELETE CASCADE,
  FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE SET NULL,
  UNIQUE(institution_id, username),
  UNIQUE(email)
);

CREATE INDEX idx_user_institution ON user(institution_id);
CREATE INDEX idx_user_email ON user(email);
CREATE INDEX idx_user_staff_id ON user(staff_id);
CREATE INDEX idx_user_student_id ON user(student_id);
CREATE INDEX idx_user_status ON user(status);
CREATE INDEX idx_user_deleted ON user(deleted_at);
```

---

### 13. STUDENT

Individual student records.

```sql
CREATE TABLE student (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  admission_number VARCHAR(50) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  full_name VARCHAR(200) NOT NULL,
  date_of_birth DATE NOT NULL,
  gender ENUM('male', 'female', 'other') NOT NULL,
  blood_group VARCHAR(10),
  caste VARCHAR(50),
  religion VARCHAR(50),
  nationality VARCHAR(50) DEFAULT 'Indian',
  address TEXT NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  pincode VARCHAR(10) NOT NULL,
  country VARCHAR(100) DEFAULT 'India',
  email VARCHAR(255),
  phone VARCHAR(20),
  admission_date DATE NOT NULL,
  academic_session_id UUID NOT NULL,
  class_id UUID NOT NULL,
  section_id UUID NOT NULL,
  roll_number VARCHAR(20) NOT NULL,
  parent_id UUID NOT NULL,
  transport_required BOOLEAN DEFAULT FALSE,
  hostel_required BOOLEAN DEFAULT FALSE,
  status ENUM('active', 'inactive', 'transferred', 'graduated', 'expelled') NOT NULL DEFAULT 'active',
  photo_url VARCHAR(500),
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP WITH TIME ZONE,
  
  FOREIGN KEY (institution_id) REFERENCES institution(id) ON DELETE CASCADE,
  FOREIGN KEY (academic_session_id) REFERENCES academic_session(id) ON DELETE RESTRICT,
  FOREIGN KEY (class_id) REFERENCES class(id) ON DELETE RESTRICT,
  FOREIGN KEY (section_id) REFERENCES section(id) ON DELETE RESTRICT,
  FOREIGN KEY (parent_id) REFERENCES parent(id) ON DELETE RESTRICT,
  UNIQUE(institution_id, admission_number),
  UNIQUE(section_id, roll_number), -- Roll number unique within section
  CONSTRAINT valid_dob CHECK (date_of_birth < CURRENT_DATE)
);

CREATE INDEX idx_student_institution ON student(institution_id);
CREATE INDEX idx_student_section ON student(section_id);
CREATE INDEX idx_student_class ON student(class_id);
CREATE INDEX idx_student_parent ON student(parent_id);
CREATE INDEX idx_student_status ON student(status);
CREATE INDEX idx_student_deleted ON student(deleted_at);
CREATE INDEX idx_student_admission_number ON student(admission_number);
```

---

### 14. PARENT

Parent/guardian contact information.

```sql
CREATE TABLE parent (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  father_name VARCHAR(100),
  father_phone VARCHAR(20),
  father_email VARCHAR(255),
  father_occupation VARCHAR(100),
  mother_name VARCHAR(100),
  mother_phone VARCHAR(20),
  mother_email VARCHAR(255),
  mother_occupation VARCHAR(100),
  guardian_name VARCHAR(100),
  guardian_phone VARCHAR(20),
  guardian_email VARCHAR(255),
  guardian_relation VARCHAR(50),
  address TEXT NOT NULL,
  city VARCHAR(100),
  state VARCHAR(100),
  pincode VARCHAR(10),
  country VARCHAR(100) DEFAULT 'India',
  fee_payer ENUM('father', 'mother', 'guardian'),
  emergency_contact_name VARCHAR(100),
  emergency_contact_phone VARCHAR(20),
  emergency_contact_relation VARCHAR(50),
  contact_preference ENUM('call', 'sms', 'whatsapp', 'email') DEFAULT 'whatsapp',
  restricted_note TEXT,
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP WITH TIME ZONE,
  
  FOREIGN KEY (institution_id) REFERENCES institution(id) ON DELETE CASCADE
);

CREATE INDEX idx_parent_institution ON parent(institution_id);
CREATE INDEX idx_parent_deleted ON parent(deleted_at);
```

---

### 15. TEACHER_ASSIGNMENT

Maps teachers to classes/sections they teach (many-to-many).

```sql
CREATE TABLE teacher_assignment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL,
  section_id UUID NOT NULL,
  academic_session_id UUID NOT NULL,
  is_class_teacher BOOLEAN DEFAULT FALSE,
  start_date DATE NOT NULL,
  end_date DATE,
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP WITH TIME ZONE,
  
  FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
  FOREIGN KEY (section_id) REFERENCES section(id) ON DELETE CASCADE,
  FOREIGN KEY (academic_session_id) REFERENCES academic_session(id) ON DELETE CASCADE,
  UNIQUE(staff_id, section_id, academic_session_id)
);

CREATE INDEX idx_teacher_assignment_staff ON teacher_assignment(staff_id);
CREATE INDEX idx_teacher_assignment_section ON teacher_assignment(section_id);
CREATE INDEX idx_teacher_assignment_session ON teacher_assignment(academic_session_id);
CREATE INDEX idx_teacher_assignment_deleted ON teacher_assignment(deleted_at);
```

---

### 16. TEACHER_SUBJECT

Which teacher teaches which subject in which class.

```sql
CREATE TABLE teacher_subject (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL,
  subject_id UUID NOT NULL,
  class_id UUID NOT NULL,
  academic_session_id UUID NOT NULL,
  
  -- Audit
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subject(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES class(id) ON DELETE CASCADE,
  FOREIGN KEY (academic_session_id) REFERENCES academic_session(id) ON DELETE CASCADE,
  UNIQUE(staff_id, subject_id, class_id, academic_session_id)
);

CREATE INDEX idx_teacher_subject_staff ON teacher_subject(staff_id);
CREATE INDEX idx_teacher_subject_subject ON teacher_subject(subject_id);
CREATE INDEX idx_teacher_subject_class ON teacher_subject(class_id);
```

---

## Marks & Attendance Entities

### 17. MARKS

**CRITICAL ENTITY**: Student marks in subjects.

```sql
CREATE TABLE marks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  student_id UUID NOT NULL,
  subject_id UUID NOT NULL,
  examination_id UUID,
  academic_session_id UUID NOT NULL,
  class_id UUID NOT NULL,
  section_id UUID NOT NULL,
  
  marks_obtained DECIMAL(5, 2) NOT NULL,
  total_marks INT DEFAULT 100,
  percentage DECIMAL(5, 2),
  grade VARCHAR(10),
  
  teacher_remarks TEXT,
  entered_by UUID NOT NULL, -- Reference to staff/teacher
  marked_date DATE NOT NULL,
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP WITH TIME ZONE,
  
  FOREIGN KEY (institution_id) REFERENCES institution(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES student(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subject(id) ON DELETE RESTRICT,
  FOREIGN KEY (examination_id) REFERENCES examination(id) ON DELETE SET NULL,
  FOREIGN KEY (academic_session_id) REFERENCES academic_session(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES class(id) ON DELETE CASCADE,
  FOREIGN KEY (section_id) REFERENCES section(id) ON DELETE CASCADE,
  FOREIGN KEY (entered_by) REFERENCES staff(id) ON DELETE RESTRICT,
  UNIQUE(student_id, subject_id, examination_id, academic_session_id),
  CONSTRAINT valid_marks CHECK (marks_obtained >= 0 AND marks_obtained <= total_marks)
);

-- Critical indexes for dashboard and report queries
CREATE INDEX idx_marks_student ON marks(student_id);
CREATE INDEX idx_marks_student_session ON marks(student_id, academic_session_id);
CREATE INDEX idx_marks_class ON marks(class_id);
CREATE INDEX idx_marks_subject ON marks(subject_id);
CREATE INDEX idx_marks_examination ON marks(examination_id);
CREATE INDEX idx_marks_session ON marks(academic_session_id);
CREATE INDEX idx_marks_marked_date ON marks(marked_date);
CREATE INDEX idx_marks_deleted ON marks(deleted_at);
CREATE INDEX idx_marks_institution_session ON marks(institution_id, academic_session_id);
```

---

### 18. ATTENDANCE

Daily attendance records for students.

```sql
CREATE TABLE attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  student_id UUID NOT NULL,
  section_id UUID NOT NULL,
  academic_session_id UUID NOT NULL,
  date DATE NOT NULL,
  
  status ENUM('present', 'absent', 'late', 'half_day', 'on_leave', 'holiday', 'sick_leave') NOT NULL,
  teacher_remarks TEXT,
  marked_by UUID NOT NULL, -- Reference to staff/teacher
  marked_at TIMESTAMP WITH TIME ZONE NOT NULL,
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP WITH TIME ZONE,
  
  FOREIGN KEY (institution_id) REFERENCES institution(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES student(id) ON DELETE CASCADE,
  FOREIGN KEY (section_id) REFERENCES section(id) ON DELETE CASCADE,
  FOREIGN KEY (academic_session_id) REFERENCES academic_session(id) ON DELETE CASCADE,
  FOREIGN KEY (marked_by) REFERENCES staff(id) ON DELETE RESTRICT,
  UNIQUE(student_id, date, academic_session_id)
);

-- Critical indexes for attendance dashboard and reports
CREATE INDEX idx_attendance_student ON attendance(student_id);
CREATE INDEX idx_attendance_date ON attendance(date);
CREATE INDEX idx_attendance_student_date ON attendance(student_id, date);
CREATE INDEX idx_attendance_section ON attendance(section_id);
CREATE INDEX idx_attendance_session ON attendance(academic_session_id);
CREATE INDEX idx_attendance_status ON attendance(status);
CREATE INDEX idx_attendance_deleted ON attendance(deleted_at);
CREATE INDEX idx_attendance_institution_date ON attendance(institution_id, date);
```

---

### 19. STUDENT_ATTENDANCE_SUMMARY

Optimization table: pre-aggregated monthly/session attendance.

```sql
CREATE TABLE student_attendance_summary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  student_id UUID NOT NULL,
  academic_session_id UUID NOT NULL,
  month INT, -- NULL = entire session summary
  
  days_present INT NOT NULL DEFAULT 0,
  days_absent INT NOT NULL DEFAULT 0,
  days_late INT NOT NULL DEFAULT 0,
  days_half_day INT NOT NULL DEFAULT 0,
  days_on_leave INT NOT NULL DEFAULT 0,
  days_holiday INT NOT NULL DEFAULT 0,
  days_sick_leave INT NOT NULL DEFAULT 0,
  total_working_days INT NOT NULL DEFAULT 0,
  attendance_percentage DECIMAL(5, 2),
  
  last_updated TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (institution_id) REFERENCES institution(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES student(id) ON DELETE CASCADE,
  FOREIGN KEY (academic_session_id) REFERENCES academic_session(id) ON DELETE CASCADE,
  UNIQUE(student_id, academic_session_id, month)
);

CREATE INDEX idx_attendance_summary_student ON student_attendance_summary(student_id);
CREATE INDEX idx_attendance_summary_session ON student_attendance_summary(academic_session_id);
CREATE INDEX idx_attendance_summary_month ON student_attendance_summary(month);
```

---

### 20. STUDENT_RANKING

Rank/position of students in class or exam.

```sql
CREATE TABLE student_ranking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  student_id UUID NOT NULL,
  examination_id UUID, -- NULL = overall session ranking
  academic_session_id UUID NOT NULL,
  class_id UUID NOT NULL,
  section_id UUID NOT NULL,
  
  rank INT NOT NULL,
  total_students_in_class INT NOT NULL,
  total_marks_obtained DECIMAL(7, 2),
  percentage DECIMAL(5, 2),
  
  calculated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (institution_id) REFERENCES institution(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES student(id) ON DELETE CASCADE,
  FOREIGN KEY (examination_id) REFERENCES examination(id) ON DELETE SET NULL,
  FOREIGN KEY (academic_session_id) REFERENCES academic_session(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES class(id) ON DELETE CASCADE,
  FOREIGN KEY (section_id) REFERENCES section(id) ON DELETE CASCADE,
  UNIQUE(student_id, examination_id, academic_session_id)
);

CREATE INDEX idx_student_ranking_student ON student_ranking(student_id);
CREATE INDEX idx_student_ranking_session ON student_ranking(academic_session_id);
CREATE INDEX idx_student_ranking_exam ON student_ranking(examination_id);
CREATE INDEX idx_student_ranking_class ON student_ranking(class_id);
```

---

## Fee Management

### 21. FEE

Fee structure and payment tracking.

```sql
CREATE TABLE fee (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL,
  student_id UUID NOT NULL,
  academic_session_id UUID NOT NULL,
  
  total_amount DECIMAL(10, 2) NOT NULL,
  paid_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  pending_amount DECIMAL(10, 2) NOT NULL,
  discount_amount DECIMAL(10, 2) DEFAULT 0,
  
  due_date DATE NOT NULL,
  status ENUM('paid', 'pending', 'overdue', 'partial', 'waived') NOT NULL DEFAULT 'pending',
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP WITH TIME ZONE,
  
  FOREIGN KEY (institution_id) REFERENCES institution(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES student(id) ON DELETE CASCADE,
  FOREIGN KEY (academic_session_id) REFERENCES academic_session(id) ON DELETE CASCADE,
  UNIQUE(student_id, academic_session_id)
);

CREATE INDEX idx_fee_student ON fee(student_id);
CREATE INDEX idx_fee_session ON fee(academic_session_id);
CREATE INDEX idx_fee_status ON fee(status);
CREATE INDEX idx_fee_due_date ON fee(due_date);
CREATE INDEX idx_fee_deleted ON fee(deleted_at);
```

---

### 22. FEE_INSTALLMENT

Installment breakdown of fees.

```sql
CREATE TABLE fee_installment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fee_id UUID NOT NULL,
  
  installment_number INT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  due_date DATE NOT NULL,
  paid_date DATE,
  status ENUM('paid', 'pending', 'overdue', 'waived') NOT NULL DEFAULT 'pending',
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (fee_id) REFERENCES fee(id) ON DELETE CASCADE,
  UNIQUE(fee_id, installment_number)
);

CREATE INDEX idx_fee_installment_fee ON fee_installment(fee_id);
CREATE INDEX idx_fee_installment_status ON fee_installment(status);
CREATE INDEX idx_fee_installment_due_date ON fee_installment(due_date);
```

---

## Audit & Soft Delete Pattern

### Implementation Details

**Soft Delete Pattern:**

All transactional entities (marked with `deleted_at` column) support soft deletes:

```sql
-- Record is "soft deleted" when deleted_at is NOT NULL
-- Queries must filter: WHERE deleted_at IS NULL (default in ORM)

-- Example: Retrieve active students
SELECT * FROM student WHERE institution_id = ? AND deleted_at IS NULL;

-- Example: Retrieve only deleted students for audit
SELECT * FROM student WHERE institution_id = ? AND deleted_at IS NOT NULL;

-- Example: Restore soft-deleted record
UPDATE student SET deleted_at = NULL WHERE id = ? AND deleted_at IS NOT NULL;
```

**Audit Trail Pattern:**

Every entity tracks:
- `created_by`: UUID of user who created the record
- `created_at`: ISO 8601 timestamp
- `updated_by`: UUID of user who last modified the record
- `updated_at`: ISO 8601 timestamp (updated on every change)
- `deleted_at`: ISO 8601 timestamp (NULL = active, NOT NULL = deleted)

**ORM Configuration (Prisma Example):**

```prisma
model Marks {
  id              String    @id @default(uuid())
  studentId       String
  student         Student   @relation(fields: [studentId], references: [id])
  
  marksObtained   Decimal
  createdBy       String
  createdAt       DateTime  @default(now())
  updatedBy       String
  updatedAt       DateTime  @updatedAt
  deletedAt       DateTime?
  
  // Filter out soft-deleted records by default
  @@index([deletedAt])
}
```

---

## Indexes & Query Optimization

### Index Strategy

**Primary Indexes (on Foreign Keys):**
```sql
-- Every foreign key automatically indexed by database
-- Enables efficient joins
```

**Secondary Indexes (on frequently queried columns):**

| Table | Column(s) | Reason |
|-------|-----------|--------|
| marks | (student_id, academic_session_id) | Dashboard metrics, report card |
| marks | (class_id, academic_session_id) | Class rankings, averages |
| marks | (marked_date) | Filter by date range |
| attendance | (date) | Daily dashboards |
| attendance | (student_id, date) | Individual records |
| attendance | (institution_id, date) | Institution-wide reports |
| student | (section_id, roll_number) | Bulk operations |
| staff | (email) | Authentication |
| user | (email) | Authentication |
| grade_scale | (min_marks, max_marks) | Grade lookup |
| academic_session | (is_current) | Current session queries |

**Query Patterns:**

```sql
-- Dashboard metrics (Principal Dashboard)
SELECT AVG(m.marks_obtained) as avg_marks, COUNT(DISTINCT m.student_id) as total_students
FROM marks m
WHERE m.academic_session_id = ? AND m.deleted_at IS NULL
INDEX: marks(academic_session_id, deleted_at)

-- Student results (Student Results screen)
SELECT * FROM marks
WHERE student_id = ? AND academic_session_id = ?
INDEX: marks(student_id, academic_session_id)

-- Attendance percentage
SELECT COUNT(*) FILTER (WHERE status = 'present')::float / COUNT(*) * 100 as percentage
FROM attendance
WHERE student_id = ? AND date BETWEEN ? AND ? AND deleted_at IS NULL
INDEX: attendance(student_id, date, deleted_at)

-- Class rankings
SELECT s.id, s.full_name, SUM(m.marks_obtained) as total_marks
FROM student s
JOIN marks m ON s.id = m.student_id
WHERE s.section_id = ? AND m.academic_session_id = ? AND m.deleted_at IS NULL
ORDER BY total_marks DESC
INDEX: marks(section_id, academic_session_id, deleted_at)
```

---

## Data Validation Rules

### Database Constraints

| Constraint | Table | Rule | Enforcement |
|-----------|-------|------|------------|
| Check marks range | marks | `marks_obtained >= 0 AND marks_obtained <= total_marks` | CHECK |
| Check dates | academic_session | `start_date < end_date` | CHECK |
| Check grade marks | grade_scale | `min_marks <= max_marks` | CHECK |
| Check DOB | student | `date_of_birth < CURRENT_DATE` | CHECK |
| Email format | institution | `email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'` | CHECK |
| Phone format | staff | `phone ~ '^\+?[0-9\-\(\) ]{10,}$'` | CHECK |
| Unique session | academic_session | One current session per institution | UNIQUE + application logic |

### Application Layer Validation (Backend API)

```typescript
// Marks Entry Validation
{
  marks_obtained: { 
    required: true, 
    type: 'number', 
    min: 0, 
    max: 100,
    message: 'Marks must be between 0 and 100'
  },
  student_id: { 
    required: true, 
    type: 'uuid',
    message: 'Valid student ID required'
  },
  subject_id: { 
    required: true, 
    type: 'uuid',
    message: 'Subject must be assigned to class'
  },
  duplicate_check: 'student_id + subject_id + examination_id must be unique'
}

// Attendance Entry Validation
{
  date: { 
    required: true, 
    type: 'date',
    constraint: 'Cannot mark attendance for future dates'
  },
  status: { 
    required: true, 
    enum: ['present', 'absent', 'late', 'half_day', 'on_leave', 'holiday', 'sick_leave']
  }
}

// Student Enrollment Validation
{
  roll_number: {
    required: true,
    constraint: 'Unique within section_id'
  },
  section_capacity: {
    constraint: 'Cannot exceed section capacity'
  }
}
```

---

## Relationships Summary

### Core Organization Hierarchy

```
Institution (1)
  ├─ 1:N → AcademicSession
  ├─ 1:N → Class
  │  ├─ 1:N → Section
  │  │  ├─ 1:N → Student
  │  │  │  ├─ 1:N → Marks
  │  │  │  ├─ 1:N → Attendance
  │  │  │  └─ 1:N → Fee
  │  │  ├─ 1:N → Attendance (Section level)
  │  │  └─ N:M → Teacher (via TeacherAssignment)
  │  └─ 1:N → Subject
  │     └─ N:M → Marks
  ├─ 1:N → Examination
  │  └─ N:M → Subject (via ExaminationSubject)
  ├─ 1:N → Staff
  │  ├─ 1:N → TeacherAssignment
  │  └─ N:M → Subject (via TeacherSubject)
  ├─ 1:N → Parent
  ├─ 1:N → Designation
  ├─ 1:N → Department
  ├─ 1:N → GradeScale
  └─ 1:N → User
```

### Many-to-Many Relationships

| Relationship | Table 1 | Table 2 | Junction | Purpose |
|-------------|---------|---------|----------|---------|
| Teacher → Section | staff | section | teacher_assignment | Maps which teacher teaches which section |
| Teacher → Subject | staff | subject | teacher_subject | Maps which teacher teaches which subject |
| Exam → Subject | examination | subject | examination_subject | Maps which subjects are in which exams |

---

## Implementation Checklist

- [ ] Create database in PostgreSQL
- [ ] Run all table creation scripts
- [ ] Create indexes for performance
- [ ] Set up ORM (Prisma/TypeORM) models
- [ ] Configure foreign key constraints
- [ ] Add database views for complex queries (optional)
- [ ] Set up audit logging middleware
- [ ] Implement soft delete query filters in ORM
- [ ] Add database backups and recovery procedures
- [ ] Load initial data (Grade Scale, Designations, Departments)

---

## Migration Notes

**For Initial Setup:**

1. Create Institution first (parent of all other entities)
2. Create AcademicSession, Designation, Department
3. Create GradeScale with standard grade mappings (A+, A, B, C, D, E, F)
4. Create Class, Subject, Section
5. Create Staff, User accounts
6. Create Parent records
7. Create Student records (with soft delete disabled initially)
8. Create TeacherAssignment and TeacherSubject mappings
9. Enable soft delete restrictions once data is stable

**Data Growth Expectations:**

For a school with 500 students, 20 staff, 50 classes across 5 sessions:
- Marks table: ~500 students × 10 subjects × 2 exams × 5 sessions = ~50,000 records
- Attendance table: ~500 students × 200 working days × 5 sessions = ~500,000 records
- Use partitioning on `academic_session_id` for tables > 1M rows

---

**Document Status:** Complete  
**Next Phase:** Backend API implementation using this schema  
**Review Date:** Before API implementation  
**Last Updated:** 2024-11-25
