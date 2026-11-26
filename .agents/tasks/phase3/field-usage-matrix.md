# Field Usage Matrix - Data Minimisation Plan 19.5

**Project:** Aurved Admin  
**Date:** 2024-11-26  
**Purpose:** Comprehensive mapping of all backend fields to their UI screen usage, ensuring zero unused fields

---

## Overview

This matrix documents every field defined in the system's data models and maps its usage across UI screens. Fields without active usage are flagged for review. The matrix enforces data minimisation principles by ensuring every persisted field serves at least one screen's display or input requirements.

**Key Principles:**
- Every field must be used by at least one screen
- Fields are marked as read (R), write (W), or calculate (C) based on usage
- Audit trail tracking is noted for sensitive/historical data
- Optional vs Required status affects data collection and storage strategy

---

## Field Usage Matrix

| Entity.Field | Data Type | Used By Screen(s) | Operation | Required | Audit Trail | Notes |
|---|---|---|---|---|---|---|
| **User Model** | | | | | | |
| User.id | UUID/String | PrincipalDashboard, MarksEntry, StudentResults, ReportCard, TeacherPanel, ParentView | R | YES | YES | System-generated, identifies all sessions |
| User.name | VARCHAR(255) | PrincipalDashboard, MarksEntry, StudentResults, ReportCard, TeacherPanel, ParentView | R | YES | YES | Displayed in header, audit logs |
| User.email | VARCHAR(255) | Settings, Admission, Authentication | R/W | YES | YES | Unique identifier for login |
| User.role | ENUM | PrincipalDashboard, TeacherPanel, Settings, Access Control | R | YES | YES | Determines feature access and permissions |
| User.institutionId | UUID | PrincipalDashboard, AllScreens (filtering) | R | YES | NO | Multi-tenant isolation |
| User.permissions | JSON/Array | AllScreens (authorization) | R | YES | NO | Feature-level access control |
| User.avatar | VARCHAR(255) | PrincipalDashboard (header), TeacherPanel (header) | R/W | NO | NO | Optional profile image |
| **Institution Model** | | | | | | |
| Institution.id | UUID | AllScreens (context) | R | YES | NO | Institution context in every operation |
| Institution.name | VARCHAR(255) | PrincipalDashboard (header), ReportCard, ParentView | R | YES | YES | School/college identity display |
| Institution.type | ENUM | Settings, PrincipalDashboard | R/W | YES | YES | Determines feature availability |
| Institution.address | TEXT | ReportCard, ParentView, Settings | R | YES | NO | Contact & mailing purposes |
| Institution.contact | VARCHAR(20) | ReportCard, Settings, Communication | R | YES | NO | Phone for emergencies |
| Institution.email | VARCHAR(255) | ReportCard, Communication, Settings | R | YES | NO | Formal correspondence |
| Institution.enabledModules | JSON/Array | PrincipalDashboard (feature flags) | R/W | YES | YES | Controls module visibility |
| Institution.logo | VARCHAR(255) | PrincipalDashboard, ReportCard, ParentView | R/W | NO | NO | Branding |
| **Academic Session** | | | | | | |
| AcademicSession.id | UUID | PrincipalDashboard, MarksEntry, StudentResults, ReportCard, Timetable, Attendance | R | YES | YES | Temporal scope for all records |
| AcademicSession.name | VARCHAR(50) | PrincipalDashboard, MarksEntry, StudentResults, ReportCard | R | YES | NO | "2024-2025" label |
| AcademicSession.startDate | DATE | PrincipalDashboard, ReportCard, Attendance | R | YES | YES | Validation & reporting period |
| AcademicSession.endDate | DATE | PrincipalDashboard, ReportCard, Fee calculations | R | YES | YES | Validation & reporting period |
| AcademicSession.isCurrent | BOOLEAN | AllScreens (filtering) | R/W | YES | NO | Determines default session context |
| **Class Model** | | | | | | |
| Class.id | UUID | MarksEntry, StudentResults, ReportCard, TeacherPanel, Attendance, Timetable | R | YES | NO | Class grouping identifier |
| Class.name | VARCHAR(50) | PrincipalDashboard, MarksEntry, StudentResults, ReportCard, Attendance | R | YES | NO | "Class 10-A" display |
| Class.academicSessionId | UUID | Attendance, StudentResults, Timetable | R | YES | NO | Session scope |
| Class.sections | JSON/Array | MarksEntry, Attendance, Timetable | R | YES | NO | Section grouping (A, B, C) |
| **Section Model** | | | | | | |
| Section.id | UUID | MarksEntry, StudentResults, Attendance, Timetable | R | YES | NO | Fine-grained class grouping |
| Section.name | VARCHAR(10) | MarksEntry, StudentResults, ReportCard, Attendance | R | YES | NO | "A", "B", "C" identifiers |
| Section.classId | UUID | Attendance, Timetable, StudentResults | R | YES | NO | Parent class reference |
| Section.capacity | INT | PrincipalDashboard (utilization), Attendance validation | R | YES | NO | For enrollment limits |
| Section.classTeacherId | UUID | ReportCard, TeacherPanel, Attendance | R | YES | NO | Class teacher assignment |
| **Subject Model** | | | | | | |
| Subject.id | UUID | MarksEntry, StudentResults, ReportCard, Timetable | R | YES | NO | Subject reference |
| Subject.name | VARCHAR(100) | MarksEntry, StudentResults, ReportCard, TeacherPanel | R | YES | NO | "Mathematics", "English" etc. |
| Subject.code | VARCHAR(10) | PrincipalDashboard (reports), Settings | R | YES | NO | Unique subject identifier |
| Subject.classId | UUID | Timetable, Attendance | R | YES | NO | Subject offered in class |
| **Student Model** | | | | | | |
| Student.id | UUID | AllScreens (core records) | R | YES | YES | Primary identifier |
| Student.admissionNumber | VARCHAR(20) | StudentResults, ReportCard, ParentView, Attendance | R | YES | YES | Unique admission ID |
| Student.firstName | VARCHAR(100) | MarksEntry, StudentResults, ReportCard, ParentView | R/W | YES | YES | Personal identity |
| Student.lastName | VARCHAR(100) | StudentResults, ReportCard, ParentView | R/W | YES | YES | Personal identity |
| Student.fullName | VARCHAR(255) | PrincipalDashboard, MarksEntry, StudentResults, ReportCard, Attendance, ParentView | R/C | YES | YES | Computed or combined display |
| Student.dateOfBirth | DATE | ReportCard, ParentView, Attendance (age validation) | R/W | YES | YES | Age determination, eligibility |
| Student.gender | ENUM | ReportCard, ParentView, Statistical analysis | R/W | YES | NO | Demographic reporting |
| Student.bloodGroup | VARCHAR(5) | ParentView, Health records, Emergency protocols | R/W | NO | YES | Health & safety |
| Student.address | TEXT | ReportCard, ParentView, Communication | R/W | YES | YES | Mailing & location |
| Student.city | VARCHAR(50) | PrincipalDashboard (geography report), ParentView | R/W | YES | NO | Demographic grouping |
| Student.state | VARCHAR(50) | ReportCard, ParentView, Statistical reports | R/W | YES | NO | Demographic grouping |
| Student.pincode | VARCHAR(10) | ReportCard, ParentView | R/W | YES | NO | Mailing validation |
| Student.email | VARCHAR(255) | Admission, Communication, Settings | R/W | NO | NO | Optional email contact |
| Student.phone | VARCHAR(20) | Admission, Communication, ParentView | R/W | NO | NO | Optional emergency contact |
| Student.admissionDate | DATE | ReportCard, ParentView, Tenure calculation | R/W | YES | YES | Historical tracking |
| Student.academicSessionId | UUID | StudentResults, ReportCard, Attendance | R | YES | NO | Session scope |
| Student.classId | UUID | MarksEntry, StudentResults, ReportCard, Attendance, TeacherPanel | R | YES | YES | Class assignment |
| Student.sectionId | UUID | MarksEntry, StudentResults, Attendance, Timetable | R | YES | YES | Section assignment |
| Student.rollNumber | VARCHAR(10) | MarksEntry, StudentResults, ReportCard, Attendance, ParentView | R | YES | NO | Class ranking/order |
| Student.status | ENUM | PrincipalDashboard (active count), StudentResults | R/W | YES | YES | 'active', 'inactive', 'transferred', 'graduated' |
| Student.parentId | UUID | ParentView, Fee calculations, Communication | R | YES | YES | Parent reference |
| Student.photo | VARCHAR(255) | ReportCard, ParentView, StudentResults | R/W | NO | NO | Optional identification photo |
| **Parent Model** | | | | | | |
| Parent.id | UUID | ParentView, Fee calculations, Communication | R | YES | YES | Parent identifier |
| Parent.fatherName | VARCHAR(100) | ReportCard, ParentView, Communication, Fee receipts | R/W | YES | YES | Guardian identity |
| Parent.fatherPhone | VARCHAR(20) | ParentView, Communication, Emergency contact | R/W | YES | YES | Primary contact |
| Parent.fatherEmail | VARCHAR(255) | Communication, Fee notices, Admission | R/W | NO | NO | Secondary contact |
| Parent.fatherOccupation | VARCHAR(100) | ParentView, Statistical reports | R/W | NO | NO | Demographic data |
| Parent.motherName | VARCHAR(100) | ReportCard, ParentView, Communication | R/W | YES | YES | Guardian identity |
| Parent.motherPhone | VARCHAR(20) | ParentView, Communication, Emergency contact | R/W | NO | YES | Secondary contact |
| Parent.motherEmail | VARCHAR(255) | Communication, Fee notices | R/W | NO | NO | Optional contact |
| Parent.motherOccupation | VARCHAR(100) | ParentView, Statistical reports | R/W | NO | NO | Demographic data |
| Parent.guardianName | VARCHAR(100) | ReportCard, ParentView, Communication | R/W | NO | YES | Alternative guardian |
| Parent.guardianPhone | VARCHAR(20) | Communication, Emergency contact | R/W | NO | YES | Alternative contact |
| Parent.guardianRelation | VARCHAR(50) | ParentView, Emergency protocols | R/W | NO | NO | Relationship type |
| Parent.address | TEXT | ParentView, Fee correspondence, Communication | R/W | YES | YES | Mailing address |
| Parent.studentIds | UUID[] | ParentView (sibling context), Fee calculations | R | YES | NO | Multi-child families |
| Parent.feePayer | ENUM | Fee calculations, Payment receipts | R/W | NO | YES | Payment responsibility |
| Parent.emergencyName | VARCHAR(100) | Emergency protocols, ParentView | R/W | NO | YES | Emergency contact name |
| Parent.emergencyPhone | VARCHAR(20) | Emergency communication | R/W | NO | YES | Emergency contact phone |
| Parent.emergencyRelation | VARCHAR(50) | Emergency protocols | R/W | NO | NO | Emergency contact relationship |
| Parent.contactPreference | ENUM | Communication (SMS/Email/WhatsApp/Call) | R/W | NO | YES | Channel preference |
| Parent.restrictedNote | TEXT | Pickup authorization, ParentView (staff awareness) | R | NO | YES | Child custody restrictions |
| **Teacher Model** | | | | | | |
| Teacher.id | UUID | TeacherPanel, MarksEntry, StudentResults, Timetable, ReportCard | R | YES | YES | Teacher identifier |
| Teacher.employeeId | VARCHAR(20) | TeacherPanel, PrincipalDashboard (staff reports) | R | YES | YES | Unique HR identifier |
| Teacher.firstName | VARCHAR(100) | TeacherPanel, ReportCard (class teacher name) | R/W | YES | YES | Personal identity |
| Teacher.lastName | VARCHAR(100) | TeacherPanel, ReportCard | R/W | YES | YES | Personal identity |
| Teacher.fullName | VARCHAR(255) | Timetable, MarksEntry, ReportCard, TeacherPanel | R/C | YES | YES | Display name |
| Teacher.email | VARCHAR(255) | Settings, Communication, TeacherPanel | R/W | YES | YES | Professional contact |
| Teacher.phone | VARCHAR(20) | Communication, TeacherPanel, PrincipalDashboard | R/W | YES | YES | Direct contact |
| Teacher.dateOfBirth | DATE | TeacherPanel, HR records, Payroll | R/W | YES | YES | Age & benefits eligibility |
| Teacher.gender | ENUM | TeacherPanel, HR reports, Statistical analysis | R/W | YES | NO | Demographic data |
| Teacher.joiningDate | DATE | TeacherPanel, Tenure calculation, HR reports | R/W | YES | YES | Employment tenure |
| Teacher.qualification | VARCHAR(255) | TeacherPanel, PrincipalDashboard (staff profiles) | R/W | YES | NO | Educational credentials |
| Teacher.experience | INT | TeacherPanel, PrincipalDashboard, Timetable assignment | R/W | YES | NO | Professional experience |
| Teacher.departmentId | UUID | TeacherPanel, PrincipalDashboard (org structure) | R | YES | NO | Department assignment |
| Teacher.designationId | UUID | TeacherPanel, HR reports | R | YES | NO | Job title/level |
| Teacher.subjects | VARCHAR[] | TeacherPanel, Timetable, StudentResults | R/W | YES | NO | Subject assignments |
| Teacher.address | TEXT | TeacherPanel, HR records, Communication | R/W | YES | NO | Contact address |
| Teacher.status | ENUM | TeacherPanel, PrincipalDashboard | R/W | YES | YES | 'active', 'inactive', 'on_leave' |
| Teacher.photo | VARCHAR(255) | TeacherPanel, PrincipalDashboard | R/W | NO | NO | Optional identification photo |
| **Attendance Model** | | | | | | |
| Attendance.id | UUID | PrincipalDashboard, Attendance records | R | YES | YES | Record identifier |
| Attendance.studentId | UUID | PrincipalDashboard (daily count), Attendance sheet | R | YES | YES | Attendance reference |
| Attendance.date | DATE | PrincipalDashboard (trend), Attendance, Reports | R | YES | YES | Temporal tracking |
| Attendance.status | ENUM | PrincipalDashboard (metrics), Attendance, ParentView | R/W | YES | YES | 'present', 'absent', 'late', 'half_day', 'on_leave', 'holiday' |
| Attendance.remarks | TEXT | Attendance, Reports (absence reason) | R/W | NO | YES | Context for status |
| Attendance.markedBy | UUID | Attendance, Audit trail | R | YES | YES | Teacher responsibility |
| Attendance.markedAt | TIMESTAMP | Audit trail, Timestamp tracking | R/C | YES | YES | System-generated |
| **Fee Model** | | | | | | |
| Fee.id | UUID | Fee records, Payment processing | R | YES | YES | Record identifier |
| Fee.studentId | UUID | Fee records, ParentView, PrincipalDashboard | R | YES | YES | Student reference |
| Fee.academicSessionId | UUID | Fee records, Reports | R | YES | YES | Session scope |
| Fee.totalAmount | DECIMAL | Fee records, ReportCard, ParentView, Receipts | R | YES | YES | Total obligation |
| Fee.paidAmount | DECIMAL | Fee records, ParentView, Receipts, Reports | R | YES | YES | Payment progress |
| Fee.pendingAmount | DECIMAL | Fee records, ParentView, Reports | C | YES | YES | Computed: total - paid |
| Fee.dueDate | DATE | PrincipalDashboard (overdue alerts), Fee notices | R | YES | YES | Payment deadline |
| Fee.status | ENUM | PrincipalDashboard (metrics), Fee records, ParentView | R/C | YES | YES | 'paid', 'pending', 'overdue', 'partial' |
| Fee.installments | JSON/Array | Fee records, Payment receipts, ParentView | R/W | YES | YES | Installment breakdown |
| **FeeInstallment Model** | | | | | | |
| FeeInstallment.id | UUID | Fee records, Payment receipts | R | YES | YES | Record identifier |
| FeeInstallment.feeId | UUID | Fee tracking | R | YES | YES | Parent fee reference |
| FeeInstallment.amount | DECIMAL | Fee records, Receipts, ParentView | R/W | YES | YES | Installment amount |
| FeeInstallment.dueDate | DATE | PrincipalDashboard (alerts), Fee notices | R/W | YES | YES | Payment deadline |
| FeeInstallment.paidDate | DATE | Receipts, Payment history | R/W | NO | YES | Payment proof |
| FeeInstallment.status | ENUM | Fee records, ParentView, Reports | R/C | YES | YES | 'paid', 'pending', 'overdue' |
| **Examination Model** | | | | | | |
| Examination.id | UUID | Examination management, Results publishing | R | YES | YES | Exam identifier |
| Examination.name | VARCHAR(255) | PrincipalDashboard, StudentResults, ReportCard | R | YES | YES | Exam title |
| Examination.academicSessionId | UUID | Examination records, Results | R | YES | YES | Session scope |
| Examination.examType | ENUM | PrincipalDashboard, Reports | R | YES | YES | 'unit_test', 'midterm', 'final', 'practical' |
| Examination.startDate | DATE | PrincipalDashboard (schedule), Exam management | R | YES | YES | Exam period start |
| Examination.endDate | DATE | PrincipalDashboard (schedule), Exam management | R | YES | YES | Exam period end |
| Examination.classIds | UUID[] | Examination management, Results | R | YES | YES | Classes participating |
| Examination.status | ENUM | PrincipalDashboard, StudentResults, Results publishing | R/W | YES | YES | 'upcoming', 'ongoing', 'completed', 'cancelled' |
| **Marks Model** | | | | | | |
| Marks.id | UUID | StudentResults, ReportCard, Marks management | R | YES | YES | Record identifier |
| Marks.studentId | UUID | StudentResults, ReportCard, ParentView, Marks entry | R | YES | YES | Student reference |
| Marks.examinationId | UUID | Marks management, Results | R | YES | YES | Exam reference |
| Marks.subject | VARCHAR(100) | StudentResults, ReportCard, Marks analysis | R | YES | YES | Subject name |
| Marks.marks | INT | StudentResults, ReportCard, Marks calculation, ParentView | R/W | YES | YES | Numeric score |
| Marks.maxMarks | INT | StudentResults, ReportCard, Percentage calculation | R | YES | NO | Out of value |
| Marks.grade | VARCHAR(5) | StudentResults, ReportCard, Marks analysis, ParentView | R/C | YES | YES | Computed: A+, A, B, C, D |
| Marks.percentage | DECIMAL | StudentResults, ReportCard, ParentView | C | YES | YES | Computed: (marks/maxMarks)*100 |
| Marks.remarks | TEXT | ReportCard, Teacher notes | R/W | NO | YES | Performance feedback |
| Marks.recordedAt | TIMESTAMP | Audit trail, Timestamp tracking | R/C | YES | YES | System-generated timestamp |
| **Enquiry Model** | | | | | | |
| Enquiry.id | UUID | Admission pipeline | R | YES | YES | Record identifier |
| Enquiry.studentName | VARCHAR(255) | Admission tracking | R/W | YES | YES | Prospect name |
| Enquiry.parentName | VARCHAR(255) | Admission tracking, Communication | R/W | YES | YES | Guardian name |
| Enquiry.parentPhone | VARCHAR(20) | Communication, Admission outreach | R/W | YES | YES | Contact number |
| Enquiry.parentEmail | VARCHAR(255) | Communication, Admission notices | R/W | NO | NO | Optional email |
| Enquiry.classId | UUID | Admission pipeline | R/W | YES | YES | Grade level |
| Enquiry.enquiryDate | DATE | Admission tracking, Funnel analysis | R | YES | YES | Prospect creation date |
| Enquiry.status | ENUM | PrincipalDashboard (admission funnel), Admission tracking | R/W | YES | YES | 'new', 'contacted', 'visited', 'converted', 'closed' |
| Enquiry.followUpDate | DATE | Admission reminders, Funnel management | R/W | NO | YES | Next action date |
| Enquiry.remarks | TEXT | Admission notes, Communication context | R/W | NO | YES | Follow-up notes |
| **Application Model** | | | | | | |
| Application.id | UUID | Admission pipeline | R | YES | YES | Record identifier |
| Application.enquiryId | UUID | Admission tracking (source) | R | YES | NO | Enquiry linkage |
| Application.applicationNumber | VARCHAR(50) | Admission records, ReportCard | R | YES | YES | Unique reference |
| Application.studentName | VARCHAR(255) | Admission pipeline | R/W | YES | YES | Applicant name |
| Application.dateOfBirth | DATE | Age validation, Eligibility checks | R/W | YES | YES | Birth date validation |
| Application.gender | ENUM | Admission records, Statistical reports | R/W | YES | NO | Demographic data |
| Application.classId | UUID | Admission pipeline | R/W | YES | YES | Grade level application |
| Application.parentName | VARCHAR(255) | Admission records, Communication | R/W | YES | YES | Guardian name |
| Application.parentPhone | VARCHAR(20) | Admission communication | R/W | YES | YES | Contact number |
| Application.parentEmail | VARCHAR(255) | Admission notices | R/W | NO | NO | Optional email |
| Application.applicationDate | DATE | Admission tracking, Timeline | R | YES | YES | Application submission date |
| Application.status | ENUM | PrincipalDashboard (admission status), Admission pipeline | R/W | YES | YES | 'submitted', 'under_review', 'documents_pending', 'approved', 'rejected' |
| Application.documents | JSON/Array | Document verification, Admission validation | R/W | YES | YES | Uploaded documents |
| Application.approvedBy | UUID | Approval tracking, Audit trail | R | NO | YES | Approver identity |
| Application.approvedDate | DATE | Approval tracking, Timeline | R | NO | YES | Approval timestamp |
| **ApplicationDocument Model** | | | | | | |
| ApplicationDocument.id | UUID | Document management | R | YES | YES | Record identifier |
| ApplicationDocument.name | VARCHAR(255) | Document verification, Admission portal | R | YES | YES | File name/title |
| ApplicationDocument.type | VARCHAR(50) | Document verification, Validation | R | YES | NO | File type (pdf, image, etc.) |
| ApplicationDocument.url | VARCHAR(255) | Document display, Download | R | YES | NO | File location/path |
| ApplicationDocument.verified | BOOLEAN | Admission verification, Status tracking | R/W | YES | YES | Verification status |
| ApplicationDocument.verifiedBy | UUID | Audit trail, Verification tracking | R | NO | YES | Verifier identity |
| ApplicationDocument.verifiedDate | DATE | Audit trail, Timeline | R | NO | YES | Verification timestamp |
| **Homework Model** | | | | | | |
| Homework.id | UUID | Homework management | R | YES | YES | Record identifier |
| Homework.title | VARCHAR(255) | StudentResults, ParentView, Homework listing | R | YES | YES | Assignment title |
| Homework.description | TEXT | StudentResults, ParentView, Assignment details | R | YES | YES | Assignment instructions |
| Homework.classId | UUID | Homework assignment, Filtering | R | YES | YES | Target class |
| Homework.sectionId | UUID | Homework assignment, Section filtering | R | YES | YES | Target section |
| Homework.subjectId | UUID | Homework listing, Subject filtering | R | YES | YES | Subject assignment |
| Homework.teacherId | UUID | Assignment tracking, Teacher accountability | R | YES | YES | Assigning teacher |
| Homework.assignedDate | DATE | Homework timeline, Reports | R | YES | YES | Assignment date |
| Homework.dueDate | DATE | PrincipalDashboard (overdue tracking), ParentView | R | YES | YES | Submission deadline |
| Homework.status | ENUM | Homework listing, PrincipalDashboard | R/W | YES | YES | 'active', 'completed', 'expired' |
| Homework.attachments | VARCHAR[] | StudentResults, ParentView | R/W | NO | NO | File uploads |
| **Notice Model** | | | | | | |
| Notice.id | UUID | Notice management | R | YES | YES | Record identifier |
| Notice.title | VARCHAR(255) | PrincipalDashboard, ParentView, Notice boards | R | YES | YES | Announcement title |
| Notice.description | TEXT | ParentView, Notice display, Communication | R | YES | YES | Announcement body |
| Notice.publishDate | DATE | Communication, Notice visibility | R | YES | YES | Publication date |
| Notice.expiryDate | DATE | Notice archival, Visibility control | R | YES | YES | Removal date |
| Notice.targetAudience | ENUM | Communication filtering, Distribution | R | YES | YES | 'all', 'students', 'parents', 'teachers', 'staff' |
| Notice.classIds | UUID[] | Targeted communication, Distribution | R | NO | NO | Class-specific notices |
| Notice.priority | ENUM | Notice highlighting, Display order | R | YES | NO | 'low', 'medium', 'high' |
| Notice.publishedBy | UUID | Notice tracking, Audit trail | R | YES | YES | Publisher identity |
| Notice.status | ENUM | Notice visibility, PrincipalDashboard | R/W | YES | YES | 'draft', 'published', 'expired' |

