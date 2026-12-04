/**
 * Mock adapter implementing all service interfaces
 * Uses in-memory arrays with realistic mock data
 * Uses composition to avoid method signature conflicts
 */

import type {
  IStudentService,
  Student,
  StudentFilter,
} from './students';
import type {
  IStaffService,
  Staff,
  StaffFilter,
} from './staff';
import type {
  IClassService,
  Class,
  ClassFilter,
} from './classes';
import type {
  ISubjectService,
  Subject,
  SubjectFilter,
} from './subjects';
import type {
  ISchoolService,
  School,
  SchoolFilter,
} from './school';
import type {
  IGroupService,
  Branch,
  BranchFilter,
  BranchMetrics,
  BranchMetricsComparison,
  BulkAddResult,
} from './group';
import type {
  ListResponse,
  PaginationParams,
} from './students';

/**
 * Generate a unique ID
 */
function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Student service implementation
 */
class StudentServiceImpl implements IStudentService {
  data: Student[];

  constructor(data: Student[]) {
    this.data = data;
  }

  async list(
    filters?: StudentFilter & PaginationParams
  ): Promise<ListResponse<Student>> {
    let results = [...this.data];

    // Apply filters
    if (filters?.classId) {
      results = results.filter((s) => s.classId === filters.classId);
    }
    if (filters?.sectionId) {
      results = results.filter((s) => s.sectionId === filters.sectionId);
    }
    if (filters?.status) {
      results = results.filter((s) => s.status === filters.status);
    }
    if (filters?.academicSessionId) {
      results = results.filter(
        (s) => s.academicSessionId === filters.academicSessionId
      );
    }
    if (filters?.search) {
      const search = filters.search.toLowerCase();
      results = results.filter(
        (s) =>
          s.fullName.toLowerCase().includes(search) ||
          s.admissionNumber.toLowerCase().includes(search) ||
          s.email?.toLowerCase().includes(search)
      );
    }

    const total = results.length;
    const limit = filters?.limit || 10;
    const offset = filters?.offset || 0;

    const data = results.slice(offset, offset + limit);

    return { data, total, limit, offset };
  }

  async get(id: string): Promise<Student> {
    const student = this.data.find((s) => s.id === id);
    if (!student) {
      throw {
        code: 'NOT_FOUND',
        message: `Student with id ${id} not found`,
      };
    }
    return student;
  }

  async add(data: Omit<Student, 'id'>): Promise<Student> {
    const student: Student = {
      id: generateId(),
      ...data,
    };
    this.data.push(student);
    return student;
  }

  async update(id: string, data: Partial<Student>): Promise<Student> {
    const index = this.data.findIndex((s) => s.id === id);
    if (index === -1) {
      throw {
        code: 'NOT_FOUND',
        message: `Student with id ${id} not found`,
      };
    }
    const updated = { ...this.data[index], ...data };
    this.data[index] = updated;
    return updated;
  }

  async delete(id: string): Promise<void> {
    const index = this.data.findIndex((s) => s.id === id);
    if (index === -1) {
      throw {
        code: 'NOT_FOUND',
        message: `Student with id ${id} not found`,
      };
    }
    this.data.splice(index, 1);
  }

  async count(filters?: StudentFilter): Promise<number> {
    const { total } = await this.list(filters);
    return total;
  }
}

/**
 * Staff service implementation
 */
class StaffServiceImpl implements IStaffService {
  data: Staff[];

  constructor(data: Staff[]) {
    this.data = data;
  }

  async list(
    filters?: StaffFilter & PaginationParams
  ): Promise<ListResponse<Staff>> {
    let results = [...this.data];

    if (filters?.departmentId) {
      results = results.filter((s) => s.departmentId === filters.departmentId);
    }
    if (filters?.designationId) {
      results = results.filter((s) => s.designationId === filters.designationId);
    }
    if (filters?.status) {
      results = results.filter((s) => s.status === filters.status);
    }
    if (filters?.search) {
      const search = filters.search.toLowerCase();
      results = results.filter(
        (s) =>
          s.fullName.toLowerCase().includes(search) ||
          s.employeeId.toLowerCase().includes(search) ||
          s.email.toLowerCase().includes(search)
      );
    }

    const total = results.length;
    const limit = filters?.limit || 10;
    const offset = filters?.offset || 0;

    const data = results.slice(offset, offset + limit);

    return { data, total, limit, offset };
  }

