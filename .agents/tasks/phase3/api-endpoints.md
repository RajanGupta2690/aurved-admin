# Aurved Admin - Complete REST API Endpoint Specification

**Document Version:** 1.0  
**Created:** 2024-11-26  
**Purpose:** Define the complete REST API specification for Aurved Admin academic management system  
**Technology Stack:** Node.js/Express, TypeScript, PostgreSQL, JWT Authentication  
**Base URL:** `/api/v1`  
**Response Format:** JSON with standardized envelope  
**Timestamps:** ISO 8601 format (UTC)

---

## Table of Contents

1. [API Overview](#api-overview)
2. [Authentication & Authorization](#authentication--authorization)
3. [Response Format & Error Handling](#response-format--error-handling)
4. [Institution & Campus Endpoints](#institution--campus-endpoints)
5. [Academic Session Endpoints](#academic-session-endpoints)
6. [Class & Section Endpoints](#class--section-endpoints)
7. [Student Endpoints](#student-endpoints)
8. [Marks Endpoints](#marks-endpoints)
9. [Attendance Endpoints](#attendance-endpoints)
10. [Staff/Teacher Endpoints](#staffteacher-endpoints)
11. [Examination Endpoints](#examination-endpoints)
12. [Dashboard & Reports Endpoints](#dashboard--reports-endpoints)
13. [Grade Scale & Lookup Endpoints](#grade-scale--lookup-endpoints)
14. [Error Codes Reference](#error-codes-reference)

---

## API Overview

### Design Principles

1. **RESTful Conventions**: Standard HTTP methods (GET, POST, PUT, PATCH, DELETE)
2. **Resource-Oriented**: Clear URL structure `/api/v1/{resource}/{id}/{sub-resource}`
3. **Pagination**: Consistent limit/offset pagination on list endpoints
4. **Filtering**: Query parameters for filtering by common fields
5. **Versioning**: API version in URL path (`/v1`)
6. **Status Codes**: Standard HTTP status codes (200, 201, 400, 401, 404, 409, 422, 500)
7. **Timestamps**: All dates/times in ISO 8601 format
8. **Soft Deletes**: Deleted records are soft-deleted (marked with `deleted_at` timestamp)
9. **Audit Trail**: All write operations tracked with `created_by`, `updated_by`

### Technology Stack

- **HTTP Framework**: Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL 13+
- **ORM**: Prisma or TypeORM
- **Authentication**: JWT (Bearer tokens)
- **Validation**: Zod or Joi
- **Date Handling**: date-fns or Day.js
- **Logging**: Winston or Pino

---

## Authentication & Authorization

### JWT Token Requirements

All protected endpoints require a valid JWT token in the `Authorization` header.

```
Authorization: Bearer <jwt_token>
```

### Token Structure

JWT tokens must include:

```json
{
  "sub": "user_id_uuid",
  "email": "user@institution.com",
  "role": "teacher|principal|administrator|accountant|admission_officer",
  "institutionId": "institution_uuid",
  "permissions": ["marks:read", "marks:write", "attendance:read"],
  "iat": 1234567890,
  "exp": 1234571490
}
```

### Role-Based Access Control (RBAC)

| Role | Mark Entry | Attendance | Student Management | Reports | Finance |
|------|-----------|-----------|-------------------|---------|---------|
| Teacher | Own | Own | View | View Own | - |
| Principal | View | View All | Full | Full | View |
| Administrator | Full | Full | Full | Full | Full |
| Accountant | View | View | View | View | Full |
| Admission Officer | - | - | Full | View | - |

### Authorization Failure Response

```
Status: 401 Unauthorized or 403 Forbidden
```

```json
{
  "success": false,
  "error": "Insufficient permissions for this action"
}
```

---

## Response Format & Error Handling

### Standard Success Response

All successful API responses follow this envelope:

```json
{
  "success": true,
  "data": { /* resource data */ },
  "meta": {
    "timestamp": "2024-11-26T10:30:45Z",
    "version": "1.0"
  }
}
```

### Paginated Success Response

For list endpoints with pagination:

```json
{
  "success": true,
  "data": [ /* array of resources */ ],
  "pagination": {
    "total": 150,
    "page": 1,
    "limit": 20,
    "offset": 0,
    "totalPages": 8
  },
  "meta": {
    "timestamp": "2024-11-26T10:30:45Z",
    "version": "1.0"
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": "Descriptive error message",
  "code": "ERROR_CODE",
  "details": {
    "field": "field_name",
    "issue": "Specific validation issue"
  }
}
```

### Validation Error Response

```json
{
  "success": false,
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [
    {
      "field": "email",
      "message": "Invalid email format"
    },
    {
      "field": "age",
      "message": "Must be between 5 and 25"
    }
  ]
}
```

### Status Codes

| Code | Meaning | Usage |
|------|---------|-------|
| 200 | OK | Successful read or update |
| 201 | Created | Resource successfully created |
| 204 | No Content | Successful deletion or update with no response body |
| 400 | Bad Request | Invalid request parameters or malformed JSON |
| 401 | Unauthorized | Missing or invalid authentication token |
| 403 | Forbidden | Authenticated but insufficient permissions |
| 404 | Not Found | Resource does not exist |
| 409 | Conflict | Resource already exists (duplicate unique field) |
| 422 | Unprocessable Entity | Validation failed on request body |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected server error |
| 503 | Service Unavailable | Database or external service unreachable |

---

## Institution & Campus Endpoints

### GET /api/v1/institutions

Retrieve all institutions (admin/super-admin only).

**Authentication:** Required (Bearer JWT)  
**Authorization:** `role:administrator` or `role:school_owner`

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| limit | integer | No | Records per page (default: 20, max: 100) |
| offset | integer | No | Records to skip (default: 0) |
| search | string | No | Search by name or email |
| type | string | No | Filter by type: `school`, `college`, `university`, `institute` |
| status | string | No | Filter by status: `active`, `pending`, `suspended`, `archived` |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Delhi Public School",
      "shortName": "DPS",
      "type": "school",
      "profile": "school",
      "status": "active",
      "address": "Vasant Kunj, New Delhi",
      "city": "New Delhi",
      "state": "Delhi",
      "pincode": "110070",
      "country": "India",
      "phone": "+91-11-4142-5555",
      "email": "admin@dps.edu.in",
      "website": "https://www.dpsvk.com",
      "registrationNo": "DPS/2000/REG",
      "affiliation": "CBSE",
      "foundedYear": 2000,
      "createdAt": "2024-01-15T08:30:00Z",
      "updatedAt": "2024-11-26T10:30:00Z"
    }
  ],
  "pagination": {
    "total": 5,
    "page": 1,
    "limit": 20,
    "offset": 0,
    "totalPages": 1
  }
}
```

**Status Codes:** 200, 401, 403, 500

---

### GET /api/v1/institutions/{id}

Retrieve a single institution by ID.

**Authentication:** Required  
**Authorization:** User must belong to the institution

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | UUID | Yes | Institution ID |

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Delhi Public School",
    "shortName": "DPS",
    "type": "school",
    "profile": "school",
    "status": "active",
    "address": "Vasant Kunj, New Delhi",
    "city": "New Delhi",
    "state": "Delhi",
    "pincode": "110070",
    "country": "India",
    "phone": "+91-11-4142-5555",
    "email": "admin@dps.edu.in",
    "website": "https://www.dpsvk.com",
    "registrationNo": "DPS/2000/REG",
    "affiliation": "CBSE",
    "foundedYear": 2000,
    "enabledModules": ["dashboard", "admission", "students", "academics", "attendance", "fees", "reports"],
    "campuses": [
      {
        "id": "660e8400-e29b-41d4-a716-446655440001",
        "name": "Main Campus",
        "city": "New Delhi",
        "address": "Vasant Kunj, New Delhi",
        "code": "DPS-VK",
        "kind": "main",
        "status": "active"
      }
    ],
    "createdAt": "2024-01-15T08:30:00Z",
    "updatedAt": "2024-11-26T10:30:00Z"
  }
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

### GET /api/v1/institutions/{id}/campuses

Retrieve all campuses for an institution.

**Authentication:** Required  
**Authorization:** User must belong to the institution

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | UUID | Yes | Institution ID |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| limit | integer | No | Records per page (default: 20) |
| offset | integer | No | Records to skip (default: 0) |
| status | string | No | Filter by status: `active`, `archived` |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "660e8400-e29b-41d4-a716-446655440001",
      "name": "Main Campus",
      "city": "New Delhi",
      "address": "Vasant Kunj, New Delhi",
      "code": "DPS-VK",
      "kind": "main",
      "status": "active",
      "createdAt": "2024-01-15T08:30:00Z"
    },
    {
      "id": "660e8400-e29b-41d4-a716-446655440002",
      "name": "East Delhi Campus",
      "city": "New Delhi",
      "address": "East of Kailash, New Delhi",
      "code": "DPS-EDK",
      "kind": "branch",
      "status": "active",
      "createdAt": "2024-02-20T10:15:00Z"
    }
  ],
  "pagination": {
    "total": 2,
    "page": 1,
    "limit": 20,
    "offset": 0,
    "totalPages": 1
  }
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

### GET /api/v1/institutions/{id}/metrics

Retrieve dashboard metrics for principal view.

**Authentication:** Required  
**Authorization:** `role:principal` or `role:administrator`

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | UUID | Yes | Institution ID |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| sessionId | UUID | Yes | Academic session ID for metrics context |
| classId | UUID | No | Filter by specific class (optional) |
| dateRange | string | No | Date range for trends: `last_30_days`, `last_90_days`, `last_year` |

**Response:**

```json
{
  "success": true,
  "data": {
    "metrics": {
      "totalStudents": 1250,
      "totalStudentsTrend": 5.2,
      "averageAttendance": 94.5,
      "averageAttendanceTrend": -0.8,
      "averageMarks": 72.3,
      "averageMarksTrend": 2.1,
      "totalFeeCollected": 4250000,
      "totalFeeCollectedTrend": 8.5,
      "pendingFeeAmount": 350000,
      "totalExpenses": 1200000,
      "netRevenue": 3050000
    },
    "charts": {
      "attendanceTrend": {
        "type": "line",
        "labels": ["Oct 2024", "Nov 2024", "Dec 2024", "Jan 2025", "Feb 2025", "Mar 2025"],
        "datasets": [
          {
            "label": "Attendance %",
            "data": [92.1, 91.5, 93.2, 94.8, 95.1, 94.5],
            "borderColor": "#10b981",
            "tension": 0.4
          }
        ]
      },
      "marksDistribution": {
        "type": "bar",
        "labels": ["A+", "A", "B", "C", "D", "F"],
        "datasets": [
          {
            "label": "Student Count",
            "data": [120, 285, 410, 320, 95, 20],
            "backgroundColor": ["#059669", "#10b981", "#34d399", "#6ee7b7", "#fbbf24", "#ef4444"]
          }
        ]
      },
      "feeCollection": {
        "type": "doughnut",
        "labels": ["Paid", "Pending", "Overdue"],
        "datasets": [
          {
            "label": "Fee Status",
            "data": [78, 15, 7],
            "backgroundColor": ["#10b981", "#f59e0b", "#ef4444"]
          }
        ]
      }
    }
  }
}
```

**Validation Rules:**

- `sessionId` must be a valid UUID and belong to the institution
- `classId` if provided must be a valid UUID and belong to the institution
- `dateRange` must be one of the allowed values

**Error Scenarios:**

- 400: Invalid or missing sessionId
- 403: User lacks permission to view metrics
- 404: Session or class not found

**Status Codes:** 200, 400, 401, 403, 404, 500

---

## Academic Session Endpoints

### GET /api/v1/institutions/{institutionId}/sessions

Retrieve all academic sessions for an institution.

**Authentication:** Required  
**Authorization:** User must belong to the institution

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| institutionId | UUID | Yes | Institution ID |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| limit | integer | No | Records per page (default: 20) |
| offset | integer | No | Records to skip (default: 0) |
| status | string | No | Filter: `upcoming`, `active`, `completed`, `cancelled` |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "770e8400-e29b-41d4-a716-446655440001",
      "name": "2024-2025",
      "startDate": "2024-04-01",
      "endDate": "2025-03-31",
      "isCurrent": true,
      "status": "active",
      "termNumber": 1,
      "createdAt": "2024-01-10T09:00:00Z",
      "updatedAt": "2024-04-01T00:00:00Z"
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 20,
    "offset": 0,
    "totalPages": 1
  }
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

## Class & Section Endpoints

### GET /api/v1/classes

Retrieve all classes for an institution in the current academic session.

**Authentication:** Required  
**Authorization:** User must belong to the institution

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| institutionId | UUID | Yes | Institution ID |
| sessionId | UUID | Yes | Academic session ID |
| limit | integer | No | Records per page (default: 20) |
| offset | integer | No | Records to skip (default: 0) |
| level | integer | No | Filter by class level (1-12 for school) |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "880e8400-e29b-41d4-a716-446655440001",
      "name": "Class X",
      "code": "X",
      "level": 10,
      "curriculumType": "CBSE",
      "capacity": 50,
      "academicSessionId": "770e8400-e29b-41d4-a716-446655440001",
      "institutionId": "550e8400-e29b-41d4-a716-446655440000",
      "createdAt": "2024-04-01T09:00:00Z"
    }
  ],
  "pagination": {
    "total": 12,
    "page": 1,
    "limit": 20,
    "offset": 0,
    "totalPages": 1
  }
}
```

**Status Codes:** 200, 400, 401, 403, 404, 500

---

### GET /api/v1/classes/{classId}/sections

Retrieve all sections in a specific class.

**Authentication:** Required  
**Authorization:** User must belong to the institution

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| classId | UUID | Yes | Class ID |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| limit | integer | No | Records per page (default: 20) |
| offset | integer | No | Records to skip (default: 0) |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "990e8400-e29b-41d4-a716-446655440001",
      "name": "Section A",
      "code": "X-A",
      "capacity": 50,
      "classTeacherId": "aa0e8400-e29b-41d4-a716-446655440001",
      "classTeacherName": "Mr. Ravi Kumar",
      "studentCount": 48,
      "createdAt": "2024-04-01T09:00:00Z"
    },
    {
      "id": "990e8400-e29b-41d4-a716-446655440002",
      "name": "Section B",
      "code": "X-B",
      "capacity": 50,
      "classTeacherId": "aa0e8400-e29b-41d4-a716-446655440002",
      "classTeacherName": "Mrs. Priya Sharma",
      "studentCount": 46,
      "createdAt": "2024-04-01T09:00:00Z"
    }
  ],
  "pagination": {
    "total": 2,
    "page": 1,
    "limit": 20,
    "offset": 0,
    "totalPages": 1
  }
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

### GET /api/v1/sections/{sectionId}/subjects

Retrieve all subjects for a section.

**Authentication:** Required  
**Authorization:** User must belong to the institution

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| sectionId | UUID | Yes | Section ID |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "bb0e8400-e29b-41d4-a716-446655440001",
      "name": "English",
      "code": "ENG",
      "description": "English Language & Literature",
      "creditPoints": 4.0,
      "isMandatory": true,
      "classId": "880e8400-e29b-41d4-a716-446655440001",
      "createdAt": "2024-04-01T09:00:00Z"
    },
    {
      "id": "bb0e8400-e29b-41d4-a716-446655440002",
      "name": "Mathematics",
      "code": "MATH",
      "description": "Mathematics",
      "creditPoints": 4.0,
      "isMandatory": true,
      "classId": "880e8400-e29b-41d4-a716-446655440001",
      "createdAt": "2024-04-01T09:00:00Z"
    }
  ],
  "pagination": {
    "total": 7,
    "page": 1,
    "limit": 20,
    "offset": 0,
    "totalPages": 1
  }
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

## Student Endpoints

### GET /api/v1/students

Retrieve all students with pagination and filtering.

**Authentication:** Required  
**Authorization:** `role:administrator`, `role:principal`, `role:teacher`, or `role:admission_officer`

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| institutionId | UUID | Yes | Institution ID |
| sessionId | UUID | Yes | Academic session ID |
| classId | UUID | No | Filter by class |
| sectionId | UUID | No | Filter by section |
| status | string | No | Filter by status: `active`, `inactive`, `transferred`, `graduated` |
| search | string | No | Search by name or admission number |
| limit | integer | No | Records per page (default: 20, max: 100) |
| offset | integer | No | Records to skip (default: 0) |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "cc0e8400-e29b-41d4-a716-446655440001",
      "admissionNumber": "2024-00123",
      "firstName": "Arjun",
      "lastName": "Singh",
      "fullName": "Arjun Singh",
      "dateOfBirth": "2010-05-15",
      "gender": "male",
      "bloodGroup": "O+",
      "email": "arjun.singh@email.com",
      "phone": "+91-9876543210",
      "classId": "880e8400-e29b-41d4-a716-446655440001",
      "className": "Class X",
      "sectionId": "990e8400-e29b-41d4-a716-446655440001",
      "sectionName": "Section A",
      "rollNumber": "5",
      "status": "active",
      "admissionDate": "2024-04-15",
      "createdAt": "2024-04-15T10:30:00Z"
    }
  ],
  "pagination": {
    "total": 150,
    "page": 1,
    "limit": 20,
    "offset": 0,
    "totalPages": 8
  }
}
```

**Validation Rules:**

- `institutionId` and `sessionId` are required query parameters
- `classId` and `sectionId` must be valid UUIDs if provided
- `status` must be one of: active, inactive, transferred, graduated
- `limit` must be between 1 and 100
- `offset` must be >= 0

**Status Codes:** 200, 400, 401, 403, 500

---

### GET /api/v1/students/{studentId}

Retrieve a single student by ID.

**Authentication:** Required  
**Authorization:** Student, their parent, teacher, or administrator

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| studentId | UUID | Yes | Student ID |

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "cc0e8400-e29b-41d4-a716-446655440001",
    "admissionNumber": "2024-00123",
    "firstName": "Arjun",
    "lastName": "Singh",
    "fullName": "Arjun Singh",
    "dateOfBirth": "2010-05-15",
    "gender": "male",
    "bloodGroup": "O+",
    "address": "123 Main Street",
    "city": "New Delhi",
    "state": "Delhi",
    "pincode": "110070",
    "email": "arjun.singh@email.com",
    "phone": "+91-9876543210",
    "classId": "880e8400-e29b-41d4-a716-446655440001",
    "className": "Class X",
    "sectionId": "990e8400-e29b-41d4-a716-446655440001",
    "sectionName": "Section A",
    "rollNumber": "5",
    "status": "active",
    "admissionDate": "2024-04-15",
    "academicSessionId": "770e8400-e29b-41d4-a716-446655440001",
    "parentId": "dd0e8400-e29b-41d4-a716-446655440001",
    "createdAt": "2024-04-15T10:30:00Z",
    "updatedAt": "2024-11-26T10:30:00Z"
  }
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

### POST /api/v1/students

Create a new student record.

**Authentication:** Required  
**Authorization:** `role:administrator` or `role:admission_officer`

**Request Body:**

```json
{
  "admissionNumber": "2024-00456",
  "firstName": "Priya",
  "lastName": "Patel",
  "dateOfBirth": "2010-08-22",
  "gender": "female",
  "bloodGroup": "A+",
  "address": "456 Elm Street",
  "city": "Mumbai",
  "state": "Maharashtra",
  "pincode": "400001",
  "email": "priya.patel@email.com",
  "phone": "+91-9876543211",
  "classId": "880e8400-e29b-41d4-a716-446655440001",
  "sectionId": "990e8400-e29b-41d4-a716-446655440001",
  "rollNumber": "49",
  "admissionDate": "2024-11-01",
  "academicSessionId": "770e8400-e29b-41d4-a716-446655440001",
  "parentId": "dd0e8400-e29b-41d4-a716-446655440002",
  "status": "active"
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| admissionNumber | string | Yes | Unique within institution, length 3-50 |
| firstName | string | Yes | Length 2-100, alphabetic |
| lastName | string | Yes | Length 2-100, alphabetic |
| dateOfBirth | date | Yes | ISO 8601 format, age 5-25 years |
| gender | enum | Yes | One of: male, female, other |
| bloodGroup | string | No | Valid blood group format |
| address | string | Yes | Length 5-500 |
| city | string | Yes | Length 2-100 |
| state | string | Yes | Length 2-100 |
| pincode | string | Yes | Length 5-10, numeric/alphanumeric |
| email | string | No | Valid email format |
| phone | string | No | Valid phone format, 10+ digits |
| classId | UUID | Yes | Must exist in database |
| sectionId | UUID | Yes | Must belong to specified class |
| rollNumber | string | Yes | Unique within section, length 1-10 |
| admissionDate | date | Yes | ISO 8601 format, <= today |
| academicSessionId | UUID | Yes | Must be active session |
| parentId | UUID | Yes | Parent must exist |
| status | enum | No | One of: active, inactive (default: active) |

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "ee0e8400-e29b-41d4-a716-446655440001",
    "admissionNumber": "2024-00456",
    "firstName": "Priya",
    "lastName": "Patel",
    "fullName": "Priya Patel",
    "dateOfBirth": "2010-08-22",
    "gender": "female",
    "bloodGroup": "A+",
    "address": "456 Elm Street",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400001",
    "email": "priya.patel@email.com",
    "phone": "+91-9876543211",
    "classId": "880e8400-e29b-41d4-a716-446655440001",
    "sectionId": "990e8400-e29b-41d4-a716-446655440001",
    "rollNumber": "49",
    "admissionDate": "2024-11-01",
    "status": "active",
    "createdAt": "2024-11-26T10:30:00Z",
    "updatedAt": "2024-11-26T10:30:00Z"
  }
}
```

**Error Scenarios:**

- 400: Missing required fields
- 409: Admission number already exists in institution
- 422: Validation failed (invalid email, age out of range, etc.)
- 404: Referenced class, section, session, or parent not found

**Status Codes:** 201, 400, 401, 403, 404, 409, 422, 500

---

### PUT /api/v1/students/{studentId}

Update an existing student record.

**Authentication:** Required  
**Authorization:** `role:administrator`, `role:admission_officer`, or parent of student

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| studentId | UUID | Yes | Student ID |

**Request Body:**

Same as POST, but all fields optional. Only provided fields are updated.

```json
{
  "phone": "+91-9876543212",
  "email": "priya.new@email.com"
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "ee0e8400-e29b-41d4-a716-446655440001",
    "admissionNumber": "2024-00456",
    "firstName": "Priya",
    "lastName": "Patel",
    "fullName": "Priya Patel",
    "dateOfBirth": "2010-08-22",
    "gender": "female",
    "bloodGroup": "A+",
    "address": "456 Elm Street",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400001",
    "email": "priya.new@email.com",
    "phone": "+91-9876543212",
    "classId": "880e8400-e29b-41d4-a716-446655440001",
    "sectionId": "990e8400-e29b-41d4-a716-446655440001",
    "rollNumber": "49",
    "admissionDate": "2024-11-01",
    "status": "active",
    "createdAt": "2024-11-26T10:30:00Z",
    "updatedAt": "2024-11-26T11:00:00Z"
  }
}
```

**Immutable Fields (cannot be changed):**
- admissionNumber
- admissionDate
- dateOfBirth

**Status Codes:** 200, 400, 401, 403, 404, 409, 422, 500

---

### PATCH /api/v1/students/{studentId}/soft-delete

Soft-delete a student record (marks as inactive).

**Authentication:** Required  
**Authorization:** `role:administrator` or `role:principal`

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| studentId | UUID | Yes | Student ID |

**Request Body:**

```json
{
  "reason": "Student transferred to another school"
}
```

**Validation Rules:**

- `reason`: Optional, max 500 characters

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "cc0e8400-e29b-41d4-a716-446655440001",
    "status": "transferred",
    "deletedAt": "2024-11-26T11:30:00Z",
    "deletedBy": "aa0e8400-e29b-41d4-a716-446655440100",
    "deletionReason": "Student transferred to another school"
  }
}
```

**Note:** Soft-deleted students are marked with `deleted_at` timestamp and are excluded from default list queries unless explicitly included via query parameter `includeDeleted=true`.

**Status Codes:** 200, 401, 403, 404, 500

---

### GET /api/v1/students/{studentId}/marks

Retrieve all marks for a student.

**Authentication:** Required  
**Authorization:** Student, parent, teacher, or administrator

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| studentId | UUID | Yes | Student ID |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| sessionId | UUID | No | Filter by academic session |
| subjectId | UUID | No | Filter by subject |
| examId | UUID | No | Filter by examination |
| limit | integer | No | Records per page (default: 20) |
| offset | integer | No | Records to skip (default: 0) |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "ff0e8400-e29b-41d4-a716-446655440001",
      "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
      "subjectId": "bb0e8400-e29b-41d4-a716-446655440001",
      "subjectName": "English",
      "examId": "gg0e8400-e29b-41d4-a716-446655440001",
      "examName": "Midterm",
      "marks": 85,
      "totalMarks": 100,
      "percentage": 85.0,
      "grade": "A",
      "remarks": "Good performance",
      "enteredBy": "aa0e8400-e29b-41d4-a716-446655440001",
      "enteredByName": "Mr. Ravi Kumar",
      "enteredAt": "2024-11-20T14:30:00Z",
      "createdAt": "2024-11-20T14:30:00Z",
      "updatedAt": "2024-11-25T10:00:00Z"
    }
  ],
  "pagination": {
    "total": 7,
    "page": 1,
    "limit": 20,
    "offset": 0,
    "totalPages": 1
  }
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

