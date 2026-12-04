/**
 * UI Strings for Aurved Admin
 * 
 * This file contains all UI text strings from built screens (M2–M11).
 * Organized into namespaces for easy maintenance and translation.
 * 
 * Structure:
 * - common: shared buttons, labels, confirmations, errors
 * - navigation: menu items, page titles, breadcrumbs
 * - validation: form validation errors
 * - status: status labels and states
 * - messages: success, info, warning, error notifications
 * - tables: table column headers, table actions
 * - forms: form labels, placeholders, hints
 * 
 * Note on pluralization: Some strings may need plural handling later.
 * See comments where applicable for future i18n patterns.
 */

export const strings = {
  common: {
    // Buttons
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    close: 'Close',
    submit: 'Submit',
    add: 'Add',
    back: 'Back',
    next: 'Next',
    previous: 'Previous',
    export: 'Export',
    import: 'Import',
    search: 'Search',
    filter: 'Filter',
    sort: 'Sort',
    view: 'View',
    more: 'More',
    less: 'Less',
    confirm: 'Confirm',
    okay: 'Okay',
    done: 'Done',
    continue: 'Continue',
    skip: 'Skip',
    retry: 'Retry',
    refresh: 'Refresh',
    copy: 'Copy',
    clear: 'Clear',
    reset: 'Reset',
    apply: 'Apply',
    archive: 'Archive',
    restore: 'Restore',

    // Common labels
    name: 'Name',
    email: 'Email',
    phone: 'Phone',
    address: 'Address',
    city: 'City',
    state: 'State',
    country: 'Country',
    pincode: 'Pincode',
    description: 'Description',
    notes: 'Notes',
    id: 'ID',
    code: 'Code',
    date: 'Date',
    time: 'Time',
    from: 'From',
    to: 'To',
    total: 'Total',
    count: 'Count',
    amount: 'Amount',
    percentage: 'Percentage',
    status: 'Status',
    action: 'Action',
    actions: 'Actions',
    type: 'Type',
    category: 'Category',
    value: 'Value',
    details: 'Details',
    information: 'Information',
    settings: 'Settings',
    preferences: 'Preferences',
    options: 'Options',

    // Placeholders and prompts
    pleaseSelect: 'Please select',
    selectAll: 'Select all',
    noDataFound: 'No data found',
    noResults: 'No results found',
    loading: 'Loading...',
    tryAgain: 'Try again',
    contactSupport: 'Contact support',

    // Confirmations
    areYouSure: 'Are you sure?',
    confirmDelete: 'This action cannot be undone.',
    confirmAction: 'Please confirm this action.',
  },

  navigation: {
    // Main menu groups and items (from sidebar and routing registry)
    home: 'Home',
    inbox: 'Tasks and approvals',
    calendar: 'Calendar',
    
    // Organization
    organization: 'Organization',
    organizationProfile: 'Organization profile',
    institutions: 'Institutions',
    addInstitution: 'Add an institution',
    hierarchy: 'Hierarchy',
    relationships: 'Relationships',
    featurePolicy: 'Feature policy',
    governancePolicies: 'Governance policies',
    
    // People
    people: 'People',
    students: 'Students',
    studentDetails: 'Student details',
    addStudent: 'Add Student',
    parents: 'Parents',
    staffOverview: 'Staff overview',
    staff: 'Staff',
    addStaff: 'Add staff',
    staffProfile: 'Staff profile',
    designationsAndDepartments: 'Designations and departments',
    teachingAssignments: 'Teaching assignments',
    additionalDuties: 'Additional duties',
    delegation: 'Delegation',
    staffAccess: 'Staff access',
    transfersAndExits: 'Transfers and exits',
    staffAnalytics: 'Staff analytics',
    importStaff: 'Import staff',
    staffPolicies: 'Staff policies',
    
    // Academics
    academics: 'Academics',
    
    // Operations
    operations: 'Operations',
    
    // Insights
    insights: 'Insights',
    reports: 'Reports',
    
    // Administration
    administration: 'Administration',
    institutionProfile: 'Institution profile',
    campuses: 'Campuses',
    academicSessions: 'Academic sessions',
    curriculum: 'Curriculum',
    linkingRequests: 'Linking requests',
    datasharing: 'Data sharing',
    subscriptionAndBilling: 'Subscription and billing',
    changeHistory: 'Change history',
    
    // Access
    access: 'Access',
    features: 'Features',
    planEntitlements: 'Plan entitlements',
    featureDependencies: 'Feature dependencies',
    configurationHistory: 'Configuration history',
    roles: 'Roles',
    roleBuilder: 'Role builder',
    permissionTemplates: 'Permission templates',
    dataScope: 'Data scope',
    accessExplainer: 'Access explainer',
    auditLog: 'Audit log',
    
    // Support
    support: 'Support',
    helpCentre: 'Help centre',
    profileAndPreferences: 'Profile and preferences',
    
    // Page descriptions
    recordMarksDescription: 'Enter marks for students and submit',
  },

  validation: {
    // Form field validation errors
    required: 'This field is required',
    invalidEmail: 'Invalid email address',
    invalidPhone: 'Invalid phone number',
    invalidPincode: 'Invalid pincode',
    passwordTooShort: 'Password must be at least 8 characters',
    passwordMismatch: 'Passwords do not match',
    invalidDate: 'Invalid date',
    dateInFuture: 'Date cannot be in the future',
    invalidNumber: 'Must be a valid number',
    minValue: (min: number) => `Must be at least ${min}`,
    maxValue: (max: number) => `Cannot exceed ${max}`,
    minLength: (length: number) => `Must be at least ${length} characters`,
    maxLength: (length: number) => `Cannot exceed ${length} characters`,
    unique: 'This value already exists',
    invalidFormat: 'Invalid format',
    fileTooBig: 'File is too large',
    invalidFileType: 'Invalid file type',
  },

  status: {
    // Student and staff statuses
    active: 'Active',
    inactive: 'Inactive',
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected',
    onLeave: 'On leave',
    probation: 'Probation',
    permanent: 'Permanent',
    contract: 'Contract',
    exited: 'Exited',
    transferred: 'Transferred',
    suspended: 'Suspended',
    
    // Other status variations
    enabled: 'Enabled',
    disabled: 'Disabled',
    draft: 'Draft',
    published: 'Published',
    archived: 'Archived',
    
    // Specific field statuses
    male: 'Male',
    female: 'Female',
    other: 'Other',
    
    // Document status
    verified: 'Verified',
    unverified: 'Unverified',
    expired: 'Expired',
    expiring: 'Expiring soon',
  },

  messages: {
    // Success messages
    savedSuccessfully: 'Saved successfully',
    addedSuccessfully: 'Added successfully',
    deletedSuccessfully: 'Deleted successfully',
    updatedSuccessfully: 'Updated successfully',
    importedSuccessfully: 'Imported successfully',
    exportedSuccessfully: 'Exported successfully',
    
    // Error messages
    errorLoadingData: 'Error loading data',
    errorSavingData: 'Error saving data',
    errorDeletingData: 'Error deleting data',
    errorUpdatingData: 'Error updating data',
    unexpectedError: 'An unexpected error occurred',
    tryAgainLater: 'Please try again later',
    
    // Info messages
    pleaseWait: 'Please wait...',
    processing: 'Processing...',
    noDataAvailable: 'No data available',
    endOfList: 'End of list',
    
    // Warning messages
    unsavedChanges: 'You have unsaved changes',
    confirmLeave: 'Are you sure you want to leave? Your changes will be lost.',
    fieldHasErrors: 'This field has errors',
    
    // Specific notifications
    studentAddedSuccess: (name: string, id: string) => `${name} was added with school student ID ${id}`,
    studentRemovedSuccess: (name: string) => `${name} was removed`,
    studentSavedSuccess: 'Student details saved',
    staffAddedSuccess: (name: string) => `${name} was added to staff`,
    staffRemovedSuccess: (name: string) => `${name} was removed from staff`,
    linkNotFound: 'Link not found',
    institutionNotFound: 'Institution not found',
    personNotFound: 'Person not found',
  },

  tables: {
    // Column headers
    schoolStudentId: 'School student ID',
    studentName: 'Student Name',
    class: 'Class',
    section: 'Section',
    rollNo: 'Roll No.',
    gender: 'Gender',
    dateOfBirth: 'Date of Birth',
    admissionDate: 'Admission Date',
    
    // Staff table columns
    staffName: 'Staff Name',
    designation: 'Designation',
    department: 'Department',
    joinDate: 'Join Date',
    contactNumber: 'Contact Number',
    emailAddress: 'Email Address',
    
    // General table columns
    firstName: 'First Name',
    lastName: 'Last Name',
    createdDate: 'Created Date',
    modifiedDate: 'Modified Date',
    createdBy: 'Created By',
    modifiedBy: 'Modified By',
    
    // Table actions (usually in a cell)
    view: 'View',
    edit: 'Edit',
    delete: 'Delete',
    moreActions: 'More actions',
    
    // Table stats
    showing: 'Showing',
    of: 'of',
    entries: 'entries', // Note: may need plural handling
  },

  forms: {
    // Student form labels
    firstName: 'First Name',
    lastName: 'Last Name',
    fullName: 'Full Name',
    dateOfBirth: 'Date of Birth',
    gender: 'Gender',
    bloodGroup: 'Blood Group',
    studentEmail: 'Email',
    studentPhone: 'Phone',
    admissionNumber: 'School Student ID',
    rollNumber: 'Roll Number',
    selectClass: 'Select Class',
    selectSection: 'Select Section',
    studentAddress: 'Address',
    
    // Student form placeholders
    enterFirstName: 'Enter first name',
    enterLastName: 'Enter last name',
    enterEmail: 'Enter email address',
    enterPhone: 'Enter phone number',
    enterAdmissionNumber: 'Enter school student ID',
    enterRollNumber: 'Enter roll number',
    enterAddress: 'Enter address',
    searchByNameOrId: 'Search by name or school student ID...',
    
    // Staff form labels
    staffName: 'Staff Name',
    staffEmail: 'Email',
    staffPhone: 'Phone',
    staffDesignation: 'Designation',
    staffDepartment: 'Department',
    dateOfJoining: 'Date of Joining',
    employmentType: 'Employment Type',
    qualifications: 'Qualifications',
    
    // Form section labels
    personalInformation: 'Personal Information',
    contactInformation: 'Contact Information',
    academicInformation: 'Academic Information',
    employmentDetails: 'Employment Details',
    
    // Form placeholders
    selectStatus: 'Select status',
    selectCategory: 'Select category',
    enterName: 'Enter name',
    enterDescription: 'Enter description',
    
    // Parent/Guardian form
    parentName: 'Parent/Guardian Name',
    parentEmail: 'Parent/Guardian Email',
    parentPhone: 'Parent/Guardian Phone',
    relationship: 'Relationship',
    selectRelationship: 'Select relationship',
    
    // Form hints and help text
    required: 'This field is required',
    optional: 'Optional',
    enterValid: 'Please enter a valid',
  },

  stats: {
    // Metric labels (for dashboards and overview pages)
    totalStudents: 'Total Students',
    activeStudents: 'Active Students',
    boys: 'Boys',
    girls: 'Girls',
    totalStaff: 'Current staff',
    teachingStaff: 'Teaching staff',
    supportStaff: 'Support staff',
    withSignInAccount: 'With sign-in account',
    needsAttention: 'Need attention',
    
    // Dashboard metric cards
    attendancePercentage: 'Attendance %',
    averageMarks: 'Average Marks',
    feesCollected: 'Fees Collected',
    
    // Status-based metrics
    onProbation: 'On probation',
    onLeave: 'On leave',
    delegations: 'Delegations', // Note: may need plural handling
    noReportingManager: 'Without reporting manager',
    
    // Document-related metrics
    missingDocuments: 'Missing documents',
    unverifiedDocuments: 'Unverified documents',
    expiringDocuments: 'Expiring documents',
    expiredDocuments: 'Expired documents',
  },

  panel: {
    // Panel and card titles
    documents: 'Documents',
    requiredByPolicy: 'Required by the staff policy',
    people: 'People',
    recentActivity: 'Recent activity',
    summary: 'Summary',
    
    // Overview panels
    staffStructure: 'Staff Structure',
    academicStructure: 'Academic Structure',
    
    // Chart section titles
    attendanceTrend: 'Attendance Trend',
    marksDistribution: 'Marks Distribution',
    feeCollection: 'Fee Collection',
    marksVsClassAverage: 'Marks vs Class Average',
    performanceTrend: 'Performance Trend',
    subjectWisePerformance: 'Subject-wise Performance',
    
    // Page and form headers
    recordStudentMarks: 'Record Student Marks',
    addMarksEntry: 'Add Marks Entry',
    recentUpdates: 'Recent Updates',
    quickActions: 'Quick Actions',
    yourChildsProgress: "Your Child's Progress",
    currentSubjectMarks: 'Current Subject Marks',
    subjectWiseMarks: 'Subject-wise Marks',
    performancePercentile: 'Performance Percentile',
    
    // Empty states
    nothingYet: 'Nothing yet',
    everyoneHasRequired: 'Every current person has the required documents verified',
  },

  filters: {
    // Filter labels
    filterByClass: 'Filter by class',
    filterByStatus: 'Filter by status',
    filterByGender: 'Filter by gender',
    filterByDepartment: 'Filter by department',
    filterByDesignation: 'Filter by designation',
    allClasses: 'All Classes',
    allStatuses: 'All Statuses',
    allDepartments: 'All Departments',
    
    // Filter actions
    applyFilters: 'Apply Filters',
    clearFilters: 'Clear Filters',
  },

  tabs: {
    // Tab names (for tabbed interfaces)
    overview: 'Overview',
    personalInformation: 'Personal Information',
    parentGuardian: 'Parent/Guardian',
    academic: 'Academic',
    attendance: 'Attendance',
    fees: 'Fees',
    documents: 'Documents',
    structure: 'Structure',
    assignments: 'Assignments',
  },

  dialogs: {
    // Dialog titles
    editStudent: 'Edit student',
    addStudent: 'Add Student',
    deleteStudent: 'Delete Student',
    deleteConfirmation: 'Delete Confirmation',
    confirmDelete: 'Are you sure you want to delete this?',
    
    // Dialog buttons
    yesDelete: 'Yes, delete',
    noCancel: 'No, cancel',
    
    // Error dialogs
    errorOccurred: 'Error Occurred',
    tryAgain: 'Try Again',
  },

  csv: {
    // CSV export headers
    header: 'Header',
    
    // Student CSV headers
    studentCSVHeaders: ['School student ID', 'Name', 'Class', 'Section', 'Roll number', 'Gender', 'Status'],
    
    // Export messages
    exportMessage: (count: number) => `Exported ${count} ${count === 1 ? 'record' : 'records'}`,
    exportStudentsMessage: (count: number) => `Exported ${count} ${count === 1 ? 'student' : 'students'}`,
  },

  errors: {
    // HTTP errors
    notFound: 'Not found',
    unauthorized: 'Unauthorized',
    forbidden: 'Forbidden',
    serverError: 'Server error',
    
    // Validation errors (alternative naming)
    fieldRequired: 'This field is required',
    invalidInput: 'Invalid input',
    
    // Page-specific errors
    studentNotFound: 'Student not found',
    staffNotFound: 'Staff not found',
    institutionNotFound: 'Institution not found',
    pageNotFound: 'Page not found',
    
    // Link back actions
    backToStudents: 'Back to Students',
    backToStaff: 'Back to Staff',
    backToDashboard: 'Back to Dashboard',
  },

  breadcrumbs: {
    // Breadcrumb navigation
    home: 'Home',
    students: 'Students',
    staff: 'Staff',
    organization: 'Organization',
  },

  timing: {
    // Date/time related strings
    now: 'Now',
    today: 'Today',
    yesterday: 'Yesterday',
    thisWeek: 'This week',
    thisMonth: 'This month',
    thisYear: 'This year',
    createdToday: 'Created today',
    updatedToday: 'Updated today',
    
    // Time-based metrics
    within60Days: 'within 60 days',
    endingWithin60Days: 'that ends within 60 days',
  },

  probation: {
    // Probation-specific strings (for staff context)
    probationStatus: 'Probation',
    probationEndingLabel: 'on probation that ends within 60 days',
    probationNoticePrefix: 'probation that ends within 60 days',
  },

  phase5: {
    group: {
      dashboard: 'Group Dashboard',
      branches: 'Branches',
      addBranch: 'Add Branch',
      branchMetrics: 'Branch Metrics',
      comparison: 'Branch Comparison',
      branchName: 'Branch Name',
      shortName: 'Short name',
      enterBranchName: 'Enter the branch name.',
      enterShortName: 'Enter the short name.',
      enterCity: 'Enter the city.',
      branchSaved: 'Branch details saved.',
      branchDescription: (organization: string) => `Manage the branches operated by ${organization}.`,
      noBranches: 'No branch matches',
      allCities: 'All cities',
      allRegions: 'All regions',
      cancel: 'Cancel',
      save: 'Save changes',
      branchCode: 'Branch Code',
      city: 'City',
      region: 'Region',
      principal: 'Principal',
      students: 'Students',
      staff: 'Staff',
      attendance: 'Attendance',
      complianceScore: 'Compliance Score',
      editBranch: 'Edit Branch',
      deleteBranch: 'Delete Branch',
      selectBranch: 'Select Destination Branch',
      filterByCity: 'Filter by City',
      filterByRegion: 'Filter by Region',
      drillIn: 'View Details',
      multiSelect: 'Select Multiple',
      selectAll: 'Select All',
      deselectAll: 'Deselect All',
      deleteSelected: 'Delete Selected',
      confirmDeleteBranch: 'Delete Branch',
      confirmDeleteMessage: 'This action cannot be undone. This will also affect all students and staff assigned to this branch.',
    },
    bulk: {
      bulkAdd: 'Bulk Add',
      uploadCSV: 'Upload CSV',
      dragDrop: 'Drag and drop files here, or click to select',
      preview: 'Preview',
      import: 'Import',
      importStudents: 'Import Students',
      importStaff: 'Import Staff',
      students: 'Students',
      staff: 'Staff',
      recordsImported: (count: number) => `${count} ${count === 1 ? 'record' : 'records'} imported successfully`,
      successCount: 'Successfully imported',
      failureCount: 'Failed rows',
      downloadTemplate: 'Download Template',
      downloadErrors: 'Download Error Rows',
      csvParseError: 'Error parsing CSV file',
      validationError: 'Validation error on row',
      selectValidRecords: 'Select valid records to import',
      noValidRecords: 'No valid records found',
      importInProgress: 'Import in progress...',
    },
  },
};

export type Strings = typeof strings;
export type StringNamespace = keyof Strings;
