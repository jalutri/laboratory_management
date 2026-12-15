// User & Auth
export type UserRole = 'analyst' | 'supervisor' | 'manager' | 'admin' | 'viewer';

export type SsoProtocol = 'oidc' | 'oauth2' | 'saml2';

export type SessionStatus = 'unauthenticated' | 'authenticated' | 'expired';

export interface SsoIdentityClaims {
  subject: string;
  email: string;
  displayName: string;
  department?: string;
  protocol: SsoProtocol;
  authenticatedAt: string;
}

export interface SsoProviderConfig {
  protocol: SsoProtocol;
  /** Supplied by company IT team when enterprise IdP is integrated */
  authorityUrl?: string;
  clientId?: string;
  redirectUri?: string;
  samlEntryPoint?: string;
}

export type SsoErrorCode =
  | 'IDP_ERROR'
  | 'UNPROVISIONED_ACCOUNT'
  | 'ACCOUNT_INACTIVE'
  | 'SESSION_EXPIRED'
  | 'IDP_NOT_CONFIGURED';

export interface SsoAuthResult {
  success: boolean;
  identity?: SsoIdentityClaims;
  user?: User;
  expiresAt?: string;
  errorCode?: SsoErrorCode;
  errorMessage?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  employeeCode?: string;
  role: UserRole;
  roleDisplayName?: string;
  department: string;
  avatar?: string;
  isActive: boolean;
  permissions?: string[];
  createdAt: string;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    currentPage: number;
    lastPage: number;
    perPage: number;
    total: number;
  };
}

// Sample
export type MaterialType = 'fish' | 'shrimp' | 'crab';
export type SampleStatus = 'registered' | 'in_testing' | 'pending_review' | 'approved' | 'rejected' | 'retesting';
export type Priority = 'low' | 'normal' | 'high' | 'urgent';
export type TestCategory = 'microbiology' | 'chemical' | 'physical';

export interface Sample {
  id: string;
  sampleCode: string;
  productName: string;
  materialType: MaterialType;
  supplier: string;
  batchNumber: string;
  receivedDate: string;
  quantity: number;
  unit: string;
  priority: Priority;
  status: SampleStatus;
  requestedTests: TestCategory[];
  notes?: string;
  registeredBy: string;
  createdAt: string;
  updatedAt: string;
}

// Testing
export type TestStatus = 'pending' | 'in_progress' | 'completed' | 'reviewed' | 'approved' | 'rejected' | 'retest';

export interface TestParameter {
  id: string;
  name: string;
  category: TestCategory;
  unit: string;
  method?: string;
  specification?: {
    min?: number;
    max?: number;
    standard?: string;
  };
}

export interface TestResult {
  id: string;
  sampleId: string;
  sampleCode: string;
  productName: string;
  materialType: MaterialType;
  testParameter: TestParameter;
  value: string | number;
  unit: string;
  specification?: string;
  result: 'pass' | 'fail' | 'pending';
  status: TestStatus;
  testedBy: string;
  testedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  notes?: string;
  retestOf?: string;
  createdAt: string;
}

// Approval
export type ApprovalAction = 'verify' | 'return' | 'approve' | 'reject' | 'request_retest';
export type ApprovalStatus = 'pending_supervisor' | 'pending_manager' | 'approved' | 'returned' | 'rejected';

export interface ApprovalRecord {
  id: string;
  testResultId: string;
  sampleCode: string;
  productName: string;
  testParameter: string;
  value: string | number;
  unit: string;
  result: 'pass' | 'fail';
  status: ApprovalStatus;
  submittedBy: string;
  submittedAt: string;
  currentReviewer?: string;
  comments: ApprovalComment[];
  history: ApprovalHistoryEntry[];
}

export interface ApprovalComment {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  comment: string;
  action: ApprovalAction;
  createdAt: string;
}

export interface ApprovalHistoryEntry {
  id: string;
  action: ApprovalAction;
  performedBy: string;
  performedByRole: UserRole;
  comment?: string;
  fromStatus: string;
  toStatus: string;
  performedAt: string;
}

// Equipment
export type EquipmentStatus = 'operational' | 'maintenance' | 'calibration_due' | 'out_of_service' | 'retired';
export type CalibrationStatus = 'valid' | 'due_soon' | 'overdue' | 'expired';

export interface Equipment {
  id: string;
  equipmentCode: string;
  name: string;
  category: string;
  manufacturer: string;
  model: string;
  serialNumber: string;
  location: string;
  status: EquipmentStatus;
  calibrationStatus: CalibrationStatus;
  lastCalibrationDate?: string;
  nextCalibrationDate?: string;
  purchaseDate: string;
  warrantyExpiry?: string;
  notes?: string;
}

export interface CalibrationRecord {
  id: string;
  equipmentId: string;
  equipmentName: string;
  calibrationDate: string;
  nextDueDate: string;
  performedBy: string;
  certificateNumber?: string;
  result: 'pass' | 'fail' | 'conditional';
  notes?: string;
  status: CalibrationStatus;
}

export interface MaintenanceRecord {
  id: string;
  equipmentId: string;
  equipmentName: string;
  maintenanceType: 'preventive' | 'corrective' | 'emergency';
  description: string;
  performedBy: string;
  performedAt: string;
  cost?: number;
  nextScheduled?: string;
  status: 'scheduled' | 'in_progress' | 'completed';
}

// Reports
export type ReportStatus = 'draft' | 'pending_review' | 'approved' | 'published' | 'archived';

export interface LabReport {
  id: string;
  reportCode: string;
  title: string;
  sampleId: string;
  sampleCode: string;
  productName: string;
  materialType: MaterialType;
  testResults: TestResult[];
  status: ReportStatus;
  createdBy: string;
  createdAt: string;
  reviewedBy?: string;
  approvedBy?: string;
  approvedAt?: string;
  notes?: string;
}

// Notifications
export type NotificationType = 'info' | 'warning' | 'success' | 'error';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  link?: string;
  createdAt: string;
}

// Audit Log
export interface AuditLog {
  id: string;
  action: string;
  module: string;
  description: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

// Master Data
export interface MasterDataItem {
  id: string;
  category: string;
  code: string;
  name: string;
  description?: string;
  isActive: boolean;
  sortOrder: number;
}

// Dashboard
export interface DashboardStats {
  totalSamples: number;
  pendingTests: number;
  pendingApprovals: number;
  completedToday: number;
  equipmentDueCalibration: number;
  activeAnalysts: number;
}

export interface ChartDataPoint {
  name: string;
  value: number;
  [key: string]: string | number;
}

// Permission
export interface Permission {
  id: string;
  name: string;
  description: string;
  module: string;
}

export interface Role {
  id: string;
  name: string;
  displayName: string;
  description: string;
  permissions: Permission[];
}