### GET /api/v1/students/{studentId}/attendance

Retrieve attendance records for a student.

**Authentication:** Required  
**Authorization:** Student, parent, teacher, or administrator

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| studentId | UUID | Yes | Student ID |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| sessionId | UUID | No | Filter by academic session |
| fromDate | date | No | Start date (ISO 8601) |
| toDate | date | No | End date (ISO 8601) |
| status | string | No | Filter: `present`, `absent`, `late`, `half_day`, `on_leave`, `holiday` |
| limit | integer | No | Records per page (default: 20) |
| offset | integer | No | Records to skip (default: 0) |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "hh0e8400-e29b-41d4-a716-446655440001",
      "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
      "date": "2024-11-25",
      "status": "present",
      "remarks": "",
      "markedBy": "aa0e8400-e29b-41d4-a716-446655440001",
      "markedByName": "Mr. Ravi Kumar",
      "markedAt": "2024-11-25T09:00:00Z",
      "createdAt": "2024-11-25T09:00:00Z"
    },
    {
      "id": "hh0e8400-e29b-41d4-a716-446655440002",
      "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
      "date": "2024-11-24",
      "status": "present",
      "remarks": "",
      "markedBy": "aa0e8400-e29b-41d4-a716-446655440001",
      "markedByName": "Mr. Ravi Kumar",
      "markedAt": "2024-11-24T09:00:00Z",
      "createdAt": "2024-11-24T09:00:00Z"
    }
  ],
  "pagination": {
    "total": 85,
    "page": 1,
    "limit": 20,
    "offset": 0,
    "totalPages": 5
  },
  "summary": {
    "totalWorkingDays": 100,
    "presentDays": 85,
    "absentDays": 10,
    "lateDays": 3,
    "halfDayDays": 2,
    "onLeaveDays": 0,
    "attendancePercentage": 85.0
  }
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

