import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Switch,
} from '@/components/ui/primitives';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/overlay';
import {
  EmptyState,
  ErrorState,
  InlineAlert,
  PageSkeleton,
  useToast,
} from '@/components/feedback/Feedback';
import { formatDateTime, humanizeToken } from '@/lib/formatters';
import { SettingsNav } from '@/pages/settings/SettingsNav';

export function NotificationsPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [unreadOnly, setUnreadOnly] = useState(false);

  const feedQuery = useQuery({
    queryKey: ['notifications', 'feed', unreadOnly],
    queryFn: () => api.get(`/notifications?unreadOnly=${unreadOnly}&size=25`),
  });

  const prefsQuery = useQuery({
    queryKey: ['notifications', 'prefs'],
    queryFn: () => api.get('/notifications/preferences'),
  });

  const markReadMutation = useMutation({
    mutationFn: (id) => api.post(`/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => api.post('/notifications/read-all'),
    onSuccess: () => {
      notify({ title: 'All notifications marked read', tone: 'info' });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const updatePrefMutation = useMutation({
    mutationFn: (payload) => api.patch('/notifications/preferences', payload),
    onSuccess: () => {
      notify({ title: 'Preferences saved', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'prefs'] });
    },
    onError: (err) =>
      notify({ title: 'Could not update preference', description: err.message, tone: 'danger' }),
  });

  const feed = feedQuery.data?.notifications?.content || [];
  const prefs = prefsQuery.data || [];

  return (
    <div className="synergia-container py-10 max-w-4xl space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Notifications &amp; Delivery Preferences
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Real-time alerts for workspace mentions, application clarifications, and rubric reviews.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={markAllMutation.isPending}
          onClick={() => markAllMutation.mutate()}
        >
          <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Mark all read
        </Button>
      </header>

      <SettingsNav active="notifications" />

      <Tabs defaultValue="inbox">
        <TabsList>
          <TabsTrigger value="inbox">
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            Inbox ({feedQuery.data?.unreadCount || 0} unread)
          </TabsTrigger>
          <TabsTrigger value="prefs">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Preferences
          </TabsTrigger>
        </TabsList>

        <TabsContent value="inbox" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-1.5">
              <button
                type="button"
                aria-pressed={!unreadOnly}
                onClick={() => setUnreadOnly(false)}
                className={`rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  !unreadOnly
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                All Alerts
              </button>
              <button
                type="button"
                aria-pressed={unreadOnly}
                onClick={() => setUnreadOnly(true)}
                className={`rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  unreadOnly
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                Unread Only
              </button>
            </div>
          </div>

          {feedQuery.isLoading ? (
            <PageSkeleton rows={2} />
          ) : feedQuery.isError ? (
            <ErrorState
              title="Could not load notifications"
              message={feedQuery.error?.message}
              onRetry={() => feedQuery.refetch()}
            />
          ) : feed.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-5 w-5" aria-hidden="true" />}
              title={unreadOnly ? 'No unread notifications' : 'Your notification inbox is empty'}
              description="Updates from applications, workspaces, and challenge evaluations appear here."
            />
          ) : (
            <Card>
              <div className="divide-y divide-[var(--border-hairline)]">
                {feed.map((n) => (
                  <div
                    key={n.id}
                    className={`flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
                      !n.readAt ? 'bg-[var(--accent-soft)]/30' : ''
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {!n.readAt ? (
                          <>
                            <span
                              className="h-2 w-2 rounded-full bg-[var(--accent)]"
                              aria-hidden="true"
                            />
                            <span className="sr-only">Unread notification</span>
                          </>
                        ) : null}
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {n.title}
                        </p>
                        <Badge variant="outline">{humanizeToken(n.category)}</Badge>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">{n.body}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {formatDateTime(n.createdAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {n.actionUrl ? (
                        <Button asChild size="xs" variant="outline">
                          <Link to={n.actionUrl}>Open</Link>
                        </Button>
                      ) : null}
                      {!n.readAt ? (
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          onClick={() => markReadMutation.mutate(n.id)}
                        >
                          Mark read
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="prefs">
          <Card>
            <CardHeader>
              <CardTitle>Notification Category Channels</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--border-hairline)]">
              {prefsQuery.isLoading ? (
                <PageSkeleton rows={2} />
              ) : prefsQuery.isError ? (
                <ErrorState
                  title="Could not load notification preferences"
                  message={prefsQuery.error?.message}
                  onRetry={() => prefsQuery.refetch()}
                />
              ) : null}
              {prefs.map((p) => (
                <div
                  key={p.category}
                  className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0 text-sm"
                >
                  <div>
                    <p className="font-medium text-[var(--text-primary)]">
                      {humanizeToken(p.category)}
                    </p>
                  </div>
                  <div className="flex items-center gap-6 text-xs">
                    <label className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <span>In-App</span>
                      <Switch
                        aria-label={`In-app notifications for ${humanizeToken(p.category)}`}
                        checked={p.inAppEnabled}
                        onCheckedChange={(checked) =>
                          updatePrefMutation.mutate({
                            category: p.category,
                            inAppEnabled: checked,
                            emailEnabled: p.emailEnabled,
                          })
                        }
                      />
                    </label>
                    <label className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <span>Email</span>
                      <Switch
                        aria-label={`Email notifications for ${humanizeToken(p.category)}`}
                        checked={p.emailEnabled}
                        onCheckedChange={(checked) =>
                          updatePrefMutation.mutate({
                            category: p.category,
                            inAppEnabled: p.inAppEnabled,
                            emailEnabled: checked,
                          })
                        }
                      />
                    </label>
                  </div>
                </div>
              ))}
              {!prefsQuery.isLoading && !prefsQuery.isError && prefs.length === 0 ? (
                <InlineAlert
                  tone="info"
                  title="Default channels active"
                  description="All security, clarification, and workspace notifications are enabled."
                />
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
