# File Upload Specification - Phase 3 Backend Features

**Document Version:** 1.0  
**Created:** 2024-11-26  
**Purpose:** Define file upload handling for Aurved Admin backend services  
**Technology Stack:** Node.js/Express, TypeScript, PostgreSQL  
**Status:** Requirements & Design Phase

---

## Table of Contents

1. [Summary](#summary)
2. [Functional Requirements](#functional-requirements)
3. [Non-Functional Requirements](#non-functional-requirements)
4. [Acceptance Criteria](#acceptance-criteria)
5. [Out of Scope](#out-of-scope)
6. [Technical Architecture](#technical-architecture)
7. [Data Models](#data-models)
8. [API Endpoints](#api-endpoints)
9. [Processing Flows](#processing-flows)
10. [Error Handling](#error-handling)
11. [Security Considerations](#security-considerations)
12. [Storage Strategy](#storage-strategy)
13. [Retention & Cleanup](#retention--cleanup)

---

## Summary

This specification defines the backend architecture for three file upload features in Phase 3 of Aurved Admin:

1. **Report Card PDF Export** - Server-side PDF generation from report card data with download capability
2. **Student Profile Image Upload** - Student photo upload with automatic resizing and thumbnail generation
3. **Future Document Attachments** - Extensible framework for general document uploads (backlog for Phase 4)

The implementation uses a modular approach with shared upload infrastructure supporting multiple file types, storage backends (local filesystem as Phase 3 MVP, S3 as future option), and role-based access control. All file operations include audit trails, virus scanning hooks, and retention policies.

---

## Functional Requirements

### FR1: Report Card PDF Export

1. **FR1.1** - User clicks "Download Report Card" on the Report Card screen
2. **FR1.2** - Backend retrieves report card data from database using student_id
3. **FR1.3** - Server generates PDF document with student details, marks, grades, and assessments
4. **FR1.4** - Generated PDF is saved to local filesystem at `/reports/{institution_id}/{student_id}/{timestamp}_{uuid}.pdf`
5. **FR1.5** - API returns downloadable PDF URL and file metadata
6. **FR1.6** - File is immediately available for browser download (Content-Disposition: attachment)
7. **FR1.7** - Database record tracks the generated file with metadata (file_id, file_path, file_size, created_by, created_at)

### FR2: Student Profile Image Upload

1. **FR2.1** - User selects and uploads JPG/PNG image from Student Management form
2. **FR2.2** - Backend validates file format, size, and MIME type
3. **FR2.3** - Backend generates thumbnail (200x200px) for list display
4. **FR2.4** - Both original and thumbnail are saved to local filesystem at `/uploads/students/{institution_id}/{student_id}/`
5. **FR2.5** - Database record tracks uploaded file with metadata (file_id, original_filename, file_size, mime_type, uploaded_by, uploaded_at)
6. **FR2.6** - API returns URLs for both original and thumbnail versions
7. **FR2.7** - Previous image is marked for deletion (soft delete first, hard delete after retention period)

### FR3: Access Control & Downloads

1. **FR3.1** - Only authorized users can download files based on role and permission
2. **FR3.2** - Admin and teachers can download any report card in their institution
3. **FR3.3** - Parents can download report cards only for their own children
4. **FR3.4** - Students can download their own report cards
5. **FR3.5** - Student profile images are viewable by admin, teachers, and parents
6. **FR3.6** - Access attempts are logged for audit trail

### FR4: File Management

1. **FR4.1** - Files are assigned unique identifiers (UUID v4)
2. **FR4.2** - Naming convention prevents collisions: `{timestamp}_{uuid}_{sanitized_original_name}`
3. **FR4.3** - Database maintains relationship between files and entities (student, institution)
4. **FR4.4** - Soft delete marks files as deleted; hard delete removes after retention period
5. **FR4.5** - File deletion cascades appropriately (e.g., deleting student soft-deletes their images)

---

## Non-Functional Requirements

### NFR1: Performance

- **NFR1.1** - PDF generation completes within 5 seconds for typical report card
- **NFR1.2** - Image upload processing (validation + resize) completes within 2 seconds
- **NFR1.3** - File downloads stream efficiently for files up to 100MB
- **NFR1.4** - API response includes proper caching headers (ETag, Last-Modified)

### NFR2: Scalability

- **NFR2.1** - Support concurrent file uploads from multiple users without blocking
- **NFR2.2** - File operations use connection pooling for database queries
- **NFR2.3** - Large PDF generation offloaded to background job queue (future optimization)
- **NFR2.4** - Filesystem storage strategy allows easy migration to S3

### NFR2: Reliability

- **NFR2.1** - Failed uploads are rolled back (file removed, database record not created)
- **NFR2.2** - Partial uploads timeout after 30 minutes
- **NFR2.3** - Database records include created_by and updated_by for audit trail
- **NFR2.4** - Storage location is validated and permissions checked before write operations

### NFR3: Security

- **NFR3.1** - All file uploads are scanned for viruses (interface hooks for integration)
- **NFR3.2** - Uploaded files are served from restricted directory (not web-root)
- **NFR3.3** - File downloads validate authorization before serving
- **NFR3.4** - Filenames are sanitized to prevent path traversal attacks
- **NFR3.5** - Original uploaded filename stored in database; filesystem uses safe names
- **NFR3.6** - Sensitive data in PDFs is not cached in temporary locations
- **NFR3.7** - File metadata includes checksum (SHA-256) for integrity verification

### NFR4: Auditability

- **NFR4.1** - All file operations logged (upload, download, delete) with user, timestamp, IP
- **NFR4.2** - Log entries include success/failure status and error details
- **NFR4.3** - File metadata queryable by user, institution, and date range
- **NFR4.4** - Audit logs retained for minimum 1 year

---

## Acceptance Criteria

### AC1: Report Card PDF Export

1. **[AC1.1]** Given a user with teacher/admin role, when they request `/api/v1/students/{id}/report-card/export`, the response includes a downloadable PDF URL
2. **[AC1.2]** When PDF export is requested, database creates a `FileUpload` record with status='generated' and file_path set
3. **[AC1.3]** When PDF is downloaded via `/api/v1/files/{fileId}/download`, the browser receives PDF with correct Content-Type and Content-Disposition headers
4. **[AC1.4]** When a parent requests a report card for a non-owned student, the API returns 403 Forbidden
5. **[AC1.5]** PDF file contains all required sections: student info, marks table, grade scale, attendance summary
6. **[AC1.6]** File naming follows pattern: `report_{timestamp}_{uuid}.pdf` (e.g., `report_1732600000000_a1b2c3d4.pdf`)

### AC2: Student Profile Image Upload

1. **[AC2.1]** When a user uploads a JPG/PNG file ≤ 2MB via `POST /api/v1/students/{id}/profile-image`, the API returns 201 Created with file URLs
2. **[AC2.2]** Database creates `FileUpload` record with original_filename, file_size, mime_type, and thumbnail_path
3. **[AC2.3]** Original image stored at `/uploads/students/{institution_id}/{student_id}/original_{uuid}.jpg`
4. **[AC2.4]** Thumbnail (200x200) stored at `/uploads/students/{institution_id}/{student_id}/thumb_{uuid}.jpg`
5. **[AC2.5]** When a file upload fails validation (wrong type, too large), API returns 400 Bad Request with specific error message
6. **[AC2.6]** When a new image is uploaded, previous image is marked soft-deleted and replaced
7. **[AC2.7]** When a file is soft-deleted and retention period (90 days) expires, background job hard-deletes the file

### AC3: Access Control

1. **[AC3.1]** When a teacher requests `/api/v1/files/{fileId}`, authorization checks include institutionId and role
2. **[AC3.2]** When a student requests their own file, the API returns 200 OK; non-own file returns 403 Forbidden
3. **[AC3.3]** When a parent requests a child's file, authorization resolves parent-child relationship and allows access
4. **[AC3.4]** File access attempts (success and failure) are logged with user_id, file_id, timestamp, ip_address

### AC4: File Management

1. **[AC4.1]** File metadata queryable via `GET /api/v1/files?entityType=student&entityId={id}&limit=20&offset=0`
2. **[AC4.2]** File soft-delete via `DELETE /api/v1/files/{fileId}` returns 204 No Content and marks record deleted_at
3. **[AC4.3]** Background job runs daily to hard-delete files with deleted_at > 90 days old
4. **[AC4.4]** File list includes file_size, created_by, mime_type, and checksum

### AC5: Error Handling

1. **[AC5.1]** When disk space is exhausted, API returns 507 Insufficient Storage with retry advice
2. **[AC5.2]** When file format is invalid, API returns 422 Unprocessable Entity with allowed formats
3. **[AC5.3]** When file size exceeds limit, API returns 413 Payload Too Large with max size in response
4. **[AC5.4]** When student record is deleted, all associated files are soft-deleted
5. **[AC5.5]** When PDF generation fails, API returns 500 Internal Server Error and logs full error stack

---

## Out of Scope

The following are **NOT** included in Phase 3 and will be addressed in later phases:

1. **Bulk File Imports** - CSV import for student enrollment, marks, attendance data
2. **Cloud Storage Integration** - AWS S3, Google Cloud Storage, or Azure Blob Storage backends
3. **File Encryption** - At-rest or in-transit encryption beyond HTTPS
4. **Advanced Virus Scanning** - Integration with ClamAV or other antivirus services (hook interface only)
5. **File Versioning** - Multiple versions of same file tracked and retrievable
6. **Batch Export** - Exporting multiple report cards in ZIP format
7. **Resumable Uploads** - Large file upload resumption on connection failure
8. **Direct Browser Upload to Storage** - Signed URLs for direct-to-S3 uploads
9. **File Compression** - Automatic compression of stored files
10. **Image Optimization Beyond Thumbnail** - Advanced image processing, cropping, filters
11. **Custom Report Templates** - User-defined PDF layouts and branding
12. **OCR and Document Analysis** - Optical character recognition for scanned documents

---

## Technical Architecture

### Storage Strategy: Phase 3 MVP (Local Filesystem)

For Phase 3, files are stored on local filesystem with the following structure:

```
{PROJECT_ROOT}/storage/
├── reports/
│   ├── {institution_id}/
│   │   ├── {student_id}/
│   │   │   ├── report_1732600000000_a1b2c3d4.pdf
│   │   │   ├── report_1732700000000_b2c3d4e5.pdf
│   └── backup/  # Daily backups
│
├── uploads/
│   ├── students/
│   │   ├── {institution_id}/
│   │   │   ├── {student_id}/
│   │   │   │   ├── original_a1b2c3d4.jpg
│   │   │   │   ├── thumb_a1b2c3d4.jpg
│   │   │   │   ├── original_b2c3d4e5.jpg (previous, soft-deleted)
│   │   │   │   ├── thumb_b2c3d4e5.jpg (previous, soft-deleted)
│
└── temp/  # Temporary processing files
    ├── uploads/
    │   ├── upload_session_1732600000000/
    ├── pdf/
    │   ├── report_processing_1732600000000/
```

**Storage Configuration (`.env`):**
```
FILE_STORAGE_PATH=/storage
FILE_MAX_UPLOAD_SIZE=2097152  # 2MB in bytes
FILE_RETENTION_DAYS=90
FILE_BACKUP_ENABLED=true
FILE_BACKUP_LOCATION=/backup/files
```

### Directory Permissions & Safety

- Directories created with mode `0755` (rwxr-xr-x)
- Files created with mode `0644` (rw-r--r--)
- Storage directory outside web root (not served via HTTP directly)
- Temporary directories cleaned up hourly
- Symbolic links not followed to prevent directory traversal

### File Service Architecture

```typescript
// Core abstraction
interface IFileStorage {
  uploadFile(file: FileUploadRequest): Promise<FileUploadResult>;
  downloadFile(fileId: string): Promise<FileStream>;
  deleteFile(fileId: string): Promise<void>;
  listFiles(query: FileListQuery): Promise<FileListResult>;
}

// Implementation for local filesystem
class LocalFileStorage implements IFileStorage { }

// Implementation for S3 (future)
class S3FileStorage implements IFileStorage { }

// Factory pattern for storage selection
class FileStorageFactory {
  static createStorage(type: 'local' | 's3'): IFileStorage { }
}
```

---

## Data Models

### FileUpload Database Table

Stores metadata for all uploaded/generated files.

```sql
CREATE TABLE file_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  
  -- File identification
  file_name VARCHAR(255) NOT NULL,
  original_name VARCHAR(255),  -- Original name from upload
  file_path VARCHAR(512) NOT NULL,  -- Relative path: uploads/students/inst/student/
  file_size BIGINT NOT NULL,  -- Size in bytes
  mime_type VARCHAR(100) NOT NULL,  -- application/pdf, image/jpeg
  file_hash VARCHAR(64),  -- SHA-256 checksum for integrity
  
  -- Entity relationship
  entity_type VARCHAR(50) NOT NULL,  -- 'student_profile', 'report_card', 'document'
  entity_id UUID,  -- ID of related entity (student_id, etc)
  
  -- Image-specific fields
  thumbnail_path VARCHAR(512),  -- Path to 200x200 thumbnail
  image_width INT,
  image_height INT,
  
  -- Report-specific fields
  report_type VARCHAR(50),  -- 'report_card', 'transcript', etc
  academic_session_id UUID REFERENCES academic_sessions(id),
  
  -- Audit trail
  created_by UUID NOT NULL REFERENCES users(id),
  updated_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,  -- Soft delete
  
  -- Metadata
  metadata JSONB,  -- Additional data: {pageCount, duration, format_version}
  virus_scan_status VARCHAR(20),  -- 'pending', 'clean', 'infected'
  virus_scan_result JSONB,  -- {scannedAt, scanTool, findings}
  
  -- Versioning for future use
  version INT DEFAULT 1,
  parent_file_id UUID,  -- Links to previous version if any
  
  CONSTRAINT valid_entity_type CHECK (entity_type IN ('student_profile', 'report_card', 'document', 'student_document')),
  CONSTRAINT valid_virus_scan CHECK (virus_scan_status IN ('pending', 'clean', 'infected', 'skipped')),
  INDEX idx_institution_id (institution_id),
  INDEX idx_entity_type_id (entity_type, entity_id),
  INDEX idx_created_at (created_at),
  INDEX idx_deleted_at (deleted_at)
);
```

### FileAccess Audit Log Table

Tracks all file access attempts (downloads, views).

```sql
CREATE TABLE file_access_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id UUID NOT NULL REFERENCES file_uploads(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  access_type VARCHAR(20) NOT NULL,  -- 'download', 'view_thumbnail', 'preview'
  success BOOLEAN NOT NULL DEFAULT true,
  failure_reason VARCHAR(255),
  ip_address INET,
  user_agent TEXT,
  accessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  CONSTRAINT valid_access_type CHECK (access_type IN ('download', 'view_thumbnail', 'preview')),
  INDEX idx_file_id (file_id),
  INDEX idx_user_id (user_id),
  INDEX idx_accessed_at (accessed_at)
);
```

### Database Relationships

```
institutions (1) ──────────── (N) file_uploads
              └──── creates audit logs

students (1) ──────── (1) file_uploads
         └──── multiple profile images through entity_id/entity_type

users (1) ──────────── (N) file_uploads (created_by/updated_by)
      └──────────── (N) file_access_logs

academic_sessions (1) ──────── (N) file_uploads (report_card generation)
```

---

## API Endpoints

### Report Card Export Endpoint

**Generate Report Card PDF**

```
POST /api/v1/students/{studentId}/report-card/export
Authorization: Bearer {token}
Content-Type: application/json

{
  "academicSessionId": "uuid",  // Optional: defaults to current session
  "format": "pdf",  // Always 'pdf' in Phase 3
  "includeAttendance": true,  // Optional
  "includeComments": true     // Optional
}

Response: 201 Created
{
  "success": true,
  "data": {
    "fileId": "uuid",
    "fileName": "report_1732600000000_a1b2c3d4.pdf",
    "downloadUrl": "/api/v1/files/uuid/download",
    "previewUrl": "/api/v1/files/uuid/preview",
    "fileSize": 245000,
    "mimeType": "application/pdf",
    "createdAt": "2024-11-26T10:30:45Z"
  },
  "meta": { "timestamp": "2024-11-26T10:30:45Z", "version": "1.0" }
}

Error Responses:
- 400: Student not found, invalid academic session
- 401: Unauthorized
- 403: Forbidden (insufficient permissions)
- 500: PDF generation failed
```

### Student Profile Image Upload Endpoint

**Upload Profile Image**

```
POST /api/v1/students/{studentId}/profile-image
Authorization: Bearer {token}
Content-Type: multipart/form-data

Request Body:
  file: <binary image file>  // Max 2MB, JPG/PNG only

Response: 201 Created
{
  "success": true,
  "data": {
    "fileId": "uuid",
    "fileName": "original_a1b2c3d4.jpg",
    "fileSize": 150000,
    "mimeType": "image/jpeg",
    "uploadedAt": "2024-11-26T10:30:45Z",
    "urls": {
      "original": "/api/v1/files/uuid-original/download",
      "thumbnail": "/api/v1/files/uuid-thumb/download"
    },
    "dimensions": {
      "original": { "width": 800, "height": 600 },
      "thumbnail": { "width": 200, "height": 200 }
    },
    "uploadedBy": "user_uuid"
  },
  "meta": { "timestamp": "2024-11-26T10:30:45Z", "version": "1.0" }
}

Error Responses:
- 400: Invalid file format, file too large, missing file
- 401: Unauthorized
- 403: Forbidden (not owner or no permission)
- 413: File exceeds maximum size
- 422: Invalid MIME type or corrupted file
- 507: Insufficient disk space
```

### File Download Endpoint

**Download File**

```
GET /api/v1/files/{fileId}/download?token={token}
Authorization: Bearer {token}

Response: 200 OK
  Content-Type: {original mime type}
  Content-Disposition: attachment; filename="{sanitized_filename}"
  Content-Length: {file size}
  ETag: "{file_hash}"
  Last-Modified: {creation date}
  Cache-Control: private, max-age=31536000
  
  [Binary file content]

Errors:
- 400: Invalid file ID format
- 401: Missing or invalid token
- 403: Forbidden (insufficient permissions)
- 404: File not found or deleted
```

### File List Endpoint

**List Files by Entity**

```
GET /api/v1/files?entityType=student_profile&entityId={studentId}&limit=20&offset=0
Authorization: Bearer {token}

Query Parameters:
  entityType: 'student_profile' | 'report_card' | 'document'
  entityId: UUID of entity
  limit: 1-100 (default 20)
  offset: pagination offset
  sortBy: 'created_at' | 'file_size' (default 'created_at')
  sortOrder: 'asc' | 'desc' (default 'desc')
  startDate: ISO 8601 date (filters created_at >=)
  endDate: ISO 8601 date (filters created_at <=)

Response: 200 OK
{
  "success": true,
  "data": [
    {
      "fileId": "uuid",
      "fileName": "report_1732600000000_a1b2c3d4.pdf",
      "fileSize": 245000,
      "mimeType": "application/pdf",
      "entityType": "report_card",
      "createdBy": "user_uuid",
      "createdAt": "2024-11-26T10:30:45Z",
      "downloadUrl": "/api/v1/files/uuid/download"
    }
  ],
  "pagination": {
    "total": 42,
    "limit": 20,
    "offset": 0,
    "totalPages": 3
  }
}
```

### File Delete Endpoint

**Soft Delete File**

```
DELETE /api/v1/files/{fileId}
Authorization: Bearer {token}

Response: 204 No Content

Errors:
- 401: Unauthorized
- 403: Forbidden (insufficient permissions)
- 404: File not found
```

### File Preview Endpoint (Future)

```
GET /api/v1/files/{fileId}/preview?page=1
Authorization: Bearer {token}

Response: Image (JPEG/PNG) or PDF first page as image
  Content-Type: image/jpeg
  Content-Disposition: inline
```

---

## Processing Flows

### Flow 1: Report Card PDF Export

```
1. User clicks "Download Report Card"
   │
2. Frontend: POST /api/v1/students/{id}/report-card/export
   │
3. Backend Handler:
   ├─ Validate authentication (JWT token)
   ├─ Check permissions (teacher/admin/parent/student)
   ├─ Validate student exists
   ├─ Fetch report card data from database
   ├─ Fetch student details
   ├─ Fetch marks/grades data
   ├─ Fetch attendance summary
   │
4. PDF Generation:
   ├─ Create PDFKit document
   ├─ Add header (school logo, name, address)
   ├─ Add student info section
   ├─ Add marks table with grades
   ├─ Add attendance summary
   ├─ Add footer with generated date
   ├─ Write to temp file: /storage/temp/pdf/report_{timestamp}_{uuid}.pdf
   │
5. File Operations:
   ├─ Calculate SHA-256 checksum
   ├─ Move to permanent location: /storage/reports/{institution_id}/{student_id}/
   ├─ Set file permissions (0644)
   ├─ Database: INSERT into file_uploads table
   │
6. Response:
   ├─ Return fileId, downloadUrl, fileSize
   ├─ Set ETag header
   ├─ Log successful generation
   │
7. Cleanup:
   ├─ Delete temp file
   └─ Monitor disk space

Error Handling:
- If PDF generation fails: Rollback transaction, delete temp file, return 500
- If database insert fails: Delete file, return 500
- If disk full: Return 507, alert admin
```

### Flow 2: Student Profile Image Upload

```
1. User selects image in Student Management form
   │
2. Frontend: POST /api/v1/students/{id}/profile-image (multipart/form-data)
   │
3. Backend Handler:
   ├─ Validate authentication
   ├─ Check permissions (admin/parent can edit own/children)
   ├─ Validate student exists
   │
4. File Validation:
   ├─ Check Content-Type header matches allowed types
   ├─ Check file size ≤ 2MB
   ├─ Check MIME type (image/jpeg, image/png)
   ├─ Read first bytes for magic number verification
   ├─ If invalid: Return 422 error
   │
5. File Processing:
   ├─ Create upload session: /storage/temp/uploads/session_{uuid}/
   ├─ Save original: /storage/temp/uploads/session_{uuid}/original.jpg
   ├─ Verify image dimensions and integrity
   ├─ Generate thumbnail (200x200):
   │   ├─ Use Sharp library
   │   ├─ Fit mode: 'cover' (crop to square)
   │   ├─ Quality: 80
   │   ├─ Save to: /storage/temp/uploads/session_{uuid}/thumb.jpg
   │
6. Database Transaction:
   ├─ Check if student has existing profile image
   ├─ If yes: Mark old file deleted_at = NOW()
   ├─ Move original to: /storage/uploads/students/{institution_id}/{student_id}/original_{uuid}.jpg
   ├─ Move thumbnail to: /storage/uploads/students/{institution_id}/{student_id}/thumb_{uuid}.jpg
   ├─ INSERT file_uploads record:
   │   ├─ entity_type = 'student_profile'
   │   ├─ entity_id = student_id
   │   ├─ file_path = 'uploads/students/...'
   │   ├─ thumbnail_path = 'uploads/students/...'
   │   ├─ file_hash = SHA256(file_content)
   │   ├─ virus_scan_status = 'pending'
   │
7. Response:
   ├─ Return 201 Created with file IDs and URLs
   ├─ Include original and thumbnail URLs
   ├─ Include dimensions
   │
8. Async Operations:
   ├─ Trigger virus scan (if enabled)
   ├─ Delete old image file (if was < 90 days old, keep in DB)
   │
9. Cleanup:
   ├─ Delete upload session directory
   └─ Remove temp files

Error Handling:
- Validation failure: Return 400 with specific error
- Size exceeded: Return 413 with max size info
- MIME type invalid: Return 422 with allowed types
- Disk full: Return 507
- Database transaction fails: Rollback, delete uploaded files, return 500
```

### Flow 3: File Download with Authorization

```
1. User clicks file download link
   │
2. Frontend: GET /api/v1/files/{fileId}/download
   │
3. Backend Handler:
   ├─ Validate authentication (JWT token)
   ├─ Fetch file_uploads record by fileId
   ├─ Verify file not soft-deleted (deleted_at IS NULL)
   │
4. Authorization Check:
   ├─ Identify user role and permissions
   ├─ Based on file entity_type:
   │   ├─ 'report_card': Check if user is teacher/admin/parent/student with access
   │   ├─ 'student_profile': Check if user has view permission
   │   └─ 'document': Check general document permission
   ├─ If student_profile: Verify student is in user's institution
   ├─ If parent role: Verify parent-child relationship
   ├─ If permission denied: Return 403, log access attempt
   │
5. File Validation:
   ├─ Verify file_path exists and is readable
   ├─ Verify file size matches database record
   ├─ Calculate current file hash and compare with stored hash
   ├─ If mismatch: Log warning, return 500 (file integrity error)
   │
6. Access Logging:
   ├─ INSERT file_access_logs:
   │   ├─ user_id = authenticated user
   │   ├─ access_type = 'download'
   │   ├─ success = true
   │   ├─ ip_address = request IP
   │   └─ user_agent = request UA
   │
7. Response Headers:
   ├─ Content-Type: (from file_uploads.mime_type)
   ├─ Content-Disposition: attachment; filename="{original_name}"
   ├─ Content-Length: (from file_uploads.file_size)
   ├─ ETag: "{file_hash}"
   ├─ Last-Modified: {created_at}
   ├─ Cache-Control: private, max-age=31536000
   │
8. File Streaming:
   ├─ Open file stream from disk
   ├─ Stream to response (don't load entire file into memory)
   └─ Close stream after transfer

Error Handling:
- File not found: Return 404
- File deleted: Return 404 (don't reveal soft-deleted status)
- Authorization denied: Return 403, log access attempt
- File on disk missing: Return 500, alert admin, disable download
- File hash mismatch: Return 500, alert admin
```

### Flow 4: Automated File Cleanup (Daily Background Job)

```
Scheduled: Daily at 2 AM UTC
Duration: Max 1 hour per run
Concurrency: Single-threaded to prevent race conditions

1. Find candidates for hard deletion:
   ├─ Query: file_uploads WHERE deleted_at < NOW() - INTERVAL '90 days'
   ├─ AND hard_deleted = false
   │
2. For each file:
   ├─ Verify file_path exists
   ├─ Check file not locked (open in process)
   ├─ Delete file from filesystem
   ├─ Delete thumbnail if exists
   ├─ Update database: hard_deleted = true, hard_deleted_at = NOW()
   ├─ Log successful deletion
   │
3. Error Recovery:
   ├─ If file delete fails (permission, not found): Log error, skip file
   ├─ If database update fails: Keep file, skip deletion, alert admin
   │
4. Reporting:
   ├─ Log summary: X files deleted, Y bytes freed, Z errors
   ├─ If errors > 10: Send alert to admin
   │
5. Verification:
   ├─ Spot-check random sample of deleted files
   └─ Verify filesystem space freed
```

---

## Error Handling

### Upload Errors

| Error | HTTP Status | Message | Recovery |
|-------|------------|---------|----------|
| File exceeds size limit | 413 | "File exceeds maximum size of 2MB" | User must select smaller file |
| Invalid MIME type | 422 | "Only JPG and PNG images are allowed" | User must upload correct format |
| Corrupted file | 422 | "File appears to be corrupted" | User retries with new file |
| Disk space exhausted | 507 | "Server storage is full, please try again later" | Admin must free space; retryable |
| Database transaction failed | 500 | "Failed to process upload" | System rollback; retryable |
| File permissions error | 500 | "Server error: cannot write file" | Admin checks filesystem permissions |

### Download Errors

| Error | HTTP Status | Cause | Response |
|-------|------------|-------|----------|
| File not found | 404 | fileId doesn't exist or was deleted | File not available |
| Unauthorized | 401 | Missing/invalid JWT token | Redirect to login |
| Forbidden | 403 | User lacks permission to access file | Access denied |
| File deleted | 404 | Soft-deleted file | Return 404 (security) |
| File on disk missing | 500 | File deleted externally | File integrity error |
| File hash mismatch | 500 | File corrupted on disk | File integrity error |

### Authorization Errors

```typescript
// Authorization check pseudocode
function canAccessFile(user: User, file: FileUpload): boolean {
  // Admin can access all files in their institution
  if (user.role === 'admin' && user.institutionId === file.institutionId) {
    return true;
  }

  // Teacher can access student reports in their classes
  if (user.role === 'teacher' && file.entity_type === 'report_card') {
    const student = getStudent(file.entity_id);
    return user.classIds.includes(student.classId);
  }

  // Parent can access own children's files
  if (user.role === 'parent') {
    const student = getStudent(file.entity_id);
    return user.childrenIds.includes(student.id);
  }

  // Student can access own files
  if (user.role === 'student' && file.entity_id === user.studentId) {
    return true;
  }

  return false;
}
```

### Retry Strategy

**Retryable Errors (with exponential backoff):**
- 503 Service Unavailable
- 507 Insufficient Storage
- 500 Internal Server Error (database transaction timeout)
- Network timeout

**Non-retryable Errors:**
- 400 Bad Request
- 401 Unauthorized
- 403 Forbidden
- 404 Not Found
- 413 Payload Too Large
- 422 Unprocessable Entity

---

## Security Considerations

### Input Validation

1. **Filename Sanitization**
   ```typescript
   function sanitizeFilename(original: string): string {
     return original
       .replace(/[^a-zA-Z0-9._-]/g, '_')  // Replace special chars
       .slice(0, 255)  // Max length
       .replace(/^\.+/, '');  // Remove leading dots
   }
   ```

2. **Path Traversal Prevention**
   ```typescript
   function validateFilePath(filePath: string): boolean {
     // Reject paths with .. or leading /
     return !filePath.includes('..') && !filePath.startsWith('/');
   }
   ```

3. **MIME Type Validation**
   - Check Content-Type header
   - Verify magic bytes (file signature)
   - Don't rely solely on extension

4. **File Size Limits**
   - Report PDFs: 50MB max
   - Profile images: 2MB max
   - Enforce before writing to disk

### Access Control

1. **Endpoint Authorization**
   - Every file endpoint validates JWT token
   - Authorization middleware checks permissions
   - Role-based access control enforced

2. **Data Isolation**
   - Files stored in institution-specific directories
   - Database queries always filter by institutionId
   - Cross-institution access impossible

3. **Parent-Child Relationships**
   ```typescript
   async function verifyParentChildAccess(parentId: string, childId: string): Promise<boolean> {
     const relationship = await db.family_members.findOne({
       parent_id: parentId,
       child_id: childId,
       is_active: true
     });
     return !!relationship;
   }
   ```

### Storage Security

1. **Filesystem Permissions**
   - Directory: 0755 (rwxr-xr-x)
   - Files: 0644 (rw-r--r--)
   - Storage directory outside web root
   - No web server direct access

2. **Temporary File Handling**
   - Stored in /storage/temp/ (outside web root)
   - Cleaned up hourly
   - Encryption not required (not sensitive)

3. **Sensitive Data**
   - Report PDFs contain student marks (sensitive)
   - Served only to authorized users
   - Not cached by HTTP layer
   - Cache-Control: private, no-cache

### Virus Scanning

**Hook Interface (to be implemented in security layer):**

```typescript
interface IVirusScanService {
  scan(filePath: string): Promise<VirusScanResult>;
}

interface VirusScanResult {
  status: 'clean' | 'infected' | 'error';
  findings?: string[];
  scannedAt: Date;
  scanTool: string;
}

// Usage in upload flow:
const scanResult = await virusScanner.scan(tempFilePath);
if (scanResult.status === 'infected') {
  deleteFile(tempFilePath);
  throw new Error('File contains virus');
}
```

### Audit Trail

```typescript
// Log all file operations
interface FileOperationLog {
  operation: 'upload' | 'download' | 'delete' | 'scan';
  fileId: string;
  userId: string;
  status: 'success' | 'failure';
  errorCode?: string;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
}
```

---

## Storage Strategy

### Local Filesystem (Phase 3)

**Advantages:**
- Simple to implement and test
- No external service dependencies
- Low operational overhead
- Good for MVP

**Disadvantages:**
- Not suitable for horizontal scaling
- Requires shared network storage in multi-server setup
- Backup/disaster recovery manual
- Limited to single server storage capacity

**Transition Path to S3:**
1. Implement IFileStorage interface
2. Create S3FileStorage class
3. Add configuration to switch storage backends
4. Migrate existing files using background job

### Configuration

```typescript
// src/config/storage.ts
interface StorageConfig {
  type: 'local' | 's3';
  local?: {
    basePath: string;
    maxUploadSize: number;  // bytes
    cleanupIntervalHours: number;
  };
  s3?: {
    bucket: string;
    region: string;
    accessKeyId: string;
    secretAccessKey: string;
    maxUploadSize: number;
  };
}

export const storageConfig: StorageConfig = {
  type: process.env.FILE_STORAGE_TYPE || 'local',
  local: {
    basePath: process.env.FILE_STORAGE_PATH || '/storage',
    maxUploadSize: 2 * 1024 * 1024,  // 2MB
    cleanupIntervalHours: 24
  }
};
```

### Backup Strategy

**Daily Backup (Phase 3):**
```bash
# Backup script: backup-files.sh
# Runs: 3 AM UTC daily

SOURCE=/storage/reports
BACKUP=/backup/files
DATE=$(date +%Y%m%d_%H%M%S)

# Create dated backup
tar -czf ${BACKUP}/reports_${DATE}.tar.gz ${SOURCE}

# Keep last 30 days
find ${BACKUP} -name "reports_*.tar.gz" -mtime +30 -delete

# Verify backup integrity
tar -tzf ${BACKUP}/reports_${DATE}.tar.gz > /dev/null
if [ $? -eq 0 ]; then
  echo "Backup successful"
else
  echo "Backup failed" | mail -s "ALERT: File backup failed" admin@school.com
fi
```

---

## Retention & Cleanup

### Retention Policy

| File Type | Retention Period | Rationale |
|-----------|-----------------|-----------|
| Report Card PDFs | 7 years | Academic records (audit requirement) |
| Student Profile Images | Active | While student enrolled |
| Documents (Phase 4) | 3 years | General documents |
| Deleted Files (soft-delete) | 90 days | Grace period before permanent deletion |
| Temp Upload Files | 2 hours | Cleanup failed uploads |
| Audit Logs | 1 year | Compliance requirement |

### Cleanup Process

**Soft Delete (Immediate):**
```sql
-- User requests delete
UPDATE file_uploads 
SET deleted_at = NOW(), updated_by = $1
WHERE id = $2 AND deleted_at IS NULL;
```

**Hard Delete (Automatic, 90 days after soft delete):**
```typescript
// Daily job: FileCleanupService.execute()
async execute() {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - 90);

  const filesToDelete = await db.file_uploads.find({
    deleted_at: { $lt: cutoffDate },
    hard_deleted: false
  });

  for (const file of filesToDelete) {
    try {
      await this.storage.deleteFile(file.file_path);
      if (file.thumbnail_path) {
        await this.storage.deleteFile(file.thumbnail_path);
      }
      await db.file_uploads.update(file.id, {
        hard_deleted: true,
        hard_deleted_at: new Date()
      });
      logger.info(`Hard deleted file: ${file.id}`);
    } catch (error) {
      logger.error(`Failed to delete file ${file.id}:`, error);
    }
  }
}
```

**Student Deletion Cascade:**
```typescript
// When student is soft-deleted, cascade to files
async softDeleteStudent(studentId: string) {
  // Soft delete student
  await db.students.update(studentId, { deleted_at: new Date() });

  // Soft delete all related files
  await db.file_uploads.updateMany(
    { entity_type: 'student_profile', entity_id: studentId },
    { deleted_at: new Date() }
  );
}
```

### Monitoring & Alerts

```typescript
// Daily storage monitoring
async monitorStorage() {
  const stats = {
    totalFiles: await db.file_uploads.count(),
    totalSize: await db.file_uploads.aggregate([
      { $group: { _id: null, total: { $sum: '$file_size' } } }
    ]),
    softDeletedFiles: await db.file_uploads.count({ deleted_at: { $ne: null } }),
    softDeletedSize: await db.file_uploads.aggregate([
      { $match: { deleted_at: { $ne: null } } },
      { $group: { _id: null, total: { $sum: '$file_size' } } }
    ])
  };

  // Alert if approaching disk limit
  if (stats.totalSize > diskLimit * 0.9) {
    await alertAdmin('File storage approaching limit');
  }

  // Log metrics
  logger.info('File storage stats:', stats);
}
```

---

## Implementation Checklist

### Phase 3 MVP (Local Filesystem)

- [ ] Database schema created (file_uploads, file_access_logs tables)
- [ ] IFileStorage interface and LocalFileStorage implementation
- [ ] File naming and path utility functions
- [ ] Report card PDF generation service (using PDFKit)
- [ ] Image upload and thumbnail generation (using Sharp)
- [ ] Upload endpoint with validation and error handling
- [ ] Download endpoint with authorization and streaming
- [ ] File list endpoint with filtering and pagination
- [ ] File delete endpoint (soft delete)
- [ ] Authorization middleware for file access
- [ ] Audit logging for file operations
- [ ] Error handling and recovery
- [ ] Unit tests for file service
- [ ] Integration tests for upload/download flows
- [ ] Filesystem permission configuration
- [ ] Environment configuration (.env.example)
- [ ] Documentation for API consumers
- [ ] Backup script setup
- [ ] Daily cleanup job (soft-delete after 90 days)

### Future: Phase 4+

- [ ] S3FileStorage implementation
- [ ] Configuration to switch storage backends
- [ ] File versioning support
- [ ] Advanced virus scanning integration
- [ ] Image optimization and advanced processing
- [ ] Batch export (ZIP multiple reports)
- [ ] File compression
- [ ] Resumable uploads
- [ ] Direct-to-S3 upload (signed URLs)
- [ ] File encryption at-rest

---

## References

### Dependencies (TypeScript/Node.js)

```json
{
  "dependencies": {
    "pdfkit": "^0.13.0",        // PDF generation
    "sharp": "^0.32.0",          // Image processing
    "uuid": "^9.0.0",            // UUID generation
    "busboy": "^1.6.0",          // Multipart form parsing
    "multer": "^1.4.5-lts.1"     // Middleware for file uploads
  },
  "devDependencies": {
    "@types/busboy": "^1.5.0",
    "@types/multer": "^1.4.7"
  }
}
```

### Libraries & Tools

- **PDF Generation**: PDFKit (Node.js), reportlab (alternative)
- **Image Processing**: Sharp (fast, Node.js native), ImageMagick (alternative)
- **File Upload Middleware**: Multer (Express), Formidable (alternative)
- **Database**: PostgreSQL with Prisma or TypeORM
- **Validation**: Zod or Joi
- **Logging**: Winston or Pino
- **Testing**: Jest, Supertest for API testing

### Security Best Practices

- OWASP File Upload Security Cheat Sheet
- CWE-22: Path Traversal
- CWE-434: Unrestricted Upload of File with Dangerous Type
- NIST Cybersecurity Framework

---

**Document Status:** Final  
**Last Updated:** 2024-11-26  
**Author:** Kiro Development Team  
**Reviewers:** [Pending Technical Review]  
**Approved By:** [Pending approval]

