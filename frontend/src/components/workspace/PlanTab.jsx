import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  GripVertical,
  History,
  Kanban,
  List,
  Plus,
  Search,
} from 'lucide-react';
import { api } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { FormField, Input, Label, SelectNative, Textarea } from '@/components/ui/input';
import { Badge, Card, ProgressBar, statusToBadgeVariant } from '@/components/ui/primitives';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/overlay';
import { EmptyState, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { cn } from '@/lib/utils';
import { formatDate, formatDateTime, humanizeToken } from '@/lib/formatters';

const KANBAN_COLUMNS = [
  { status: 'TODO', label: 'To Do', hint: 'Not started yet' },
  { status: 'IN_PROGRESS', label: 'In Progress', hint: 'Working on it' },
  { status: 'BLOCKED', label: 'Blocked', hint: 'Needs help' },
  { status: 'IN_REVIEW', label: 'In Review', hint: 'Ready to check' },
  { status: 'DONE', label: 'Done', hint: 'Finished' },
];

export function PlanTab({ workspace }) {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState('list');
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDue, setMilestoneDue] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskMilestoneId, setTaskMilestoneId] = useState('');
  const [taskPriority, setTaskPriority] = useState('MEDIUM');
  const [searchFilter, setSearchFilter] = useState('');
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dropTargetCol, setDropTargetCol] = useState(null);

  const [selectedTask, setSelectedTask] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editStatus, setEditStatus] = useState('TODO');
  const [editPriority, setEditPriority] = useState('MEDIUM');
  const [editMilestoneId, setEditMilestoneId] = useState('');
  const [editAssigneeId, setEditAssigneeId] = useState('');
  const [commentBody, setCommentBody] = useState('');

  const milestonesQuery = useQuery({
    queryKey: ['workspace-milestones', workspace.id],
    queryFn: () => api.get(`/workspaces/${workspace.id}/milestones`),
  });

  const tasksQuery = useQuery({
    queryKey: ['workspace-tasks', workspace.id],
    queryFn: () => api.get(`/workspaces/${workspace.id}/tasks`),
  });

  const taskCommentsQuery = useQuery({
    queryKey: ['task-comments', selectedTask?.id],
    queryFn: () => api.get(`/tasks/${selectedTask.id}/comments`),
    enabled: Boolean(selectedTask?.id),
  });

  const taskHistoryQuery = useQuery({
    queryKey: ['task-history', selectedTask?.id],
    queryFn: () => api.get(`/tasks/${selectedTask.id}/history`),
    enabled: Boolean(selectedTask?.id),
  });

  const invalidatePlan = () => {
    queryClient.invalidateQueries({ queryKey: ['workspace-milestones', workspace.id] });
    queryClient.invalidateQueries({ queryKey: ['workspace-tasks', workspace.id] });
    queryClient.invalidateQueries({ queryKey: ['workspace', workspace.id] });
  };

  const createMilestoneMutation = useMutation({
    mutationFn: (payload) => api.post(`/workspaces/${workspace.id}/milestones`, payload),
    onSuccess: () => {
      setMilestoneTitle('');
      setMilestoneDue('');
      notify({ title: 'Milestone created', tone: 'success' });
      invalidatePlan();
    },
    onError: (err) => {
      notify({ title: 'Could not add milestone', description: err.message, tone: 'danger' });
    },
  });

  const updateMilestoneMutation = useMutation({
    mutationFn: ({ id, payload }) => api.patch(`/milestones/${id}`, payload),
    onSuccess: () => {
      notify({ title: 'Milestone updated', tone: 'success' });
      invalidatePlan();
    },
    onError: (err) => {
      notify({ title: 'Could not update milestone', description: err.message, tone: 'danger' });
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: (payload) => api.post(`/workspaces/${workspace.id}/tasks`, payload),
    onSuccess: () => {
      setTaskTitle('');
      notify({ title: 'Task added', tone: 'success' });
      invalidatePlan();
    },
    onError: (err) => {
      notify({ title: 'Could not add task', description: err.message, tone: 'danger' });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, payload }) => api.patch(`/tasks/${id}`, payload),
    onSuccess: (updated) => {
      notify({ title: 'Task updated', tone: 'success' });
      if (selectedTask?.id === updated.id) {
        setSelectedTask(updated);
      }
      invalidatePlan();
      queryClient.invalidateQueries({ queryKey: ['task-history', updated.id] });
    },
    onError: (err) => {
      notify({ title: 'Task update failed', description: err.message, tone: 'danger' });
    },
  });

  const postTaskCommentMutation = useMutation({
    mutationFn: ({ id, content }) => api.post(`/tasks/${id}/comments`, { content }),
    onSuccess: (_, vars) => {
      setCommentBody('');
      queryClient.invalidateQueries({ queryKey: ['task-comments', vars.id] });
    },
    onError: (err) => {
      notify({ title: 'Comment failed', description: err.message, tone: 'danger' });
    },
  });

  if (milestonesQuery.isLoading || tasksQuery.isLoading) {
    return <PageSkeleton rows={3} />;
  }

  const milestones = milestonesQuery.data || [];
  const allTasks = tasksQuery.data || [];
  const filteredTasks = searchFilter.trim()
    ? allTasks.filter((t) =>
        `${t.title} ${t.milestoneTitle || ''} ${t.assigneeDisplayName || ''}`
          .toLowerCase()
          .includes(searchFilter.trim().toLowerCase())
      )
    : allTasks;

  const teamMembers = workspace.team?.activeMembers || [];

  const openTaskInspector = (task) => {
    setSelectedTask(task);
    setEditTitle(task.title);
    setEditDesc(task.description || '');
    setEditStatus(task.status);
    setEditPriority(task.priority);
    setEditMilestoneId(task.milestoneId || '');
    setEditAssigneeId(task.assigneeId || '');
  };

  return (
    <div className="space-y-6">
      {/* Milestones Strip */}
      <section className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Milestones</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Group workspace tasks into deliverable checkpoints with automatic completion tracking.
            </p>
          </div>

          {workspace.canWriteCollaboration ? (
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (milestoneTitle.trim().length < 2) return;
                createMilestoneMutation.mutate({
                  title: milestoneTitle.trim(),
                  dueAt: milestoneDue ? new Date(milestoneDue).toISOString() : null,
                });
              }}
            >
              <div>
                <Label htmlFor="new-milestone-title" className="sr-only">
                  New Milestone Title
                </Label>
                <Input
                  id="new-milestone-title"
                  aria-label="New Milestone Title"
                  placeholder="New milestone title..."
                  value={milestoneTitle}
                  onChange={(e) => setMilestoneTitle(e.target.value)}
                  className="w-52 sm:w-64"
                />
              </div>
              <Input
                type="date"
                aria-label="Milestone target date"
                value={milestoneDue}
                onChange={(e) => setMilestoneDue(e.target.value)}
                className="w-36"
              />
              <Button type="submit" size="sm" loading={createMilestoneMutation.isPending}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add
              </Button>
            </form>
          ) : null}
        </div>

        {milestones.length === 0 ? (
          <EmptyState
            title="No milestones defined"
            description="Create a first milestone to track progress toward your team's deliverable."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {milestones.map((ms) => (
              <Card key={ms.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{ms.title}</h3>
                  {workspace.canWriteCollaboration ? (
                    <SelectNative
                      aria-label={`Status for milestone ${ms.title}`}
                      value={ms.status}
                      onChange={(e) =>
                        updateMilestoneMutation.mutate({
                          id: ms.id,
                          payload: { status: e.target.value },
                        })
                      }
                      className="h-6 w-auto text-[11px] py-0 px-2"
                    >
                      <option value="PLANNED">Planned</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="COMPLETED">Completed</option>
                    </SelectNative>
                  ) : (
                    <Badge variant={statusToBadgeVariant(ms.status)}>
                      {humanizeToken(ms.status)}
                    </Badge>
                  )}
                </div>
                <ProgressBar value={ms.progressPercent} label={ms.title} />
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)] tnum">
                  <span>
                    {ms.doneTasks}/{ms.activeTasks} tasks ({ms.progressPercent}%)
                  </span>
                  {ms.dueAt ? (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" aria-hidden="true" />
                      {formatDate(ms.dueAt)}
                    </span>
                  ) : null}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Tasks Toolbar + Add Task */}
      <section className="space-y-4 border-t border-[var(--border-hairline)] pt-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Tasks</h2>
            <Badge variant="outline" className="tnum">
              {filteredTasks.length}
            </Badge>
            <div className="inline-flex rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5 ml-2">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium cursor-pointer',
                  viewMode === 'list'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                )}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('board')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium cursor-pointer',
                  viewMode === 'board'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                )}
              >
                <Kanban className="h-3.5 w-3.5" aria-hidden="true" />
                Board
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <Input
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Filter tasks..."
                aria-label="Filter tasks"
                className="pl-8 w-44"
              />
            </div>

            {workspace.canWriteCollaboration ? (
              <form
                className="flex flex-wrap items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (taskTitle.trim().length < 2) return;
                  createTaskMutation.mutate({
                    title: taskTitle.trim(),
                    milestoneId: taskMilestoneId || null,
                    priority: taskPriority,
                  });
                }}
              >
                <Input
                  id="new-task-input"
                  aria-label="New Task"
                  placeholder="New task title..."
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="w-48 sm:w-56"
                />
                {milestones.length > 0 ? (
                  <SelectNative
                    aria-label="Task milestone"
                    value={taskMilestoneId}
                    onChange={(e) => setTaskMilestoneId(e.target.value)}
                    className="w-36"
                  >
                    <option value="">No milestone</option>
                    {milestones.map((ms) => (
                      <option key={ms.id} value={ms.id}>
                        {ms.title}
                      </option>
                    ))}
                  </SelectNative>
                ) : null}
                <SelectNative
                  aria-label="Task priority"
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value)}
                  className="w-28"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </SelectNative>
                <Button type="submit" size="sm" loading={createTaskMutation.isPending}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add
                </Button>
              </form>
            ) : null}
          </div>
        </div>

        {/* List View vs Kanban Drag-and-Drop Board */}
        {viewMode === 'list' ? (
          filteredTasks.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
              title="No tasks yet"
              description="Add a task above to break down your milestones and track ownership."
            />
          ) : (
            <Card>
              <div className="divide-y divide-[var(--border-hairline)]">
                {filteredTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between hover:bg-[var(--bg-subtle)]/50 transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => openTaskInspector(task)}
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
                      {workspace.canWriteCollaboration ? (
                        <SelectNative
                          aria-label={`Change status for ${task.title}`}
                          value={task.status}
                          onChange={(e) =>
                            updateTaskMutation.mutate({
                              id: task.id,
                              payload: {
                                status: e.target.value,
                                expectedVersion: task.version,
                              },
                            })
                          }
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
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => openTaskInspector(task)}
                      >
                        Details
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )
        ) : (
          <div className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-5">
            {KANBAN_COLUMNS.map((col) => {
              const colTasks = filteredTasks.filter((t) => t.status === col.status);
              const isDropActive = dropTargetCol === col.status;
              return (
                <div
                  key={col.status}
                  onDragOver={(e) => {
                    if (!workspace.canWriteCollaboration) return;
                    e.preventDefault();
                    setDropTargetCol(col.status);
                  }}
                  onDragLeave={() => {
                    if (dropTargetCol === col.status) setDropTargetCol(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDropTargetCol(null);
                    const id = e.dataTransfer.getData('text/plain') || draggedTaskId;
                    const taskObj = allTasks.find((t) => t.id === id);
                    if (taskObj && taskObj.status !== col.status) {
                      updateTaskMutation.mutate({
                        id: taskObj.id,
                        payload: { status: col.status, expectedVersion: taskObj.version },
                      });
                    }
                    setDraggedTaskId(null);
                  }}
                  className={cn(
                    'flex min-h-[260px] flex-col gap-2.5 rounded-[var(--radius-lg)] border p-3 transition-colors',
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
                        draggable={workspace.canWriteCollaboration}
                        onDragStart={(e) => {
                          setDraggedTaskId(task.id);
                          e.dataTransfer.setData('text/plain', task.id);
                        }}
                        className="rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 shadow-[var(--shadow-xs)] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <button
                            type="button"
                            onClick={() => openTaskInspector(task)}
                            className="text-left text-xs font-semibold leading-snug text-[var(--text-primary)] hover:text-[var(--accent)] cursor-pointer"
                          >
                            {task.title}
                          </button>
                          {workspace.canWriteCollaboration ? (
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
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Rich Task Inspector Modal */}
      <Dialog
        open={Boolean(selectedTask)}
        onOpenChange={(open) => {
          if (!open) setSelectedTask(null);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedTask?.title}</DialogTitle>
            <DialogDescription>
              Edit task details, assign team members, discuss progress, or inspect change history.
            </DialogDescription>
          </DialogHeader>

          {selectedTask ? (
            <div className="space-y-6">
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  updateTaskMutation.mutate({
                    id: selectedTask.id,
                    payload: {
                      title: editTitle.trim(),
                      description: editDesc,
                      status: editStatus,
                      priority: editPriority,
                      milestoneId: editMilestoneId || null,
                      clearMilestone: !editMilestoneId,
                      assigneeId: editAssigneeId || null,
                      clearAssignee: !editAssigneeId,
                      expectedVersion: selectedTask.version,
                    },
                  });
                }}
              >
                <FormField label="Task Title" htmlFor="inspector-title">
                  <Input
                    id="inspector-title"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    disabled={!workspace.canWriteCollaboration}
                  />
                </FormField>

                <FormField label="Description" htmlFor="inspector-desc">
                  <Textarea
                    id="inspector-desc"
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    disabled={!workspace.canWriteCollaboration}
                  />
                </FormField>

                <div className="grid gap-3 sm:grid-cols-4">
                  <FormField label="Status" htmlFor="inspector-status">
                    <SelectNative
                      id="inspector-status"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      disabled={!workspace.canWriteCollaboration}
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
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value)}
                      disabled={!workspace.canWriteCollaboration}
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
                      value={editMilestoneId}
                      onChange={(e) => setEditMilestoneId(e.target.value)}
                      disabled={!workspace.canWriteCollaboration}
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
                      value={editAssigneeId}
                      onChange={(e) => setEditAssigneeId(e.target.value)}
                      disabled={!workspace.canWriteCollaboration}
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

                {workspace.canWriteCollaboration ? (
                  <div className="flex justify-end">
                    <Button type="submit" size="sm" loading={updateTaskMutation.isPending}>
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
                    {(taskCommentsQuery.data || []).length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">No comments yet.</p>
                    ) : (
                      (taskCommentsQuery.data || []).map((c) => (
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

                  {workspace.canWriteCollaboration ? (
                    <form
                      className="flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!commentBody.trim()) return;
                        postTaskCommentMutation.mutate({
                          id: selectedTask.id,
                          content: commentBody.trim(),
                        });
                      }}
                    >
                      <Input
                        value={commentBody}
                        onChange={(e) => setCommentBody(e.target.value)}
                        placeholder="Add comment..."
                        aria-label="Add task comment"
                      />
                      <Button type="submit" size="sm" loading={postTaskCommentMutation.isPending}>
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
                    {(taskHistoryQuery.data || []).length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">No history entries yet.</p>
                    ) : (
                      (taskHistoryQuery.data || []).map((h) => (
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
    </div>
  );
}
