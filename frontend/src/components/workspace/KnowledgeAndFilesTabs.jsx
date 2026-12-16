import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Download,
  ExternalLink,
  FileCode2,
  MessageSquare,
  Paperclip,
  Trash2,
  Upload,
} from 'lucide-react';
import { api, getAccessToken, refreshSessionToken } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { FormField, Input, SelectNative, Textarea } from '@/components/ui/input';
import {
  Avatar,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import { ConfirmDialog } from '@/components/ui/overlay';
import { EmptyState, ErrorState, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { formatDateTime, humanizeToken } from '@/lib/formatters';
import { safeExternalHref } from '@/lib/utils';

async function downloadWorkspaceAttachment(attachment, notify) {
  try {
    const access = await api.get(`/attachments/${attachment.id}/download-access`);
    const safeSigned = access?.mode === 'SIGNED_URL' ? safeExternalHref(access.signedUrl) : null;
    if (safeSigned) {
      const link = document.createElement('a');
      link.href = safeSigned;
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }

    const base = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
    const doFetch = () => {
      const token = getAccessToken();
      return fetch(`${base}/attachments/${attachment.id}/download`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include',
      });
    };
    let response = await doFetch();
    if (response.status === 401) {
      const refreshed = await refreshSessionToken();
      if (refreshed?.accessToken) {
        response = await doFetch();
      }
    }
    if (!response.ok) {
      throw new Error(`Download failed (${response.status})`);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = access?.filename || attachment.displayFilename || 'attachment';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch (err) {
    notify({ title: 'Download error', description: err.message, tone: 'danger' });
  }
}

export function DiscussionTab({ workspace }) {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [content, setContent] = useState('');

  const discussionsQuery = useQuery({
    queryKey: ['workspace-discussions', workspace.id],
    queryFn: () => api.get(`/workspaces/${workspace.id}/discussions`),
  });

  const postMutation = useMutation({
    mutationFn: (payload) => api.post(`/workspaces/${workspace.id}/discussions`, payload),
    onSuccess: () => {
      setContent('');
      notify({ title: 'Message posted', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['workspace-discussions', workspace.id] });
    },
    onError: (err) => {
      notify({ title: 'Could not post message', description: err.message, tone: 'danger' });
    },
  });

  if (discussionsQuery.isLoading) return <PageSkeleton rows={2} />;
  if (discussionsQuery.isError) {
    return (
      <ErrorState
        title="Could not load workspace discussion"
        message={discussionsQuery.error?.message}
        onRetry={() => discussionsQuery.refetch()}
      />
    );
  }
  const messages = discussionsQuery.data || [];

  return (
    <div className="space-y-6">
      {workspace.canWriteCollaboration ? (
        <Card className="p-5">
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!content.trim()) return;
              postMutation.mutate({ content: content.trim() });
            }}
          >
            <FormField label="Post message" htmlFor="ws-discussion-input" required>
              <Textarea
                id="ws-discussion-input"
                placeholder="Share updates, architectural questions, or coordination notes with teammates..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
            </FormField>
            <div className="flex justify-end">
              <Button type="submit" loading={postMutation.isPending}>
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                Post Message
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {messages.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-5 w-5" aria-hidden="true" />}
          title="No workspace messages yet"
          description="Start the team conversation above. Updates appear live for your teammates."
        />
      ) : (
        <div className="space-y-3">
          {messages.map((msg) => (
            <Card key={msg.id} className="p-4">
              <div className="flex items-start gap-3">
                <Avatar size="sm" name={msg.authorDisplayName} />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {msg.authorDisplayName}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {formatDateTime(msg.createdAt)}
                    </span>
                  </div>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                    {msg.content}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function ResearchTab({ workspace }) {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [sourceType, setSourceType] = useState('DOCUMENT');
  const [url, setUrl] = useState('');
  const [attachmentId, setAttachmentId] = useState('');
  const [summary, setSummary] = useState('');

  const researchQuery = useQuery({
    queryKey: ['workspace-research', workspace.id],
    queryFn: () => api.get(`/workspaces/${workspace.id}/research-items`),
  });

  const attachmentsQuery = useQuery({
    queryKey: ['workspace-attachments', workspace.id],
    queryFn: () => api.get(`/workspaces/${workspace.id}/attachments`),
  });

  const addMutation = useMutation({
    mutationFn: (payload) => api.post(`/workspaces/${workspace.id}/research-items`, payload),
    onSuccess: () => {
      setTitle('');
      setUrl('');
      setAttachmentId('');
      setSummary('');
      notify({ title: 'Research item logged', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['workspace-research', workspace.id] });
    },
    onError: (err) => {
      notify({ title: 'Could not add research note', description: err.message, tone: 'danger' });
    },
  });

  if (researchQuery.isLoading) return <PageSkeleton rows={2} />;
  if (researchQuery.isError) {
    return (
      <ErrorState
        title="Could not load research notes"
        message={researchQuery.error?.message}
        onRetry={() => researchQuery.refetch()}
      />
    );
  }
  const items = researchQuery.data || [];
  const attachments = attachmentsQuery.data || [];
  const attachmentsById = new Map(attachments.map((att) => [att.id, att]));

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {workspace.canWriteCollaboration ? (
        <Card className="lg:col-span-5 h-fit">
          <CardHeader>
            <CardTitle>Log Field Research or Reference</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (title.trim().length < 2) return;
                addMutation.mutate({
                  title: title.trim(),
                  sourceType,
                  url: url.trim() || null,
                  attachmentId: attachmentId || null,
                  summary: summary.trim() || null,
                });
              }}
            >
              <FormField label="Title" htmlFor="res-title" required>
                <Input
                  id="res-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Municipal offline latency survey"
                />
              </FormField>

              <FormField label="Source Type" htmlFor="res-type">
                <SelectNative
                  id="res-type"
                  value={sourceType}
                  onChange={(e) => setSourceType(e.target.value)}
                >
                  <option value="DOCUMENT">Document</option>
                  <option value="PAPER">Paper</option>
                  <option value="DATASET">Dataset</option>
                  <option value="REPO">Repository</option>
                  <option value="INTERVIEW">Field Interview</option>
                  <option value="STANDARD">Technical Standard</option>
                  <option value="ARTICLE">Article</option>
                </SelectNative>
              </FormField>

              <FormField label="Reference URL (optional)" htmlFor="res-url">
                <Input
                  id="res-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://..."
                />
              </FormField>

              {attachments.length > 0 ? (
                <FormField label="Workspace Attachment (optional)" htmlFor="res-attachment">
                  <SelectNative
                    id="res-attachment"
                    value={attachmentId}
                    onChange={(e) => setAttachmentId(e.target.value)}
                  >
                    <option value="">None linked</option>
                    {attachments.map((att) => (
                      <option key={att.id} value={att.id}>
                        {att.displayFilename}
                      </option>
                    ))}
                  </SelectNative>
                </FormField>
              ) : null}

              <FormField label="Key Findings / Notes" htmlFor="res-summary">
                <Textarea
                  id="res-summary"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Summarize verified metrics, edge cases, or interview insights..."
                />
              </FormField>

              <Button type="submit" className="w-full" loading={addMutation.isPending}>
                Save Research Reference
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div
        className={
          workspace.canWriteCollaboration ? 'lg:col-span-7 space-y-3' : 'lg:col-span-12 space-y-3'
        }
      >
        {items.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
            title="No research references logged yet"
            description="Store datasets, standards, benchmark reports, and interview summaries here."
          />
        ) : (
          items.map((item) => {
            const linkedAtt = item.attachmentId ? attachmentsById.get(item.attachmentId) : null;
            return (
              <Card key={item.id} className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="outline">{humanizeToken(item.sourceType)}</Badge>
                  <span className="text-xs text-[var(--text-muted)]">
                    Added by {item.addedByDisplayName} · {formatDateTime(item.createdAt)}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">{item.title}</h3>
                {item.summary ? (
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.summary}
                  </p>
                ) : null}
                <div className="flex flex-wrap items-center gap-3">
                  {safeExternalHref(item.url) ? (
                    <a
                      href={safeExternalHref(item.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                    >
                      <span>Open source link</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ) : null}
                  {item.attachmentId ? (
                    <button
                      type="button"
                      onClick={() =>
                        downloadWorkspaceAttachment(
                          linkedAtt || { id: item.attachmentId, displayFilename: 'attachment' },
                          notify
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      <Paperclip className="h-3 w-3" aria-hidden="true" />
                      <span>{linkedAtt ? linkedAtt.displayFilename : 'Download linked file'}</span>
                    </button>
                  ) : null}
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

export function DecisionsTab({ workspace }) {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [context, setContext] = useState('');
  const [decisionText, setDecisionText] = useState('');
  const [alternativesConsidered, setAlternativesConsidered] = useState('');
  const [consequences, setConsequences] = useState('');
  const [status, setStatus] = useState('ACCEPTED');

  const decisionsQuery = useQuery({
    queryKey: ['workspace-decisions', workspace.id],
    queryFn: () => api.get(`/workspaces/${workspace.id}/decisions`),
  });

  const addMutation = useMutation({
    mutationFn: (payload) => api.post(`/workspaces/${workspace.id}/decisions`, payload),
    onSuccess: () => {
      setTitle('');
      setContext('');
      setDecisionText('');
      setAlternativesConsidered('');
      setConsequences('');
      notify({ title: 'Architecture decision recorded', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['workspace-decisions', workspace.id] });
    },
    onError: (err) => {
      notify({ title: 'Could not record ADR', description: err.message, tone: 'danger' });
    },
  });

  if (decisionsQuery.isLoading) return <PageSkeleton rows={2} />;
  if (decisionsQuery.isError) {
    return (
      <ErrorState
        title="Could not load team decisions"
        message={decisionsQuery.error?.message}
        onRetry={() => decisionsQuery.refetch()}
      />
    );
  }
  const items = decisionsQuery.data || [];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {workspace.canWriteCollaboration ? (
        <Card className="lg:col-span-5 h-fit">
          <CardHeader>
            <CardTitle>Team Decision Log (ADRs)</CardTitle>
            <p className="text-xs text-[var(--text-muted)]">
              Record important choices your team agreed on and why so everyone stays aligned.
            </p>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim() || !context.trim() || !decisionText.trim()) return;
                addMutation.mutate({
                  title: title.trim(),
                  context: context.trim(),
                  decisionText: decisionText.trim(),
                  alternativesConsidered: alternativesConsidered.trim() || null,
                  consequences: consequences.trim() || null,
                  status,
                });
              }}
            >
              <FormField label="ADR Title" htmlFor="adr-title" required>
                <Input
                  id="adr-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="ADR-001: Local Cache Engine"
                />
              </FormField>

              <FormField label="Context" htmlFor="adr-context" required>
                <Textarea
                  id="adr-context"
                  required
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                  placeholder="Why was a decision required and what constraints exist?"
                />
              </FormField>

              <FormField label="Chosen Decision" htmlFor="adr-decision" required>
                <Textarea
                  id="adr-decision"
                  required
                  value={decisionText}
                  onChange={(e) => setDecisionText(e.target.value)}
                  placeholder="Exact technical choice and operational boundary..."
                />
              </FormField>

              <FormField label="Alternatives &amp; Consequences (optional)" htmlFor="adr-alt">
                <Input
                  id="adr-alt"
                  value={alternativesConsidered}
                  onChange={(e) => setAlternativesConsidered(e.target.value)}
                  placeholder="Alternatives rejected and tradeoff notes"
                />
              </FormField>

              <FormField label="Decision Status" htmlFor="adr-status">
                <SelectNative
                  id="adr-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="ACCEPTED">Accepted</option>
                  <option value="PROPOSED">Proposed</option>
                </SelectNative>
              </FormField>

              <Button type="submit" className="w-full" loading={addMutation.isPending}>
                <FileCode2 className="h-4 w-4" aria-hidden="true" />
                Record ADR
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div
        className={
          workspace.canWriteCollaboration ? 'lg:col-span-7 space-y-3' : 'lg:col-span-12 space-y-3'
        }
      >
        {items.length === 0 ? (
          <EmptyState
            icon={<FileCode2 className="h-5 w-5" aria-hidden="true" />}
            title="No ADRs recorded yet"
            description="Capture architecture tradeoffs so reviewers and future contributors can verify your design choices."
          />
        ) : (
          items.map((adr) => (
            <Card key={adr.id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant={statusToBadgeVariant(adr.status)}>
                  {humanizeToken(adr.status)}
                </Badge>
                <span className="text-xs text-[var(--text-muted)]">
                  {adr.ownerDisplayName} · {formatDateTime(adr.decidedAt || adr.createdAt)}
                </span>
              </div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">{adr.title}</h3>
              <div className="space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                <p>
                  <strong className="text-[var(--text-primary)]">Context: </strong>
                  {adr.context}
                </p>
                <p>
                  <strong className="text-[var(--text-primary)]">Decision: </strong>
                  {adr.decisionText}
                </p>
                {adr.alternativesConsidered ? (
                  <p>
                    <strong className="text-[var(--text-primary)]">Alternatives: </strong>
                    {adr.alternativesConsidered}
                  </p>
                ) : null}
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

export function FilesTab({ workspace }) {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filesQuery = useQuery({
    queryKey: ['workspace-attachments', workspace.id],
    queryFn: () => api.get(`/workspaces/${workspace.id}/attachments`),
  });

  const uploadMutation = useMutation({
    mutationFn: (file) => {
      const formData = new FormData();
      formData.append('file', file);
      return api.upload(`/workspaces/${workspace.id}/attachments`, formData);
    },
    onSuccess: () => {
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      notify({ title: 'File uploaded and verified', tone: 'success' });
      queryClient.invalidateQueries({ queryKey: ['workspace-attachments', workspace.id] });
    },
    onError: (err) => {
      notify({ title: 'Upload failed', description: err.message, tone: 'danger' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (attachmentId) =>
      api.delete(`/workspaces/${workspace.id}/attachments/${attachmentId}`),
    onSuccess: () => {
      notify({ title: 'File deleted', tone: 'info' });
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['workspace-attachments', workspace.id] });
    },
    onError: (err) => {
      notify({ title: 'Delete failed', description: err.message, tone: 'danger' });
    },
  });

  if (filesQuery.isLoading) return <PageSkeleton rows={2} />;
  if (filesQuery.isError) {
    return (
      <ErrorState
        title="Could not load workspace files"
        message={filesQuery.error?.message}
        onRetry={() => filesQuery.refetch()}
      />
    );
  }
  const files = filesQuery.data || [];

  return (
    <div className="space-y-6">
      {workspace.canWriteCollaboration ? (
        <Card className="p-5">
          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
            onSubmit={(e) => {
              e.preventDefault();
              if (!selectedFile) return;
              uploadMutation.mutate(selectedFile);
            }}
          >
            <div className="flex-1 space-y-1.5">
              <label
                htmlFor="workspace-file-input"
                className="block text-xs font-medium text-[var(--text-primary)]"
              >
                Choose workspace attachment file
              </label>
              <input
                ref={fileInputRef}
                id="workspace-file-input"
                type="file"
                aria-label="Choose workspace attachment file"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:rounded-[var(--radius-sm)] file:border file:border-[var(--border-strong)] file:bg-[var(--bg-subtle)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[var(--text-primary)] hover:file:bg-[var(--bg-muted)] cursor-pointer"
              />
              <p className="text-[11px] text-[var(--text-muted)]">
                Supports PDF, DOCX, XLSX, PNG, JPEG, WebP, Markdown, CSV, JSON, plain text, and ZIP
                (up to 10 MB, magic-byte checked).
              </p>
            </div>
            <Button type="submit" disabled={!selectedFile} loading={uploadMutation.isPending}>
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload File
            </Button>
          </form>
        </Card>
      ) : null}

      {files.length === 0 ? (
        <EmptyState
          icon={<Paperclip className="h-5 w-5" aria-hidden="true" />}
          title="No workspace files uploaded yet"
          description="Attach test reports, schematics, architecture diagrams, or prototype bundles."
        />
      ) : (
        <Card>
          <div className="divide-y divide-[var(--border-hairline)]">
            {files.map((att) => (
              <div
                key={att.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate font-medium text-[var(--text-primary)]">
                    {att.displayFilename}
                  </p>
                  <p className="font-mono text-[11px] text-[var(--text-muted)] tnum">
                    {att.mimeType} · {Math.max(1, Math.round((att.sizeBytes || 0) / 1024))} KB ·{' '}
                    {formatDateTime(att.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => downloadWorkspaceAttachment(att, notify)}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download
                  </Button>
                  {workspace.canWriteCollaboration ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => setDeleteTarget(att)}
                      aria-label={`Delete ${att.displayFilename}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" aria-hidden="true" />
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete workspace attachment?"
        description={`Remove "${deleteTarget?.displayFilename}" from this workspace? Any submission referencing it will lose the download link.`}
        confirmLabel="Delete File"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
