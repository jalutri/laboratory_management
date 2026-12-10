import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { getTestResultById, updateTestResult, updateTestStatus } from '@/services/mockApi';
import { formatDateTime } from '@/utils/helpers';
import { useRole } from '@/contexts/RoleContext';
import type { TestResult, TestStatus } from '@/types';

export default function TestResultDetail() {
  const { id } = useParams<{ id: string }>();
  const { currentRole, currentUser } = useRole();
  const [result, setResult] = useState<TestResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [noteInput, setNoteInput] = useState('');
  const [confirmAction, setConfirmAction] = useState<{ status: TestStatus; label: string } | null>(
    null
  );
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getTestResultById(id)
      .then((data) => {
        setResult(data);
        setNoteInput(data.notes || '');
      })
      .catch(() => setResult(null))
      .finally(() => setLoading(false));
  }, [id]);

  const handleConfirmStatus = async () => {
    if (!result || !confirmAction) return;
    setProcessing(true);
    try {
      const updates: Partial<TestResult> = { status: confirmAction.status };
      if (confirmAction.status === 'reviewed') {
        updates.reviewedBy = currentUser.name;
        updates.reviewedAt = new Date().toISOString();
      } else if (confirmAction.status === 'approved') {
        updates.approvedBy = currentUser.name;
        updates.approvedAt = new Date().toISOString();
      }
      const updated = await updateTestResult(result.id, updates);
      setResult(updated);
      setConfirmAction(null);
    } finally {
      setProcessing(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!result) return;
    const updated = await updateTestResult(result.id, { notes: noteInput });
    setResult(updated);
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

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${result.testParameter.name} — ${result.sampleCode}`}
        description={result.productName}
        actions={
          <Button variant="outline" asChild>
            <Link to="/testing">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to Testing
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Test Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Parameter</span>
                <span className="font-medium">{result.testParameter.name}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Category</span>
                <span className="font-medium capitalize">{result.testParameter.category}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Method</span>
                <span className="font-medium">{result.testParameter.method || 'Standard Method'}</span>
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
                  {result.sampleCode}
                </Link>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Product</span>
                <span className="font-medium">{result.productName}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Material Type</span>
                <span className="font-medium capitalize">{result.materialType}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Measured Result</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <div>
                <p className="text-3xl font-bold text-navy-800">
                  {result.value} <span className="text-base font-normal text-muted-foreground">{result.unit}</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Specification: {result.specification || result.testParameter.specification?.standard || 'Configurable'}
                </p>
              </div>
              <StatusBadge status={result.result} className="px-4 py-1 text-sm" />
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
                <span className="font-medium">{result.testedBy}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Tested At</span>
                <span className="font-medium">{formatDateTime(result.testedAt)}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Reviewed By</span>
                <span className="font-medium">{result.reviewedBy || '—'}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Approved By</span>
                <span className="font-medium">{result.approvedBy || '—'}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Workflow Actions</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {currentRole === 'analyst' && result.status === 'in_progress' && (
                <Button onClick={() => setConfirmAction({ status: 'completed', label: 'Submit Result for Review' })}>
                  <CheckCircle2 className="mr-2 h-4 w-4" /> Submit for Review
                </Button>
              )}
              {(currentRole === 'supervisor' || currentRole === 'admin') &&
                (result.status === 'completed' || result.status === 'pending') && (
                  <>
                    <Button
                      className="bg-teal-600 hover:bg-teal-700"
                      onClick={() => setConfirmAction({ status: 'reviewed', label: 'Verify Test Result' })}
                    >
                      <CheckCircle2 className="mr-2 h-4 w-4" /> Verify
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setConfirmAction({ status: 'retest', label: 'Return for Retest' })}
                    >
                      <RotateCcw className="mr-2 h-4 w-4" /> Return / Retest
                    </Button>
                  </>
                )}
              {(currentRole === 'manager' || currentRole === 'admin') && (
                <>
                  <Button
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => setConfirmAction({ status: 'approved', label: 'Approve Test Result' })}
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4" /> Approve
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => setConfirmAction({ status: 'rejected', label: 'Reject Test Result' })}
                  >
                    <XCircle className="mr-2 h-4 w-4" /> Reject
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setConfirmAction({ status: 'retest', label: 'Request Retest' })}
                  >
                    <RotateCcw className="mr-2 h-4 w-4" /> Request Retest
                  </Button>
                </>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  const updated = await updateTestStatus(result.id, 'retest');
                  setResult(updated);
                }}
              >
                Mark Retest
              </Button>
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
              />
              <Button size="sm" variant="outline" onClick={handleSaveNotes}>
                Save Notes
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => !open && setConfirmAction(null)}
        title={confirmAction?.label || 'Confirm Action'}
        description={`Are you sure you want to ${confirmAction?.label.toLowerCase()} for ${result.sampleCode}?`}
        variant={confirmAction?.status === 'rejected' ? 'destructive' : 'default'}
        onConfirm={handleConfirmStatus}
        loading={processing}
      />
    </div>
  );
}