### GET /api/v1/students/{studentId}/results

Retrieve academic results summary for a student.

**Authentication:** Required  
**Authorization:** Student, parent, teacher, or administrator

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| studentId | UUID | Yes | Student ID |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| sessionId | UUID | Yes | Academic session ID |

**Response:**

```json
{
  "success": true,
  "data": {
    "student": {
      "id": "cc0e8400-e29b-41d4-a716-446655440001",
      "name": "Arjun Singh",
      "classId": "880e8400-e29b-41d4-a716-446655440001",
      "className": "Class X",
      "sectionId": "990e8400-e29b-41d4-a716-446655440001",
      "sectionName": "Section A",
      "rollNumber": "5"
    },
    "summary": {
      "averageMarks": 72.3,
      "overallGrade": "B",
      "attendancePercentage": 94.5,
      "classPosition": "5/48",
      "totalSubjects": 7,
      "passedSubjects": 7,
      "failedSubjects": 0
    },
    "subjectResults": [
      {
        "subjectId": "bb0e8400-e29b-41d4-a716-446655440001",
        "subjectName": "English",
        "marks": 85,
        "percentage": 85.0,
        "grade": "A",
        "classAverage": 78.5,
        "classAverageGrade": "B+",
        "teacherId": "aa0e8400-e29b-41d4-a716-446655440001",
        "teacherName": "Mrs. Priya Sharma"
      },
      {
        "subjectId": "bb0e8400-e29b-41d4-a716-446655440002",
        "subjectName": "Mathematics",
        "marks": 92,
        "percentage": 92.0,
        "grade": "A+",
        "classAverage": 68.3,
        "classAverageGrade": "B",
        "teacherId": "aa0e8400-e29b-41d4-a716-446655440002",
        "teacherName": "Mr. Amit Verma"
      }
    ],
    "performanceTrend": [
      {
        "quarter": "Q1 2024",
        "averageMarks": 70.1
      },
      {
        "quarter": "Q2 2024",
        "averageMarks": 71.5
      },
      {
        "quarter": "Q3 2024",
        "averageMarks": 72.3
      }
    ]
  }
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

### GET /api/v1/students/{studentId}/report-card

Retrieve formatted report card for printing.

**Authentication:** Required  
**Authorization:** Student, parent, teacher, or administrator

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| studentId | UUID | Yes | Student ID |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| sessionId | UUID | Yes | Academic session ID |
| format | string | No | Output format: `json` (default) or `pdf` |

**Response (JSON):**

```json
{
  "success": true,
  "data": {
    "institutionName": "Delhi Public School",
    "institutionLogo": "https://cdn.example.com/dps-logo.png",
    "studentDetails": {
      "name": "Arjun Singh",
      "admissionNumber": "2024-00123",
      "dateOfBirth": "2010-05-15",
      "gender": "Male",
      "class": "Class X",
      "section": "Section A",
      "rollNumber": "5",
      "academicSession": "2024-2025",
      "photo": "https://cdn.example.com/students/arjun-singh.jpg"
    },
    "academicPerformance": {
      "subjectWiseMarks": [
        {
          "subjectName": "English",
          "marks": 85,
          "totalMarks": 100,
          "percentage": 85.0,
          "grade": "A",
          "remarks": "Good performance"
        },
        {
          "subjectName": "Mathematics",
          "marks": 92,
          "totalMarks": 100,
          "percentage": 92.0,
          "grade": "A+",
          "remarks": "Excellent"
        }
      ],
      "totalMarks": 581,
      "totalObtainedMarks": 581,
      "totalPercentage": 83.0,
      "overallGrade": "A",
      "classPosition": "5/48",
      "attendance": "94.5%"
    },
    "teacherRemarks": "Student is performing well academically and showing good progress.",
    "principalSignature": "https://cdn.example.com/signatures/principal.png",
    "generatedOn": "2024-11-26T10:30:00Z"
  }
}
```

**Response (PDF):** Downloadable PDF file with status 200 and content-type: application/pdf

**Status Codes:** 200, 401, 403, 404, 500

---

## Marks Endpoints

### GET /api/v1/marks

Retrieve marks records with filtering.

**Authentication:** Required  
**Authorization:** `role:teacher`, `role:principal`, or `role:administrator`

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| institutionId | UUID | Yes | Institution ID |
| studentId | UUID | No | Filter by student |
| subjectId | UUID | No | Filter by subject |
| examId | UUID | No | Filter by examination |
| sessionId | UUID | No | Filter by academic session |
| fromDate | date | No | Start date (ISO 8601) |
| toDate | date | No | End date (ISO 8601) |
| limit | integer | No | Records per page (default: 20) |
| offset | integer | No | Records to skip (default: 0) |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "ff0e8400-e29b-41d4-a716-446655440001",
      "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
      "studentName": "Arjun Singh",
      "subjectId": "bb0e8400-e29b-41d4-a716-446655440001",
      "subjectName": "English",
      "examId": "gg0e8400-e29b-41d4-a716-446655440001",
      "examName": "Midterm",
      "marks": 85,
      "totalMarks": 100,
      "percentage": 85.0,
      "grade": "A",
      "remarks": "Good performance",
      "enteredBy": "aa0e8400-e29b-41d4-a716-446655440001",
      "enteredByName": "Mr. Ravi Kumar",
      "enteredAt": "2024-11-20T14:30:00Z",
      "createdAt": "2024-11-20T14:30:00Z",
      "updatedAt": "2024-11-25T10:00:00Z"
    }
  ],
  "pagination": {
    "total": 350,
    "page": 1,
    "limit": 20,
    "offset": 0,
    "totalPages": 18
  }
}
```