  async get(id: string): Promise<Staff> {
    const staff = this.data.find((s) => s.id === id);
    if (!staff) {
      throw {
        code: 'NOT_FOUND',
        message: `Staff with id ${id} not found`,
      };
    }
    return staff;
  }

  async add(data: Omit<Staff, 'id'>): Promise<Staff> {
    const staff: Staff = {
      id: generateId(),
      ...data,
    };
    this.data.push(staff);
    return staff;
  }

  async update(id: string, data: Partial<Staff>): Promise<Staff> {
    const index = this.data.findIndex((s) => s.id === id);
    if (index === -1) {
      throw {
        code: 'NOT_FOUND',
        message: `Staff with id ${id} not found`,
      };
    }
    const updated = { ...this.data[index], ...data };
    this.data[index] = updated;
    return updated;
  }

  async delete(id: string): Promise<void> {
    const index = this.data.findIndex((s) => s.id === id);
    if (index === -1) {
      throw {
        code: 'NOT_FOUND',
        message: `Staff with id ${id} not found`,
      };
    }
    this.data.splice(index, 1);
  }

  async count(filters?: StaffFilter): Promise<number> {
    const { total } = await this.list(filters);
    return total;
  }
}

/**
 * Class service implementation
 */
class ClassServiceImpl implements IClassService {
  data: Class[];

  constructor(data: Class[]) {
    this.data = data;
  }

  async list(
    filters?: ClassFilter & PaginationParams
  ): Promise<ListResponse<Class>> {
    let results = [...this.data];

    if (filters?.academicSessionId) {
      results = results.filter(
        (c) => c.academicSessionId === filters.academicSessionId
      );
    }
    if (filters?.status) {
      results = results.filter((c) => c.status === filters.status);
    }
    if (filters?.search) {
      const search = filters.search.toLowerCase();
      results = results.filter((c) =>
        c.name.toLowerCase().includes(search)
      );
    }

    const total = results.length;
    const limit = filters?.limit || 10;
    const offset = filters?.offset || 0;

    const data = results.slice(offset, offset + limit);

    return { data, total, limit, offset };
  }

  async get(id: string): Promise<Class> {
    const cls = this.data.find((c) => c.id === id);
    if (!cls) {
      throw {
        code: 'NOT_FOUND',
        message: `Class with id ${id} not found`,
      };
    }
    return cls;
  }

  async add(data: Omit<Class, 'id'>): Promise<Class> {
    const cls: Class = {
      id: generateId(),
      ...data,
    };
    this.data.push(cls);
    return cls;
  }

  async update(id: string, data: Partial<Class>): Promise<Class> {
    const index = this.data.findIndex((c) => c.id === id);
    if (index === -1) {
      throw {
        code: 'NOT_FOUND',
        message: `Class with id ${id} not found`,
      };
    }
    const updated = { ...this.data[index], ...data };
    this.data[index] = updated;
    return updated;
  }

  async delete(id: string): Promise<void> {
    const index = this.data.findIndex((c) => c.id === id);
    if (index === -1) {
      throw {
        code: 'NOT_FOUND',
        message: `Class with id ${id} not found`,
      };
    }
    this.data.splice(index, 1);
  }

  async count(filters?: ClassFilter): Promise<number> {
    const { total } = await this.list(filters);
    return total;
  }
}

/**
 * Subject service implementation
 */
class SubjectServiceImpl implements ISubjectService {
  data: Subject[];

  constructor(data: Subject[]) {
    this.data = data;
  }

  async list(
    filters?: SubjectFilter & PaginationParams
  ): Promise<ListResponse<Subject>> {
    let results = [...this.data];

    if (filters?.classId) {
      results = results.filter((s) => s.classId === filters.classId);
    }
    if (filters?.status) {
      results = results.filter((s) => s.status === filters.status);
    }
    if (filters?.search) {
      const search = filters.search.toLowerCase();
      results = results.filter(
        (s) =>
          s.name.toLowerCase().includes(search) ||
          s.code.toLowerCase().includes(search)
      );
    }

    const total = results.length;
    const limit = filters?.limit || 10;
    const offset = filters?.offset || 0;

    const data = results.slice(offset, offset + limit);

    return { data, total, limit, offset };
  }