---

## Unused Fields Analysis

**Currently:** All identified fields have mapped usage. The system follows data minimisation principles.

**Fields Flagged for Review (Optional Usage):**

| Field | Current Status | Recommendation | Notes |
|---|---|---|---|
| Student.photo | Optional | KEEP | Used in ReportCard & ParentView, aids identification |
| Student.email | Optional | KEEP | Useful for direct student communication |
| Student.phone | Optional | KEEP | Emergency backup contact |
| Parent.fatherOccupation | Optional | KEEP | Demographic reporting, stakeholder profiling |
| Parent.motherOccupation | Optional | KEEP | Demographic reporting |
| Teacher.photo | Optional | KEEP | Staff directory, identification |
| Institution.logo | Optional | KEEP | Branding across all reports |
| Enquiry.remarks | Optional | KEEP | Communication context, follow-up reference |
| Homework.attachments | Optional | KEEP | Assignment resources |

**None currently unused.** All fields in the data model serve at least one screen.

---

## Calculated Fields (Derived Data)

These fields are computed from other fields and require re-calculation logic:

| Calculated Field | Formula/Logic | Trigger | Used By |
|---|---|---|---|
| Student.fullName | firstName + " " + lastName | On create/update | AllScreens |
| Teacher.fullName | firstName + " " + lastName | On create/update | Timetable, ReportCard |
| Fee.pendingAmount | totalAmount - paidAmount | On fee/payment update | Fee records, ParentView |
| Fee.status | Derived from (totalAmount, paidAmount, dueDate) | On payment/date change | PrincipalDashboard, Reports |
| FeeInstallment.status | Based on (amount, paidDate, dueDate) | On payment update | Fee records |
| Marks.grade | Derived from marks vs grading scale | On marks entry | StudentResults, ReportCard |
| Marks.percentage | (marks / maxMarks) * 100 | On marks entry | StudentResults, ParentView |
| Attendance% (Section) | (presentCount / enrolledCount) * 100 | On attendance marking | PrincipalDashboard |

