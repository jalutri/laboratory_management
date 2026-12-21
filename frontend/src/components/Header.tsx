import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Check, ChevronDown, Clock, LogOut, Menu, Search, Shield } from 'lucide-react';
import { useSidebar } from '@/contexts/SidebarContext';
import { useRole } from '@/contexts/RoleContext';
import { useAuth } from '@/contexts/AuthContext';
import notificationService from '@/services/notificationService';
import NotificationPanel from '@/components/NotificationPanel';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types';

const roles: { value: UserRole; label: string; description: string }[] = [
  { value: 'analyst', label: 'Analyst', description: 'Sample & lab testing' },
  { value: 'supervisor', label: 'Supervisor', description: 'Verify results & equipment' },
  { value: 'manager', label: 'Manager', description: 'Final approvals & reports' },
  { value: 'admin', label: 'Admin', description: 'Full system access' },
  { value: 'viewer', label: 'Viewer', description: 'Read-only access' },
];

const routeTitles: { match: (path: string) => boolean; title: string }[] = [
  { match: (p) => p === '/' || p === '/dashboard', title: 'Dashboard' },
  { match: (p) => p === '/samples/register', title: 'Register Sample' },
  { match: (p) => p.startsWith('/samples/'), title: 'Sample Detail' },
  { match: (p) => p === '/samples', title: 'Sample Management' },
  { match: (p) => p === '/testing/microbiology', title: 'Microbiology Testing' },
  { match: (p) => p === '/testing/chemical-physical', title: 'Chemical & Physical Testing' },
  { match: (p) => p.startsWith('/testing/'), title: 'Test Result Detail' },
  { match: (p) => p === '/testing', title: 'Testing Overview' },
  { match: (p) => p === '/approvals/history', title: 'Approval History' },
  { match: (p) => p.startsWith('/approvals/'), title: 'Approval Review' },
  { match: (p) => p === '/approvals', title: 'Approvals' },
  { match: (p) => p === '/equipment/calibration', title: 'Calibration Management' },
  { match: (p) => p === '/equipment/maintenance', title: 'Maintenance Management' },
  { match: (p) => p.startsWith('/equipment/'), title: 'Equipment Detail' },
  { match: (p) => p === '/equipment', title: 'Equipment Inventory' },
  { match: (p) => p === '/reports/archive', title: 'Report Archive' },
  { match: (p) => p.startsWith('/reports/'), title: 'Report Detail' },
  { match: (p) => p === '/reports', title: 'Laboratory Reports' },
  { match: (p) => p === '/admin/users', title: 'User Management' },
  { match: (p) => p === '/admin/roles', title: 'Role Management' },
  { match: (p) => p === '/admin/master-data', title: 'Master Data' },
  { match: (p) => p === '/admin/audit-log', title: 'Audit Log' },
  { match: (p) => p === '/admin/notifications', title: 'Notification Center' },
];

function getPageTitle(pathname: string): string {
  const found = routeTitles.find((item) => item.match(pathname));
  return found ? found.title : 'LIMS BMI';
}

function getInitials(name: string): string {
  const parts = name
    .replace(/^(Dr\.|Ir\.|Mr\.|Mrs\.|Ms\.)\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Header() {
  const { toggle } = useSidebar();
  const { currentUser, currentRole, switchRole } = useRole();
  const { ssoIdentity, logout, simulateSessionExpiration } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    notificationService
      .getAll()
      .then((list) => {
        if (active) {
          setUnreadCount(list.filter((n) => !n.isRead).length);
        }
      })
      .catch(() => {
        // Ignore initial badge load error
      });
    return () => {
      active = false;
    };
  }, []);

  const pageTitle = getPageTitle(location.pathname);
  const currentRoleLabel =
    roles.find((r) => r.value === currentRole)?.label || currentRole;

  return (
    <header className="sticky top-0 z-10 h-16 bg-white shadow-sm border-b border-gray-200/80 px-4 md:px-6 flex items-center justify-between gap-4">
      {/* Left: Hamburger + Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={toggle}
          className="p-2 -ml-2 rounded-lg text-gray-600 hover:text-navy-800 hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/40"
          aria-label="Toggle sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h2 className="text-base md:text-lg font-semibold text-navy-800 truncate">
            {pageTitle}
          </h2>
        </div>
      </div>

      {/* Right: Search, Notifications, Role Switcher, User Avatar */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Cosmetic Search Input */}
        <div className="relative hidden md:block w-52 lg:w-64">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search samples, tests..."
            className="w-full h-9 pl-9 pr-3 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-700 placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all"
          />
        </div>

        {/* Notification Bell + Popover Panel */}
        <NotificationPanel onUnreadCountChange={setUnreadCount}>
          <button
            type="button"
            className="relative p-2 rounded-lg text-gray-600 hover:text-navy-800 hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/40"
            aria-label="Open notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center leading-none ring-2 ring-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
        </NotificationPanel>

        {/* Role Switcher Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs sm:text-sm font-medium text-navy-800 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/40"
            >
              <Shield className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span className="capitalize">{currentRoleLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="text-xs text-muted-foreground font-normal">
              Switch Demo Role
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {roles.map((role) => {
              const isSelected = currentRole === role.value;
              return (
                <DropdownMenuItem
                  key={role.value}
                  onClick={() => switchRole(role.value)}
                  className={cn(
                    'flex items-center justify-between cursor-pointer py-2',
                    isSelected && 'bg-teal-50 text-teal-800'
                  )}
                >
                  <div>
                    <div className="text-sm font-medium">{role.label}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {role.description}
                    </div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-teal-600 shrink-0" />}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User Avatar & SSO Session Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2.5 pl-2 border-l border-gray-200 rounded-md py-1 pr-1 hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/40"
            >
              <div className="w-8 h-8 rounded-full bg-navy-800 text-white text-xs font-semibold flex items-center justify-center shrink-0 ring-2 ring-teal-500/30">
                {getInitials(currentUser.name)}
              </div>
              <div className="hidden sm:flex flex-col items-start leading-tight">
                <span className="text-sm font-medium text-gray-900 truncate max-w-[130px]">
                  {currentUser.name}
                </span>
                <span className="inline-flex items-center w-fit px-1.5 py-0.2 rounded text-[10px] font-medium capitalize bg-teal-50 text-teal-700 border border-teal-200/70">
                  {currentUser.role}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 hidden sm:block" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{currentUser.name}</p>
                <p className="text-xs text-muted-foreground">{currentUser.email}</p>
                {ssoIdentity && (
                  <p className="text-[11px] text-teal-700 font-medium pt-0.5">
                    SSO Verified ({ssoIdentity.protocol.toUpperCase()})
                  </p>
                )}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                simulateSessionExpiration();
                navigate('/login');
              }}
              className="cursor-pointer text-amber-700 focus:text-amber-800"
            >
              <Clock className="mr-2 h-4 w-4" />
              Simulate Session Expiry
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={async () => {
                navigate('/login', { replace: true, state: null });
                await logout();
              }}
              className="cursor-pointer text-red-600 focus:text-red-700"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

export default Header;
