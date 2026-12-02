import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Columns3, List, MessageSquare, Plus } from 'lucide-react';
import { api } from '@/lib/api/client';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/overlay';
import { useToast } from '@/components/feedback/Feedback';

const TASK_COLUMNS = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'IN_REVIEW', 'DONE'];

export function PlanTab({ workspaceId, milestones, members, canWrite }) {
  const { toast } = useToast();
  const qc = useQueryClient();

  const [viewMode, setViewMode] = useState('LIST');
  const [msTitle, setMsTitle] = useState('');
  const [msDesc, setMsDesc] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskMilestoneId, setTaskMilestoneId] = useState('NONE');
  const [taskPriority, setTaskPriority] = useState('MEDIUM');
  const [taskAssigneeId, setTaskAssigneeId] = useState('NONE');
  const [activeTask, setActiveTask] = useState(null);
  const [taskComment, setTaskComment] = useState('');

  const tasksQuery = useQuery({
    queryKey: ['workspaces', workspaceId, 'tasks'],
    queryFn: () => api.get(`/workspaces/${workspaceId}/tasks`),
  });

  const historyQuery = useQuery({
    queryKey: ['tasks', activeTask?.id, 'history'],
    queryFn: () => api.get(`/tasks/${activeTask.id}/history`),
    enabled: Boolean(activeTask?.id),
  });

  const commentsQuery = useQuery({
    queryKey: ['tasks', activeTask?.id, 'comments'],
    queryFn: () => api.get(`/tasks/${activeTask.id}/comments`),
    enabled: Boolean(activeTask?.id),
  });

  const refreshPlan = () => {
    qc.invalidateQueries({ queryKey: ['workspaces', workspaceId] });
  };

  const createMilestoneMutation = useMutation({
    mutationFn: () =>
      api.post(`/workspaces/${workspaceId}/milestones`, {
        title: msTitle,
        description: msDesc || null,
      }),
    onSuccess: () => {
      toast({ title: 'Milestone created', variant: 'success' });
      setMsTitle('');
      setMsDesc('');
      refreshPlan();
    },
    onError: (err) =>
      toast({ title: 'Create milestone failed', description: err.message, variant: 'danger' }),
  });

  const updateMilestoneMutation = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/milestones/${id}`, { status }),
    onSuccess: () => refreshPlan(),
    onError: (err) =>
      toast({ title: 'Update failed', description: err.message, variant: 'danger' }),
  });

  const createTaskMutation = useMutation({
    mutationFn: () =>
      api.post(`/workspaces/${workspaceId}/tasks`, {
        title: taskTitle,
        milestoneId: taskMilestoneId !== 'NONE' ? taskMilestoneId : null,
        priority: taskPriority,
        assigneeId: taskAssigneeId !== 'NONE' ? taskAssigneeId : null,
      }),
    onSuccess: () => {
      toast({ title: 'Task added', variant: 'success' });
      setTaskTitle('');
      refreshPlan();
    },
    onError: (err) =>
      toast({ title: 'Create task failed', description: err.message, variant: 'danger' }),
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, status, expectedVersion }) =>
      api.patch(`/tasks/${id}`, { status, expectedVersion }),
    onSuccess: (updated) => {
      refreshPlan();
      if (activeTask?.id === updated.id) setActiveTask(updated);
    },
    onError: (err) =>
      toast({ title: 'Task update failed', description: err.message, variant: 'danger' }),
  });

  const addTaskCommentMutation = useMutation({
    mutationFn: () => api.post(`/tasks/${activeTask.id}/comments`, { content: taskComment }),
    onSuccess: () => {
      setTaskComment('');
      qc.invalidateQueries({ queryKey: ['tasks', activeTask.id, 'comments'] });
    },
    onError: (err) =>
      toast({ title: 'Comment failed', description: err.message, variant: 'danger' }),
  });

  const tasks = tasksQuery.data ?? [];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Milestones ({milestones.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {canWrite && (
            <form
              className="grid gap-2 sm:grid-cols-12 items-end border-b border-[var(--border)] pb-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (msTitle.trim().length >= 2) createMilestoneMutation.mutate();
              }}
            >
              <div className="sm:col-span-4">
                <Label htmlFor="ms-title">New Milestone Title</Label>
                <Input
                  id="ms-title"
                  className="mt-1"
                  value={msTitle}
                  onChange={(e) => setMsTitle(e.target.value)}
                  placeholder="e.g. Pilot Readiness"
                />
              </div>
              <div className="sm:col-span-6">
                <Label htmlFor="ms-desc">Objective</Label>
                <Input
                  id="ms-desc"
                  className="mt-1"
                  value={msDesc}
                  onChange={(e) => setMsDesc(e.target.value)}
                  placeholder="Short outcome goal"
                />
              </div>
              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  className="w-full"
                  disabled={msTitle.trim().length < 2 || createMilestoneMutation.isPending}
                >
                  <Plus className="h-4 w-4" /> Add
                </Button>
              </div>
            </form>
          )}

          <div className="grid gap-3 md:grid-cols-3">
            {milestones.map((m) => (
              <div
                key={m.id}
                className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={statusToBadgeVariant(m.status)}>
                    {m.status?.replaceAll('_', ' ')}
                  </Badge>
                  <span className="text-xs font-semibold text-[var(--accent)]">
                    {m.progressPercent}%
                  </span>
                </div>
                <h3 className="font-semibold text-sm text-[var(--text)]">{m.title}</h3>
                {m.description && (
                  <p className="text-xs text-[var(--text-muted)]">{m.description}</p>
                )}
                <p className="text-xs text-[var(--text-muted)]">
                  {m.doneTasks}/{m.activeTasks} tasks done
                </p>
                {canWrite && (
                  <Select
                    value={m.status}
                    onValueChange={(status) => updateMilestoneMutation.mutate({ id: m.id, status })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PLANNED">Planned</SelectItem>
                      <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                      <SelectItem value="COMPLETED">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
          <CardTitle className="text-lg">Tasks ({tasks.length})</CardTitle>
          <div className="flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-1">
            <Button
              size="sm"
              variant={viewMode === 'LIST' ? 'default' : 'ghost'}
              onClick={() => setViewMode('LIST')}
            >
              <List className="h-3.5 w-3.5" /> List
            </Button>
            <Button
              size="sm"
              variant={viewMode === 'KANBAN' ? 'default' : 'ghost'}
              onClick={() => setViewMode('KANBAN')}
            >
              <Columns3 className="h-3.5 w-3.5" /> Board
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {canWrite && (
            <form
              className="grid gap-2 sm:grid-cols-12 items-end border-b border-[var(--border)] pb-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (taskTitle.trim().length >= 2) createTaskMutation.mutate();
              }}
            >
              <div className="sm:col-span-4">
                <Label htmlFor="task-title">New Task</Label>
                <Input
                  id="task-title"
                  className="mt-1"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Actionable engineering task…"
                />
              </div>
              <div className="sm:col-span-3">
                <Label>Milestone</Label>
                <Select value={taskMilestoneId} onValueChange={setTaskMilestoneId}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">No milestone</SelectItem>
                    {milestones.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label>Priority</Label>
                <Select value={taskPriority} onValueChange={setTaskPriority}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="URGENT">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label>Assignee</Label>
                <Select value={taskAssigneeId} onValueChange={setTaskAssigneeId}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Unassigned</SelectItem>
                    {members.map((m) => (
                      <SelectItem key={m.userId} value={m.userId}>
                        {m.displayName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-1">
                <Button
                  type="submit"
                  className="w-full"
                  disabled={taskTitle.trim().length < 2 || createTaskMutation.isPending}
                >
                  Add
                </Button>
              </div>
            </form>
          )}

          {viewMode === 'LIST' ? (
            <div className="space-y-2.5">
              {tasks.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-3"
                >
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => setActiveTask(t)}
                      className="text-left font-medium text-sm text-[var(--text)] hover:text-[var(--accent)]"
                    >
                      {t.title}
                    </button>
                    <p className="text-xs text-[var(--text-muted)]">
                      {t.priority} {t.milestoneTitle ? `· ${t.milestoneTitle}` : ''}{' '}
                      {t.assigneeDisplayName ? `· @${t.assigneeUsername}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {canWrite ? (
                      <Select
                        value={t.status}
                        onValueChange={(status) =>
                          updateTaskMutation.mutate({
                            id: t.id,
                            status,
                            expectedVersion: t.version,
                          })
                        }
                      >
                        <SelectTrigger className="h-8 w-36 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TASK_COLUMNS.map((st) => (
                            <SelectItem key={st} value={st}>
                              {st.replaceAll('_', ' ')}
                            </SelectItem>
                          ))}
                          <SelectItem value="CANCELLED">CANCELLED</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge variant={statusToBadgeVariant(t.status)}>{t.status}</Badge>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setActiveTask(t)}
                      aria-label={`Inspect task ${t.title}`}
                    >
                      <MessageSquare className="h-4 w-4 text-[var(--text-muted)]" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-5 overflow-x-auto">
              {TASK_COLUMNS.map((col) => {
                const colTasks = tasks.filter((t) => t.status === col);
                return (
                  <div
                    key={col}
                    className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-2.5 space-y-2 min-w-[180px]"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[var(--text)]">
                      <span>{col.replaceAll('_', ' ')}</span>
                      <Badge variant="outline">{colTasks.length}</Badge>
                    </div>
                    {colTasks.map((t) => (
                      <div
                        key={t.id}
                        className="rounded border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs space-y-1.5"
                      >
                        <button
                          type="button"
                          onClick={() => setActiveTask(t)}
                          className="text-left font-medium text-[var(--text)] hover:text-[var(--accent)]"
                        >
                          {t.title}
                        </button>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {t.priority} {t.assigneeUsername ? `· @${t.assigneeUsername}` : ''}
                        </p>
                        {canWrite && col !== 'DONE' && (
                          <button
                            type="button"
                            className="text-[11px] font-medium text-[var(--accent)] hover:underline"
                            onClick={() =>
                              updateTaskMutation.mutate({
                                id: t.id,
                                status: 'DONE',
                                expectedVersion: t.version,
                              })
                            }
                          >
                            Mark done →
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(activeTask)} onOpenChange={(o) => !o && setActiveTask(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{activeTask?.title}</DialogTitle>
          </DialogHeader>
          {activeTask && (
            <div className="mt-2 space-y-4 text-sm">
              <div className="flex flex-wrap gap-2">
                <Badge variant={statusToBadgeVariant(activeTask.status)}>{activeTask.status}</Badge>
                <Badge variant="outline">{activeTask.priority}</Badge>
                {activeTask.assigneeDisplayName && (
                  <Badge variant="accent">Assignee: {activeTask.assigneeDisplayName}</Badge>
                )}
              </div>
              {activeTask.description && (
                <p className="text-[var(--text-muted)]">{activeTask.description}</p>
              )}

              <div className="border-t border-[var(--border)] pt-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Task Comments
                </h3>
                <div className="mt-2 max-h-40 overflow-y-auto space-y-2">
                  {(commentsQuery.data ?? []).map((c) => (
                    <div key={c.id} className="rounded bg-[var(--bg)] p-2.5 text-xs">
                      <span className="font-semibold text-[var(--text)]">
                        {c.authorDisplayName}
                      </span>
                      <span className="ml-2 text-[var(--text-muted)]">
                        {formatDate(c.createdAt, { includeTime: true })}
                      </span>
                      <p className="mt-1 text-[var(--text)]">{c.content}</p>
                    </div>
                  ))}
                </div>
                {canWrite && (
                  <div className="mt-2 flex gap-2">
                    <Textarea
                      rows={2}
                      placeholder="Comment on this task…"
                      value={taskComment}
                      onChange={(e) => setTaskComment(e.target.value)}
                    />
                    <Button
                      size="sm"
                      disabled={!taskComment.trim() || addTaskCommentMutation.isPending}
                      onClick={() => addTaskCommentMutation.mutate()}
                    >
                      Post
                    </Button>
                  </div>
                )}
              </div>

              <div className="border-t border-[var(--border)] pt-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Change History
                </h3>
                <div className="mt-2 max-h-36 overflow-y-auto space-y-1 text-xs text-[var(--text-muted)]">
                  {(historyQuery.data ?? []).map((h) => (
                    <p key={h.id}>
                      <strong className="text-[var(--text)]">{h.actorDisplayName}</strong> changed{' '}
                      {h.fieldName}: {h.oldValue || '—'} → {h.newValue} (
                      {formatDate(h.createdAt, { includeTime: true })})
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
