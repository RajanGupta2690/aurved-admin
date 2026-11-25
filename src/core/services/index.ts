/**
 * Service layer exports
 */

export type { IStudentService, Student, StudentFilter } from './students';
export type { IStaffService, Staff, StaffFilter } from './staff';
export type { IClassService, Class, Section, ClassFilter } from './classes';
export type { ISubjectService, Subject, SubjectFilter } from './subjects';
export type { ISchoolService, School, SchoolFilter } from './school';

export type { ListResponse, PaginationParams, ServiceError } from './students';

export type { MockAdapter } from './mock-adapter';