  async get(id: string): Promise<Subject> {
    const subject = this.data.find((s) => s.id === id);
    if (!subject) {
      throw {
        code: 'NOT_FOUND',
        message: `Subject with id ${id} not found`,
      };
    }
    return subject;
  }

  async add(data: Omit<Subject, 'id'>): Promise<Subject> {
    const subject: Subject = {
      id: generateId(),
      ...data,
    };
    this.data.push(subject);
    return subject;
  }

  async update(id: string, data: Partial<Subject>): Promise<Subject> {
    const index = this.data.findIndex((s) => s.id === id);
    if (index === -1) {
      throw {
        code: 'NOT_FOUND',
        message: `Subject with id ${id} not found`,
      };
    }
    const updated = { ...this.data[index], ...data };
    this.data[index] = updated;
    return updated;
  }

  async delete(id: string): Promise<void> {
    const index = this.data.findIndex((s) => s.id === id);
    if (index === -1) {
      throw {
        code: 'NOT_FOUND',
        message: `Subject with id ${id} not found`,
      };
    }
    this.data.splice(index, 1);
  }

  async count(filters?: SubjectFilter): Promise<number> {
    const { total } = await this.list(filters);
    return total;
  }
}

/**
 * School service implementation
 */
class SchoolServiceImpl implements ISchoolService {
  data: School[];

  constructor(data: School[]) {
    this.data = data;
  }

  async list(
    filters?: SchoolFilter & PaginationParams
  ): Promise<ListResponse<School>> {
    let results = [...this.data];

    if (filters?.type) {
      results = results.filter((s) => s.type === filters.type);
    }
    if (filters?.status) {
      results = results.filter((s) => s.status === filters.status);
    }
    if (filters?.country) {
      results = results.filter((s) => s.country === filters.country);
    }
    if (filters?.city) {
      results = results.filter((s) => s.city === filters.city);
    }
    if (filters?.search) {
      const search = filters.search.toLowerCase();
      results = results.filter(
        (s) =>
          s.name.toLowerCase().includes(search) ||
          s.code?.toLowerCase().includes(search) ||
          s.email.toLowerCase().includes(search)
      );
    }

    const total = results.length;
    const limit = filters?.limit || 10;
    const offset = filters?.offset || 0;

    const data = results.slice(offset, offset + limit);

    return { data, total, limit, offset };
  }

  async get(id: string): Promise<School> {
    const school = this.data.find((s) => s.id === id);
    if (!school) {
      throw {
        code: 'NOT_FOUND',
        message: `School with id ${id} not found`,
      };
    }
    return school;
  }

  async add(data: Omit<School, 'id'>): Promise<School> {
    const school: School = {
      id: generateId(),
      ...data,
    };
    this.data.push(school);
    return school;
  }

  async update(id: string, data: Partial<School>): Promise<School> {
    const index = this.data.findIndex((s) => s.id === id);
    if (index === -1) {
      throw {
        code: 'NOT_FOUND',
        message: `School with id ${id} not found`,
      };
    }
    const updated = { ...this.data[index], ...data };
    this.data[index] = updated;
    return updated;
  }

  async delete(id: string): Promise<void> {
    const index = this.data.findIndex((s) => s.id === id);
    if (index === -1) {
      throw {
        code: 'NOT_FOUND',
        message: `School with id ${id} not found`,
      };
    }
    this.data.splice(index, 1);
  }

  async count(filters?: SchoolFilter): Promise<number> {
    const { total } = await this.list(filters);
    return total;
  }
}

/**
 * Group service implementation
 */
class GroupServiceImpl implements IGroupService {
  data: Branch[];

  constructor(data: Branch[]) {
    this.data = data;
  }

