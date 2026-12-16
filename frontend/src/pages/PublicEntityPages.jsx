import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  Users,
} from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { ChallengeCard } from '@/components/challenges/ChallengeCard';
import { Button } from '@/components/ui/button';
import { FormField, Textarea } from '@/components/ui/input';
import {
  Avatar,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ShowcaseBadge,
  ShowcaseNotice,
  VerificationBadge,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import { safeExternalHref } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/overlay';
import { EmptyState, ErrorState, PageSkeleton, useToast } from '@/components/feedback/Feedback';
import { formatDate, humanizeToken } from '@/lib/formatters';
import { usePageMeta } from '@/lib/seo';

export function BuilderProfilePage() {
  const { username } = useParams();
  const { user, isAuthenticated } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [disputeTarget, setDisputeTarget] = useState(null);
  const [disputeReason, setDisputeReason] = useState('');

  const profileQuery = useQuery({
    queryKey: ['public-profile', username],
    queryFn: () => api.get(`/users/${username}`),
  });

  const contributionsQuery = useQuery({
    queryKey: ['user-contributions', username],
    queryFn: () => api.get(`/users/${username}/contributions`),
  });

  const disputeMutation = useMutation({
    mutationFn: ({ contributionId, reason }) =>
      api.post(`/contributions/${contributionId}/dispute`, { reason }),
    onSuccess: () => {
      notify({
        title: 'Dispute recorded',
        description:
          'This contribution has been flagged as disputed pending moderator or publisher review.',
        tone: 'info',
      });
      setDisputeTarget(null);
      setDisputeReason('');
      queryClient.invalidateQueries({ queryKey: ['user-contributions', username] });
    },
    onError: (err) => {
      notify({ title: 'Could not file dispute', description: err.message, tone: 'danger' });
    },
  });

  const profile = profileQuery.data;
  usePageMeta({
    title: profile ? `${profile.displayName} (@${profile.username})` : 'Builder Profile',
    description: profile?.headline || profile?.biography,
  });

  if (profileQuery.isLoading) {
    return (
      <div className="synergia-container py-10">
        <PageSkeleton rows={3} />
      </div>
    );
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <div className="synergia-container py-10">
        <ErrorState
          title="Builder profile unavailable"
          message={profileQuery.error?.message || 'This profile may be private or does not exist.'}
          onRetry={() => profileQuery.refetch()}
        />
      </div>
    );
  }

  const isOwner = isAuthenticated && user?.userId === profile.userId;
  const contributions = contributionsQuery.data || [];

  return (
    <div className="synergia-container py-10 space-y-8">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <Avatar size="xl" src={profile.avatarUrl} name={profile.displayName} />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                  {profile.displayName}
                </h1>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  @{profile.username}
                </span>
                {profile.availability ? (
                  <Badge variant={statusToBadgeVariant(profile.availability)}>
                    {humanizeToken(profile.availability)}
                  </Badge>
                ) : null}
                {profile.experienceLevel ? (
                  <Badge variant="outline">{humanizeToken(profile.experienceLevel)}</Badge>
                ) : null}
              </div>
              {profile.headline ? (
                <p className="text-sm font-medium text-[var(--text-secondary)]">
                  {profile.headline}
                </p>
              ) : null}
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[var(--text-muted)]">
                {profile.weeklyHours ? (
                  <span className="inline-flex items-center gap-1 tnum">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {profile.weeklyHours} hrs/week capacity
                  </span>
                ) : null}
                {profile.location ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {profile.location}
                  </span>
                ) : null}
                {profile.memberSince ? (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    Joined {formatDate(profile.memberSince)}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {isOwner ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/settings/profile">Edit Profile</Link>
            </Button>
          ) : null}
        </div>

        {profile.biography ? (
          <p className="mt-5 border-t border-[var(--border-hairline)] pt-5 text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
            {profile.biography}
          </p>
        ) : null}
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Skills &amp; Domain Depth</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {profile.skills?.length ? (
                profile.skills.map((sk) => (
                  <div
                    key={sk.skillId || sk.slug}
                    className="rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[var(--text-primary)]">
                        {sk.name}
                      </span>
                      <Badge variant="outline">{humanizeToken(sk.proficiency)}</Badge>
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {sk.yearsExperience != null
                        ? `${sk.yearsExperience} yrs experience`
                        : sk.category}
                      {sk.evidenceNote ? ` · ${sk.evidenceNote}` : ''}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-[var(--text-muted)]">No skills published yet.</p>
              )}
            </CardContent>
          </Card>

          {profile.preferredRoles?.length ||
          profile.interests?.length ||
          profile.portfolioLinks?.length ? (
            <Card>
              <CardHeader>
                <CardTitle>Roles, Focus &amp; Links</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {profile.preferredRoles?.length ? (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[var(--text-muted)]">Preferred roles</p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.preferredRoles.map((r) => (
                        <Badge key={r} variant="accent">
                          {r}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : null}

                {profile.interests?.length ? (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[var(--text-muted)]">Domain focus</p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.interests.map((i) => (
                        <Badge key={i} variant="neutral">
                          {humanizeToken(i)}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : null}

                {profile.portfolioLinks?.length ? (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[var(--text-muted)]">External links</p>
                    <ul className="space-y-1.5">
                      {profile.portfolioLinks.map((lnk, idx) => (
                        <li key={`${lnk.url}-${idx}`}>
                          <a
                            href={lnk.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:underline"
                          >
                            <span>{lnk.label}</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Contribution Record</h2>
          {contributionsQuery.isLoading ? (
            <PageSkeleton rows={2} />
          ) : contributions.length === 0 ? (
            <EmptyState
              title="No recorded contributions yet"
              description="Accepted deliverables and verified challenge outputs appear here with provenance status."
            />
          ) : (
            <div className="space-y-3">
              {contributions.map((c) => (
                <Card key={c.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <VerificationBadge status={c.verificationStatus} />
                        <Badge variant="outline">{humanizeToken(c.contributionType)}</Badge>
                      </div>
                      <h3 className="text-base font-semibold text-[var(--text-primary)]">
                        {c.title}
                      </h3>
                      {c.challengeSlug ? (
                        <Link
                          to={`/challenges/${c.challengeSlug}`}
                          className="text-xs font-medium text-[var(--accent)] hover:underline"
                        >
                          {c.challengeTitle}
                        </Link>
                      ) : null}
                    </div>
                    <span className="text-xs text-[var(--text-muted)]">
                      {formatDate(c.verifiedAt || c.createdAt)}
                    </span>
                  </div>

                  {c.summary ? (
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {c.summary}
                    </p>
                  ) : null}

                  {c.disputeNote ? (
                    <div className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]">
                      <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                      <span>Dispute reason: {c.disputeNote}</span>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5 text-xs">
                    {c.evidenceUrl ? (
                      <a
                        href={c.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                      >
                        <span>View evidence</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-[var(--text-muted)]">Recorded on SYNERGIA ledger</span>
                    )}

                    {isOwner && c.verificationStatus !== 'DISPUTED' ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => {
                          setDisputeTarget(c);
                          setDisputeReason('');
                        }}
                      >
                        Dispute accuracy
                      </Button>
                    ) : null}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <Dialog
        open={Boolean(disputeTarget)}
        onOpenChange={(open) => {
          if (!open) setDisputeTarget(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Dispute Contribution Record</DialogTitle>
            <DialogDescription>
              Flag inaccurate role attribution, deliverables, or dates for review on{' '}
              <strong>{disputeTarget?.title}</strong>.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!disputeTarget || disputeReason.trim().length < 5) return;
              disputeMutation.mutate({
                contributionId: disputeTarget.id,
                reason: disputeReason.trim(),
              });
            }}
          >
            <FormField label="Reason for dispute" htmlFor="dispute-reason" required>
              <Textarea
                id="dispute-reason"
                required
                minLength={5}
                placeholder="Explain what needs correction (role, deliverables, evidence URL)..."
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDisputeTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" loading={disputeMutation.isPending}>
                Record Dispute
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function OrganizationProfilePage() {
  const { slug } = useParams();

  const orgQuery = useQuery({
    queryKey: ['organization-public', slug],
    queryFn: () => api.get(`/organizations/${slug}`),
  });

  const org = orgQuery.data;
  usePageMeta({
    title: org?.name || 'Organization Profile',
    description: org?.description,
  });

  const challengesQuery = useQuery({
    queryKey: ['organization-challenges', org?.id],
    queryFn: () => api.get(`/challenges?orgId=${org.id}&size=12`),
    enabled: Boolean(org?.id),
  });

  if (orgQuery.isLoading) {
    return (
      <div className="synergia-container py-10">
        <PageSkeleton rows={3} />
      </div>
    );
  }

  if (orgQuery.isError || !org) {
    return (
      <div className="synergia-container py-10">
        <ErrorState
          title="Organization unavailable"
          message={orgQuery.error?.message || 'Organization not found or private.'}
          onRetry={() => orgQuery.refetch()}
        />
      </div>
    );
  }

  const challenges = challengesQuery.data?.content || [];

  return (
    <div className="synergia-container py-10 space-y-8">
      {org.showcase ? (
        <ShowcaseNotice
          title="Sample Showcase Organization"
          description="This organization profile is part of SYNERGIA's illustrative showcase catalog demonstrating organization briefs and review workflows."
        />
      ) : null}

      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Building2 className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                {org.name}
              </h1>
              <VerificationBadge
                status={org.verificationStatus || 'UNVERIFIED'}
                showcase={Boolean(org.showcase)}
              />
              {org.showcase ? <ShowcaseBadge kind="organization" /> : null}
              <Badge variant="outline">{humanizeToken(org.orgType)}</Badge>
            </div>
            {org.description ? (
              <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
                {org.description}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1 tnum">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {org.memberCount} member{org.memberCount === 1 ? '' : 's'}
              </span>
              {safeExternalHref(org.website) ? (
                <a
                  href={safeExternalHref(org.website)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{org.website}</span>
                </a>
              ) : null}
            </div>
          </div>

          {org.myRole ? (
            <Button asChild size="sm">
              <Link to={`/org/${org.slug}`}>Open Organization Console</Link>
            </Button>
          ) : null}
        </div>
      </Card>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">Published Challenges</h2>
        {challengesQuery.isLoading ? (
          <PageSkeleton rows={3} />
        ) : challenges.length === 0 ? (
          <EmptyState
            title="No public challenges listed"
            description="This organization has not published public challenges yet."
            action={
              org.myRole ? (
                <Button asChild size="sm">
                  <Link to={`/org/${org.slug}/challenges/new`}>Publish First Challenge</Link>
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {challenges.map((ch) => (
              <ChallengeCard key={ch.id} challenge={ch} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