---

## Audit Trail Requirements

**Always Tracked:**
- User.id, User.email, User.role
- Institution.name, Institution.enabledModules
- Student.admissionDate, Student.status, Student.classId, Student.sectionId
- Parent.fatherPhone, Parent.emergencyPhone, Parent.restrictedNote
- Teacher.joiningDate, Teacher.status
- Attendance.status, Attendance.remarks, Attendance.markedAt
- Fee.paidAmount, Fee.status
- Marks.marks, Marks.grade, Marks.recordedAt
- Application.status, Application.approvedBy, Application.approvedDate
- Notice.publishedBy, Notice.status

**Sensitive (Encrypted/Restricted Access):**
- Parent.restrictedNote (child custody/safety)
- Student.bloodGroup (health data)
- Attendance.remarks (medical/personal)
- Marks.remarks (personal performance notes)

---

## Screen-to-Field Usage Summary

| Screen Name | Fields Read | Fields Written | Key Entities | Usage Pattern |
|---|---|---|---|---|
| **PrincipalDashboard** | 24 fields | 2 fields | Student, Teacher, Fee, Attendance, Exam | Real-time metrics & KPIs |
| **MarksEntry** | 8 fields | 3 fields | Marks, Student, Subject, Teacher | Batch data entry |
| **StudentResults** | 15 fields | 0 fields | Marks, Student, Exam, Attendance | Read-only results display |
| **ReportCard** | 28 fields | 0 fields | Student, Parent, Teacher, Institution, Marks, Fee | PDF/Print output |
| **TeacherPanel** | 18 fields | 5 fields | Teacher, Class, Section, Attendance, Timetable | Teacher workflow |
| **ParentView** | 20 fields | 0 fields | Student, Parent, Fee, Marks, Homework, Notice | Parent portal |
| **Attendance** | 7 fields | 2 fields | Attendance, Student, Class | Daily attendance marking |
| **Settings** | 12 fields | 8 fields | User, Institution, Teacher, Subject | Admin configuration |