  async listBranches(
    filters?: BranchFilter & PaginationParams
  ): Promise<ListResponse<Branch>> {
    let results = [...this.data];

    if (filters?.city) {
      results = results.filter((b) => b.city === filters.city);
    }
    if (filters?.region) {
      results = results.filter((b) => b.region === filters.region);
    }
    if (filters?.search) {
      const search = filters.search.toLowerCase();
      results = results.filter(
        (b) =>
          b.name.toLowerCase().includes(search) ||
          b.code.toLowerCase().includes(search) ||
          b.city.toLowerCase().includes(search)
      );
    }

    const total = results.length;
    const limit = filters?.limit || 10;
    const offset = filters?.offset || 0;

    const data = results.slice(offset, offset + limit);

    return { data, total, limit, offset };
  }

  async getBranch(id: string): Promise<Branch> {
    const branch = this.data.find((b) => b.id === id);
    if (!branch) {
      throw {
        code: 'NOT_FOUND',
        message: `Branch with id ${id} not found`,
      };
    }
    return branch;
  }

  async createBranch(data: Omit<Branch, 'id' | 'createdAt'>): Promise<Branch> {
    const branch: Branch = {
      id: generateId(),
      ...data,
      createdAt: new Date().toISOString(),
    };
    this.data.push(branch);
    return branch;
  }

  async updateBranch(id: string, data: Partial<Branch>): Promise<Branch> {
    const index = this.data.findIndex((b) => b.id === id);
    if (index === -1) {
      throw {
        code: 'NOT_FOUND',
        message: `Branch with id ${id} not found`,
      };
    }
    const updated = { ...this.data[index], ...data };
    this.data[index] = updated;
    return updated;
  }

  async deleteBranch(id: string): Promise<void> {
    const index = this.data.findIndex((b) => b.id === id);
    if (index === -1) {
      throw {
        code: 'NOT_FOUND',
        message: `Branch with id ${id} not found`,
      };
    }
    this.data.splice(index, 1);
  }

  async getBranchMetrics(branchId: string): Promise<BranchMetrics> {
    const branch = await this.getBranch(branchId);
    // Calculate metrics based on branch data
    const attendance = Math.floor(Math.random() * 40 + 50); // 50-90%
    const compliance = Math.floor(Math.random() * 40 + 40); // 40-80%

    return {
      branchId,
      studentCount: branch.studentCount,
      staffCount: branch.staffCount,
      attendancePercentage: attendance,
      complianceScore: compliance,
    };
  }

  async compareBranches(branchIds: string[]): Promise<BranchMetricsComparison> {
    const branches = await Promise.all(branchIds.map(async (id) => {
      const branch = await this.getBranch(id);
      const metrics = await this.getBranchMetrics(id);
      return { id, name: branch.name, metrics };
    }));

    return { branches };
  }

