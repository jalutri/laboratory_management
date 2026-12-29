import { Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from '@/layouts/AppLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import SampleList from '@/pages/samples/SampleList';
import SampleDetail from '@/pages/samples/SampleDetail';
import SampleRegister from '@/pages/samples/SampleRegister';
import TestingOverview from '@/pages/testing/TestingOverview';
import MicrobiologyTesting from '@/pages/testing/MicrobiologyTesting';
import ChemicalPhysicalTesting from '@/pages/testing/ChemicalPhysicalTesting';
import TestResultDetail from '@/pages/testing/TestResultDetail';
import ApprovalList from '@/pages/approvals/ApprovalList';
import ApprovalDetail from '@/pages/approvals/ApprovalDetail';
import ApprovalHistory from '@/pages/approvals/ApprovalHistory';
import EquipmentList from '@/pages/equipment/EquipmentList';
import EquipmentDetail from '@/pages/equipment/EquipmentDetail';
import CalibrationManagement from '@/pages/equipment/CalibrationManagement';
import MaintenanceManagement from '@/pages/equipment/MaintenanceManagement';
import ReportList from '@/pages/reports/ReportList';
import ReportDetail from '@/pages/reports/ReportDetail';
import ReportArchive from '@/pages/reports/ReportArchive';
import UserManagement from '@/pages/admin/UserManagement';
import RoleManagement from '@/pages/admin/RoleManagement';
import MasterDataManagement from '@/pages/admin/MasterDataManagement';
import AuditLog from '@/pages/admin/AuditLog';
import NotificationCenter from '@/pages/admin/NotificationCenter';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route element={<ProtectedRoute requiredPermission="samples.view" />}>
            <Route path="/samples" element={<SampleList />} />
            <Route path="/samples/:id" element={<SampleDetail />} />
          </Route>
          <Route element={<ProtectedRoute requiredPermission="samples.create" />}>
            <Route path="/samples/register" element={<SampleRegister />} />
          </Route>
          <Route element={<ProtectedRoute requiredPermission="testing.view" />}>
            <Route path="/testing" element={<TestingOverview />} />
            <Route path="/testing/microbiology" element={<MicrobiologyTesting />} />
            <Route path="/testing/chemical-physical" element={<ChemicalPhysicalTesting />} />
            <Route path="/testing/:id" element={<TestResultDetail />} />
          </Route>
          <Route element={<ProtectedRoute requiredPermission="approvals.view" />}>
            <Route path="/approvals" element={<ApprovalList />} />
            <Route path="/approvals/history" element={<ApprovalHistory />} />
            <Route path="/approvals/:id" element={<ApprovalDetail />} />
          </Route>
          <Route element={<ProtectedRoute requiredPermission="equipment.view" />}>
            <Route path="/equipment" element={<EquipmentList />} />
            <Route path="/equipment/calibration" element={<CalibrationManagement />} />
            <Route path="/equipment/maintenance" element={<MaintenanceManagement />} />
            <Route path="/equipment/:id" element={<EquipmentDetail />} />
          </Route>
          <Route element={<ProtectedRoute requiredPermission="reports.view" />}>
            <Route path="/reports" element={<ReportList />} />
            <Route path="/reports/archive" element={<ReportArchive />} />
            <Route path="/reports/:id" element={<ReportDetail />} />
          </Route>
          <Route path="/admin/notifications" element={<NotificationCenter />} />
          <Route element={<ProtectedRoute requiredPermission="users.view" />}>
            <Route path="/admin/users" element={<UserManagement />} />
          </Route>
          <Route element={<ProtectedRoute requiredPermission="roles.manage" />}>
            <Route path="/admin/roles" element={<RoleManagement />} />
          </Route>
          <Route element={<ProtectedRoute requiredPermission="master_data.manage" />}>
            <Route path="/admin/master-data" element={<MasterDataManagement />} />
          </Route>
          <Route element={<ProtectedRoute requiredPermission="audit.view" />}>
            <Route path="/admin/audit-log" element={<AuditLog />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
