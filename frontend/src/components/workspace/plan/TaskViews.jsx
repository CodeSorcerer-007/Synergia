import { CheckCircle2, GripVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SelectNative } from '@/components/ui/input';
import { Badge, Card, statusToBadgeVariant } from '@/components/ui/primitives';
import { EmptyState } from '@/components/feedback/Feedback';
import { cn } from '@/lib/utils';
import { humanizeToken } from '@/lib/formatters';
import { KANBAN_COLUMNS } from '@/components/workspace/plan/constants';

export function TaskListView({ tasks, canWrite, onSelectTask, onStatusChange }) {
  if (tasks.length === 0) {
    return (
      <EmptyState
        icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
        title="No tasks yet"
        description="Add a task above to break down your milestones and track ownership."
      />
    );
  }

  return (
    <Card>
      <div className="divide-y divide-[var(--border-hairline)]">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between hover:bg-[var(--bg-subtle)]/50 transition-colors"
          >
            <div className="min-w-0 space-y-0.5">
              <button
                type="button"
                onClick={() => onSelectTask(task)}
                className="text-left text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent)] cursor-pointer"
              >
                {task.title}
              </button>
              <p className="text-xs text-[var(--text-muted)]">
                {task.milestoneTitle || 'Backlog'}
                {task.assigneeDisplayName
                  ? ` · Assigned to ${task.assigneeDisplayName}`
                  : ' · Unassigned'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusToBadgeVariant(task.priority)}>
                {humanizeToken(task.priority)}
              </Badge>
              {canWrite ? (
                <SelectNative
                  aria-label={`Change status for ${task.title}`}
                  value={task.status}
                  onChange={(e) => onStatusChange(task, e.target.value)}
                  className="h-7 w-auto text-xs py-0 px-2"
                >
                  {KANBAN_COLUMNS.map((c) => (
                    <option key={c.status} value={c.status}>
                      {c.label}
                    </option>
                  ))}
                </SelectNative>
              ) : (
                <Badge variant={statusToBadgeVariant(task.status)}>
                  {humanizeToken(task.status)}
                </Badge>
              )}
              <Button type="button" variant="ghost" size="xs" onClick={() => onSelectTask(task)}>
                Details
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function TaskKanbanBoard({
  tasks,
  allTasks,
  canWrite,
  draggedTaskId,
  dropTargetCol,
  onDragStart,
  onDragOverCol,
  onDragLeaveCol,
  onDropOnCol,
  onSelectTask,
}) {
  return (
    <div
      className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-5 md:overflow-visible"
      role="region"
      aria-label="Kanban task board"
    >
      {KANBAN_COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.status);
        const isDropActive = dropTargetCol === col.status;
        return (
          <div
            key={col.status}
            onDragOver={(e) => {
              if (!canWrite) return;
              e.preventDefault();
              onDragOverCol(col.status);
            }}
            onDragLeave={() => onDragLeaveCol(col.status)}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData('text/plain') || draggedTaskId;
              const taskObj = allTasks.find((t) => t.id === id);
              onDropOnCol(taskObj, col.status);
            }}
            className={cn(
              'flex w-[268px] shrink-0 snap-start min-h-[240px] flex-col gap-2.5 rounded-[var(--radius-lg)] border p-3 transition-colors md:w-auto md:min-h-[260px]',
              isDropActive
                ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50'
                : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]/65'
            )}
          >
            <div className="flex items-center justify-between text-xs font-semibold">
              <div>
                <span className="text-[var(--text-primary)]">{col.label}</span>
                <span className="ml-1.5 text-[11px] font-normal text-[var(--text-muted)]">
                  {col.hint}
                </span>
              </div>
              <Badge variant="outline" className="tnum">
                {colTasks.length}
              </Badge>
            </div>

            <div className="space-y-2">
              {colTasks.map((task) => (
                <div
                  key={task.id}
                  draggable={canWrite}
                  onDragStart={(e) => {
                    onDragStart(task.id);
                    e.dataTransfer.setData('text/plain', task.id);
                  }}
                  className="rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 shadow-[var(--shadow-xs)] space-y-2"
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectTask(task)}
                      className="text-left text-xs font-semibold leading-snug text-[var(--text-primary)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      {task.title}
                    </button>
                    {canWrite ? (
                      <GripVertical
                        className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] cursor-grab"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-[var(--text-muted)]">
                    <Badge variant={statusToBadgeVariant(task.priority)}>
                      {humanizeToken(task.priority)}
                    </Badge>
                    <span>{task.assigneeDisplayName || 'Unassigned'}</span>
                  </div>

                  {canWrite ? (
                    <SelectNative
                      aria-label={`Move "${task.title}" to column`}
                      value={task.status}
                      onChange={(e) => onDropOnCol(task, e.target.value)}
                      className="h-7 text-[11px] py-0 px-2"
                    >
                      {KANBAN_COLUMNS.map((opt) => (
                        <option key={opt.status} value={opt.status}>
                          {opt.label}
                        </option>
                      ))}
                    </SelectNative>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
