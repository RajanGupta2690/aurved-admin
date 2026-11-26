# Authentication & Authorization Model Design
**Aurved Admin Backend API**

**Document Version:** 1.0  
**Created:** 2024-11-26  
**Purpose:** Define JWT-based stateless authentication and role-based access control (RBAC)  
**Technology Stack:** Node.js/Express, TypeScript, JWT (HS256/RS256), PostgreSQL  
**Reference Architecture:** Stateless, scalable, suitable for distributed systems

---

## Table of Contents

1. [Overview](#overview)
2. [Authentication Mechanism (JWT)](#authentication-mechanism-jwt)
3. [Token Specification](#token-specification)
4. [Role Definitions](#role-definitions)
5. [Endpoint Permissions Matrix](#endpoint-permissions-matrix)
6. [Data Isolation Rules](#data-isolation-rules)
7. [Implementation Details](#implementation-details)
8. [Token Lifecycle & Refresh](#token-lifecycle--refresh)
9. [Security Considerations](#security-considerations)

---

## Overview

Aurved Admin uses a **stateless JWT-based authentication system** with hierarchical role-based access control (RBAC). This design ensures:

- **Scalability**: No server-side session storage required
- **Microservices-ready**: JWT can be verified independently on any service
- **Multi-tenant isolation**: Institution and campus data strictly separated by role + institutional context
- **Clear role hierarchy**: Admin → Teacher → Parent → Student (optional)
- **Attribute-based data access**: Resource-level filtering based on user role and assignments

The system follows the principle: **authentication verifies identity, authorization verifies permission**.

---

## Authentication Mechanism (JWT)

### Protocol Flow

```
1. User submits credentials → POST /api/v1/auth/login
2. Backend validates against User table
3. Backend issues JWT access token + refresh token
4. Frontend stores tokens (access in memory/httpOnly, refresh in secure cookie)
5. Client includes Bearer token in Authorization header
6. Backend validates token signature and claims
7. If valid, process request; if expired, use refresh token
```

### Token Types

| Token Type | Lifespan | Storage | Use Case |
|-----------|----------|---------|----------|
| Access Token | 24 hours | httpOnly cookie (or memory) | Authorization header for API calls |
| Refresh Token | 7 days | httpOnly cookie (secure, sameSite) | Silent token renewal without re-login |

### Token Validity

- **Access Token**: Used for all API requests. Must be included in `Authorization: Bearer <token>` header.
- **Refresh Token**: Only used at `/api/v1/auth/refresh` endpoint to obtain a new access token.

### Token Expiration & Rotation

- Access token expires after **24 hours**
- Refresh token expires after **7 days**
- When access token expires, client calls `/api/v1/auth/refresh` with the refresh token
- Backend issues a new access token and optionally a new refresh token
- Refresh token is **single-use** (optional, for added security)

---

## Token Specification

### Access Token Payload

```json
{
  "sub": "user_id_uuid",
  "email": "john.teacher@institution.com",
  "role": "teacher",
  "institutionId": "inst_uuid",
  "institutions": [
    {
      "institutionId": "inst_uuid_1",
      "campuses": ["campus_uuid_1", "campus_uuid_2"],
      "assignedClasses": ["class_uuid_1", "class_uuid_2"],
      "subjects": ["subject_uuid_1"]
    }
  ],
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

### Token Claims Explanation

| Claim | Type | Description |
|-------|------|-------------|
| `sub` | string (UUID) | Unique user ID (Subject) |
| `email` | string | User's email address |
| `role` | enum | Primary role: `admin`, `teacher`, `parent`, `student` |
| `institutionId` | UUID | Primary institution ID |
| `institutions` | array | List of institutions user has access to with assigned resources |
| `permissions` | array | Flattened list of permission strings (for quick checks) |
| `iat` | timestamp | Issued At (seconds since Unix epoch) |
| `exp` | timestamp | Expiration Time (24 hours from iat) |
| `iss` | string | Issuer (always "aurved-admin") |
| `aud` | string | Audience (always "aurved-api") |

### Refresh Token Payload

```json
{
  "sub": "user_id_uuid",
  "type": "refresh",
  "iat": 1734000000,
  "exp": 1734604800,
  "iss": "aurved-admin",
  "aud": "aurved-api",
  "jti": "refresh_token_id_uuid"
}
```

**Note:** Refresh tokens are **minimal** to reduce attack surface. The `jti` (JWT ID) can be used to revoke specific refresh tokens.

---

## Role Definitions

### Admin (Principal / System Administrator)

**Scope:** Organization or Institution level  
**Data Access:** Full institution data

**Capabilities:**
- Create, read, update, delete all students
- Create, read, update, delete all staff
- Create, read, update, delete marks and attendance
- View all reports and dashboard metrics
- Configure institution settings
- Manage academic sessions and classes
- View audit logs

**Permissions:**
```
students:*              # All operations on students
marks:*                 # All operations on marks
attendance:*            # All operations on attendance
staff:*                 # All operations on staff
classes:*               # All operations on classes
sections:*              # All operations on sections
fees:*                  # All operations on fees
exams:*                 # All operations on exams
reports:*               # All operations on reports
dashboard:*             # Access to dashboard
institution:*           # Institution configuration
audit:read              # View audit logs
```

---

### Teacher

**Scope:** Campus + Assigned Classes and Subjects  
**Data Access:** Only data in their assigned classes/subjects

**Capabilities:**
- **Read:** Own classes, students in those classes, attendance records, marks
- **Write:** Marks entry (only for own subjects), attendance marking (only for own classes)
- **Cannot:** Delete marks, modify student records, view other teachers' data, access institution settings

**Permissions:**
```
students:read:own_classes              # Read students in assigned classes
marks:read:own_classes                 # Read marks in assigned classes
marks:write:own_subjects                # Write marks only in own subjects
marks:read:own_subjects                 # Read marks in own subjects
attendance:read:own_classes             # Read attendance in assigned classes
attendance:write:own_classes            # Write attendance in assigned classes
classes:read:assigned                   # Read assigned classes
sections:read:assigned                  # Read assigned sections
reports:read:own_classes                # Read reports for own classes
```

---

### Parent

**Scope:** Own Child(ren)  
**Data Access:** Only their own child's academic data

**Capabilities:**
- **Read-only:** Own child's marks, attendance, results, fees status
- **Cannot:** Edit anything, view other students' data, access any administrative functions

**Permissions:**
```
students:read:own_children              # Read own child(ren) profile
marks:read:own_children                 # Read own child's marks
attendance:read:own_children            # Read own child's attendance
results:read:own_children               # Read own child's results
fees:read:own_children                  # Read own child's fee status
reports:read:own_children               # Read own child's reports
```

---

### Student (Optional - Future)

**Scope:** Own Profile  
**Data Access:** Only their own academic data

**Capabilities:**
- **Read-only:** Own marks, attendance, results
- **Cannot:** Modify anything, view other students' data

**Permissions:**
```
students:read:self                      # Read own profile
marks:read:self                         # Read own marks
attendance:read:self                    # Read own attendance
results:read:self                       # Read own results
```

---

## Endpoint Permissions Matrix

### Authentication Endpoints (No Role Required)

| Endpoint | Method | Auth Required | Description |
|----------|--------|---------------|-------------|
| `/api/v1/auth/login` | POST | ❌ No | Login with email and password |
| `/api/v1/auth/register` | POST | ❌ No | Register new account (if enabled) |
| `/api/v1/auth/refresh` | POST | ✅ Yes (Refresh Token) | Obtain new access token |
| `/api/v1/auth/logout` | POST | ✅ Yes | Logout and invalidate refresh token |

---

### Student Management Endpoints

| Endpoint | Method | Admin | Teacher | Parent | Student | Requirement |
|----------|--------|-------|---------|--------|---------|-------------|
| `GET /api/v1/students` | GET | ✅ | ✅* | ❌ | ❌ | Admin: all students; Teacher: students in own classes |
| `POST /api/v1/students` | POST | ✅ | ❌ | ❌ | ❌ | Only admin can create |
| `GET /api/v1/students/{id}` | GET | ✅ | ✅* | ✅** | ✅*** | Admin: all; Teacher: in own class; Parent: own child; Student: self |
| `PUT /api/v1/students/{id}` | PUT | ✅ | ❌ | ❌ | ❌ | Only admin can update |
| `DELETE /api/v1/students/{id}` | DELETE | ✅ | ❌ | ❌ | ❌ | Only admin can delete (soft delete) |
| `GET /api/v1/students/{id}/profile` | GET | ✅ | ✅* | ✅** | ✅*** | Same rules as GET student detail |

**Legend:**
- `*` Teacher: only if student in their class
- `**` Parent: only if student is their child
- `***` Student: only self access

---

### Marks Endpoints

| Endpoint | Method | Admin | Teacher | Parent | Student | Requirement |
|----------|--------|-------|---------|--------|---------|-------------|
| `GET /api/v1/marks` | GET | ✅ | ✅* | ❌ | ❌ | Filter by student + subject/class |
| `POST /api/v1/marks` | POST | ✅ | ✅** | ❌ | ❌ | Admin: any; Teacher: only own subjects in own classes |
| `PUT /api/v1/marks/{id}` | PUT | ✅ | ✅** | ❌ | ❌ | Admin: any; Teacher: only own subjects in own classes |
| `DELETE /api/v1/marks/{id}` | DELETE | ✅ | ❌ | ❌ | ❌ | Only admin can delete |
| `GET /api/v1/marks/{id}` | GET | ✅ | ✅* | ✅*** | ✅*** | Admin: all; Teacher: own class; Parent: own child; Student: self |
| `GET /api/v1/students/{id}/marks` | GET | ✅ | ✅* | ✅** | ✅*** | Marks for specific student |
| `POST /api/v1/marks/bulk-upload` | POST | ✅ | ✅** | ❌ | ❌ | Bulk marks entry (Excel/CSV) |

**Legend:**
- `*` Teacher: for students in own classes
- `**` Teacher: only for own subjects, own classes
- `***` Parent: for own child; Student: for self

---

### Attendance Endpoints

| Endpoint | Method | Admin | Teacher | Parent | Student | Requirement |
|----------|--------|-------|---------|--------|---------|-------------|
| `GET /api/v1/attendance` | GET | ✅ | ✅* | ❌ | ❌ | Filter by class/section/date |
| `POST /api/v1/attendance` | POST | ✅ | ✅* | ❌ | ❌ | Admin: any; Teacher: only own classes |
| `PUT /api/v1/attendance/{id}` | PUT | ✅ | ✅* | ❌ | ❌ | Admin: any; Teacher: only own classes |
| `DELETE /api/v1/attendance/{id}` | DELETE | ✅ | ❌ | ❌ | ❌ | Only admin |
| `GET /api/v1/students/{id}/attendance` | GET | ✅ | ✅* | ✅** | ✅*** | Student attendance records |
| `GET /api/v1/attendance/report/{class_id}` | GET | ✅ | ✅* | ❌ | ❌ | Class attendance report |

**Legend:**
- `*` Teacher: for students in own classes
- `**` Parent: for own child
- `***` Student: for self

---

### Marks & Results Endpoints

| Endpoint | Method | Admin | Teacher | Parent | Student | Requirement |
|----------|--------|-------|---------|--------|---------|-------------|
| `GET /api/v1/students/{id}/results` | GET | ✅ | ✅* | ✅** | ✅*** | Consolidated result report |
| `GET /api/v1/students/{id}/report-card` | GET | ✅ | ✅* | ✅** | ✅*** | Full report card |
| `POST /api/v1/results/generate` | POST | ✅ | ❌ | ❌ | ❌ | Generate final results (admin only) |

---

### Staff/Teacher Management Endpoints

| Endpoint | Method | Admin | Teacher | Parent | Student | Requirement |
|----------|--------|-------|---------|--------|---------|-------------|
| `GET /api/v1/staff` | GET | ✅ | ❌ | ❌ | ❌ | Admin only |
| `POST /api/v1/staff` | POST | ✅ | ❌ | ❌ | ❌ | Admin only |
| `PUT /api/v1/staff/{id}` | PUT | ✅ | ❌ | ❌ | ❌ | Admin only |
| `DELETE /api/v1/staff/{id}` | DELETE | ✅ | ❌ | ❌ | ❌ | Admin only |
| `GET /api/v1/teachers` | GET | ✅ | ✅* | ❌ | ❌ | Admin: all; Teacher: only own profile |
| `GET /api/v1/teachers/{id}/classes` | GET | ✅ | ✅* | ❌ | ❌ | Teacher's assigned classes |

**Legend:**
- `*` Teacher can view their own profile only

---

### Dashboard & Reports Endpoints

| Endpoint | Method | Admin | Teacher | Parent | Student | Requirement |
|----------|--------|-------|---------|--------|---------|-------------|
| `GET /api/v1/dashboard/metrics` | GET | ✅ | ❌ | ❌ | ❌ | Admin only - institution metrics |
| `GET /api/v1/dashboard/teacher-dashboard` | GET | ❌ | ✅ | ❌ | ❌ | Teacher: class statistics |
| `GET /api/v1/dashboard/parent-dashboard` | GET | ❌ | ❌ | ✅ | ❌ | Parent: child progress |
| `GET /api/v1/dashboard/student-dashboard` | GET | ❌ | ❌ | ❌ | ✅ | Student: own academic progress |
| `GET /api/v1/reports/attendance-analysis` | GET | ✅ | ✅* | ❌ | ❌ | Attendance reports |
| `GET /api/v1/reports/performance-analysis` | GET | ✅ | ✅* | ✅** | ❌ | Performance reports |

**Legend:**
- `*` Teacher: for own classes
- `**` Parent: for own child

---

### Academic Configuration Endpoints

| Endpoint | Method | Admin | Teacher | Parent | Student | Requirement |
|----------|--------|-------|---------|--------|---------|-------------|
| `GET /api/v1/classes` | GET | ✅ | ✅* | ❌ | ❌ | Admin: all; Teacher: assigned classes |
| `POST /api/v1/classes` | POST | ✅ | ❌ | ❌ | ❌ | Admin only |
| `PUT /api/v1/classes/{id}` | PUT | ✅ | ❌ | ❌ | ❌ | Admin only |
| `DELETE /api/v1/classes/{id}` | DELETE | ✅ | ❌ | ❌ | ❌ | Admin only |
| `GET /api/v1/subjects` | GET | ✅ | ✅ | ❌ | ❌ | Admin: all; Teacher: assigned subjects |
| `GET /api/v1/sections` | GET | ✅ | ✅* | ❌ | ❌ | Admin: all; Teacher: assigned sections |

**Legend:**
- `*` Teacher can view assigned sections only

---

## Data Isolation Rules

### Admin (Principal/Administrator)

```
Visible Data:
- All students in the institution
- All staff in the institution
- All marks and attendance records
- All classes and sections
- Full reports and dashboard metrics
- Audit logs for the institution

Filtering Rule: institutionId = user.institutionId
```

### Teacher

```
Visible Data:
- Students only in assigned classes
- Marks only in assigned subjects, assigned classes
- Attendance only in assigned classes
- Assigned classes and sections only
- Reports only for assigned classes/subjects

Filtering Rule:
- student.sectionId IN (assigned_sections) OR
- marks.subjectId IN (assigned_subjects) AND marks.sectionId IN (assigned_sections) OR
- attendance.sectionId IN (assigned_sections)

Example Query:
SELECT * FROM students
WHERE sectionId IN (
  SELECT sectionId FROM teacher_assignments WHERE teacherId = ?
)
```

### Parent

```
Visible Data:
- Own child(ren) profile
- Own child's marks (all subjects)
- Own child's attendance
- Own child's results and reports

Filtering Rule:
- student.id IN (parent_child_ids)

Example Query:
SELECT * FROM students
WHERE parentId = ? OR id IN (
  SELECT studentId FROM student_parents WHERE parentId = ?
)
```

### Student (Optional)

```
Visible Data:
- Own profile
- Own marks
- Own attendance
- Own results

Filtering Rule:
- student.id = authenticated_user.studentId
```

---

## Implementation Details

### Backend Architecture

```
src/
├── auth/
│   ├── controllers/
│   │   └── authController.ts          # Login, refresh, logout
│   ├── services/
│   │   ├── authService.ts             # Auth business logic
│   │   ├── tokenService.ts            # JWT generation and validation
│   │   └── passwordService.ts         # Hashing and verification
│   ├── middlewares/
│   │   ├── authenticate.ts            # JWT verification middleware
│   │   └── authorize.ts               # Role/permission check middleware
│   ├── routes/
│   │   └── authRoutes.ts              # Auth endpoints
│   └── types/
│       └── auth.types.ts              # TypeScript interfaces
├── access/
│   ├── permissions.ts                 # Permission definitions
│   ├── rbac.ts                        # RBAC engine
│   └── policies/
│       ├── student.policy.ts          # Student resource policies
│       ├── marks.policy.ts            # Marks resource policies
│       └── attendance.policy.ts       # Attendance resource policies
└── ...
```

### Middleware Chain

```
Request
  ↓
authenticate() middleware              # Verify JWT signature and expiration
  ↓
authorize() middleware                 # Check role-based permissions
  ↓
dataFilter() middleware                # Apply data isolation rules
  ↓
Route Handler (endpoint logic)
  ↓
Response
```

### Authentication Middleware

```typescript
// src/auth/middlewares/authenticate.ts

export async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) throw new UnauthorizedError('No token provided');

    const decoded = verifyJWT(token);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Unauthorized' });
  }
}

// Extract from Authorization header
function extractToken(req) {
  const header = req.headers.authorization;
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer') return null;
  return token;
}
```

### Authorization Middleware

```typescript
// src/auth/middlewares/authorize.ts

export function authorize(...allowedRoles: Role[]) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
}

// Usage:
// router.get('/students', authenticate, authorize('admin', 'teacher'), getStudents);
```

### RBAC Permission Checker

```typescript
// src/access/rbac.ts

export class RBACEngine {
  hasPermission(user: User, permission: string, resource?: Resource): boolean {
    // 1. Check if permission is in user's token permissions
    if (!user.permissions.includes(permission)) {
      return false;
    }

    // 2. If resource provided, check data isolation
    if (resource) {
      return this.canAccessResource(user, resource);
    }

    return true;
  }

  private canAccessResource(user: User, resource: Resource): boolean {
    switch (user.role) {
      case 'admin':
        return resource.institutionId === user.institutionId;
      
      case 'teacher':
        return this.isTeacherResourceInScope(user, resource);
      
      case 'parent':
        return this.isParentResourceInScope(user, resource);
      
      case 'student':
        return resource.studentId === user.sub;
      
      default:
        return false;
    }
  }
}
```

### Token Generation

```typescript
// src/auth/services/tokenService.ts

export function generateAccessToken(user: User): string {
  const payload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    institutionId: user.institutionId,
    institutions: user.institutions,
    permissions: extractPermissions(user.role, user),
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60), // 24 hours
    iss: 'aurved-admin',
    aud: 'aurved-api',
  };

  return jwt.sign(payload, process.env.JWT_SECRET, {
    algorithm: 'HS256',
  });
}

export function generateRefreshToken(userId: string): string {
  const payload = {
    sub: userId,
    type: 'refresh',
    jti: generateId(), // Unique token ID for revocation
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // 7 days
    iss: 'aurved-admin',
    aud: 'aurved-api',
  };

  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    algorithm: 'HS256',
  });
}

function extractPermissions(role: Role, user: User): string[] {
  const rolePermissions = ROLE_PERMISSIONS[role] || [];
  
  // Combine base permissions with any custom grants
  return [...rolePermissions, ...(user.customGrants || [])];
}
```

### Login Endpoint

```typescript
// src/auth/controllers/authController.ts

export async function login(req, res) {
  const { email, password } = req.body;

  // Validate input
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  try {
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({ error: 'User account is inactive' });
    }

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user.id);

    // Store refresh token in database (for revocation/rotation)
    await RefreshTokenStore.create({
      userId: user.id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    // Return tokens
    return res.status(200).json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
      },
    });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
}
```

### Refresh Endpoint

```typescript
// src/auth/controllers/authController.ts