**Status Codes:** 200, 400, 401, 403, 500

---

### GET /api/v1/sections/{sectionId}/marks

Retrieve all marks for a section (class mass view).

**Authentication:** Required  
**Authorization:** `role:teacher` (section teacher), `role:principal`, or `role:administrator`

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| sectionId | UUID | Yes | Section ID |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| sessionId | UUID | Yes | Academic session ID |
| subjectId | UUID | No | Filter by subject (optional) |
| examId | UUID | Yes | Examination ID |
| limit | integer | No | Records per page (default: 50) |
| offset | integer | No | Records to skip (default: 0) |

**Response:**

```json
{
  "success": true,
  "data": {
    "section": {
      "id": "990e8400-e29b-41d4-a716-446655440001",
      "name": "Section A",
      "code": "X-A",
      "totalStudents": 48
    },
    "examination": {
      "id": "gg0e8400-e29b-41d4-a716-446655440001",
      "name": "Midterm",
      "examType": "midterm",
      "totalMarks": 100,
      "startDate": "2024-11-15",
      "endDate": "2024-11-20"
    },
    "marksRecords": [
      {
        "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
        "studentName": "Arjun Singh",
        "rollNumber": "5",
        "subjectId": "bb0e8400-e29b-41d4-a716-446655440001",
        "subjectName": "English",
        "marks": 85,
        "totalMarks": 100,
        "percentage": 85.0,
        "grade": "A",
        "enteredBy": "aa0e8400-e29b-41d4-a716-446655440001",
        "enteredAt": "2024-11-20T14:30:00Z"
      }
    ],
    "statistics": {
      "totalRecordsEntered": 48,
      "pendingRecords": 0,
      "averageMarks": 72.3,
      "highestMarks": 98,
      "lowestMarks": 35
    }
  },
  "pagination": {
    "total": 48,
    "page": 1,
    "limit": 50,
    "offset": 0,
    "totalPages": 1
  }
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

### POST /api/v1/marks

Create a single mark record.

**Authentication:** Required  
**Authorization:** `role:teacher` (must teach subject), `role:principal`, or `role:administrator`

**Request Body:**

```json
{
  "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
  "subjectId": "bb0e8400-e29b-41d4-a716-446655440001",
  "examId": "gg0e8400-e29b-41d4-a716-446655440001",
  "marks": 85,
  "totalMarks": 100,
  "remarks": "Good performance"
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| studentId | UUID | Yes | Must exist and be enrolled in section with this subject |
| subjectId | UUID | Yes | Must exist and be taught in student's class |
| examId | UUID | Yes | Must exist and be in future or current date |
| marks | number | Yes | 0 <= marks <= totalMarks |
| totalMarks | number | No | Default: 100, must be > 0 |
| remarks | string | No | Max 500 characters |

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "ff0e8400-e29b-41d4-a716-446655440001",
    "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
    "subjectId": "bb0e8400-e29b-41d4-a716-446655440001",
    "examId": "gg0e8400-e29b-41d4-a716-446655440001",
    "marks": 85,
    "totalMarks": 100,
    "percentage": 85.0,
    "grade": "A",
    "remarks": "Good performance",
    "enteredBy": "current_user_id",
    "createdAt": "2024-11-26T10:30:00Z",
    "updatedAt": "2024-11-26T10:30:00Z"
  }
}
```

**Error Scenarios:**

- 400: Invalid marks (outside 0-100 range)
- 403: User is not authorized teacher for subject
- 404: Student, subject, or exam not found
- 409: Marks already exist for this student-subject-exam combination

**Status Codes:** 201, 400, 401, 403, 404, 409, 422, 500

---

### POST /api/v1/marks/batch

Create multiple mark records in batch (bulk import).

**Authentication:** Required  
**Authorization:** `role:teacher`, `role:principal`, or `role:administrator`

**Request Body:**

```json
{
  "examId": "gg0e8400-e29b-41d4-a716-446655440001",
  "subjectId": "bb0e8400-e29b-41d4-a716-446655440001",
  "totalMarks": 100,
  "marks": [
    {
      "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
      "marks": 85,
      "remarks": "Good"
    },
    {
      "studentId": "cc0e8400-e29b-41d4-a716-446655440002",
      "marks": 92,
      "remarks": "Excellent"
    }
  ]
}
```

**Validation Rules:**

- `examId`: Required, must exist
- `subjectId`: Required, must exist
- `totalMarks`: Required, > 0
- `marks[]`: Array of mark entries
  - Each entry must have valid `studentId` and `marks` (0 <= marks <= totalMarks)
  - `remarks` optional

**Response:**

```json
{
  "success": true,
  "data": {
    "created": 2,
    "failed": 0,
    "records": [
      {
        "id": "ff0e8400-e29b-41d4-a716-446655440001",
        "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
        "marks": 85,
        "status": "success"
      },
      {
        "id": "ff0e8400-e29b-41d4-a716-446655440002",
        "studentId": "cc0e8400-e29b-41d4-a716-446655440002",
        "marks": 92,
        "status": "success"
      }
    ]
  }
}
```

**Partial Failure Handling:**

If some records fail, response includes both successful and failed entries:

```json
{
  "success": false,
  "error": "Batch operation completed with errors",
  "code": "PARTIAL_SUCCESS",
  "data": {
    "created": 48,
    "failed": 2,
    "records": [
      /* 48 successful records */
      {
        "studentId": "invalid-student-id",
        "marks": 75,
        "status": "failed",
        "error": "Student not found"
      },
      {
        "studentId": "cc0e8400-e29b-41d4-a716-446655440050",
        "marks": 150,
        "status": "failed",
        "error": "Marks exceed total marks"
      }
    ]
  }
}
```

**Status Codes:** 201, 400, 401, 403, 500

---

### PUT /api/v1/marks/{markId}

Update an existing mark record.

**Authentication:** Required  
**Authorization:** `role:teacher` (who entered marks), `role:principal`, or `role:administrator`

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| markId | UUID | Yes | Mark record ID |

**Request Body:**

```json
{
  "marks": 88,
  "remarks": "Revised after review"
}
```

**Immutable Fields (cannot be changed):**
- studentId
- subjectId
- examId
- totalMarks

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "ff0e8400-e29b-41d4-a716-446655440001",
    "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
    "subjectId": "bb0e8400-e29b-41d4-a716-446655440001",
    "examId": "gg0e8400-e29b-41d4-a716-446655440001",
    "marks": 88,
    "totalMarks": 100,
    "percentage": 88.0,
    "grade": "A",
    "remarks": "Revised after review",
    "updatedAt": "2024-11-26T11:00:00Z"
  }
}
```

