import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  GitCommitHorizontal,
  MessageSquare,
  Trash2,
  Upload,
} from 'lucide-react';
import { api, getAccessToken } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/overlay';
import { InlineAlert, useToast } from '@/components/feedback/Feedback';

export function DiscussionTab({ workspaceId, canWrite }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [content, setContent] = useState('');

  const commentsQuery = useQuery({
    queryKey: ['workspaces', workspaceId, 'discussions'],
    queryFn: () => api.get(`/workspaces/${workspaceId}/discussions`),
  });

  const postMutation = useMutation({
    mutationFn: () => api.post(`/workspaces/${workspaceId}/discussions`, { content }),
    onSuccess: () => {
      setContent('');
      qc.invalidateQueries({ queryKey: ['workspaces', workspaceId, 'discussions'] });
    },
    onError: (err) =>
      toast({ title: 'Message failed', description: err.message, variant: 'danger' }),
  });

  const comments = commentsQuery.data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <MessageSquare className="h-4 w-4 text-[var(--accent)]" /> Team Discussion Thread
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {canWrite && (
          <form
            className="space-y-2 border-b border-[var(--border)] pb-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (content.trim()) postMutation.mutate();
            }}
          >
            <Label htmlFor="ws-disc-input">Post message (supports @username mentions)</Label>
            <Textarea
              id="ws-disc-input"
              rows={2}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share progress, blockers, or tag @teammate…"
            />
            <Button type="submit" size="sm" disabled={!content.trim() || postMutation.isPending}>
              {postMutation.isPending ? 'Posting…' : 'Post Message'}
            </Button>
          </form>
        )}

        <div className="space-y-3">
          {comments.map((c) => (
            <div
              key={c.id}
              className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-3.5 text-sm"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <strong className="text-[var(--text)]">
                  {c.authorDisplayName} (@{c.authorUsername})
                </strong>
                <span className="text-[var(--text-muted)]">
                  {formatDate(c.createdAt, { includeTime: true })}
                </span>
              </div>
              <p className="mt-1.5 whitespace-pre-line text-[var(--text)]">{c.content}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function ResearchTab({ workspaceId, canWrite }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [sourceType, setSourceType] = useState('ARTICLE');
  const [url, setUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [notes, setNotes] = useState('');

  const itemsQuery = useQuery({
    queryKey: ['workspaces', workspaceId, 'research'],
    queryFn: () => api.get(`/workspaces/${workspaceId}/research-items`),
  });

  const addMutation = useMutation({
    mutationFn: () =>
      api.post(`/workspaces/${workspaceId}/research-items`, {
        title,
        sourceType,
        url: url || null,
        summary,
        notes: notes || null,
      }),
    onSuccess: () => {
      toast({ title: 'Research item recorded', variant: 'success' });
      setTitle('');
      setUrl('');
      setSummary('');
      setNotes('');
      qc.invalidateQueries({ queryKey: ['workspaces', workspaceId, 'research'] });
    },
    onError: (err) => toast({ title: 'Save failed', description: err.message, variant: 'danger' }),
  });

  const items = itemsQuery.data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <BookOpen className="h-4 w-4 text-[var(--accent)]" /> Research Notes &amp; References
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {canWrite && (
          <form
            className="grid gap-3 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-4"
            onSubmit={(e) => {
              e.preventDefault();
              addMutation.mutate();
            }}
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Label htmlFor="res-title">Reference Title *</Label>
                <Input
                  id="res-title"
                  className="mt-1"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <Label>Source Type</Label>
                <Select value={sourceType} onValueChange={setSourceType}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[
                      'ARTICLE',
                      'PAPER',
                      'DATASET',
                      'REPO',
                      'INTERVIEW',
                      'STANDARD',
                      'DOCUMENT',
                    ].map((st) => (
                      <SelectItem key={st} value={st}>
                        {st}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="res-url">External URL</Label>
                <Input
                  id="res-url"
                  className="mt-1"
                  placeholder="https://..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="res-notes">Takeaway Note</Label>
                <Input
                  id="res-notes"
                  className="mt-1"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="res-sum">Summary *</Label>
              <Textarea
                id="res-sum"
                rows={2}
                className="mt-1"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              size="sm"
              disabled={
                title.trim().length < 2 || summary.trim().length < 5 || addMutation.isPending
              }
            >
              Add Research Reference
            </Button>
          </form>
        )}

        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-4 space-y-1.5 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{item.sourceType}</Badge>
                  <h3 className="font-semibold text-[var(--text)]">{item.title}</h3>
                </div>
                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-[var(--accent)] hover:underline inline-flex items-center gap-1"
                  >
                    Source <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <p className="text-[var(--text-muted)]">{item.summary}</p>
              {item.notes && <p className="text-xs text-[var(--text)]">Note: {item.notes}</p>}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function DecisionsTab({ workspaceId, canWrite }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [context, setContext] = useState('');
  const [decisionText, setDecisionText] = useState('');
  const [alternativesConsidered, setAlternatives] = useState('');
  const [consequences, setConsequences] = useState('');
  const [supersedesDecisionId, setSupersedesDecisionId] = useState('NONE');

  const decisionsQuery = useQuery({
    queryKey: ['workspaces', workspaceId, 'decisions'],
    queryFn: () => api.get(`/workspaces/${workspaceId}/decisions`),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.post(`/workspaces/${workspaceId}/decisions`, {
        title,
        context,
        decisionText,
        alternativesConsidered,
        consequences,
        status: 'ACCEPTED',
        supersedesDecisionId: supersedesDecisionId !== 'NONE' ? supersedesDecisionId : null,
      }),
    onSuccess: () => {
      toast({ title: 'Decision record logged', variant: 'success' });
      setTitle('');
      setContext('');
      setDecisionText('');
      setAlternatives('');
      setConsequences('');
      setSupersedesDecisionId('NONE');
      qc.invalidateQueries({ queryKey: ['workspaces', workspaceId, 'decisions'] });
    },
    onError: (err) => toast({ title: 'Save failed', description: err.message, variant: 'danger' }),
  });

  const decisions = decisionsQuery.data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <GitCommitHorizontal className="h-4 w-4 text-[var(--accent)]" /> Architecture &amp;
          Product Decision Log (ADR)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {canWrite && (
          <form
            className="grid gap-3 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-4"
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="dec-title">ADR Title *</Label>
                <Input
                  id="dec-title"
                  className="mt-1"
                  placeholder="e.g. ADR-003: Queue Encryption"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <Label>Supersedes Previous Decision (optional)</Label>
                <Select value={supersedesDecisionId} onValueChange={setSupersedesDecisionId}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">New standalone decision</SelectItem>
                    {decisions
                      .filter((d) => !d.supersededById)
                      .map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.title}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="dec-ctx">Context *</Label>
                <Textarea
                  id="dec-ctx"
                  rows={2}
                  className="mt-1"
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="dec-txt">Chosen Decision *</Label>
                <Textarea
                  id="dec-txt"
                  rows={2}
                  className="mt-1"
                  value={decisionText}
                  onChange={(e) => setDecisionText(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="dec-alt">Alternatives Considered</Label>
                <Input
                  id="dec-alt"
                  className="mt-1"
                  value={alternativesConsidered}
                  onChange={(e) => setAlternatives(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="dec-con">Consequences &amp; Tradeoffs</Label>
                <Input
                  id="dec-con"
                  className="mt-1"
                  value={consequences}
                  onChange={(e) => setConsequences(e.target.value)}
                />
              </div>
            </div>
            <Button
              type="submit"
              size="sm"
              disabled={
                title.trim().length < 3 ||
                context.trim().length < 5 ||
                decisionText.trim().length < 5 ||
                createMutation.isPending
              }
            >
              Record ADR
            </Button>
          </form>
        )}

        <div className="space-y-3">
          {decisions.map((d) => (
            <div
              key={d.id}
              className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-[var(--text)]">{d.title}</h3>
                <div className="flex items-center gap-2">
                  <Badge variant={statusToBadgeVariant(d.status)}>{d.status}</Badge>
                  {d.supersededById && <Badge variant="warning">Superseded</Badge>}
                </div>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                By {d.ownerDisplayName} · {formatDate(d.createdAt)}
              </p>
              <p>
                <strong className="text-xs uppercase text-[var(--text-muted)]">Context:</strong>{' '}
                {d.context}
              </p>
              <p>
                <strong className="text-xs uppercase text-[var(--text-muted)]">Decision:</strong>{' '}
                {d.decisionText}
              </p>
              {d.consequences && (
                <p className="text-xs text-[var(--text-muted)]">Tradeoffs: {d.consequences}</p>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function FilesTab({ workspaceId, canWrite }) {
  const { capabilities } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [selectedFile, setSelectedFile] = useState(null);

  const filesQuery = useQuery({
    queryKey: ['workspaces', workspaceId, 'attachments'],
    queryFn: () => api.get(`/workspaces/${workspaceId}/attachments`),
  });

  const uploadMutation = useMutation({
    mutationFn: () => {
      const formData = new FormData();
      formData.append('file', selectedFile);
      return api.upload(`/workspaces/${workspaceId}/attachments`, formData);
    },
    onSuccess: () => {
      toast({ title: 'File uploaded safely', variant: 'success' });
      setSelectedFile(null);
      qc.invalidateQueries({ queryKey: ['workspaces', workspaceId, 'attachments'] });
    },
    onError: (err) =>
      toast({ title: 'Upload failed', description: err.message, variant: 'danger' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/workspaces/${workspaceId}/attachments/${id}`),
    onSuccess: () => {
      toast({ title: 'Attachment deleted', variant: 'info' });
      qc.invalidateQueries({ queryKey: ['workspaces', workspaceId, 'attachments'] });
    },
    onError: (err) =>
      toast({ title: 'Delete failed', description: err.message, variant: 'danger' }),
  });

  const handleDownload = async (att) => {
    try {
      const base = import.meta.env.VITE_API_BASE_URL || '/api/v1';
      const token = getAccessToken();
      const res = await fetch(`${base}/attachments/${att.id}/download`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include',
      });
      if (!res.ok) throw new Error(`Download failed (${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = att.displayFilename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast({ title: 'Download failed', description: err.message, variant: 'danger' });
    }
  };

  const storageDisabled = capabilities ? !capabilities.uploadsEnabled : false;
  const files = filesQuery.data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <FileText className="h-4 w-4 text-[var(--accent)]" /> Workspace Attachments &amp; Evidence
          Files
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {storageDisabled && (
          <InlineAlert
            tone="warning"
            title="File upload disabled in current deployment"
            description="Attachments storage is configured as 'none'. Attach external repository or demo URLs in Deliverables instead."
          />
        )}

        {canWrite && !storageDisabled && (
          <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-sm)] border border-dashed border-[var(--border-strong)] bg-[var(--bg)] p-4">
            <input
              type="file"
              aria-label="Choose workspace attachment file"
              className="text-xs text-[var(--text)]"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            />
            <Button
              size="sm"
              disabled={!selectedFile || uploadMutation.isPending}
              onClick={() => uploadMutation.mutate()}
            >
              <Upload className="h-3.5 w-3.5" />
              {uploadMutation.isPending ? 'Uploading…' : 'Upload File'}
            </Button>
            <span className="text-xs text-[var(--text-muted)]">
              Storage mode: {capabilities?.storageProvider || 'local'} · Allowed: PDF, PNG, JPG,
              TXT, CSV, ZIP (signature checked)
            </span>
          </div>
        )}

        {!files.length ? (
          <p className="text-sm text-[var(--text-muted)]">No files uploaded yet.</p>
        ) : (
          <div className="space-y-2.5">
            {files.map((f) => (
              <div
                key={f.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-3 text-sm"
              >
                <div>
                  <p className="font-medium text-[var(--text)]">{f.displayFilename}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {f.mimeType} · {Math.max(1, Math.round(f.sizeBytes / 1024))} KB ·{' '}
                    {formatDate(f.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleDownload(f)}>
                    <Download className="h-3.5 w-3.5" /> Download
                  </Button>
                  {canWrite && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteMutation.mutate(f.id)}
                      aria-label={`Delete ${f.displayFilename}`}
                    >
                      <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