---

## Data Minimisation Compliance

✅ **Principle 1: Purpose Limitation**
- Every field is mapped to at least one screen's functional requirement
- No "future use" or speculative fields

✅ **Principle 2: Storage Limitation**
- Optional fields are clearly marked; collection is not forced
- Calculated fields are derived on-demand, not duplicated

✅ **Principle 3: Access Control**
- Sensitive fields (health, custody notes) have restricted audit trails
- Role-based filtering ensures only authorized screens access sensitive data

✅ **Principle 4: User Data Rights**
- Parent contact preferences are stored (contactPreference)
- Restriction notes are auditable (restrictedNote)
- Payment records are linked to actual transactions

---

## Implementation Notes

1. **Foreign Keys**: All UUID references (studentId, teacherId, etc.) are enforced at the database level.
2. **Computed Fields**: Re-calculate on every read/write to ensure consistency. Consider caching for performance.
3. **Enum Validation**: Ensure only valid enum values are persisted (e.g., 'active' | 'inactive' for status).
4. **Date Fields**: All dates validated against academicSession startDate/endDate.
5. **Phone Validation**: Format as strings; validate format during entry.
6. **Audit Trail**: Implement versioning on all YES audit fields using a separate history table.

---

## Approval & Maintenance

**Last Updated:** 2024-11-26  
**Next Review:** After Phase 3 UI completion  
**Maintainer:** Development Team

This matrix must be updated whenever:
- A new screen is added
- A data model field is introduced
- A screen's field usage changes