**Status Codes:** 200, 400, 401, 403, 404, 422, 500

---

### PATCH /api/v1/marks/{markId}/soft-delete

Soft-delete a mark record.

**Authentication:** Required  
**Authorization:** `role:administrator` or `role:principal`

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| markId | UUID | Yes | Mark record ID |

**Request Body:**

```json
{
  "reason": "Marks entered by mistake, to be re-entered"
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "ff0e8400-e29b-41d4-a716-446655440001",
    "deletedAt": "2024-11-26T11:30:00Z",
    "deletionReason": "Marks entered by mistake, to be re-entered"
  }
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

## Attendance Endpoints

### GET /api/v1/attendance

Retrieve attendance records with filtering.

**Authentication:** Required  
**Authorization:** `role:teacher`, `role:principal`, or `role:administrator`

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| institutionId | UUID | Yes | Institution ID |
| classId | UUID | No | Filter by class |
| sectionId | UUID | No | Filter by section |
| studentId | UUID | No | Filter by student |
| fromDate | date | No | Start date (ISO 8601) |
| toDate | date | No | End date (ISO 8601) |
| status | string | No | Filter: `present`, `absent`, `late`, `half_day`, `on_leave`, `holiday` |
| limit | integer | No | Records per page (default: 50) |
| offset | integer | No | Records to skip (default: 0) |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "hh0e8400-e29b-41d4-a716-446655440001",
      "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
      "studentName": "Arjun Singh",
      "classId": "880e8400-e29b-41d4-a716-446655440001",
      "className": "Class X",
      "sectionId": "990e8400-e29b-41d4-a716-446655440001",
      "sectionName": "Section A",
      "date": "2024-11-25",
      "status": "present",
      "remarks": "",
      "markedBy": "aa0e8400-e29b-41d4-a716-446655440001",
      "markedByName": "Mr. Ravi Kumar",
      "markedAt": "2024-11-25T09:00:00Z",
      "createdAt": "2024-11-25T09:00:00Z"
    }
  ],
  "pagination": {
    "total": 2400,
    "page": 1,
    "limit": 50,
    "offset": 0,
    "totalPages": 48
  }
}
```

