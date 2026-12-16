import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { ArrowLeft, CheckCircle2, RotateCcw } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import testingService, { type ApiTestResult } from '@/services/testingService';
import { formatDateTime } from '@/utils/helpers';
import { useRole } from '@/contexts/RoleContext';

type WorkflowActionType = 'submit' | 'verify' | 'return' | 'approve' | 'retest';

export default function TestResultDetail() {
  const { id } = useParams<{ id: string }>();
  const { hasPermission } = useRole();
  const [result, setResult] = useState<ApiTestResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [noteInput, setNoteInput] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    action: WorkflowActionType;
    label: string;
  } | null>(null);
  const [processing, setProcessing] = useState(false);

  const loadResult = async () => {
    if (!id) return;
    setLoading(true);
    setActionError(null);
    try {
      const res = await testingService.getById(id);
      setResult(res.data.data);
      setNoteInput(res.data.data.notes || '');
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResult();
  }, [id]);

  const handleConfirmStatus = async () => {
    if (!result || !confirmAction) return;
    setProcessing(true);
    setActionError(null);
    try {
      const comment = noteInput.trim() || confirmAction.label;
      if (confirmAction.action === 'submit') {
        await testingService.submit(result.id, comment);
      } else if (confirmAction.action === 'verify') {
        await testingService.verify(result.id, comment);
      } else if (confirmAction.action === 'return') {
        await testingService.returnResult(result.id, comment);
      } else if (confirmAction.action === 'approve') {
        await testingService.approve(result.id, comment);
      } else if (confirmAction.action === 'retest') {
        await testingService.requestRetest(result.id, comment);
      }
      await loadResult();
      setConfirmAction(null);
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setActionError(msg || 'Failed to process workflow action.');
      } else {
        setActionError('Failed to process workflow action.');
      }
      setConfirmAction(null);
    } finally {
      setProcessing(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!result) return;
    setSavingNotes(true);
    setActionError(null);
    try {
      const res = await testingService.update(result.id, { notes: noteInput });
      setResult(res.data.data);
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setActionError(msg || 'Failed to save notes.');
      }
    } finally {
      setSavingNotes(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-muted-foreground">Loading test result...</div>;
  }

  if (!result) {
    return (
      <div className="space-y-4">
        <PageHeader title="Test Result Not Found" />
        <Button variant="outline" asChild>
          <Link to="/testing">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Testing
          </Link>
        </Button>
      </div>
    );
  }

  const latestReviewer =
    result.approvals && result.approvals.length > 0
      ? result.approvals[result.approvals.length - 1]
      : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${result.parameter?.name ?? 'Test Result'} — ${result.sampleCode ?? ''}`}
        description={result.productName ?? ''}
        actions={
          <Button variant="outline" asChild>
            <Link to="/testing">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to Testing
            </Link>
          </Button>
        }
      />

      {actionError && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Test Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Parameter</span>
                <span className="font-medium">{result.parameter?.name ?? '—'}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Category</span>
                <span className="font-medium capitalize">{result.parameter?.category ?? '—'}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Method</span>
                <span className="font-medium">{result.method?.name || 'Standard Method'}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Unit</span>
                <span className="font-medium">{result.unit}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sample Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Sample Code</span>
                <Link to={`/samples/${result.sampleId}`} className="font-medium text-navy-700 hover:underline">
                  {result.sampleCode ?? '—'}
                </Link>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Product</span>
                <span className="font-medium">{result.productName ?? '—'}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Material Type</span>
                <span className="font-medium capitalize">{result.materialType ?? '—'}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Measured Result</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-4">
              <div>
                <p className="text-3xl font-bold text-navy-800">
                  {result.numericValue ?? result.textValue ?? '—'}{' '}
                  <span className="text-base font-normal text-muted-foreground">{result.unit}</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Specification: {result.specificationSnapshot?.standard_label || 'Configurable'}
                </p>
              </div>
              <StatusBadge status={result.evaluation} className="px-4 py-1 text-sm" />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Status & Review</CardTitle>
              <StatusBadge status={result.status} />
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Tested By</span>
                <span className="font-medium">{result.analyst || '—'}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Tested At</span>
                <span className="font-medium">
                  {result.testedAt ? formatDateTime(result.testedAt) : '—'}
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Equipment</span>
                <span className="font-medium">{result.equipment?.name || '—'}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Latest Reviewer</span>
                <span className="font-medium">{latestReviewer?.reviewer || '—'}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Workflow Actions</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {hasPermission('testing.create') &&
                ['draft', 'returned_by_supervisor', 'returned_by_manager'].includes(result.status) && (
                  <Button
                    onClick={() =>
                      setConfirmAction({ action: 'submit', label: 'Submit Result for Review' })
                    }
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4" /> Submit for Review
                  </Button>
                )}
              {hasPermission('approvals.verify') &&
                result.status === 'pending_supervisor_review' && (
                  <>
                    <Button
                      className="bg-teal-600 hover:bg-teal-700"
                      onClick={() =>
                        setConfirmAction({ action: 'verify', label: 'Verify Test Result' })
                      }
                    >
                      <CheckCircle2 className="mr-2 h-4 w-4" /> Verify
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() =>
                        setConfirmAction({ action: 'return', label: 'Return to Analyst' })
                      }
                    >
                      <RotateCcw className="mr-2 h-4 w-4" /> Return
                    </Button>
                  </>
                )}
              {hasPermission('approvals.approve') &&
                result.status === 'pending_manager_approval' && (
                  <>
                    <Button
                      className="bg-green-600 hover:bg-green-700"
                      onClick={() =>
                        setConfirmAction({ action: 'approve', label: 'Approve Test Result' })
                      }
                    >
                      <CheckCircle2 className="mr-2 h-4 w-4" /> Approve
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() =>
                        setConfirmAction({ action: 'retest', label: 'Request Retest' })
                      }
                    >
                      <RotateCcw className="mr-2 h-4 w-4" /> Request Retest
                    </Button>
                  </>
                )}
              {!['draft', 'returned_by_supervisor', 'returned_by_manager', 'pending_supervisor_review', 'pending_manager_approval'].includes(
                result.status
              ) && (
                <p className="text-xs text-muted-foreground">
                  No pending workflow actions for status "{result.status}".
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Analyst Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                rows={3}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Add laboratory observations..."
                disabled={result.status === 'approved' || !hasPermission('testing.edit')}
              />
              {result.status !== 'approved' && hasPermission('testing.edit') && (
                <Button size="sm" variant="outline" onClick={handleSaveNotes} disabled={savingNotes}>
                  {savingNotes ? 'Saving...' : 'Save Notes'}
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => !open && setConfirmAction(null)}
        title={confirmAction?.label || 'Confirm Action'}
        description={`Are you sure you want to ${confirmAction?.label.toLowerCase()} for ${result.sampleCode}?`}
        variant={confirmAction?.action === 'retest' ? 'destructive' : 'default'}
        onConfirm={handleConfirmStatus}
        loading={processing}
      />
    </div>
  );
}