export async function refresh(req, res) {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token required' });
  }

  try {
    // Verify refresh token
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

    if (decoded.type !== 'refresh') {
      return res.status(401).json({ error: 'Invalid token type' });
    }

    // Check if token is not revoked (optional)
    const storedToken = await RefreshTokenStore.findOne({
      userId: decoded.sub,
      token: refreshToken,
    });

    if (!storedToken || storedToken.revokedAt) {
      return res.status(401).json({ error: 'Refresh token revoked or invalid' });
    }

    // Fetch user and generate new access token
    const user = await User.findById(decoded.sub);
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'User not found or inactive' });
    }

    const newAccessToken = generateAccessToken(user);

    // Optionally rotate refresh token
    const newRefreshToken = generateRefreshToken(user.id);
    await RefreshTokenStore.create({
      userId: user.id,
      token: newRefreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    return res.status(200).json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    return res.status(401).json({ error: 'Invalid refresh token' });
  }
}
```

---

## Token Lifecycle & Refresh

### Access Token Flow

```
User Login
  ↓
Generate Access Token (24h) + Refresh Token (7d)
  ↓
Return tokens to frontend
  ↓
Frontend stores access token (memory or httpOnly cookie)
  ↓
Frontend stores refresh token (httpOnly secure cookie with sameSite)
  ↓
