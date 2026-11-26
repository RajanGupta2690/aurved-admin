# Aurved Admin - Performance Optimization & Caching Strategy

**Document Version:** 1.0  
**Created:** 2024-11-26  
**Purpose:** Define comprehensive performance optimization and caching strategies for backend API and database  
**Technology Stack:** Node.js/Express, PostgreSQL, Redis, TypeScript  
**Base URL:** `/api/v1`  

---

## Table of Contents

1. [Overview & Goals](#overview--goals)
2. [Database Optimization](#database-optimization)
3. [Caching Architecture](#caching-architecture)
4. [API Rate Limiting](#api-rate-limiting)
5. [Response Optimization](#response-optimization)
6. [Batch Operations](#batch-operations)
7. [Query Optimization Patterns](#query-optimization-patterns)
8. [Monitoring & Alerting](#monitoring--alerting)
9. [Implementation Roadmap](#implementation-roadmap)

---

## Overview & Goals

### Performance Targets

| Metric | Target | Current | Priority |
|--------|--------|---------|----------|
| Dashboard Load Time | < 800ms | TBD | P0 |
| Student List (100 records) | < 500ms | TBD | P0 |
| Marks Batch Entry (1000 records) | < 2s | TBD | P1 |
| Attendance Batch (500 records) | < 1.5s | TBD | P1 |
| Average API Response | < 200ms | TBD | P0 |
| Cache Hit Ratio | > 70% | TBD | P1 |
| Database Query P95 | < 1s | TBD | P0 |

### Design Principles

1. **Layered Caching**: Client → CDN → Server Cache → Database Cache
2. **Strategic Invalidation**: Immediate for critical data, batch refresh for aggregates
3. **Query Optimization**: Indexes, JOINs, pagination, projections
4. **Non-Blocking Operations**: Batch operations use transactions and async processing
5. **Monitoring-First**: All decisions backed by metrics and observability
6. **Graceful Degradation**: System remains functional during cache failures

---

## Database Optimization

### 1. Indexing Strategy

**Goal**: Reduce query execution time from O(n) to O(log n).

#### Primary Indexes (Critical Path - P0)

```sql
-- Student filtering and class queries (Primary)
CREATE INDEX idx_student_class_section ON student(class_id, section_id)
  WHERE deleted_at IS NULL;

-- Student lookup by institution and enrollment
CREATE INDEX idx_student_institution_enrollment ON student(institution_id, enrollment_number)
  WHERE deleted_at IS NULL;

-- Attendance queries by date and class
CREATE INDEX idx_attendance_class_date ON attendance(class_id, date)
  WHERE deleted_at IS NULL;

-- Attendance queries by student
CREATE INDEX idx_attendance_student_date ON attendance(student_id, date)
  WHERE deleted_at IS NULL;

-- Marks queries by student and subject
CREATE INDEX idx_marks_student_subject_exam ON marks(student_id, subject_id, examination_id)
  WHERE deleted_at IS NULL;

-- Marks queries by examination for bulk entry
CREATE INDEX idx_marks_examination_created ON marks(examination_id, created_at DESC)
  WHERE deleted_at IS NULL;

-- Staff-Section assignment lookups
CREATE INDEX idx_staff_section_active ON staff_assignment(staff_id, section_id)
  WHERE deleted_at IS NULL AND is_active = true;
```

#### Secondary Indexes (Hot Queries - P1)

```sql
-- Fee queries by student and session
CREATE INDEX idx_fee_student_session ON fee(student_id, academic_session_id)
  WHERE deleted_at IS NULL;

-- Dashboard aggregates by institution
CREATE INDEX idx_marks_institution_session ON marks(institution_id, academic_session_id)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_attendance_institution_session ON attendance(institution_id, academic_session_id)
  WHERE deleted_at IS NULL;

-- Section lookups for teacher assignments
CREATE INDEX idx_section_class_active ON section(class_id)
  WHERE deleted_at IS NULL;

-- Teacher subject assignments
CREATE INDEX idx_teacher_subject_staff ON teacher_subject(staff_id, class_id)
  WHERE deleted_at IS NULL;
```

#### Composite Indexes for Soft Deletes

```sql
-- Soft delete optimized - all queries include deleted_at IS NULL predicate
-- Partial indexes eliminate scanning deleted rows

CREATE INDEX idx_active_classes ON class(institution_id, academic_session_id)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_active_sections ON section(class_id)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_active_students ON student(section_id)
  WHERE deleted_at IS NULL;
```

### 2. Query Optimization

#### Anti-Pattern: N+1 Queries

**Problem**: Fetching parent + N separate queries for children.

```typescript
// WRONG - N+1 queries
const students = await Student.find({ sectionId });
for (const student of students) {
  student.marks = await Marks.find({ studentId: student.id }); // N queries
}
```

**Solution**: Use JOIN to fetch related data in single query.

```typescript
// CORRECT - Single query with JOIN
const students = await db
  .select([
    Student.id,
    Student.name,
    Student.enrollmentNumber,
    Marks.id.as('markId'),
    Marks.score,
    Marks.examDate,
  ])
  .from(Student)
  .leftJoin(Marks, eq(Student.id, Marks.studentId))
  .where(eq(Student.sectionId, sectionId))
  .andWhere(isNull(Student.deletedAt));
```

#### Query Example: Student List with Marks

```typescript
// Fetch students with aggregated marks for current examination
const studentMarksSummary = await db
  .select({
    studentId: Student.id,
    studentName: Student.name,
    enrollmentNumber: Student.enrollmentNumber,
    className: Class.name,
    sectionName: Section.name,
    totalMarks: sql<number>`SUM(${Marks.score})`,
    averageScore: sql<number>`AVG(${Marks.score})`,
    marksCount: sql<number>`COUNT(${Marks.id})`,
  })
  .from(Student)
  .innerJoin(Section, eq(Student.sectionId, Section.id))
  .innerJoin(Class, eq(Section.classId, Class.id))
  .leftJoin(
    Marks,
    and(
      eq(Marks.studentId, Student.id),
      eq(Marks.examinationId, examId),
      isNull(Marks.deletedAt)
    )
  )
  .where(
    and(
      eq(Section.classId, classId),
      isNull(Student.deletedAt),
      isNull(Section.deletedAt)
    )
  )
  .groupBy(Student.id, Student.name, Class.id, Section.id)
  .orderBy(asc(Student.enrollmentNumber));
```

### 3. Pagination Strategy

**Goal**: Never load entire table into memory.

```typescript
// Pagination request interface
interface PaginationQuery {
  page?: number;        // 1-indexed (default: 1)
  pageSize?: number;    // items per page (default: 20, max: 100)
  limit?: number;       // alias for pageSize
  offset?: number;      // alternative to page
  sortBy?: string;      // field name
  sortOrder?: 'asc' | 'desc'; // direction
}

// Response envelope with pagination metadata
interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

// Implementation
async function listStudents(
  classId: string,
  query: PaginationQuery
): Promise<PaginatedResponse<Student>> {
  const pageSize = Math.min(query.pageSize || 20, 100); // Max 100 items
  const page = Math.max(query.page || 1, 1);
  const offset = (page - 1) * pageSize;

  const [data, totalItems] = await Promise.all([
    db
      .select()
      .from(Student)
      .where(and(eq(Student.classId, classId), isNull(Student.deletedAt)))
      .limit(pageSize)
      .offset(offset)
      .orderBy(asc(Student.enrollmentNumber)),
    db
      .select({ count: count() })
      .from(Student)
      .where(and(eq(Student.classId, classId), isNull(Student.deletedAt))),
  ]);

  const totalPages = Math.ceil(totalItems / pageSize);

  return {
    data,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}
```

### 4. Soft Delete Filtering

All queries must include soft delete check to avoid returning deleted records.

```typescript
// Helper function for soft delete WHERE clause
function notDeleted() {
  return isNull(Student.deletedAt);
}

// Usage in queries
const activeStudents = await db
  .select()
  .from(Student)
  .where(and(eq(Student.sectionId, sectionId), notDeleted()));

// Also apply in JOINs
.leftJoin(
  Marks,
  and(
    eq(Marks.studentId, Student.id),
    isNull(Marks.deletedAt) // Don't join deleted marks
  )
)
```

### 5. Partitioning Strategy (Future - For Large Scale)

For tables with millions of records, implement table partitioning.

```sql
-- Partition MARKS table by academic year
CREATE TABLE marks_2024 PARTITION OF marks
  FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');

CREATE TABLE marks_2025 PARTITION OF marks
  FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');

-- Automatically routes INSERT/UPDATE to correct partition
-- Improves query performance on large date ranges
```

---

## Caching Architecture

### 1. Cache Layers & TTL

```
┌─────────────────────────────────────────────────────────────┐
│                    Browser Cache (1 hour)                    │
│               Static assets, institution branding             │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                   Redis Cache (Variable TTL)                  │
│  Dashboard metrics, lookups, frequently accessed data         │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                  Database (PostgreSQL)                        │
│         Source of truth with query result caching             │
└─────────────────────────────────────────────────────────────┘
```

### 2. Redis Cache Configuration

**Technology Stack**: Redis 6.0+, Node.js redis client v4+

```typescript
// Redis client setup
import redis from 'redis';

const redisClient = redis.createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0'),
  socket: {
    reconnectStrategy: (retries) => Math.min(retries * 50, 500),
  },
});

redisClient.on('error', (err) => logger.error('Redis error:', err));
await redisClient.connect();

// Cache key builder (hierarchical namespace)
const cacheKey = {
  dashboard: (institutionId: string) => `dashboard:${institutionId}`,
  studentList: (classId: string, page: number) => `students:${classId}:${page}`,
  marks: (examinationId: string) => `marks:exam:${examinationId}`,
  attendance: (sectionId: string, date: string) => `attendance:${sectionId}:${date}`,
  lookup: (type: string, id: string) => `lookup:${type}:${id}`,
};
```

### 3. Cache-Aside Pattern (Lazy Loading)

Recommended pattern for read-heavy operations.

```typescript
// Get with fallback to database
async function getDashboardMetrics(institutionId: string): Promise<DashboardMetrics> {
  const cacheKey = `dashboard:${institutionId}`;

  try {
    // Try cache first
    const cached = await redisClient.get(cacheKey);
    if (cached) {
      logger.info(`Cache hit: ${cacheKey}`);
      return JSON.parse(cached);
    }
  } catch (cacheError) {
    logger.warn(`Cache read failed: ${cacheError.message}`);
    // Continue to database
  }

  // Cache miss or error - fetch from database
  logger.info(`Cache miss: ${cacheKey}`);
  const metrics = await calculateDashboardMetrics(institutionId);

  try {
    // Store in cache with 1-hour TTL
    await redisClient.setEx(cacheKey, 3600, JSON.stringify(metrics));
  } catch (cacheError) {
    logger.warn(`Cache write failed: ${cacheError.message}`);
    // Don't fail the request if cache write fails
  }

  return metrics;
}

// Calculate metrics from database
async function calculateDashboardMetrics(institutionId: string): Promise<DashboardMetrics> {
  const [enrollmentStats, attendanceTrend, markDistribution] = await Promise.all([
    db
      .select({
        className: Class.name,
        totalStudents: count(Student.id),
        activeStudents: countDistinct(Student.id),
      })
      .from(Class)
      .leftJoin(Section, eq(Class.id, Section.classId))
      .leftJoin(Student, eq(Section.id, Student.sectionId))
      .where(and(eq(Class.institutionId, institutionId), isNull(Class.deletedAt)))
      .groupBy(Class.id),

    // Attendance trend (last 7 days)
    db
      .select({
        date: Attendance.date,
        presentCount: countIf(eq(Attendance.status, 'present')),
        absentCount: countIf(eq(Attendance.status, 'absent')),
        totalMarked: count(Attendance.id),
      })
      .from(Attendance)
      .where(
        and(
          eq(Attendance.institutionId, institutionId),
          gte(Attendance.date, sql`CURRENT_DATE - INTERVAL 7 days`),
          isNull(Attendance.deletedAt)
        )
      )
      .groupBy(Attendance.date),

    // Marks distribution by grade
    db
      .select({
        grade: Grade.name,
        count: count(Marks.id),
      })
      .from(Marks)
      .leftJoin(Grade, eq(Marks.gradeId, Grade.id))
      .where(
        and(
          eq(Marks.institutionId, institutionId),
          isNull(Marks.deletedAt)
        )
      )
      .groupBy(Grade.id),
  ]);

  return {
    enrollmentStats,
    attendanceTrend,
    markDistribution,
    generatedAt: new Date().toISOString(),
  };
}
```

### 4. Write-Through Cache Invalidation

For critical data, invalidate cache immediately on write.

```typescript
// Create new marks entry
async function createMarks(markData: CreateMarksInput): Promise<Marks> {
  const marks = await db.insert(Marks).values(markData).returning();

  // Invalidate cache immediately
  const cacheKeys = [
    `marks:exam:${markData.examinationId}`,
    `dashboard:${markData.institutionId}`,
    `student:marks:${markData.studentId}`,
  ];

  try {
    await Promise.all(cacheKeys.map((key) => redisClient.del(key)));
    logger.info(`Cache invalidated: ${cacheKeys.join(', ')}`);
  } catch (error) {
    logger.warn(`Cache invalidation failed: ${error.message}`);
  }

  return marks;
}

// Batch invalidation for bulk operations
async function invalidateCacheByPattern(pattern: string): Promise<void> {
  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(keys);
      logger.info(`Invalidated ${keys.length} cache keys matching: ${pattern}`);
    }
  } catch (error) {
    logger.warn(`Pattern invalidation failed: ${error.message}`);
  }
}
```

### 5. Cache Warming Strategy

Preload frequently accessed data at startup or on schedule.

```typescript
// Initialize cache on application startup
async function warmupCache(): Promise<void> {
  try {
    logger.info('Starting cache warmup...');

    // Warmup institution lookup tables
    const institutions = await db.select().from(Institution);
    for (const inst of institutions) {
      await redisClient.setEx(
        `lookup:institution:${inst.id}`,
        86400, // 24 hours
        JSON.stringify(inst)
      );
    }

    // Warmup grade scales
    const gradeScales = await db.select().from(GradeScale);
    for (const grade of gradeScales) {
      await redisClient.setEx(
        `lookup:grade:${grade.id}`,
        86400,
        JSON.stringify(grade)
      );
    }

    logger.info('Cache warmup completed');
  } catch (error) {
    logger.error('Cache warmup failed:', error);
  }
}

// Periodic refresh for dashboard metrics
async function scheduleMetricsRefresh(): Promise<void> {
  // Refresh dashboard metrics every hour
  setInterval(async () => {
    try {
      const institutions = await db.select().from(Institution);
      for (const inst of institutions) {
        await getDashboardMetrics(inst.id); // Triggers cache write
      }
      logger.info('Scheduled metrics refresh completed');
    } catch (error) {
      logger.error('Scheduled metrics refresh failed:', error);
    }
  }, 3600000); // 1 hour
}
```

### 6. Cache TTL Strategy

```typescript
// Cache TTL configuration by data type
const CACHE_TTL = {
  // Static lookups - rarely change
  INSTITUTION: 86400,     // 24 hours
  GRADE_SCALE: 86400,     // 24 hours
  CLASS_LIST: 3600,       // 1 hour

  // Dynamic dashboard data
  DASHBOARD: 3600,        // 1 hour
  ENROLLMENT_STATS: 3600, // 1 hour
  ATTENDANCE_SUMMARY: 1800, // 30 minutes

  // Hot data - immediate invalidation on write
  STUDENT_LIST: 600,      // 10 minutes (invalidate on student add/delete)
  MARKS_DATA: 300,        // 5 minutes (invalidate immediately on entry)
  ATTENDANCE_DATA: 300,   // 5 minutes (invalidate immediately on entry)

  // Session/temporary data
  SESSION_DATA: 1800,     // 30 minutes
  USER_PREFERENCES: 7200, // 2 hours
};
```

---

## API Rate Limiting

### 1. Rate Limit Configuration

```typescript
import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';

// Redis-backed rate limiter for distributed systems
const redisLimiter = new RedisStore({
  client: redisClient,
  prefix: 'ratelimit:',
  expiry: 3600, // 1 hour window
});

// Global rate limiter - per IP address
export const globalLimiter = rateLimit({
  store: redisLimiter,
  windowMs: 3600000, // 1 hour
  max: 10000, // 10,000 requests per hour per IP
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true, // Return rate limit info in headers
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
});

// User rate limiter - per authenticated user
export const userLimiter = rateLimit({
  store: redisLimiter,
  windowMs: 3600000, // 1 hour
  max: 1000, // 1,000 requests per hour per user
  keyGenerator: (req) => req.user?.id || req.ip,
});

// Strict limiter for sensitive operations
export const strictLimiter = rateLimit({
  store: redisLimiter,
  windowMs: 300000, // 5 minutes
  max: 10, // 10 attempts per 5 minutes
  keyGenerator: (req) => `${req.user?.id}:${req.path}`,
});

// Batch operations - higher limits
export const batchLimiter = rateLimit({
  store: redisLimiter,
  windowMs: 3600000, // 1 hour
  max: 50, // 50 batch operations per hour
  keyGenerator: (req) => req.user?.id,
});
```

### 2. Rate Limit Application

```typescript
import express from 'express';
import {
  globalLimiter,
  userLimiter,
  batchLimiter,
  strictLimiter,
} from './middleware/rateLimiting';

const router = express.Router();

// Apply global limiter to all routes
router.use(globalLimiter);

// Public routes (no additional limit)
router.get('/health', (req, res) => res.json({ status: 'ok' }));

// Authenticated routes with per-user limit
router.get('/students', userLimiter, async (req, res) => {
  // Handle request
});

router.get('/marks', userLimiter, async (req, res) => {
  // Handle request
});

// Batch operations with higher limits
router.post('/marks/batch', batchLimiter, async (req, res) => {
  // Bulk create marks (up to 1000 records)
});

router.post('/attendance/batch', batchLimiter, async (req, res) => {
  // Bulk create attendance (up to 500 records)
});

// Sensitive operations - strict limits
router.post('/users', strictLimiter, async (req, res) => {
  // Create user
});

router.delete('/students/:id', strictLimiter, async (req, res) => {
  // Delete student
});

export default router;
```

### 3. Rate Limit Headers

Clients receive rate limit information in response headers:

```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1234567890
Retry-After: 3600
```

---

## Response Optimization

### 1. Field Projection (Sparse Fieldsets)

Clients can request only needed fields to reduce payload size.

```typescript
// Request interface
interface FieldsQuery {
  fields?: string; // Comma-separated field names
}

// Usage: GET /api/v1/students?fields=name,email,enrollmentNumber

// Implementation
async function listStudents(req: Request, res: Response): Promise<void> {
  const { classId } = req.params;
  const { fields } = req.query as FieldsQuery;

  // Parse requested fields
  const allowedFields = [
    'id',
    'name',
    'email',
    'enrollmentNumber',
    'className',
    'sectionName',
  ];
  const selectedFields = fields
    ?.split(',')
    .filter((f) => allowedFields.includes(f))
    .map((f) => f as SelectFieldAlias<typeof Student>)
    || allowedFields;

  const students = await db
    .select(mapFields(selectedFields))
    .from(Student)
    .where(eq(Student.classId, classId))
    .limit(100);

  res.json({ data: students });
}

// Helper: map field names to database columns
function mapFields(fields: string[]): Record<string, any> {
  const mapping: Record<string, any> = {
    id: Student.id,
    name: Student.name,
    email: Student.email,
    enrollmentNumber: Student.enrollmentNumber,
  };

  return fields.reduce((acc, field) => {
    if (mapping[field]) acc[field] = mapping[field];
    return acc;
  }, {} as Record<string, any>);
}
```

### 2. Response Compression

```typescript
import compression from 'compression';

// Enable gzip compression for all responses > 1KB
app.use(
  compression({
    threshold: 1024, // Only compress responses larger than 1KB
    level: 6, // Compression level (0-9)
    filter: (req, res) => {
      // Don't compress if request includes 'no-compression' header
      if (req.headers['x-no-compression']) {
        return false;
      }
      return compression.filter(req, res);
    },
  })
);
```

### 3. Pagination Defaults

```typescript
// Default pagination configuration
const PAGINATION_DEFAULTS = {
  pageSize: 20,
  maxPageSize: 100,
  defaultSortBy: 'created_at',
  defaultSortOrder: 'desc' as const,
};

// Validate and normalize pagination params
function normalizePagination(query: any): {
  pageSize: number;
  page: number;
  offset: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
} {
  const pageSize = Math.min(
    parseInt(query.pageSize || query.limit) || PAGINATION_DEFAULTS.pageSize,
    PAGINATION_DEFAULTS.maxPageSize
  );

  const page = Math.max(parseInt(query.page) || 1, 1);
  const offset = (page - 1) * pageSize;

  const sortBy = query.sortBy || PAGINATION_DEFAULTS.defaultSortBy;
  const sortOrder =
    (query.sortOrder?.toLowerCase() as 'asc' | 'desc') || PAGINATION_DEFAULTS.defaultSortOrder;

  return { pageSize, page, offset, sortBy, sortOrder };
}
```

---

## Batch Operations

### 1. Bulk Marks Entry

```typescript
// Marks batch create request
interface CreateMarksBatchInput {
  examinationId: string;
  marks: Array<{
    studentId: string;
    score: number;
    gradeId?: string;
    remarks?: string;
  }>;
}

// Implementation with transaction
async function createMarksBatch(
  batchData: CreateMarksBatchInput,
  userId: string
): Promise<{ created: number; failed: number; errors: Array<{ index: number; error: string }> }> {
  const errors: Array<{ index: number; error: string }> = [];
  let created = 0;

  try {
    await db.transaction(async (trx) => {
      for (let i = 0; i < batchData.marks.length; i++) {
        try {
          const mark = batchData.marks[i];

          // Validate required fields
          if (!mark.studentId || mark.score === null) {
            errors.push({
              index: i,
              error: 'Missing studentId or score',
            });
            continue;
          }

          // Check for duplicates
          const existing = await trx
            .select()
            .from(Marks)
            .where(
              and(
                eq(Marks.studentId, mark.studentId),
                eq(Marks.examinationId, batchData.examinationId),
                isNull(Marks.deletedAt)
              )
            )
            .limit(1);

          if (existing.length > 0) {
            errors.push({
              index: i,
              error: 'Mark already exists for this student and examination',
            });
            continue;
          }

          // Insert mark
          await trx.insert(Marks).values({
            studentId: mark.studentId,
            examinationId: batchData.examinationId,
            score: mark.score,
            gradeId: mark.gradeId,
            remarks: mark.remarks,
            createdBy: userId,
            createdAt: new Date(),
          });

          created++;
        } catch (error) {
          errors.push({
            index: i,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }

      // If all records failed, rollback transaction
      if (created === 0) {
        throw new Error('No valid marks could be created');
      }
    });

    // Invalidate cache after successful insert
    await invalidateCacheByPattern(`marks:exam:${batchData.examinationId}*`);
    await invalidateCacheByPattern(`dashboard:*`);

    logger.info(
      `Marks batch: ${created} created, ${errors.length} errors`,
      { examinationId: batchData.examinationId }
    );

    return { created, failed: errors.length, errors };
  } catch (error) {
    logger.error('Marks batch operation failed:', error);
    throw error;
  }
}
```

### 2. Bulk Attendance Entry

```typescript
// Attendance batch create request
interface CreateAttendanceBatchInput {
  sectionId: string;
  date: string; // ISO date format
  attendance: Array<{
    studentId: string;
    status: 'present' | 'absent' | 'leave';
    remarks?: string;
  }>;
}

// Implementation
async function createAttendanceBatch(
  batchData: CreateAttendanceBatchInput,
  userId: string
): Promise<{ created: number; failed: number; errors: Array<{ index: number; error: string }> }> {
  const errors: Array<{ index: number; error: string }> = [];
  let created = 0;

  try {
    // Validate date format and not future
    const attendanceDate = new Date(batchData.date);
    if (attendanceDate > new Date()) {
      throw new Error('Cannot mark attendance for future dates');
    }

    await db.transaction(async (trx) => {
      for (let i = 0; i < batchData.attendance.length; i++) {
        try {
          const record = batchData.attendance[i];

          if (!record.studentId || !record.status) {
            errors.push({
              index: i,
              error: 'Missing studentId or status',
            });
            continue;
          }

          // Check duplicate
          const existing = await trx
            .select()
            .from(Attendance)
            .where(
              and(
                eq(Attendance.studentId, record.studentId),
                eq(Attendance.date, attendanceDate),
                isNull(Attendance.deletedAt)
              )
            )
            .limit(1);

          if (existing.length > 0) {
            errors.push({
              index: i,
              error: 'Attendance already marked for this student on this date',
            });
            continue;
          }

          // Insert attendance
          await trx.insert(Attendance).values({
            studentId: record.studentId,
            sectionId: batchData.sectionId,
            date: attendanceDate,
            status: record.status,
            remarks: record.remarks,
            markedBy: userId,
            createdAt: new Date(),
          });

          created++;
        } catch (error) {
          errors.push({
            index: i,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }

      if (created === 0) {
        throw new Error('No valid attendance records could be created');
      }
    });

    // Invalidate cache
    await invalidateCacheByPattern(`attendance:${batchData.sectionId}*`);
    await invalidateCacheByPattern(`dashboard:*`);

    return { created, failed: errors.length, errors };
  } catch (error) {
    logger.error('Attendance batch operation failed:', error);
    throw error;
  }
}
```

### 3. Batch Operation Validation

```typescript
// Shared batch validation logic
function validateBatchInput(
  batch: any[],
  maxSize: number,
  requiredFields: string[]
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!Array.isArray(batch)) {
    errors.push('Batch must be an array');
    return { valid: false, errors };
  }

  if (batch.length === 0) {
    errors.push('Batch cannot be empty');
  }

  if (batch.length > maxSize) {
    errors.push(`Batch size exceeds maximum of ${maxSize}`);
  }

  // Check required fields in each item
  batch.forEach((item, index) => {
    requiredFields.forEach((field) => {
      if (!item[field]) {
        errors.push(`Item ${index}: missing required field "${field}"`);
      }
    });
  });

  return { valid: errors.length === 0, errors };
}
```

---

## Query Optimization Patterns

### 1. Efficient Dashboard Query

```typescript
// Single optimized query for dashboard metrics
async function getDashboardWithOptimization(institutionId: string): Promise<Dashboard> {
  const metricsSQL = db
    .select({
      // Enrollment metrics
      totalClasses: countDistinct(Class.id),
      totalSections: countDistinct(Section.id),
      totalStudents: countDistinct(Student.id),

      // Attendance metrics
      presentToday: countIf(
        and(eq(Attendance.date, sql`CURRENT_DATE`), eq(Attendance.status, 'present'))
      ),
      absentToday: countIf(
        and(eq(Attendance.date, sql`CURRENT_DATE`), eq(Attendance.status, 'absent'))
      ),

      // Marks metrics
      averageScore: sql<number>`AVG(${Marks.score})`,
      highestScore: sql<number>`MAX(${Marks.score})`,
      lowestScore: sql<number>`MIN(${Marks.score})`,
    })
    .from(Class)
    .leftJoin(Section, eq(Class.id, Section.classId))
    .leftJoin(Student, eq(Section.id, Student.sectionId))
    .leftJoin(
      Attendance,
      and(
        eq(Attendance.studentId, Student.id),
        eq(Attendance.date, sql`CURRENT_DATE`),
        isNull(Attendance.deletedAt)
      )
    )
    .leftJoin(
      Marks,
      and(eq(Marks.studentId, Student.id), isNull(Marks.deletedAt))
    )
    .where(
      and(
        eq(Class.institutionId, institutionId),
        isNull(Class.deletedAt),
        isNull(Section.deletedAt),
        isNull(Student.deletedAt)
      )
    );

  return metricsSQL;
}
```

### 2. Efficient Student List with Search

```typescript
// Optimized student list with text search
async function searchStudents(
  classId: string,
  query: string,
  limit: number = 20
): Promise<Student[]> {
  return db
    .select({
      id: Student.id,
      name: Student.name,
      enrollmentNumber: Student.enrollmentNumber,
      email: Student.email,
    })
    .from(Student)
    .innerJoin(Section, eq(Student.sectionId, Section.id))
    .where(
      and(
        eq(Section.classId, classId),
        or(
          sql`${Student.name} ILIKE ${`%${query}%`}`,
          sql`${Student.enrollmentNumber} ILIKE ${`%${query}%`}`,
          sql`${Student.email} ILIKE ${`%${query}%`}`
        ),
        isNull(Student.deletedAt)
      )
    )
    .limit(limit)
    .orderBy(asc(Student.enrollmentNumber));
}
```

---

## Monitoring & Alerting

### 1. Performance Metrics Collection

```typescript
// Performance metrics middleware
import prometheus from 'prom-client';

const httpRequestDuration = new prometheus.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.5, 1, 2, 5],
});

const dbQueryDuration = new prometheus.Histogram({
  name: 'db_query_duration_seconds',
  help: 'Duration of database queries in seconds',
  labelNames: ['query_type', 'table'],
  buckets: [0.01, 0.05, 0.1, 0.5, 1],
});

const cacheHitRatio = new prometheus.Gauge({
  name: 'cache_hit_ratio',
  help: 'Cache hit ratio (0-1)',
  labelNames: ['cache_type'],
});

// Middleware to track HTTP metrics
app.use((req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    httpRequestDuration
      .labels(req.method, req.route?.path || req.path, res.statusCode)
      .observe(duration);
  });

  next();
});

// Track slow queries (> 1 second)
function trackSlowQuery(query: string, duration: number, table: string): void {
  if (duration > 1) {
    logger.warn('Slow query detected', {
      table,
      duration,
      query: query.substring(0, 100), // Log first 100 chars
    });

    dbQueryDuration
      .labels('slow', table)
      .observe(duration);
  }
}
```

### 2. Alert Thresholds

```typescript
// Alert configuration
const ALERT_THRESHOLDS = {
  // Response time
  API_P95_RESPONSE_TIME: 1000, // 1 second
  DASHBOARD_RESPONSE_TIME: 800, // 800ms
  SLOW_QUERY_THRESHOLD: 1000, // 1 second

  // Cache
  CACHE_HIT_RATIO_MIN: 0.7, // 70%
  CACHE_ERROR_RATE_MAX: 0.05, // 5%

  // Database
  CONNECTION_POOL_USAGE: 0.8, // 80%
  DB_QUERY_TIMEOUT: 5000, // 5 seconds

  // Redis
  REDIS_MEMORY_USAGE_MAX: 0.9, // 90% of max memory

  // Rate limiting
  RATE_LIMIT_VIOLATIONS: 100, // 100 violations in 1 hour
};

// Alert triggers
function checkMetricsAndAlert(metrics: SystemMetrics): void {
  if (metrics.apiP95ResponseTime > ALERT_THRESHOLDS.API_P95_RESPONSE_TIME) {
    sendAlert({
      severity: 'warning',
      message: `API P95 response time: ${metrics.apiP95ResponseTime}ms`,
    });
  }

  if (metrics.cacheHitRatio < ALERT_THRESHOLDS.CACHE_HIT_RATIO_MIN) {
    sendAlert({
      severity: 'warning',
      message: `Cache hit ratio low: ${(metrics.cacheHitRatio * 100).toFixed(2)}%`,
    });
  }

  if (metrics.slowQueryCount > ALERT_THRESHOLDS.SLOW_QUERY_THRESHOLD) {
    sendAlert({
      severity: 'warning',
      message: `${metrics.slowQueryCount} slow queries detected`,
    });
  }
}
```

### 3. Logging Strategy

```typescript
// Structured logging for key operations
logger.info('Dashboard metrics retrieved', {
  institutionId,
  duration: endTime - startTime,
  fromCache: wasCached,
  timestamp: new Date().toISOString(),
});

logger.warn('Slow database query', {
  table: 'student',
  duration: 1200,
  query: truncate(querySQL, 100),
  threshold: 1000,
});

logger.error('Cache operation failed', {
  operation: 'set',
  key: cacheKey,
  error: error.message,
  fallbackUsed: 'database',
});

// Log batch operation summary
logger.info('Marks batch completed', {
  examinationId,
  totalRecords: batch.length,
  created,
  failed: errors.length,
  errorSample: errors.slice(0, 5),
  duration: endTime - startTime,
});
```

---

## Implementation Roadmap

### Phase 1: Foundation (Week 1-2)

**Goals**: Core database optimization and caching infrastructure

- [ ] Add all primary indexes to database
- [ ] Configure Redis client and connection pooling
- [ ] Implement cache-aside pattern with basic TTL
- [ ] Setup rate limiting middleware
- [ ] Add query logging for performance tracking

**Success Criteria**:
- All queries < 500ms (P95)
- Cache hit ratio > 60% for dashboard
- Rate limiters functional

### Phase 2: Query & Response Optimization (Week 3)

**Goals**: Optimize hot queries and reduce response payload

- [ ] Implement JOIN-based queries (eliminate N+1)
- [ ] Add field projection (sparse fieldsets)
- [ ] Enable gzip compression
- [ ] Implement pagination defaults
- [ ] Optimize dashboard metrics query

**Success Criteria**:
- Dashboard < 800ms
- Average API response < 200ms
- Payload size reduced 30%

### Phase 3: Batch Operations & Validation (Week 4)

**Goals**: Support high-volume data entry

- [ ] Implement marks batch endpoint (1000 records)
- [ ] Implement attendance batch endpoint (500 records)
- [ ] Add transaction support
- [ ] Batch validation logic
- [ ] Partial failure handling

**Success Criteria**:
- 1000 marks in < 2 seconds
- 500 attendance records in < 1.5 seconds
- Zero data loss in partial failures

### Phase 4: Monitoring & Observability (Week 5)

**Goals**: Production readiness with metrics and alerting

- [ ] Setup Prometheus metrics collection
- [ ] Implement slow query logging
- [ ] Add cache hit ratio tracking
- [ ] Configure alert thresholds
- [ ] Dashboard for performance monitoring

**Success Criteria**:
- Alerts trigger within 2 minutes of threshold violation
- Slow queries logged and queryable
- Cache metrics visible in dashboard

### Phase 5: Advanced Features (Future)

**Goals**: Scale beyond initial capacity

- [ ] Implement table partitioning
- [ ] Add Redis cluster for high availability
- [ ] Database read replicas
- [ ] Query result caching (materialized views)
- [ ] Async task processing for heavy operations

---

## Configuration Examples

### .env Configuration

```env
# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB=0
REDIS_PASSWORD=

# Cache TTLs (seconds)
CACHE_TTL_DASHBOARD=3600
CACHE_TTL_STUDENT_LIST=600
CACHE_TTL_MARKS=300
CACHE_TTL_ATTENDANCE=300

# Rate limiting
RATE_LIMIT_WINDOW_MS=3600000
RATE_LIMIT_MAX_REQUESTS=1000
RATE_LIMIT_BATCH_MAX=50

# Pagination
PAGINATION_DEFAULT_SIZE=20
PAGINATION_MAX_SIZE=100

# Database
DB_SLOW_QUERY_THRESHOLD_MS=1000
DB_CONNECTION_POOL_SIZE=20

# Batch operations
BATCH_MARKS_MAX_SIZE=1000
BATCH_ATTENDANCE_MAX_SIZE=500

# Monitoring
ALERT_CACHE_HIT_RATIO_MIN=0.7
ALERT_API_P95_THRESHOLD_MS=1000
ALERT_SLOW_QUERY_THRESHOLD_MS=1000
```

### Docker Compose for Local Development

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: aurved_admin
      POSTGRES_PASSWORD: dev_password
    ports:
      - '5432:5432'
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7
    ports:
      - '6379:6379'
    volumes:
      - redis_data:/data

  prometheus:
    image: prom/prometheus:latest
    ports:
      - '9090:9090'
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml

volumes:
  postgres_data:
  redis_data:
```

---

## Assumptions & Dependencies

### Assumptions

1. Backend is Node.js/Express with TypeScript
2. Database is PostgreSQL 13+
3. Redis 6.0+ is available for caching
4. JWT-based authentication is implemented
5. Soft delete pattern is applied to all transactional tables
6. Database connection pooling is configured
7. Monitoring infrastructure (Prometheus) is available

### Dependencies

- `redis` - Redis client
- `express-rate-limit` - Rate limiting
- `rate-limit-redis` - Redis-backed rate limiter
- `compression` - Response compression
- `prom-client` - Prometheus metrics
- `winston` or `pino` - Logging
- Drizzle ORM or TypeORM for database queries

---

## Conclusion

This comprehensive performance and caching strategy ensures the Aurved Admin backend can handle:

- **Dashboard metrics**: < 800ms response time
- **Student list queries**: < 500ms with 100+ records
- **Bulk marks entry**: 1000 records in < 2 seconds
- **Attendance marking**: 500 records in < 1.5 seconds
- **Peak traffic**: 10,000 requests/hour with rate limiting

The layered caching approach (Redis → Database) combined with strategic index optimization and batch operation support provides both performance and scalability for educational institutions of all sizes.
