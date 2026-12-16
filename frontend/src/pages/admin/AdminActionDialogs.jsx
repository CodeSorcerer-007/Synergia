import { ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormField, SelectNative, Textarea } from '@/components/ui/input';
import {
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/overlay';

export function AdminActionDialogs({
  resolveTarget,
  resolveAction,
  resolveNotes,
  onResolveActionChange,
  onResolveNotesChange,
  onCloseResolve,
  onSubmitResolve,
  isResolving,
  confirmDecision,
  rejectReason,
  onRejectReasonChange,
  onCloseConfirm,
  onSubmitReject,
  onConfirmUserStatus,
  isDecidingChallenge,
  isUpdatingUser,
}) {
  return (
    <>
      <Dialog open={Boolean(resolveTarget)} onOpenChange={(o) => !o && onCloseResolve()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Resolve Moderation Report</DialogTitle>
            <DialogDescription>
              Select an audited outcome for report #{resolveTarget?.id?.slice(0, 8)}.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={onSubmitResolve}>
            <FormField label="Moderation Action" htmlFor="rep-action">
              <SelectNative
                id="rep-action"
                value={resolveAction}
                onChange={(e) => onResolveActionChange(e.target.value)}
              >
                <option value="DISMISS">Dismiss Report</option>
                <option value="REQUEST_CHANGES">Request Changes</option>
                <option value="HIDE_CONTENT">Hide Reported Content</option>
                <option value="RESTRICT_ACCOUNT">Restrict Account (Revokes Sessions)</option>
                <option value="ESCALATE">Escalate to Platform Admin</option>
              </SelectNative>
            </FormField>
            <FormField label="Audit Resolution Notes" htmlFor="rep-notes" required>
              <Textarea
                id="rep-notes"
                required
                minLength={5}
                value={resolveNotes}
                onChange={(e) => onResolveNotesChange(e.target.value)}
                placeholder="Document specific policy findings and follow-up obligations..."
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onCloseResolve}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={
                  resolveAction === 'HIDE_CONTENT' || resolveAction === 'RESTRICT_ACCOUNT'
                    ? 'danger'
                    : 'primary'
                }
                loading={isResolving}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Execute Action
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={confirmDecision?.kind === 'challenge-reject'}
        onOpenChange={(o) => !o && onCloseConfirm()}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{confirmDecision?.title}</DialogTitle>
            <DialogDescription>{confirmDecision?.desc}</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={onSubmitReject}>
            <FormField label="Moderation Feedback Note" htmlFor="reject-challenge-note">
              <Textarea
                id="reject-challenge-note"
                value={rejectReason}
                onChange={(e) => onRejectReasonChange(e.target.value)}
                placeholder="Explain what needs clarification or correction before resubmission..."
                maxLength={600}
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onCloseConfirm}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" loading={isDecidingChallenge}>
                Confirm Rejection
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDecision?.kind === 'user-status' || confirmDecision?.kind === 'user-role'}
        onOpenChange={(o) => !o && onCloseConfirm()}
        title={confirmDecision?.title}
        description={confirmDecision?.desc}
        confirmLabel={confirmDecision?.kind === 'user-role' ? 'Update Role' : 'Confirm Action'}
        variant={confirmDecision?.kind === 'user-role' ? 'primary' : 'danger'}
        loading={isUpdatingUser}
        onConfirm={onConfirmUserStatus}
      />
    </>
  );
}