Make API requests with Bearer token
  ↓
If token expires → 401 Unauthorized
  ↓
Call /api/v1/auth/refresh with refresh token
  ↓
Generate new Access Token + optionally new Refresh Token
  ↓
Continue API requests
  ↓
If Refresh Token expires → Redirect to login
```

### Token Revocation

Tokens can be revoked by:
1. **Logout**: Delete refresh token from database
2. **Admin action**: Revoke user (set `isActive=false`)
3. **Security incident**: Invalidate all tokens for a user

```typescript
export async function logout(req, res) {
  const refreshToken = req.body.refreshToken;

  // Revoke refresh token
  await RefreshTokenStore.update(
    { token: refreshToken },
    { revokedAt: new Date() }
  );

  res.status(200).json({ message: 'Logged out successfully' });
}
```

---

## Security Considerations

### 1. JWT Secret Management

- **Secret Storage**: Use environment variables or secure vaults (AWS Secrets Manager, HashiCorp Vault)
- **Secret Rotation**: Rotate keys every 90 days
- **Different Secrets**: Use different secrets for access and refresh tokens

```bash
# .env
JWT_SECRET=your-long-random-secret-key-min-32-chars
JWT_REFRESH_SECRET=another-long-random-secret-key-min-32-chars
```

### 2. HTTPS Enforcement

- Always transmit tokens over HTTPS only
- Never allow HTTP in production

### 3. Cookie Security (If Using Cookies)

```typescript
res.cookie('accessToken', accessToken, {
  httpOnly: true,          // Not accessible by JavaScript
  secure: true,            // HTTPS only
  sameSite: 'strict',      // CSRF protection
  maxAge: 24 * 60 * 60 * 1000, // 24 hours
});

