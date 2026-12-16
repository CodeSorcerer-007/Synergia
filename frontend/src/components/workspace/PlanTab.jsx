import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Kanban, List, Plus, Search } from 'lucide-react';
import { api } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { Input, Label, SelectNative } from '@/components/ui/input';
import { Badge, Card, ProgressBar, statusToBadgeVariant } from '@/components/ui/primitives';
import { EmptyState, ErrorState, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { cn } from '@/lib/utils';
import { formatDate, humanizeToken } from '@/lib/formatters';
import { TaskKanbanBoard, TaskListView } from '@/components/workspace/plan/TaskViews';
import { TaskInspectorDialog } from '@/components/workspace/plan/TaskInspectorDialog';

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
  const [editState, setEditState] = useState({
    title: '',
    description: '',
    status: 'TODO',
    priority: 'MEDIUM',
    milestoneId: '',
    assigneeId: '',
  });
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

  if (milestonesQuery.isError || tasksQuery.isError) {
    return (
      <ErrorState
        title="Could not load workspace plan"
        message={milestonesQuery.error?.message || tasksQuery.error?.message}
        onRetry={() => {
          milestonesQuery.refetch();
          tasksQuery.refetch();
        }}
      />
    );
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
    setEditState({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      milestoneId: task.milestoneId || '',
      assigneeId: task.assigneeId || '',
    });
  };

  return (
    <div className="space-y-6">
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
                  className="w-full sm:w-56"
                />
              </div>
              <Input
                type="date"
                aria-label="Milestone target date"
                value={milestoneDue}
                onChange={(e) => setMilestoneDue(e.target.value)}
                className="w-full sm:w-36"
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
                aria-pressed={viewMode === 'list'}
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
                aria-pressed={viewMode === 'board'}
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
            <div className="relative w-full sm:w-auto">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <Input
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Filter tasks..."
                aria-label="Filter tasks"
                className="pl-8 w-full sm:w-44"
              />
            </div>

            {workspace.canWriteCollaboration ? (
              <form
                className="flex flex-wrap items-center gap-2 w-full sm:w-auto"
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
                  className="w-full sm:w-52"
                />
                {milestones.length > 0 ? (
                  <SelectNative
                    aria-label="Task milestone"
                    value={taskMilestoneId}
                    onChange={(e) => setTaskMilestoneId(e.target.value)}
                    className="w-full sm:w-36"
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

        {viewMode === 'list' ? (
          <TaskListView
            tasks={filteredTasks}
            canWrite={workspace.canWriteCollaboration}
            onSelectTask={openTaskInspector}
            onStatusChange={(task, nextStatus) =>
              updateTaskMutation.mutate({
                id: task.id,
                payload: { status: nextStatus, expectedVersion: task.version },
              })
            }
          />
        ) : (
          <TaskKanbanBoard
            tasks={filteredTasks}
            allTasks={allTasks}
            canWrite={workspace.canWriteCollaboration}
            draggedTaskId={draggedTaskId}
            dropTargetCol={dropTargetCol}
            onDragStart={setDraggedTaskId}
            onDragOverCol={setDropTargetCol}
            onDragLeaveCol={(status) => {
              if (dropTargetCol === status) setDropTargetCol(null);
            }}
            onDropOnCol={(taskObj, nextStatus) => {
              setDropTargetCol(null);
              if (taskObj && taskObj.status !== nextStatus) {
                updateTaskMutation.mutate({
                  id: taskObj.id,
                  payload: { status: nextStatus, expectedVersion: taskObj.version },
                });
              }
              setDraggedTaskId(null);
            }}
            onSelectTask={openTaskInspector}
          />
        )}
      </section>

      <TaskInspectorDialog
        selectedTask={selectedTask}
        onClose={() => setSelectedTask(null)}
        canWrite={workspace.canWriteCollaboration}
        milestones={milestones}
        teamMembers={teamMembers}
        editState={editState}
        onEditChange={(field, val) => setEditState((prev) => ({ ...prev, [field]: val }))}
        onSaveTask={(e) => {
          e.preventDefault();
          if (!selectedTask) return;
          updateTaskMutation.mutate({
            id: selectedTask.id,
            payload: {
              title: editState.title.trim(),
              description: editState.description,
              status: editState.status,
              priority: editState.priority,
              milestoneId: editState.milestoneId || null,
              clearMilestone: !editState.milestoneId,
              assigneeId: editState.assigneeId || null,
              clearAssignee: !editState.assigneeId,
              expectedVersion: selectedTask.version,
            },
          });
        }}
        isSavingTask={updateTaskMutation.isPending}
        comments={taskCommentsQuery.data || []}
        commentBody={commentBody}
        onCommentBodyChange={setCommentBody}
        onPostComment={(e) => {
          e.preventDefault();
          if (!selectedTask || !commentBody.trim()) return;
          postTaskCommentMutation.mutate({ id: selectedTask.id, content: commentBody.trim() });
        }}
        isPostingComment={postTaskCommentMutation.isPending}
        history={taskHistoryQuery.data || []}
      />
    </div>
  );
}