**Status Codes:** 200, 400, 401, 403, 500

---

### POST /api/v1/attendance

Create a single attendance record.

**Authentication:** Required  
**Authorization:** `role:teacher`, `role:principal`, or `role:administrator`

**Request Body:**

```json
{
  "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
  "date": "2024-11-25",
  "status": "present",
  "remarks": "Absent but submitted medical certificate"
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| studentId | UUID | Yes | Must exist and be active |
| date | date | Yes | ISO 8601, cannot be future date |
| status | enum | Yes | One of: present, absent, late, half_day, on_leave, holiday |
| remarks | string | No | Max 500 characters |

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "hh0e8400-e29b-41d4-a716-446655440001",
    "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
    "date": "2024-11-25",
    "status": "present",
    "remarks": "Absent but submitted medical certificate",
    "markedBy": "current_user_id",
    "markedAt": "2024-11-26T10:30:00Z",
    "createdAt": "2024-11-26T10:30:00Z"
  }
}
```

**Error Scenarios:**

- 400: Future date provided
- 404: Student not found
- 409: Attendance already exists for this date

**Status Codes:** 201, 400, 401, 403, 404, 409, 422, 500

---

### POST /api/v1/attendance/batch

Batch mark attendance for entire section.

**Authentication:** Required  
**Authorization:** `role:teacher` (section teacher), `role:principal`, or `role:administrator`

**Request Body:**

```json
{
  "sectionId": "990e8400-e29b-41d4-a716-446655440001",
  "date": "2024-11-25",
  "records": [
    {
      "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
      "status": "present",
      "remarks": ""
    },
    {
      "studentId": "cc0e8400-e29b-41d4-a716-446655440002",
      "status": "absent",
      "remarks": "Sick leave"
    }
  ]
}
```

**Validation Rules:**

- `sectionId`: Required, must exist
- `date`: Required, ISO 8601, not future
- `records[]`: Array of attendance entries
  - Each entry must have valid `studentId` and `status`
  - `remarks` optional

**Response:**

```json
{
  "success": true,
  "data": {
    "sectionId": "990e8400-e29b-41d4-a716-446655440001",
    "date": "2024-11-25",
    "created": 48,
    "failed": 0,
    "records": [
      {
        "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
        "status": "present",
        "createdId": "hh0e8400-e29b-41d4-a716-446655440001",
        "result": "success"
      }
    ]
  }
}
```

**Status Codes:** 201, 400, 401, 403, 500

---

### PUT /api/v1/attendance/{attendanceId}

Update an attendance record.

**Authentication:** Required  
**Authorization:** `role:teacher` (who marked), `role:principal`, or `role:administrator`

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| attendanceId | UUID | Yes | Attendance record ID |

**Request Body:**

```json
{
  "status": "late",
  "remarks": "Marked late due to traffic"
}
```