  async bulkAddStudents(
    branchId: string,
    records: Array<Record<string, unknown>>
  ): Promise<BulkAddResult> {
    const branch = await this.getBranch(branchId);
    const failedRows: BulkAddResult['failedRows'] = [];
    let successCount = 0;

    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      try {
        // Simple validation: check for required fields
        if (!record.name || !record.admissionNumber) {
          throw new Error('Missing required fields: name, admissionNumber');
        }
        // Simulate successful add
        successCount++;
      } catch (error) {
        failedRows?.push({
          rowIndex: i,
          record,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    // Update branch student count
    await this.updateBranch(branchId, {
      ...branch,
      studentCount: branch.studentCount + successCount,
    });

    return {
      successCount,
      failureCount: failedRows?.length ?? 0,
      failedRows: failedRows?.length ? failedRows : undefined,
    };
  }

  async bulkAddStaff(
    branchId: string,
    records: Array<Record<string, unknown>>
  ): Promise<BulkAddResult> {
    const branch = await this.getBranch(branchId);
    const failedRows: BulkAddResult['failedRows'] = [];
    let successCount = 0;

    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      try {
        // Simple validation: check for required fields
        if (!record.name || !record.email) {
          throw new Error('Missing required fields: name, email');
        }
        // Simulate successful add
        successCount++;
      } catch (error) {
        failedRows?.push({
          rowIndex: i,
          record,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    // Update branch staff count
    await this.updateBranch(branchId, {
      ...branch,
      staffCount: branch.staffCount + successCount,
    });

    return {
      successCount,
      failureCount: failedRows?.length ?? 0,
      failedRows: failedRows?.length ? failedRows : undefined,
    };
  }
}

/**
 * Mock adapter that provides access to all service implementations
 */
export class MockAdapter {
  studentService: StudentServiceImpl;
  staffService: StaffServiceImpl;
  classService: ClassServiceImpl;
  subjectService: SubjectServiceImpl;
  schoolService: SchoolServiceImpl;
  groupService: GroupServiceImpl;

  students: Student[] = [];
  staff: Staff[] = [];
  classes: Class[] = [];
  subjects: Subject[] = [];
  schools: School[] = [];
  branches: Branch[] = [];

  constructor() {
    this.initializeData();
    this.studentService = new StudentServiceImpl(this.students);
    this.staffService = new StaffServiceImpl(this.staff);
    this.classService = new ClassServiceImpl(this.classes);
    this.subjectService = new SubjectServiceImpl(this.subjects);
    this.schoolService = new SchoolServiceImpl(this.schools);
    this.groupService = new GroupServiceImpl(this.branches);
  }

  /**
   * Initialize with realistic mock data
   */
  private initializeData(): void {
    this.initializeBranches();
    this.initializeSchools();
    this.initializeClasses();
    this.initializeSubjects();
    this.initializeStaff();
    this.initializeStudents();
  }

  /**
   * Initialize branches
   */
  private initializeBranches(): void {
    this.branches = [
      {
        id: 'branch-001',
        orgId: 'org-001',
        name: 'NYC-Main',
        code: 'NYC-M',
        city: 'New York',
        region: 'Northeast',
        principalId: 'staff_001',
        studentCount: 450,
        staffCount: 35,
        createdAt: '2020-01-15T00:00:00Z',
      },
      {
        id: 'branch-002',
        orgId: 'org-001',
        name: 'NYC-East',
        code: 'NYC-E',
        city: 'New York',
        region: 'Northeast',
        principalId: 'staff_002',
        studentCount: 320,
        staffCount: 28,
        createdAt: '2021-06-10T00:00:00Z',
      },
      {
        id: 'branch-003',
        orgId: 'org-001',
        name: 'NYC-West',
        code: 'NYC-W',
        city: 'New York',
        region: 'Northeast',
        principalId: 'staff_003',
        studentCount: 380,
        staffCount: 32,
        createdAt: '2022-03-20T00:00:00Z',
      },
      {
        id: 'branch-004',
        orgId: 'org-001',
        name: 'Boston-Central',
        code: 'BOS-C',
        city: 'Boston',
        region: 'Northeast',
        principalId: 'staff_004',
        studentCount: 290,
        staffCount: 25,
        createdAt: '2022-09-01T00:00:00Z',
      },
      {
        id: 'branch-005',
        orgId: 'org-001',
        name: 'Philadelphia-South',
        code: 'PHI-S',
        city: 'Philadelphia',
        region: 'Northeast',
        principalId: 'staff_005',
        studentCount: 410,
        staffCount: 36,
        createdAt: '2023-01-10T00:00:00Z',
      },
    ];
  }

  /**
   * Initialize schools
   */
  private initializeSchools(): void {
    const schoolId1 = 'sch_001';
    const schoolId2 = 'sch_002';

    this.schools = [
      {
        id: schoolId1,
        name: 'Delhi Public School',
        code: 'DPS001',
        type: 'school',
        boardAffiliation: 'CBSE',
        address: '123 Main Street',
        city: 'Delhi',
        state: 'Delhi',
        country: 'India',
        pincode: '110001',
        phone: '+91-11-1234-5678',
        email: 'info@dps.edu.in',
        website: 'www.dps.edu.in',
        principalId: 'staff_001',
        established: '1995',
        status: 'active',
        hasHostel: true,
      },
      {
        id: schoolId2,
        name: 'St. Mary Academy',
        code: 'SMA001',
        type: 'school',
        boardAffiliation: 'ICSE',
        address: '456 Cross Road',
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
        pincode: '400001',
        phone: '+91-22-9876-5432',
        email: 'contact@stmary.edu.in',
        website: 'www.stmary.edu.in',
        principalId: 'staff_006',
        established: '1998',
        status: 'active',
        hasHostel: false,
      },
    ];
  }

  /**
   * Initialize classes
   */
  private initializeClasses(): void {
    const sessionId = 'session_001';

    this.classes = [
      {
        id: 'class_001',
        name: 'Class 10',
        academicSessionId: sessionId,
        level: 10,
        status: 'active',
        sections: [
          {
            id: 'section_001',
            name: 'A',
            classId: 'class_001',
            capacity: 40,
            classTeacherId: 'staff_001',
          },
          {
            id: 'section_002',
            name: 'B',
            classId: 'class_001',
            capacity: 40,
            classTeacherId: 'staff_002',
          },
        ],
      },
      {
        id: 'class_002',
        name: 'Class 11',
        academicSessionId: sessionId,
        level: 11,
        status: 'active',
        sections: [
          {
            id: 'section_003',
            name: 'A',
            classId: 'class_002',
            capacity: 35,
            classTeacherId: 'staff_003',
          },
        ],
      },
    ];
  }

  /**
   * Initialize subjects
   */
  private initializeSubjects(): void {
    this.subjects = [
      {
        id: 'subject_001',
        name: 'Mathematics',
        code: 'MATH101',
        classId: 'class_001',
        maxMarks: 100,
        minMarks: 35,
        status: 'active',
      },
      {
        id: 'subject_002',
        name: 'English',
        code: 'ENG101',
        classId: 'class_001',
        maxMarks: 100,
        minMarks: 35,
        status: 'active',
      },
      {
        id: 'subject_003',
        name: 'Science',
        code: 'SCI101',
        classId: 'class_001',
        maxMarks: 100,
        minMarks: 35,
        status: 'active',
      },
      {
        id: 'subject_004',
        name: 'History',
        code: 'HIST101',
        classId: 'class_002',
        maxMarks: 80,
        minMarks: 30,
        status: 'active',
      },
      {
        id: 'subject_005',
        name: 'Geography',
        code: 'GEOG101',
        classId: 'class_002',
        maxMarks: 80,
        minMarks: 30,
        status: 'active',
      },
    ];
  }

  /**
   * Initialize staff members
   */
  private initializeStaff(): void {
    this.staff = [
      {
        id: 'staff_001',
        employeeId: 'EMP001',
        firstName: 'Rajesh',
        lastName: 'Kumar',
        fullName: 'Rajesh Kumar',
        email: 'rajesh.kumar@dps.edu.in',
        phone: '+91-98765-43210',
        dateOfBirth: '1980-05-15',
        gender: 'male',
        joiningDate: '2000-07-01',
        qualification: 'M.Sc. Physics',
        experience: 24,
        departmentId: 'dept_001',
        designationId: 'des_001',
        subjects: ['subject_001', 'subject_003'],
        address: '789 Teacher Lane',
        status: 'active',
      },
      {
        id: 'staff_002',
        employeeId: 'EMP002',
        firstName: 'Priya',
        lastName: 'Singh',
        fullName: 'Priya Singh',
        email: 'priya.singh@dps.edu.in',
        phone: '+91-98765-43211',
        dateOfBirth: '1985-08-20',
        gender: 'female',
        joiningDate: '2008-06-01',
        qualification: 'B.A. English',
        experience: 16,
        departmentId: 'dept_002',
        designationId: 'des_001',
        subjects: ['subject_002'],
        address: '790 Teacher Lane',
        status: 'active',
      },
      {
        id: 'staff_003',
        employeeId: 'EMP003',
        firstName: 'Amit',
        lastName: 'Patel',
        fullName: 'Amit Patel',
        email: 'amit.patel@dps.edu.in',
        phone: '+91-98765-43212',
        dateOfBirth: '1982-03-10',
        gender: 'male',
        joiningDate: '2005-01-15',
        qualification: 'M.A. Economics',
        experience: 19,
        departmentId: 'dept_003',
        designationId: 'des_002',
        address: '791 Teacher Lane',
        status: 'active',
      },
      {
        id: 'staff_004',
        employeeId: 'EMP004',
        firstName: 'Neha',
        lastName: 'Sharma',
        fullName: 'Neha Sharma',
        email: 'neha.sharma@dps.edu.in',
        phone: '+91-98765-43213',
        dateOfBirth: '1988-11-25',
        gender: 'female',
        joiningDate: '2010-08-01',
        qualification: 'B.Sc. Biology',
        experience: 14,
        departmentId: 'dept_001',
        designationId: 'des_001',
        subjects: ['subject_003'],
        address: '792 Teacher Lane',
        status: 'active',
      },
      {
        id: 'staff_005',
        employeeId: 'EMP005',
        firstName: 'Vikram',
        lastName: 'Reddy',
        fullName: 'Vikram Reddy',
        email: 'vikram.reddy@dps.edu.in',
        phone: '+91-98765-43214',
        dateOfBirth: '1979-07-05',
        gender: 'male',
        joiningDate: '1999-04-10',
        qualification: 'B.Ed. Administration',
        experience: 25,
        departmentId: 'dept_004',
        designationId: 'des_003',
        address: '793 Teacher Lane',
        status: 'active',
      },
      {
        id: 'staff_006',
        employeeId: 'EMP006',
        firstName: 'Dr. Meera',
        lastName: 'Verma',
        fullName: 'Dr. Meera Verma',
        email: 'meera.verma@stmary.edu.in',
        phone: '+91-98765-43215',
        dateOfBirth: '1975-02-14',
        gender: 'female',
        joiningDate: '1998-06-01',
        qualification: 'Ph.D. Education',
        experience: 26,
        departmentId: 'dept_005',
        designationId: 'des_003',
        address: '794 Principal Street',
        status: 'active',
      },
    ];
  }

  /**
   * Initialize students
   */
  private initializeStudents(): void {
    this.students = [
      {
        id: 'student_001',
        admissionNumber: 'ADM001',
        firstName: 'Arjun',
        lastName: 'Singh',
        fullName: 'Arjun Singh',
        dateOfBirth: '2008-03-15',
        gender: 'male',
        bloodGroup: 'O+',
        address: '100 Student Street',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110001',
        email: 'arjun.singh@example.com',
        phone: '+91-98765-11111',
        admissionDate: '2022-04-01',
        academicSessionId: 'session_001',
        classId: 'class_001',
        sectionId: 'section_001',
        rollNumber: '1',
        status: 'active',
        parentId: 'parent_001',
      },
      {
        id: 'student_002',
        admissionNumber: 'ADM002',
        firstName: 'Ananya',
        lastName: 'Sharma',
        fullName: 'Ananya Sharma',
        dateOfBirth: '2008-05-22',
        gender: 'female',
        bloodGroup: 'A+',
        address: '101 Student Street',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110001',
        email: 'ananya.sharma@example.com',
        phone: '+91-98765-11112',
        admissionDate: '2022-04-01',
        academicSessionId: 'session_001',
        classId: 'class_001',
        sectionId: 'section_001',
        rollNumber: '2',
        status: 'active',
        parentId: 'parent_002',
      },
      {
        id: 'student_003',
        admissionNumber: 'ADM003',
        firstName: 'Rohan',
        lastName: 'Kumar',
        fullName: 'Rohan Kumar',
        dateOfBirth: '2008-07-10',
        gender: 'male',
        bloodGroup: 'B+',
        address: '102 Student Street',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110001',
        email: 'rohan.kumar@example.com',
        phone: '+91-98765-11113',
        admissionDate: '2022-04-01',
        academicSessionId: 'session_001',
        classId: 'class_001',
        sectionId: 'section_002',
        rollNumber: '1',
        status: 'active',
        parentId: 'parent_003',
      },
      {
        id: 'student_004',
        admissionNumber: 'ADM004',
        firstName: 'Diya',
        lastName: 'Patel',
        fullName: 'Diya Patel',
        dateOfBirth: '2008-09-08',
        gender: 'female',
        bloodGroup: 'AB+',
        address: '103 Student Street',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110001',
        email: 'diya.patel@example.com',
        phone: '+91-98765-11114',
        admissionDate: '2022-04-01',
        academicSessionId: 'session_001',
        classId: 'class_001',
        sectionId: 'section_002',
        rollNumber: '2',
        status: 'active',
        parentId: 'parent_004',
      },
      {
        id: 'student_005',
        admissionNumber: 'ADM005',
        firstName: 'Vikas',
        lastName: 'Verma',
        fullName: 'Vikas Verma',
        dateOfBirth: '2008-11-20',
        gender: 'male',
        bloodGroup: 'O-',
        address: '104 Student Street',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110001',
        email: 'vikas.verma@example.com',
        phone: '+91-98765-11115',
        admissionDate: '2022-04-01',
        academicSessionId: 'session_001',
        classId: 'class_001',
        sectionId: 'section_001',
        rollNumber: '3',
        status: 'active',
        parentId: 'parent_005',
      },
      {
        id: 'student_006',
        admissionNumber: 'ADM006',
        firstName: 'Pooja',
        lastName: 'Singh',
        fullName: 'Pooja Singh',
        dateOfBirth: '2007-12-14',
        gender: 'female',
        bloodGroup: 'B-',
        address: '105 Student Street',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110001',
        email: 'pooja.singh@example.com',
        phone: '+91-98765-11116',
        admissionDate: '2021-04-01',
        academicSessionId: 'session_001',
        classId: 'class_002',
        sectionId: 'section_003',
        rollNumber: '1',
        status: 'active',
        parentId: 'parent_006',
      },
      {
        id: 'student_007',
        admissionNumber: 'ADM007',
        firstName: 'Nikhil',
        lastName: 'Reddy',
        fullName: 'Nikhil Reddy',
        dateOfBirth: '2008-01-30',
        gender: 'male',
        bloodGroup: 'A-',
        address: '106 Student Street',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110001',
        email: 'nikhil.reddy@example.com',
        phone: '+91-98765-11117',
        admissionDate: '2022-04-01',
        academicSessionId: 'session_001',
        classId: 'class_001',
        sectionId: 'section_001',
        rollNumber: '4',
        status: 'active',
        parentId: 'parent_007',
      },
      {
        id: 'student_008',
        admissionNumber: 'ADM008',
        firstName: 'Kavya',
        lastName: 'Nair',
        fullName: 'Kavya Nair',
        dateOfBirth: '2008-02-18',
        gender: 'female',
        bloodGroup: 'AB-',
        address: '107 Student Street',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110001',
        email: 'kavya.nair@example.com',
        phone: '+91-98765-11118',
        admissionDate: '2022-04-01',
        academicSessionId: 'session_001',
        classId: 'class_001',
        sectionId: 'section_002',
        rollNumber: '3',
        status: 'active',
        parentId: 'parent_008',
      },
      {
        id: 'student_009',
        admissionNumber: 'ADM009',
        firstName: 'Sanjay',
        lastName: 'Gupta',
        fullName: 'Sanjay Gupta',
        dateOfBirth: '2008-04-05',
        gender: 'male',
        bloodGroup: 'O+',
        address: '108 Student Street',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110001',
        email: 'sanjay.gupta@example.com',
        phone: '+91-98765-11119',
        admissionDate: '2022-04-01',
        academicSessionId: 'session_001',
        classId: 'class_001',
        sectionId: 'section_001',
        rollNumber: '5',
        status: 'active',
        parentId: 'parent_009',
      },
      {
        id: 'student_010',
        admissionNumber: 'ADM010',
        firstName: 'Ritika',
        lastName: 'Desai',
        fullName: 'Ritika Desai',
        dateOfBirth: '2008-06-12',
        gender: 'female',
        bloodGroup: 'A+',
        address: '109 Student Street',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110001',
        email: 'ritika.desai@example.com',
        phone: '+91-98765-11120',
        admissionDate: '2022-04-01',
        academicSessionId: 'session_001',
        classId: 'class_001',
        sectionId: 'section_002',
        rollNumber: '4',
        status: 'active',
        parentId: 'parent_010',
      },
    ];
  }

  // Accessors for each service
  getStudentService(): IStudentService {
    return this.studentService;
  }

  getStaffService(): IStaffService {
    return this.staffService;
  }

  getClassService(): IClassService {
    return this.classService;
  }

  getSubjectService(): ISubjectService {
    return this.subjectService;
  }

  getSchoolService(): ISchoolService {
    return this.schoolService;
  }

  getGroupService(): IGroupService {
    return this.groupService;
  }
}
