import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  Bell,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Database,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LucideIcon,
  Microscope,
  Package,
  Shield,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useRole } from '@/contexts/RoleContext';
import { useSidebar } from '@/contexts/SidebarContext';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types';

interface NavChild {
  label: string;
  path: string;
  end?: boolean;
  permission?: string;
}

interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  children?: NavChild[];
  alsoMatch?: string[];
  permission?: string;
}

interface NavGroup {
  title: string;
  roles?: UserRole[];
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    title: 'MAIN',
    items: [
      {
        label: 'Dashboard',
        path: '/dashboard',
        icon: LayoutDashboard,
        alsoMatch: ['/'],
      },
      {
        label: 'Samples',
        path: '/samples',
        icon: Package,
        permission: 'samples.view',
        children: [
          { label: 'Sample List', path: '/samples', end: true },
          { label: 'Register Sample', path: '/samples/register', permission: 'samples.create' },
        ],
      },
      {
        label: 'Testing',
        path: '/testing',
        icon: Microscope,
        permission: 'testing.view',
        children: [
          { label: 'Overview', path: '/testing', end: true },
          { label: 'Microbiology', path: '/testing/microbiology' },
          { label: 'Chemical & Physical', path: '/testing/chemical-physical' },
        ],
      },
      {
        label: 'Approvals',
        path: '/approvals',
        icon: ClipboardCheck,
        permission: 'approvals.view',
        children: [
          { label: 'Pending Review', path: '/approvals', end: true },
          { label: 'History', path: '/approvals/history' },
        ],
      },
    ],
  },
  {
    title: 'MANAGEMENT',
    items: [
      {
        label: 'Equipment',
        path: '/equipment',
        icon: Wrench,
        permission: 'equipment.view',
        children: [
          { label: 'Inventory', path: '/equipment', end: true },
          { label: 'Calibration', path: '/equipment/calibration' },
          { label: 'Maintenance', path: '/equipment/maintenance' },
        ],
      },
      {
        label: 'Reports',
        path: '/reports',
        icon: FileText,
        permission: 'reports.view',
        children: [
          { label: 'Reports List', path: '/reports', end: true },
          { label: 'Archive', path: '/reports/archive' },
        ],
      },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      {
        label: 'Users',
        path: '/admin/users',
        icon: Users,
        permission: 'users.view',
      },
      {
        label: 'Roles',
        path: '/admin/roles',
        icon: Shield,
        permission: 'roles.manage',
      },
      {
        label: 'Master Data',
        path: '/admin/master-data',
        icon: Database,
        permission: 'master_data.manage',
      },
      {
        label: 'Audit Log',
        path: '/admin/audit-log',
        icon: Activity,
        permission: 'audit.view',
      },
      {
        label: 'Notifications',
        path: '/admin/notifications',
        icon: Bell,
        permission: 'users.view',
      },
    ],
  },
];

function isPathUnder(pathname: string, basePath: string): boolean {
  if (pathname === basePath) return true;
  return basePath !== '/' && pathname.startsWith(`${basePath}/`);
}

function isItemActive(item: NavItem, pathname: string): boolean {
  if (item.alsoMatch?.includes(pathname)) return true;
  if (isPathUnder(pathname, item.path)) return true;
  if (item.children?.some((child) => isPathUnder(pathname, child.path))) return true;
  return false;
}