res.cookie('refreshToken', refreshToken, {
  httpOnly: true,
  secure: true,
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
});
```

### 4. Token Expiration

- **Access Token**: Short-lived (24 hours) reduces window of compromise
- **Refresh Token**: Longer-lived (7 days) provides convenience
- **Refresh Token Rotation**: Issue new refresh token on each refresh for added security

### 5. Rate Limiting

Implement rate limiting on:
- `/api/v1/auth/login` - Prevent brute force attacks
- `/api/v1/auth/refresh` - Prevent token refresh abuse

```typescript
app.use('/api/v1/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts
}));
```

### 6. Password Security

```typescript
export async function hashPassword(password: string): Promise<string> {
  // Use bcrypt with salt rounds = 12
  return await bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}
```

### 7. CORS Configuration

```typescript
app.use(cors({
  origin: process.env.FRONTEND_URL, // Only allow frontend domain
  credentials: true, // Allow cookies
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
```

### 8. Audit Logging

Log all authentication events:

```typescript
export async function logAuthEvent(event: AuthEvent) {
  await AuditLog.create({
    userId: event.userId,
    action: event.action, // 'login', 'logout', 'refresh', etc.
    timestamp: new Date(),
    ipAddress: event.ipAddress,
    userAgent: event.userAgent,
    success: event.success,
    errorReason: event.errorReason,
  });
}
```

### 9. Data Isolation Enforcement

**Principle:** No data can be accessed outside the user's scope, regardless of token claims.

```typescript
// ALWAYS validate data isolation in every endpoint
export async function getStudent(req, res) {
  const studentId = req.params.id;
  const user = req.user;

  // Fetch student
  const student = await Student.findById(studentId);
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }

  // Check access permission
  const canAccess = new RBACEngine().canAccessResource(user, student);
  if (!canAccess) {
    return res.status(403).json({ error: 'Access denied' });
  }

  res.json(student);
}
```

### 10. Response Format for Errors

```json
{
  "error": "Unauthorized",
  "code": "UNAUTHORIZED",
  "message": "JWT token expired",
  "statusCode": 401
}
```

Error codes:
- `UNAUTHORIZED` (401): Not authenticated
- `FORBIDDEN` (403): Authenticated but insufficient permissions
- `NOT_FOUND` (404): Resource not found
- `VALIDATION_ERROR` (422): Request body validation failed
- `INTERNAL_SERVER_ERROR` (500): Server error

---

## Permission Template Reference

### Full Permission List by Role

**Admin Permissions:**
```
students:create
students:read
students:update
students:delete
marks:create
marks:read
marks:update
marks:delete
attendance:create
attendance:read
attendance:update
attendance:delete
staff:create
staff:read
staff:update
staff:delete
classes:create
classes:read
classes:update
classes:delete
sections:create
sections:read
sections:update
sections:delete
exams:create
exams:read
exams:update
exams:delete
fees:create
fees:read
fees:update
fees:delete
reports:read
dashboard:read
institution:update
audit:read
```

**Teacher Permissions:**
```
students:read:own_classes
marks:read:own_classes
marks:write:own_subjects
marks:read:own_subjects
attendance:read:own_classes
attendance:write:own_classes
classes:read:assigned
sections:read:assigned
reports:read:own_classes
```

**Parent Permissions:**
```
students:read:own_children
marks:read:own_children
attendance:read:own_children
results:read:own_children
fees:read:own_children
reports:read:own_children
```

**Student Permissions:**
```
students:read:self
marks:read:self
attendance:read:self
results:read:self
```

---

## Summary

This authentication and authorization model provides:

✅ **Stateless JWT authentication** suitable for distributed systems  
✅ **Clear role hierarchy** with granular permissions  
✅ **Strict data isolation** by institution, campus, and assigned resources  
✅ **Token lifecycle management** with 24h access and 7d refresh tokens  
✅ **Security best practices** including HTTPS, httpOnly cookies, rate limiting, and audit logging  
✅ **Flexible permission system** extendable for custom roles  

The system is designed to scale horizontally without shared state and provides clear boundaries for data access across different user roles.

---

**Last Updated:** 2024-11-26  
**Version:** 1.0  
**Status:** Ready for Implementation