**Immutable Fields:**
- studentId
- date

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "hh0e8400-e29b-41d4-a716-446655440001",
    "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
    "date": "2024-11-25",
    "status": "late",
    "remarks": "Marked late due to traffic",
    "updatedAt": "2024-11-26T11:00:00Z"
  }
}
```

**Status Codes:** 200, 400, 401, 403, 404, 422, 500

---

## Staff/Teacher Endpoints

### GET /api/v1/staff

Retrieve all staff members.

**Authentication:** Required  
**Authorization:** `role:administrator` or `role:principal`

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| institutionId | UUID | Yes | Institution ID |
| type | string | No | Filter: `teacher`, `admin`, `support` |
| status | string | No | Filter: `active`, `inactive`, `on_leave` |
| search | string | No | Search by name or employee ID |
| limit | integer | No | Records per page (default: 20) |
| offset | integer | No | Records to skip (default: 0) |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "aa0e8400-e29b-41d4-a716-446655440001",
      "employeeId": "EMP001",
      "firstName": "Ravi",
      "lastName": "Kumar",
      "fullName": "Mr. Ravi Kumar",
      "email": "ravi.kumar@dps.edu.in",
      "phone": "+91-9876543210",
      "dateOfBirth": "1980-05-15",
      "gender": "male",
      "joiningDate": "2010-07-01",
      "qualification": "B.Tech, M.Ed",
      "experience": 14,
      "departmentId": "ii0e8400-e29b-41d4-a716-446655440001",
      "departmentName": "Academic",
      "designationId": "jj0e8400-e29b-41d4-a716-446655440001",
      "designationName": "Senior Teacher",
      "subjects": ["bb0e8400-e29b-41d4-a716-446655440001"],
      "subjectNames": ["English"],
      "status": "active",
      "address": "123 Staff Quarters",
      "createdAt": "2010-07-01T09:00:00Z"
    }
  ],
  "pagination": {
    "total": 85,
    "page": 1,
    "limit": 20,
    "offset": 0,
    "totalPages": 5
  }
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

### GET /api/v1/staff/{staffId}

Retrieve a single staff member's details.

**Authentication:** Required  
**Authorization:** Staff member themselves or administrator

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| staffId | UUID | Yes | Staff member ID |

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "aa0e8400-e29b-41d4-a716-446655440001",
    "employeeId": "EMP001",
    "firstName": "Ravi",
    "lastName": "Kumar",
    "fullName": "Mr. Ravi Kumar",
    "email": "ravi.kumar@dps.edu.in",
    "phone": "+91-9876543210",
    "dateOfBirth": "1980-05-15",
    "gender": "male",
    "joiningDate": "2010-07-01",
    "qualification": "B.Tech, M.Ed",
    "experience": 14,
    "departmentId": "ii0e8400-e29b-41d4-a716-446655440001",
    "departmentName": "Academic",
    "designationId": "jj0e8400-e29b-41d4-a716-446655440001",
    "designationName": "Senior Teacher",
    "subjects": ["bb0e8400-e29b-41d4-a716-446655440001"],
    "subjectNames": ["English"],
    "status": "active",
    "address": "123 Staff Quarters",
    "createdAt": "2010-07-01T09:00:00Z"
  }
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

### GET /api/v1/staff/{staffId}/classes

Retrieve classes taught by a staff member (teacher).

**Authentication:** Required  
**Authorization:** Staff member themselves, administrator, or principal

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| staffId | UUID | Yes | Staff member ID |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| sessionId | UUID | No | Filter by academic session |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "classId": "880e8400-e29b-41d4-a716-446655440001",
      "className": "Class X",
      "sections": [
        {
          "sectionId": "990e8400-e29b-41d4-a716-446655440001",
          "sectionName": "Section A",
          "students": 48,
          "subjects": [
            {
              "subjectId": "bb0e8400-e29b-41d4-a716-446655440001",
              "subjectName": "English"
            }
          ]
        }
      ]
    }
  ]
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

### GET /api/v1/staff/{staffId}/marks-entry

Get shortcuts/metadata for marks entry panel for teacher.

**Authentication:** Required  
**Authorization:** Staff member themselves (must be teacher) or administrator

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| staffId | UUID | Yes | Staff member ID (must be teacher) |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| sessionId | UUID | Yes | Current academic session ID |

**Response:**

```json
{
  "success": true,
  "data": {
    "staffName": "Mr. Ravi Kumar",
    "subjectsTaught": [
      {
        "subjectId": "bb0e8400-e29b-41d4-a716-446655440001",
        "subjectName": "English",
        "classes": [
          {
            "classId": "880e8400-e29b-41d4-a716-446655440001",
            "className": "Class X",
            "sections": [
              {
                "sectionId": "990e8400-e29b-41d4-a716-446655440001",
                "sectionName": "Section A",
                "studentCount": 48
              }
            ]
          }
        ]
      }
    ],
    "upcomingExaminations": [
      {
        "examId": "gg0e8400-e29b-41d4-a716-446655440001",
        "examName": "Midterm",
        "examType": "midterm",
        "startDate": "2024-11-15",
        "endDate": "2024-11-20",
        "status": "ongoing"
      }
    ]
  }
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

## Examination Endpoints

### GET /api/v1/examinations

Retrieve all examinations.

**Authentication:** Required  
**Authorization:** Any authenticated user

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| institutionId | UUID | Yes | Institution ID |
| sessionId | UUID | Yes | Academic session ID |
| status | string | No | Filter: `upcoming`, `ongoing`, `completed`, `cancelled` |
| examType | string | No | Filter: `unit_test`, `midterm`, `final`, `practical` |
| limit | integer | No | Records per page (default: 20) |
| offset | integer | No | Records to skip (default: 0) |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "gg0e8400-e29b-41d4-a716-446655440001",
      "name": "Midterm Examination",
      "examType": "midterm",
      "startDate": "2024-11-15",
      "endDate": "2024-11-20",
      "status": "ongoing",
      "totalMarks": 100,
      "passingMarks": 35,
      "classCount": 12,
      "createdAt": "2024-10-01T09:00:00Z"
    }
  ],
  "pagination": {
    "total": 4,
    "page": 1,
    "limit": 20,
    "offset": 0,
    "totalPages": 1
  }
}
```

**Status Codes:** 200, 400, 401, 403, 500

---

## Dashboard & Reports Endpoints

### GET /api/v1/dashboard/metrics

Get principal dashboard metrics (see Institution Metrics endpoint above).

---

### GET /api/v1/dashboard/charts

Get dashboard chart data.

**Authentication:** Required  
**Authorization:** `role:principal` or `role:administrator`

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| institutionId | UUID | Yes | Institution ID |
| sessionId | UUID | Yes | Academic session ID |
| chartType | string | No | Filter specific chart: `attendance`, `marks`, `fees` |

**Response:**

```json
{
  "success": true,
  "data": {
    "attendanceTrend": {
      "type": "line",
      "labels": ["Oct 2024", "Nov 2024", "Dec 2024"],
      "datasets": [
        {
          "label": "Attendance %",
          "data": [92.1, 94.5, 93.2],
          "borderColor": "#10b981"
        }
      ]
    },
    "marksDistribution": {
      "type": "bar",
      "labels": ["A+", "A", "B", "C", "D", "F"],
      "datasets": [
        {
          "label": "Student Count",
          "data": [120, 285, 410, 320, 95, 20],
          "backgroundColor": ["#059669", "#10b981", "#34d399", "#6ee7b7", "#fbbf24", "#ef4444"]
        }
      ]
    }
  }
}
```

**Status Codes:** 200, 400, 401, 403, 404, 500

---

### GET /api/v1/reports/student-results

Retrieve batch student results report.

**Authentication:** Required  
**Authorization:** `role:principal`, `role:administrator`, `role:teacher`

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| institutionId | UUID | Yes | Institution ID |
| sessionId | UUID | Yes | Academic session ID |
| classId | UUID | No | Filter by class |
| sectionId | UUID | No | Filter by section |
| format | string | No | Output format: `json` (default) or `csv` |
| limit | integer | No | Records per page (default: 50) |
| offset | integer | No | Records to skip (default: 0) |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
      "studentName": "Arjun Singh",
      "rollNumber": "5",
      "averageMarks": 72.3,
      "overallGrade": "B",
      "totalSubjects": 7,
      "passedSubjects": 7,
      "attendancePercentage": 94.5,
      "classPosition": "5/48"
    }
  ],
  "pagination": {
    "total": 150,
    "page": 1,
    "limit": 50,
    "offset": 0,
    "totalPages": 3
  }
}
```

**Status Codes:** 200, 400, 401, 403, 404, 500

---

### GET /api/v1/reports/attendance-report

Retrieve attendance summary report.

