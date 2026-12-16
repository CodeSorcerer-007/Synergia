import { History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormField, Input, SelectNative, Textarea } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/overlay';
import { formatDateTime } from '@/lib/formatters';
import { KANBAN_COLUMNS } from '@/components/workspace/plan/constants';

export function TaskInspectorDialog({
  selectedTask,
  onClose,
  canWrite,
  milestones,
  teamMembers,
  editState,
  onEditChange,
  onSaveTask,
  isSavingTask,
  comments,
  commentBody,
  onCommentBodyChange,
  onPostComment,
  isPostingComment,
  history,
}) {
  return (
    <Dialog open={Boolean(selectedTask)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{selectedTask?.title}</DialogTitle>
          <DialogDescription>
            Edit task details, assign team members, discuss progress, or inspect change history.
          </DialogDescription>
        </DialogHeader>

        {selectedTask ? (
          <div className="space-y-6">
            <form className="space-y-4" onSubmit={onSaveTask}>
              <FormField label="Task Title" htmlFor="inspector-title">
                <Input
                  id="inspector-title"
                  value={editState.title}
                  onChange={(e) => onEditChange('title', e.target.value)}
                  disabled={!canWrite}
                />
              </FormField>

              <FormField label="Description" htmlFor="inspector-desc">
                <Textarea
                  id="inspector-desc"
                  value={editState.description}
                  onChange={(e) => onEditChange('description', e.target.value)}
                  disabled={!canWrite}
                />
              </FormField>

              <div className="grid gap-3 sm:grid-cols-4">
                <FormField label="Status" htmlFor="inspector-status">
                  <SelectNative
                    id="inspector-status"
                    value={editState.status}
                    onChange={(e) => onEditChange('status', e.target.value)}
                    disabled={!canWrite}
                  >
                    {KANBAN_COLUMNS.map((c) => (
                      <option key={c.status} value={c.status}>
                        {c.label}
                      </option>
                    ))}
                  </SelectNative>
                </FormField>

                <FormField label="Priority" htmlFor="inspector-priority">
                  <SelectNative
                    id="inspector-priority"
                    value={editState.priority}
                    onChange={(e) => onEditChange('priority', e.target.value)}
                    disabled={!canWrite}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </SelectNative>
                </FormField>

                <FormField label="Milestone" htmlFor="inspector-ms">
                  <SelectNative
                    id="inspector-ms"
                    value={editState.milestoneId}
                    onChange={(e) => onEditChange('milestoneId', e.target.value)}
                    disabled={!canWrite}
                  >
                    <option value="">None</option>
                    {milestones.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </SelectNative>
                </FormField>

                <FormField label="Assignee" htmlFor="inspector-assignee">
                  <SelectNative
                    id="inspector-assignee"
                    value={editState.assigneeId}
                    onChange={(e) => onEditChange('assigneeId', e.target.value)}
                    disabled={!canWrite}
                  >
                    <option value="">Unassigned</option>
                    {teamMembers.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.displayName}
                      </option>
                    ))}
                  </SelectNative>
                </FormField>
              </div>

              {canWrite ? (
                <div className="flex justify-end">
                  <Button type="submit" size="sm" loading={isSavingTask}>
                    Save Task Changes
                  </Button>
                </div>
              ) : null}
            </form>

            <div className="grid gap-4 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-2">
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Task Comments
                </h3>
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {comments.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">No comments yet.</p>
                  ) : (
                    comments.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-2.5 text-xs"
                      >
                        <p className="font-semibold text-[var(--text-primary)]">
                          {c.authorDisplayName}
                        </p>
                        <p className="text-[var(--text-secondary)] mt-0.5">{c.content}</p>
                      </div>
                    ))
                  )}
                </div>

                {canWrite ? (
                  <form className="flex gap-2" onSubmit={onPostComment}>
                    <Input
                      value={commentBody}
                      onChange={(e) => onCommentBodyChange(e.target.value)}
                      placeholder="Add comment..."
                      aria-label="Add task comment"
                    />
                    <Button type="submit" size="sm" loading={isPostingComment}>
                      Send
                    </Button>
                  </form>
                ) : null}
              </div>

              <div className="space-y-3">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  <History className="h-3.5 w-3.5" aria-hidden="true" />
                  Change History
                </h3>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {history.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">No history entries yet.</p>
                  ) : (
                    history.map((h) => (
                      <div
                        key={h.id}
                        className="border-b border-[var(--border-hairline)] pb-1.5 text-xs"
                      >
                        <p className="font-medium text-[var(--text-primary)]">
                          {h.actorDisplayName} changed {h.fieldName}
                        </p>
                        <p className="font-mono text-[11px] text-[var(--text-muted)]">
                          {h.oldValue || 'none'} -&gt; {h.newValue || 'none'} ·{' '}
                          {formatDateTime(h.createdAt)}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