export default function Sidebar() {
  const { currentRole, hasPermission } = useRole();
  const { isOpen, close } = useSidebar();
  const location = useLocation();

  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    navGroups.forEach((group) => {
      group.items.forEach((item) => {
        if (item.children && isItemActive(item, location.pathname)) {
          initial[item.path] = true;
        }
      });
    });
    return initial;
  });

  useEffect(() => {
    setExpandedMenus((prev) => {
      const next = { ...prev };
      let changed = false;
      navGroups.forEach((group) => {
        group.items.forEach((item) => {
          if (item.children && isItemActive(item, location.pathname) && !next[item.path]) {
            next[item.path] = true;
            changed = true;
          }
        });
      });
      return changed ? next : prev;
    });
  }, [location.pathname]);

  const toggleSubmenu = (path: string) => {
    setExpandedMenus((prev) => ({
      ...prev,
      [path]: !prev[path],
    }));
  };

  const handleLinkClick = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      close();
    }
  };

  const visibleGroups = navGroups
    .filter((group) => !group.roles || group.roles.includes(currentRole))
    .map((group) => ({
      ...group,
      items: group.items
        .filter((item) => !item.permission || hasPermission(item.permission))
        .map((item) => ({
          ...item,
          children: item.children?.filter(
            (child) => !child.permission || hasPermission(child.permission)
          ),
        })),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden transition-opacity duration-300"
          onClick={close}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 w-64 h-screen bg-navy-800 text-white flex flex-col shadow-xl transition-transform duration-300 ease-in-out',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Logo Area */}
        <div className="flex items-center justify-between h-16 px-5 border-b border-navy-700 shrink-0">
          <NavLink
            to="/dashboard"
            onClick={handleLinkClick}
            className="flex items-center gap-3 focus:outline-none"
          >
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-teal-500/20 text-teal-400">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-white leading-tight">
                LIMS BMI
              </div>
              <div className="text-[11px] text-navy-200 leading-tight">
                Laboratory System
              </div>
            </div>
          </NavLink>
          <button
            type="button"
            onClick={close}
            className="lg:hidden p-1.5 rounded-md text-navy-200 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {visibleGroups.map((group) => (
            <div key={group.title}>
              <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-navy-300">
                {group.title}
              </div>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item, location.pathname);
                  const hasChildren = Boolean(item.children?.length);
                  const isExpanded = Boolean(expandedMenus[item.path]);

                  if (hasChildren && item.children) {
                    return (
                      <li key={item.path}>
                        <button
                          type="button"
                          onClick={() => toggleSubmenu(item.path)}
                          className={cn(
                            'w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors duration-150',
                            active
                              ? 'bg-navy-700 bg-white/10 text-white font-medium'
                              : 'text-navy-100 hover:bg-white/10 hover:text-white'
                          )}
                          aria-expanded={isExpanded}
                        >
                          <span className="flex items-center gap-3">
                            <Icon
                              className={cn(
                                'w-4 h-4 shrink-0',
                                active ? 'text-teal-400' : 'text-navy-300'
                              )}
                            />
                            <span>{item.label}</span>
                          </span>
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-navy-300 shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-navy-300 shrink-0" />
                          )}
                        </button>

                        <div
                          className={cn(
                            'overflow-hidden transition-all duration-200',
                            isExpanded ? 'max-h-60 opacity-100 mt-1' : 'max-h-0 opacity-0'
                          )}
                        >
                          <ul className="pl-4 ml-4 border-l border-navy-600/70 space-y-1 py-0.5">
                            {item.children.map((child) => (
                              <li key={child.path}>
                                <NavLink
                                  to={child.path}
                                  end={child.end}
                                  onClick={handleLinkClick}
                                  className={({ isActive }) =>
                                    cn(
                                      'flex items-center gap-2.5 px-3 py-2 rounded-md text-xs transition-colors duration-150',
                                      isActive
                                        ? 'bg-white/10 text-teal-300 font-medium'
                                        : 'text-navy-200 hover:bg-white/5 hover:text-white'
                                    )
                                  }
                                >
                                  {({ isActive }) => (
                                    <>
                                      <span
                                        className={cn(
                                          'w-1.5 h-1.5 rounded-full shrink-0',
                                          isActive ? 'bg-teal-400' : 'bg-navy-400'
                                        )}
                                      />
                                      <span>{child.label}</span>
                                    </>
                                  )}
                                </NavLink>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </li>
                    );
                  }

                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        onClick={handleLinkClick}
                        className={({ isActive }) => {
                          const isCurrent =
                            isActive || Boolean(item.alsoMatch?.includes(location.pathname));
                          return cn(
                            'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors duration-150',
                            isCurrent
                              ? 'bg-navy-700 bg-white/10 text-white font-medium'
                              : 'text-navy-100 hover:bg-white/10 hover:text-white'
                          );
                        }}
                      >
                        {({ isActive }) => {
                          const isCurrent =
                            isActive || Boolean(item.alsoMatch?.includes(location.pathname));
                          return (
                            <>
                              <Icon
                                className={cn(
                                  'w-4 h-4 shrink-0',
                                  isCurrent ? 'text-teal-400' : 'text-navy-300'
                                )}
                              />
                              <span>{item.label}</span>
                            </>
                          );
                        }}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-navy-700 text-xs text-navy-300 shrink-0">
          <div className="flex items-center justify-between">
            <span>PT BMI QC Lab</span>
            <span className="inline-flex items-center gap-1.5 text-teal-400">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
              v1.0
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
