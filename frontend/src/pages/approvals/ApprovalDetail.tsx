import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  RotateCcw,
  RefreshCw,
  FlaskConical,
  Package,
  ShieldCheck,
  MessageSquare,
  History,
  Loader2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import * as mockApi from '@/services/mockApi';
import { useRole } from '@/contexts/RoleContext';
import { formatDateTime, formatStatus } from '@/utils/helpers';
import type { ApprovalAction, ApprovalRecord, TestResult, UserRole } from '@/types';

interface ActionConfig {
  action: ApprovalAction;
  label: string;
  confirmTitle: string;
  confirmDescription: string;
  variant: 'default' | 'destructive';
}

const ACTION_CONFIGS: Record<ApprovalAction, ActionConfig> = {
  verify: {
    action: 'verify',
    label: 'Verify & Forward',
    confirmTitle: 'Verify & Forward Result',
    confirmDescription:
      'Are you sure you want to verify this test result and forward it to the Manager for final approval?',
    variant: 'default',
  },
  return: {
    action: 'return',
    label: 'Return to Analyst',
    confirmTitle: 'Return to Analyst',
    confirmDescription:
      'Are you sure you want to return this test result to the Analyst for revision?',
    variant: 'default',
  },
  approve: {
    action: 'approve',
    label: 'Approve',
    confirmTitle: 'Approve Test Result',
    confirmDescription:
      'Are you sure you want to give final approval for this test result?',
    variant: 'default',
  },
  reject: {
    action: 'reject',
    label: 'Reject',
    confirmTitle: 'Reject Test Result',
    confirmDescription:
      'Are you sure you want to reject this test result? This will mark the approval as rejected.',
    variant: 'destructive',
  },
  request_retest: {
    action: 'request_retest',
    label: 'Request Retest',
    confirmTitle: 'Request Retest',
    confirmDescription:
      'Are you sure you want to request a retest for this sample parameter?',
    variant: 'default',
  },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getActionTextStyle(action: ApprovalAction): string {
  switch (action) {
    case 'verify':
      return 'text-blue-600';
    case 'approve':
      return 'text-green-600';
    case 'return':
      return 'text-orange-600';
    case 'reject':
      return 'text-red-600';
    case 'request_retest':
      return 'text-amber-600';
    default:
      return 'text-muted-foreground';
  }
}

function getActionBadgeStyle(action: ApprovalAction): string {
  switch (action) {
    case 'verify':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'approve':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'return':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'reject':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'request_retest':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
}

function getRoleBadgeStyle(role: UserRole): string {
  switch (role) {
    case 'supervisor':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'manager':
      return 'bg-purple-100 text-purple-800 border-purple-200';
    case 'analyst':
      return 'bg-sky-100 text-sky-800 border-sky-200';
    case 'admin':
      return 'bg-slate-100 text-slate-800 border-slate-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
}

function inferMaterialType(
  record: ApprovalRecord,
  testResult: TestResult | null
): string {
  if (testResult?.materialType) {
    return formatStatus(testResult.materialType);
  }
  const product = record.productName.toLowerCase();
  if (
    product.includes('shrimp') ||
    product.includes('prawn') ||
    product.includes('vannamei')
  ) {
    return 'Shrimp';
  }
  if (product.includes('crab') || product.includes('swimming')) {
    return 'Crab';
  }
  if (
    product.includes('fish') ||
    product.includes('tuna') ||
    product.includes('salmon') ||
    product.includes('tilapia') ||
    product.includes('snapper') ||
    product.includes('mackerel')
  ) {
    return 'Fish';
  }
  return 'Seafood Product';
}

function formatSpecification(
  record: ApprovalRecord,
  testResult: TestResult | null
): string {
  if (testResult?.specification) {
    return testResult.specification;
  }
  const spec = testResult?.testParameter?.specification;
  if (spec) {
    const parts: string[] = [];
    if (spec.min !== undefined && spec.max !== undefined) {
      parts.push(`${spec.min} – ${spec.max} ${record.unit}`);
    } else if (spec.max !== undefined) {
      parts.push(`Max ${spec.max} ${record.unit}`);
    } else if (spec.min !== undefined) {
      parts.push(`Min ${spec.min} ${record.unit}`);
    }
    if (spec.standard) {
      parts.push(`(${spec.standard})`);
    }
    if (parts.length > 0) return parts.join(' ');
  }
  return `Compliance check: ${record.result.toUpperCase()}`;
}

export default function ApprovalDetail() {
  const { id } = useParams<{ id: string }>();
  const { currentRole } = useRole();

  const [record, setRecord] = useState<ApprovalRecord | null>(null);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [comment, setComment] = useState('');
  const [pendingAction, setPendingAction] = useState<ApprovalAction | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchApproval = useCallback(async () => {
    if (!id) {
      setError('Invalid approval record ID.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const approval = await mockApi.getApprovalById(id);
      setRecord(approval);

      if (approval.testResultId) {
        try {
          const linkedResult = await mockApi.getTestResultById(
            approval.testResultId
          );
          setTestResult(linkedResult);
        } catch {
          setTestResult(null);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load approval details.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchApproval();
  }, [fetchApproval]);

  const chronologicalComments = useMemo(() => {
    if (!record?.comments) return [];
    return [...record.comments].sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [record]);

  const reverseChronologicalHistory = useMemo(() => {
    if (!record?.history) return [];
    return [...record.history].sort(
      (a, b) =>
        new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime()
    );
  }, [record]);

  const canSupervisorAct =
    record?.status === 'pending_supervisor' && currentRole === 'supervisor';
  const canManagerAct =
    record?.status === 'pending_manager' && currentRole === 'manager';

  const handleActionClick = (action: ApprovalAction) => {
    if (!comment.trim()) return;
    setActionError(null);
    setPendingAction(action);
    setConfirmOpen(true);
  };

  const handleConfirmAction = async () => {
    if (!id || !pendingAction || !comment.trim()) return;

    setIsSubmitting(true);
    setActionError(null);
    setSuccessMessage(null);
    try {
      await mockApi.processApproval(id, pendingAction, comment.trim());
      setConfirmOpen(false);
      setComment('');
      setSuccessMessage(
        `Action "${ACTION_CONFIGS[pendingAction].label}" processed successfully.`
      );
      await fetchApproval();
    } catch (err) {
      setConfirmOpen(false);
      setActionError(
        err instanceof Error ? err.message : 'Failed to process approval action.'
      );
    } finally {
      setIsSubmitting(false);
      setPendingAction(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading approval record...</span>
        </div>
      </div>
    );
  }

  if (error || !record) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Approval Record Not Found"
          actions={
            <Button variant="outline" size="sm" asChild>
              <Link to="/approvals">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Approvals
              </Link>
            </Button>
          }
        />
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <AlertCircle className="h-10 w-10 text-destructive" />
            <h2 className="text-lg font-semibold">Unable to Load Record</h2>
            <p className="text-sm text-muted-foreground">
              {error || 'The requested approval record could not be found.'}
            </p>
            <Button asChild className="mt-2">
              <Link to="/approvals">Return to Approval List</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const activeDialogConfig = pendingAction
    ? ACTION_CONFIGS[pendingAction]
    : null;

  return (
    <div className="space-y-6">
      {/* PageHeader with sample code and back button */}
      <PageHeader
        title={`Approval Review: ${record.sampleCode}`}
        description={`${record.productName} — ${record.testParameter}`}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/approvals">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Approvals
            </Link>
          </Button>
        }
      />

      {/* Feedback Messages */}
      {successMessage && (
        <div className="flex items-center gap-2 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {actionError && (
        <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Two-column layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-5">
          {/* Card: Test Result */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <FlaskConical className="h-4 w-4 text-primary" />
                Test Result
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Test Parameter
                </p>
                <p className="mt-1 text-lg font-semibold text-foreground">
                  {record.testParameter}
                </p>
              </div>

              <Separator />

              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Measured Value
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-4xl font-bold tracking-tight text-foreground">
                      {record.value}
                    </span>
                    <span className="text-base font-medium text-muted-foreground">
                      {record.unit}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Result
                  </p>
                  <StatusBadge
                    status={record.result}
                    className="px-3.5 py-1 text-sm font-semibold uppercase"
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Specification</span>
                  <span className="text-right font-medium text-foreground">
                    {formatSpecification(record, testResult)}
                  </span>
                </div>
                {testResult?.testParameter?.method && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Test Method</span>
                    <span className="text-right font-medium text-foreground">
                      {testResult.testParameter.method}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Test Result ID</span>
                  <span className="font-mono text-xs text-foreground">
                    {record.testResultId}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Submitted By</span>
                  <span className="font-medium text-foreground">
                    {record.submittedBy}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Submitted Date</span>
                  <span className="text-foreground">
                    {formatDateTime(record.submittedAt)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card: Sample Information */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Package className="h-4 w-4 text-primary" />
                Sample Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between py-1">
                <span className="text-muted-foreground">Sample Code</span>
                <span className="font-mono font-semibold text-foreground">
                  {record.sampleCode}
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between py-1">
                <span className="text-muted-foreground">Product Name</span>
                <span className="text-right font-medium text-foreground">
                  {record.productName}
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between py-1">
                <span className="text-muted-foreground">Material Type</span>
                <Badge variant="outline" className="capitalize">
                  {inferMaterialType(record, testResult)}
                </Badge>
              </div>
              {record.currentReviewer && (
                <>
                  <Separator />
                  <div className="flex items-center justify-between py-1">
                    <span className="text-muted-foreground">
                      Current Reviewer
                    </span>
                    <span className="font-medium text-foreground">
                      {record.currentReviewer}
                    </span>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6 lg:col-span-7">
          {/* Card: Current Status */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Current Status
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Workflow stage (Analyst → Supervisor → Manager)
              </p>
              <StatusBadge
                status={record.status}
                className="w-fit px-4 py-1.5 text-sm font-semibold"
              />
            </CardContent>
          </Card>

          {/* Card: Review Actions */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Review Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {canSupervisorAct || canManagerAct ? (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="review-comment">
                      Review Comment <span className="text-destructive">*</span>
                    </Label>
                    <Textarea
                      id="review-comment"
                      placeholder="Enter your review notes, verification remarks, or reason for decision..."
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      disabled={isSubmitting}
                    />
                    {!comment.trim() && (
                      <p className="text-xs text-muted-foreground">
                        A review comment is required before performing any
                        action.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3 pt-1">
                    {canSupervisorAct && (
                      <>
                        <Button
                          type="button"
                          onClick={() => handleActionClick('verify')}
                          disabled={!comment.trim() || isSubmitting}
                          className="bg-green-600 text-white hover:bg-green-700"
                        >
                          <CheckCircle2 className="mr-2 h-4 w-4" />
                          Verify & Forward
                        </Button>
                        <Button
                          type="button"
                          onClick={() => handleActionClick('return')}
                          disabled={!comment.trim() || isSubmitting}
                          className="bg-orange-500 text-white hover:bg-orange-600"
                        >
                          <RotateCcw className="mr-2 h-4 w-4" />
                          Return to Analyst
                        </Button>
                      </>
                    )}

                    {canManagerAct && (
                      <>
                        <Button
                          type="button"
                          onClick={() => handleActionClick('approve')}
                          disabled={!comment.trim() || isSubmitting}
                          className="bg-green-600 text-white hover:bg-green-700"
                        >
                          <CheckCircle2 className="mr-2 h-4 w-4" />
                          Approve
                        </Button>
                        <Button
                          type="button"
                          onClick={() => handleActionClick('reject')}
                          disabled={!comment.trim() || isSubmitting}
                          className="bg-red-600 text-white hover:bg-red-700"
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          Reject
                        </Button>
                        <Button
                          type="button"
                          onClick={() => handleActionClick('request_retest')}
                          disabled={!comment.trim() || isSubmitting}
                          className="bg-yellow-500 text-white hover:bg-yellow-600"
                        >
                          <RefreshCw className="mr-2 h-4 w-4" />
                          Request Retest
                        </Button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <div className="rounded-md border border-dashed bg-muted/40 px-4 py-4 text-sm text-muted-foreground">
                  {record.status === 'pending_supervisor' ? (
                    <span>
                      This record is awaiting verification by a{' '}
                      <strong className="text-foreground">Supervisor</strong>.
                      Your current role (
                      <span className="capitalize">{currentRole}</span>) has
                      read-only access at this stage.
                    </span>
                  ) : record.status === 'pending_manager' ? (
                    <span>
                      This record is awaiting final approval by a{' '}
                      <strong className="text-foreground">Manager</strong>. Your
                      current role (
                      <span className="capitalize">{currentRole}</span>) has
                      read-only access at this stage.
                    </span>
                  ) : (
                    <span>
                      This approval workflow has concluded with status{' '}
                      <strong className="text-foreground">
                        {formatStatus(record.status)}
                      </strong>
                      . No further review actions are available.
                    </span>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Card: Review Comments (chronological) */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between text-base">
                <span className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-primary" />
                  Review Comments
                </span>
                <Badge variant="secondary">
                  {chronologicalComments.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {chronologicalComments.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No review comments recorded yet.
                </p>
              ) : (
                <ScrollArea
                  className={
                    chronologicalComments.length > 3 ? 'h-72 pr-3' : 'pr-1'
                  }
                >
                  <div className="space-y-4">
                    {chronologicalComments.map((item) => (
                      <div
                        key={item.id}
                        className="flex gap-3 rounded-lg border bg-card p-3.5"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                          {getInitials(item.userName)}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-foreground">
                                {item.userName}
                              </span>
                              <Badge
                                variant="outline"
                                className={`text-[11px] capitalize ${getRoleBadgeStyle(item.userRole)}`}
                              >
                                {item.userRole}
                              </Badge>
                              <span
                                className={`text-xs font-semibold capitalize ${getActionTextStyle(item.action)}`}
                              >
                                {formatStatus(item.action)}
                              </span>
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {formatDateTime(item.createdAt)}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap text-sm text-foreground/90">
                            {item.comment}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>

          {/* Card: Approval History (timeline, most recent at top) */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <History className="h-4 w-4 text-primary" />
                Approval History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {reverseChronologicalHistory.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No approval history entries yet.
                </p>
              ) : (
                <div className="relative pl-6">
                  {/* Vertical timeline line */}
                  <div className="absolute left-[9px] top-2 bottom-2 w-px bg-border" />

                  <div className="space-y-6">
                    {reverseChronologicalHistory.map((entry, idx) => (
                      <div key={entry.id} className="relative">
                        {/* Timeline dot */}
                        <span
                          className={`absolute -left-6 top-1.5 flex h-[19px] w-[19px] items-center justify-center rounded-full border-2 bg-background ${
                            idx === 0
                              ? 'border-primary'
                              : 'border-muted-foreground/40'
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              idx === 0
                                ? 'bg-primary'
                                : 'bg-muted-foreground/50'
                            }`}
                          />
                        </span>

                        <div className="space-y-1.5 rounded-lg border bg-muted/20 p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge
                                variant="outline"
                                className={`text-xs font-semibold ${getActionBadgeStyle(entry.action)}`}
                              >
                                {formatStatus(entry.action)}
                              </Badge>
                              <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                                <span>{formatStatus(entry.fromStatus)}</span>
                                <ArrowRight className="h-3 w-3" />
                                <span className="text-foreground">
                                  {formatStatus(entry.toStatus)}
                                </span>
                              </span>
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {formatDateTime(entry.performedAt)}
                            </span>
                          </div>

                          <p className="text-xs text-muted-foreground">
                            Performed by{' '}
                            <span className="font-medium text-foreground">
                              {entry.performedBy}
                            </span>{' '}
                            (
                            <span className="capitalize">
                              {entry.performedByRole}
                            </span>
                            )
                          </p>

                          {entry.comment && (
                            <p className="mt-1 text-sm text-foreground/90">
                              "{entry.comment}"
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {activeDialogConfig && (
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={(open) => {
            if (!isSubmitting) {
              setConfirmOpen(open);
              if (!open) setPendingAction(null);
            }
          }}
          title={activeDialogConfig.confirmTitle}
          description={activeDialogConfig.confirmDescription}
          confirmLabel={activeDialogConfig.label}
          variant={activeDialogConfig.variant}
          loading={isSubmitting}
          onConfirm={handleConfirmAction}
        />
      )}
    </div>
  );
}
