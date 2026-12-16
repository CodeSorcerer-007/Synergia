import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, GitBranch, PackageCheck } from 'lucide-react';
import { api } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { Checkbox, FormField, Input, SelectNative, Textarea } from '@/components/ui/input';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import {
  EmptyState,
  ErrorState,
  InlineAlert,
  PageSkeleton,
  useToast,
} from '@/components/feedback/Feedback';
import { formatDateTime, humanizeToken } from '@/lib/formatters';
import { safeExternalHref } from '@/lib/utils';

export function DeliverablesTab({ workspace }) {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [itemType, setItemType] = useState('PROTOTYPE');
  const [itemTitle, setItemTitle] = useState('Primary Deliverable Package');
  const [extensionRequested, setExtensionRequested] = useState(false);
  const [extensionReason, setExtensionReason] = useState('');

  const submissionsQuery = useQuery({
    queryKey: ['workspace-submissions', workspace.id],
    queryFn: () => api.get(`/workspaces/${workspace.id}/submissions`),
  });

  const submitMutation = useMutation({
    mutationFn: (payload) => api.post(`/workspaces/${workspace.id}/submissions`, payload),
    onSuccess: () => {
      setTitle('');
      setSummary('');
      setDemoUrl('');
      setRepoUrl('');
      setExtensionRequested(false);
      setExtensionReason('');
      notify({
        title: 'Deliverable version submitted',
        description: 'Reviewers and challenge managers can now inspect and evaluate this package.',
        tone: 'success',
      });
      queryClient.invalidateQueries({ queryKey: ['workspace-submissions', workspace.id] });
    },
    onError: (err) => {
      notify({ title: 'Submission failed', description: err.message, tone: 'danger' });
    },
  });

  if (submissionsQuery.isLoading) return <PageSkeleton rows={2} />;
  if (submissionsQuery.isError) {
    return (
      <ErrorState
        title="Could not load submissions"
        message={submissionsQuery.error?.message}
        onRetry={() => submissionsQuery.refetch()}
      />
    );
  }
  const submissions = submissionsQuery.data || [];

  return (
    <div className="space-y-6">
      {workspace.canSubmitDeliverables ? (
        <Card>
          <CardHeader>
            <CardTitle>Submit Work for Review</CardTitle>
            <p className="text-xs text-[var(--text-muted)]">
              Summarize what your team built and attach links or proof. You can always upload a
              newer version if reviewers request changes.
            </p>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim() || !summary.trim()) return;
                submitMutation.mutate({
                  title: title.trim(),
                  summary: summary.trim(),
                  demoUrl: demoUrl.trim() || null,
                  repoUrl: repoUrl.trim() || null,
                  extensionRequested,
                  extensionReason: extensionRequested ? extensionReason.trim() || null : null,
                  items: [
                    {
                      itemType,
                      title: itemTitle.trim() || title.trim(),
                      description: summary.trim(),
                      externalUrl: demoUrl.trim() || repoUrl.trim() || null,
                      attachmentId: null,
                    },
                  ],
                });
              }}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Submission Title" htmlFor="sub-title" required>
                  <Input
                    id="sub-title"
                    required
                    minLength={3}
                    placeholder="Release v1"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </FormField>

                <div className="grid gap-3 grid-cols-2">
                  <FormField label="Primary Artifact Type" htmlFor="sub-item-type">
                    <SelectNative
                      id="sub-item-type"
                      value={itemType}
                      onChange={(e) => setItemType(e.target.value)}
                    >
                      <option value="PROTOTYPE">Prototype</option>
                      <option value="REPOSITORY">Repository</option>
                      <option value="DOCUMENT">Documentation</option>
                      <option value="REPORT">Benchmark Report</option>
                      <option value="DEMO">Live Demo</option>
                      <option value="DATASET">Dataset</option>
                    </SelectNative>
                  </FormField>
                  <FormField label="Artifact Label" htmlFor="sub-item-title">
                    <Input
                      id="sub-item-title"
                      value={itemTitle}
                      onChange={(e) => setItemTitle(e.target.value)}
                    />
                  </FormField>
                </div>
              </div>

              <FormField label="Release Summary" htmlFor="sub-summary" required>
                <Textarea
                  id="sub-summary"
                  required
                  minLength={10}
                  placeholder="Summarize implemented scope, validation evidence, and known constraints..."
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Live Demo URL (optional)" htmlFor="sub-demo-url">
                  <Input
                    id="sub-demo-url"
                    type="url"
                    placeholder="https://demo.example.in"
                    value={demoUrl}
                    onChange={(e) => setDemoUrl(e.target.value)}
                  />
                </FormField>
                <FormField label="Repository URL (optional)" htmlFor="sub-repo-url">
                  <Input
                    id="sub-repo-url"
                    type="url"
                    placeholder="https://github.com/org/repo"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                  />
                </FormField>
              </div>

              <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3">
                <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer">
                  <Checkbox
                    checked={extensionRequested}
                    onChange={(e) => setExtensionRequested(e.target.checked)}
                  />
                  <span>Request deadline extension accommodation</span>
                </label>
                {extensionRequested ? (
                  <Input
                    required
                    minLength={5}
                    placeholder="Explain extension justification..."
                    aria-label="Extension reason"
                    value={extensionReason}
                    onChange={(e) => setExtensionReason(e.target.value)}
                  />
                ) : null}
              </div>

              <div className="flex justify-end">
                <Button type="submit" loading={submitMutation.isPending}>
                  <PackageCheck className="h-4 w-4" aria-hidden="true" />
                  Submit Deliverable Version
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">Submission History</h2>
        {submissions.length === 0 ? (
          <EmptyState
            icon={<PackageCheck className="h-5 w-5" aria-hidden="true" />}
            title="No deliverable versions submitted yet"
            description="When the team publishes Release v1 above, its version history, artifacts, and final outcomes appear here."
          />
        ) : (
          <div className="space-y-4">
            {submissions.map((sub) => (
              <Card key={sub.id} className="p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="accent" className="tnum">
                        Version {sub.versionNumber}
                      </Badge>
                      <Badge variant={statusToBadgeVariant(sub.status)}>
                        {humanizeToken(sub.status)}
                      </Badge>
                      {sub.finalOutcome ? (
                        <Badge variant={statusToBadgeVariant(sub.finalOutcome)}>
                          Outcome: {humanizeToken(sub.finalOutcome)}
                        </Badge>
                      ) : null}
                      {sub.averageScore != null ? (
                        <Badge variant="outline" className="font-mono tnum">
                          Avg {sub.averageScore}/100
                        </Badge>
                      ) : null}
                    </div>
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      {sub.title}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Submitted by {sub.submittedByDisplayName} on {formatDateTime(sub.submittedAt)}
                    </p>
                  </div>
                </div>

                <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                  {sub.summary}
                </p>

                {/* Demo, Repo & Artifact Items */}
                {sub.demoUrl || sub.repoUrl || sub.items?.length > 0 ? (
                  <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3.5 text-xs">
                    <div className="flex flex-wrap gap-4">
                      {safeExternalHref(sub.demoUrl) ? (
                        <a
                          href={safeExternalHref(sub.demoUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Live Demo</span>
                        </a>
                      ) : null}
                      {safeExternalHref(sub.repoUrl) ? (
                        <a
                          href={safeExternalHref(sub.repoUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                        >
                          <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Repository</span>
                        </a>
                      ) : null}
                    </div>

                    {sub.items?.length ? (
                      <div className="grid gap-2 sm:grid-cols-2 pt-1">
                        {sub.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                          >
                            <div className="min-w-0">
                              <span className="font-mono text-[10px] text-[var(--text-muted)] mr-1.5">
                                {humanizeToken(item.itemType)}
                              </span>
                              <span className="font-medium text-[var(--text-primary)] truncate">
                                {item.title}
                              </span>
                            </div>
                            {safeExternalHref(item.externalUrl) ? (
                              <a
                                href={safeExternalHref(item.externalUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[var(--accent)] hover:underline shrink-0"
                              >
                                Open
                              </a>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {sub.finalDecisionNote ? (
                  <InlineAlert
                    tone={sub.finalOutcome === 'ACCEPTED' ? 'success' : 'warning'}
                    title={`Final Decision Note (${humanizeToken(sub.finalOutcome || 'Reviewed')})`}
                    description={sub.finalDecisionNote}
                  />
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
