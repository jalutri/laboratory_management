import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  FlaskConical,
  Loader2,
  Lock,
  LogIn,
  Mail,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { MOCK_LIMS_USERS } from '@/services/ssoService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types';

const ROLE_OPTIONS: { value: UserRole; label: string; scope: string }[] = [
  { value: 'analyst', label: 'Laboratory Analyst', scope: 'Sample registration & lab testing' },
  { value: 'supervisor', label: 'Laboratory Supervisor', scope: 'Test verification & equipment' },
  { value: 'manager', label: 'QA/QC Manager', scope: 'Final approvals & lab reports' },
  { value: 'admin', label: 'System Administrator', scope: 'Users, RBAC, master data & audit' },
  { value: 'viewer', label: 'Viewer', scope: 'Read-only laboratory visibility' },
];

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

export default function Login() {
  const {
    isAuthenticated,
    sessionStatus,
    isAuthenticating,
    authError,
    loginWithCredentials,
    clearAuthError,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);

  const fromPath =
    (location.state as { from?: string; expired?: boolean } | null)?.from || '/dashboard';
  const isExpiredRedirect =
    sessionStatus === 'expired' ||
    Boolean((location.state as { expired?: boolean } | null)?.expired);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(fromPath, { replace: true });
    }
  }, [isAuthenticated, fromPath, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    const result = await loginWithCredentials(email, password);
    if (result.success) {
      navigate(fromPath, { replace: true });
    }
  };

  const handleQuickFill = (role: UserRole) => {
    const demoUser = MOCK_LIMS_USERS[role];
    setSelectedRole(role);
    setEmail(demoUser.email);
    setPassword('Password123!');
    if (authError) clearAuthError();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-900 via-navy-800 to-slate-900 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        {/* Brand Header */}
        <div className="text-center text-white space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-500/20 text-teal-400 ring-1 ring-teal-400/30">
            <FlaskConical className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">LIMS BMI</h1>
          <p className="text-sm text-navy-200">
            PT Bumi Menara Internusa — QA/QC Laboratory Information Management System
          </p>
        </div>

        {/* Main Login Card */}
        <Card className="border-0 shadow-2xl">
          <CardHeader className="space-y-1 text-center pb-4">
            <CardTitle className="text-xl text-navy-800">Sign In</CardTitle>
            <CardDescription>
              Enter your LIMS email and password to access your account
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {(authError || isExpiredRedirect) && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <div className="flex-1">
                  <p className="font-medium">
                    {isExpiredRedirect && !authError
                      ? 'Session Expired'
                      : 'Authentication Error'}
                  </p>
                  <p className="text-xs mt-0.5 text-red-700">
                    {authError ||
                      'Your session has expired. Please sign in again.'}
                  </p>
                </div>
                {authError && (
                  <button
                    type="button"
                    onClick={clearAuthError}
                    className="text-xs font-medium text-red-700 hover:underline"
                  >
                    Dismiss
                  </button>
                )}
              </div>
            )}

            {/* Email & Password Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-medium text-gray-700">
                  Email Address
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="name@bmi.co.id"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setSelectedRole(null);
                    }}
                    disabled={isAuthenticating}
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs font-medium text-gray-700">
                  Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isAuthenticating}
                    className="pl-9 pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-gray-700"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={isAuthenticating || !email.trim() || !password}
                className="w-full bg-navy-800 hover:bg-navy-700 text-white h-11 text-sm font-semibold shadow-sm"
              >
                {isAuthenticating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <LogIn className="mr-2 h-4 w-4 text-teal-400" />
                    Sign In
                  </>
                )}
              </Button>
            </form>

            {/* Quick-Fill Demo Accounts */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  Demo Accounts (click to auto-fill)
                </p>
                <span className="text-[11px] text-muted-foreground">
                  Password: <code className="font-mono text-gray-700">Password123!</code>
                </span>
              </div>
              <div className="space-y-1.5">
                {ROLE_OPTIONS.map((roleOpt) => {
                  const user = MOCK_LIMS_USERS[roleOpt.value];
                  const isSelected = selectedRole === roleOpt.value;
                  return (
                    <button
                      key={roleOpt.value}
                      type="button"
                      disabled={isAuthenticating}
                      onClick={() => handleQuickFill(roleOpt.value)}
                      className={cn(
                        'w-full flex items-center justify-between gap-3 rounded-lg border p-2 text-left transition-all',
                        isSelected
                          ? 'border-teal-500 bg-teal-50/60 ring-1 ring-teal-500/30'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={cn(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                            isSelected
                              ? 'bg-navy-800 text-white'
                              : 'bg-slate-100 text-navy-800'
                          )}
                        >
                          {getInitials(user.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-gray-900 truncate">
                              {user.name}
                            </span>
                            <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium bg-navy-50 text-navy-700 border border-navy-200/70">
                              {roleOpt.label}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {user.email} • {roleOpt.scope}
                          </p>
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="h-4 w-4 shrink-0 text-teal-600" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