**Authentication:** Required  
**Authorization:** `role:principal`, `role:administrator`, `role:teacher`

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| institutionId | UUID | Yes | Institution ID |
| fromDate | date | Yes | Start date (ISO 8601) |
| toDate | date | Yes | End date (ISO 8601) |
| classId | UUID | No | Filter by class |
| sectionId | UUID | No | Filter by section |
| format | string | No | Output format: `json` or `csv` |

**Response:**

```json
{
  "success": true,
  "data": {
    "reportPeriod": {
      "fromDate": "2024-11-01",
      "toDate": "2024-11-30",
      "totalWorkingDays": 20
    },
    "summary": {
      "totalStudents": 150,
      "averageAttendance": 93.5,
      "totalAbsences": 150,
      "totalLates": 45
    },
    "studentRecords": [
      {
        "studentId": "cc0e8400-e29b-41d4-a716-446655440001",
        "studentName": "Arjun Singh",
        "classId": "880e8400-e29b-41d4-a716-446655440001",
        "sectionId": "990e8400-e29b-41d4-a716-446655440001",
        "presentDays": 19,
        "absentDays": 1,
        "lateDays": 0,
        "halfDayDays": 0,
        "attendancePercentage": 95.0
      }
    ]
  }
}
```

**Status Codes:** 200, 400, 401, 403, 404, 500

---

### GET /api/v1/reports/performance-trends

Retrieve student performance trends over time.

**Authentication:** Required  
**Authorization:** Student (own data), parent (child data), teacher, or administrator

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| studentId | UUID | Yes | Student ID |
| sessionId | UUID | No | Filter by session |
| granularity | string | No | Time granularity: `monthly`, `quarterly`, `yearly` |

**Response:**

```json
{
  "success": true,
  "data": {
    "student": {
      "id": "cc0e8400-e29b-41d4-a716-446655440001",
      "name": "Arjun Singh"
    },
    "trends": [
      {
        "period": "Q1 2024",
        "averageMarks": 70.1,
        "attendancePercentage": 92.5,
        "subjectTrends": [
          {
            "subjectName": "English",
            "averageMarks": 75.0
          },
          {
            "subjectName": "Mathematics",
            "averageMarks": 85.5
          }
        ]
      },
      {
        "period": "Q2 2024",
        "averageMarks": 72.3,
        "attendancePercentage": 94.5,
        "subjectTrends": [
          {
            "subjectName": "English",
            "averageMarks": 78.0
          },
          {
            "subjectName": "Mathematics",
            "averageMarks": 88.0
          }
        ]
      }
    ]
  }
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

## Grade Scale & Lookup Endpoints

### GET /api/v1/institutions/{institutionId}/grade-scales

Retrieve grade scales for an institution.

**Authentication:** Required  
**Authorization:** Any authenticated user of the institution

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| institutionId | UUID | Yes | Institution ID |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| sessionId | UUID | No | Filter by academic session (default: institution-wide) |

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "kk0e8400-e29b-41d4-a716-446655440001",
      "gradeLabel": "A+",
      "minMarks": 90,
      "maxMarks": 100,
      "description": "Outstanding",
      "sortOrder": 1
    },
    {
      "id": "kk0e8400-e29b-41d4-a716-446655440002",
      "gradeLabel": "A",
      "minMarks": 80,
      "maxMarks": 89,
      "description": "Excellent",
      "sortOrder": 2
    },
    {
      "id": "kk0e8400-e29b-41d4-a716-446655440003",
      "gradeLabel": "B",
      "minMarks": 70,
      "maxMarks": 79,
      "description": "Good",
      "sortOrder": 3
    }
  ]
}
```

**Status Codes:** 200, 401, 403, 404, 500

---

## Error Codes Reference

### Standard Error Codes

| Code | HTTP Status | Meaning |
|------|-------------|---------|
| UNAUTHORIZED | 401 | Missing or invalid authentication token |
| FORBIDDEN | 403 | User lacks permission for this action |
| NOT_FOUND | 404 | Requested resource does not exist |
| CONFLICT | 409 | Resource already exists (duplicate unique field) |
| VALIDATION_ERROR | 422 | Request validation failed |
| INVALID_REQUEST | 400 | Malformed request or missing parameters |
| INTERNAL_ERROR | 500 | Unexpected server error |
| SERVICE_UNAVAILABLE | 503 | Database or external service unreachable |
| RATE_LIMITED | 429 | Too many requests |

### Domain-Specific Error Codes

| Code | HTTP Status | Meaning |
|------|-------------|---------|
| STUDENT_NOT_FOUND | 404 | Student with given ID does not exist |
| CLASS_NOT_FOUND | 404 | Class with given ID does not exist |
| SECTION_NOT_FOUND | 404 | Section with given ID does not exist |
| SUBJECT_NOT_FOUND | 404 | Subject with given ID does not exist |
| EXAM_NOT_FOUND | 404 | Examination with given ID does not exist |
| MARKS_ALREADY_EXIST | 409 | Marks already recorded for this student-subject-exam combination |
| ATTENDANCE_ALREADY_EXIST | 409 | Attendance already marked for this student on this date |
| INVALID_MARKS | 422 | Marks exceed maximum marks or are below 0 |
| ADMISSION_NUMBER_DUPLICATE | 409 | Admission number already exists in institution |
| SECTION_CAPACITY_EXCEEDED | 422 | Cannot add student; section is at full capacity |
| INVALID_SESSION | 422 | Academic session is inactive or cancelled |
| UNAUTHORIZED_TEACHER | 403 | Teacher is not authorized to enter marks for this subject |
| INVALID_DATE_RANGE | 422 | End date is before start date |
| PARTIAL_SUCCESS | 207 | Batch operation completed with some failures |

---

## Implementation Notes

### Pagination Best Practices

- Default limit: 20 records (dashboard), 50 records (reports)
- Maximum limit: 100 records (prevents resource exhaustion)
- Offset-based pagination is simpler for initial implementation
- Future: Consider cursor-based pagination for large datasets

### Filtering & Search

- Search parameter is case-insensitive
- Multiple filters are combined with AND logic
- Date filters use ISO 8601 format (YYYY-MM-DD)
- Use indexed columns for filtering (institutionId, sessionId, classId, etc.)

### Validation Strategy

- Client-side validation for immediate feedback (optional fields, formats)
- Server-side validation for security and data integrity (required fields, business rules)
- Use Zod or Joi for schema validation
- Return detailed validation errors with field names and issue descriptions

### Authentication & Authorization

- JWT tokens should include role and institutionId for fast authorization checks
- Implement permission checks at endpoint level (middleware)
- Use attribute-based access control (ABAC) for complex scenarios (teacher can only access own class data)
- Token expiry: 1 hour for access tokens, refresh tokens for extended sessions

### Audit & Logging

- Log all write operations (create, update, delete) with actor, timestamp, and changes
- Audit fields: `created_by`, `created_at`, `updated_by`, `updated_at`
- Soft-deleted records retain audit trail for compliance
- Use structured logging (JSON) for easy parsing

### Performance Considerations

- Index commonly filtered fields: institutionId, sessionId, classId, sectionId, studentId
- Composite indexes for frequent multi-field queries: (institutionId, sessionId, classId)
- Pagination is mandatory on list endpoints
- Consider caching grade scales (rarely change)
- Batch operations should have reasonable limits (max 1000 records per batch)

### Rate Limiting

- Implement per-user rate limiting: 100 requests/minute for read, 10 requests/minute for write
- Return 429 status code with `Retry-After` header
- Batch operations count as single request

---

**Document Version:** 1.0  
**Last Updated:** 2024-11-26  
**Next Review:** After backend implementation phase
