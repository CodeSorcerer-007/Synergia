import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, Flag, Globe, MapPin } from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { formatDate } from '@/lib/utils';
import { ChallengeCard } from '@/components/challenges/ChallengeCard';
import { Button } from '@/components/ui/button';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  statusToBadgeVariant,
} from '@/components/ui/primitives';
import { ErrorState, PageSkeleton, useToast } from '@/components/feedback/Feedback';

export function OrganizationProfilePage() {
  const { slug } = useParams();

  const orgQuery = useQuery({
    queryKey: ['organizations', 'slug', slug],
    queryFn: () => api.get(`/organizations/${slug}`),
  });

  const org = orgQuery.data;

  const orgChallengesQuery = useQuery({
    queryKey: ['organizations', org?.id, 'challenges'],
    queryFn: () => api.get(`/organizations/${org.id}/challenges`),
    enabled: Boolean(org?.id),
  });

  if (orgQuery.isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <PageSkeleton cards={3} />
      </div>
    );
  }

  if (orgQuery.isError) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <ErrorState message={orgQuery.error?.message || 'Organization not found.'} />
      </div>
    );
  }

  const challenges = orgChallengesQuery.data ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{org.orgType}</Badge>
                {org.verificationStatus === 'VERIFIED' ? (
                  <Badge variant="success" className="gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Verified Organization
                  </Badge>
                ) : (
                  <Badge variant="outline">Unverified</Badge>
                )}
              </div>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-[var(--text)]">
                {org.name}
              </h1>
              {org.description && (
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--text-muted)]">
                  {org.description}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
                <span>
                  Members: <strong className="text-[var(--text)]">{org.memberCount}</strong>
                </span>
                <span>Joined {formatDate(org.createdAt)}</span>
                {org.website && (
                  <a
                    href={org.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                  >
                    <Globe className="h-3.5 w-3.5" /> Website <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>

            {org.myRole && (
              <Button asChild>
                <Link to={`/org/${org.slug}`}>Open Organization Console</Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-xl font-bold text-[var(--text)]">Published Challenges</h2>
        {orgChallengesQuery.isLoading ? (
          <div className="mt-4">
            <PageSkeleton cards={2} />
          </div>
        ) : challenges.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            No visible challenges published yet.
          </p>
        ) : (
          <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {challenges.map((c) => (
              <ChallengeCard key={c.id} challenge={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function BuilderProfilePage() {
  const { username } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const profileQuery = useQuery({
    queryKey: ['users', 'public', username],
    queryFn: () => api.get(`/users/${username}`),
  });

  const contributionsQuery = useQuery({
    queryKey: ['users', username, 'contributions'],
    queryFn: () => api.get(`/users/${username}/contributions`),
  });

  const disputeMutation = useMutation({
    mutationFn: ({ id, reason }) => api.post(`/contributions/${id}/dispute`, { reason }),
    onSuccess: () => {
      toast({ title: 'Dispute recorded', variant: 'info' });
      qc.invalidateQueries({ queryKey: ['users', username, 'contributions'] });
    },
    onError: (err) =>
      toast({ title: 'Unable to submit dispute', description: err.message, variant: 'danger' }),
  });

  if (profileQuery.isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <PageSkeleton cards={2} />
      </div>
    );
  }

  if (profileQuery.isError) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <ErrorState message={profileQuery.error?.message || 'Builder profile unavailable.'} />
      </div>
    );
  }

  const p = profileQuery.data;
  const contributions = contributionsQuery.data ?? [];
  const isOwner = user?.username === p.username;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{p.experienceLevel}</Badge>
                {p.availability && (
                  <Badge variant={p.availability === 'AVAILABLE' ? 'success' : 'outline'}>
                    {p.availability} {p.weeklyHours ? `· ${p.weeklyHours} hrs/wk` : ''}
                  </Badge>
                )}
              </div>
              <h1 className="mt-3 text-3xl font-bold text-[var(--text)]">{p.displayName}</h1>
              <p className="text-sm text-[var(--text-muted)]">@{p.username}</p>
              {p.headline && (
                <p className="mt-2 text-base font-medium text-[var(--text)]">{p.headline}</p>
              )}
              {p.biography && (
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--text-muted)]">
                  {p.biography}
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-4 text-xs text-[var(--text-muted)]">
                {p.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {p.location}
                  </span>
                )}
                <span>Timezone: {p.timezone}</span>
                <span>Member since {formatDate(p.memberSince)}</span>
              </div>
            </div>

            {isOwner && (
              <Button variant="outline" asChild>
                <Link to="/settings/profile">Edit My Profile</Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Skills &amp; Roles</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {p.preferredRoles?.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Preferred Roles
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {p.preferredRoles.map((r) => (
                    <Badge key={r} variant="accent">
                      {r}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Verified Capabilities
              </p>
              {!p.skills?.length ? (
                <p className="mt-1 text-sm text-[var(--text-muted)]">No public skills listed.</p>
              ) : (
                <div className="mt-2 space-y-2">
                  {p.skills.map((s) => (
                    <div
                      key={s.slug}
                      className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <strong className="text-[var(--text)]">{s.name}</strong>
                        <Badge variant="outline">{s.proficiency}</Badge>
                      </div>
                      {s.evidenceNote && (
                        <p className="mt-1 text-[var(--text-muted)]">{s.evidenceNote}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Portfolio &amp; Interests</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {p.portfolioLinks?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  External Links
                </p>
                {p.portfolioLinks.map((link, idx) => (
                  <a
                    key={idx}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-medium text-[var(--accent)] hover:underline"
                  >
                    <span>{link.label}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ))}
              </div>
            )}
            {p.interests?.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Domain Interests
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {p.interests.map((item) => (
                    <Badge key={item} variant="default">
                      {item}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recorded Deliverable Contributions</CardTitle>
        </CardHeader>
        <CardContent>
          {!contributions.length ? (
            <p className="text-sm text-[var(--text-muted)]">
              No completed contributions recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {contributions.map((c) => (
                <div
                  key={c.id}
                  className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-[var(--text)]">{c.title}</h3>
                      <Link
                        to={`/challenges/${c.challengeSlug}`}
                        className="text-xs text-[var(--accent)] hover:underline"
                      >
                        {c.challengeTitle}
                      </Link>
                    </div>
                    <Badge variant={statusToBadgeVariant(c.verificationStatus)}>
                      {c.verificationStatus?.replaceAll('_', ' ')}
                    </Badge>
                  </div>
                  {c.summary && (
                    <p className="mt-2 text-sm text-[var(--text-muted)]">{c.summary}</p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                    <span>Recorded {formatDate(c.createdAt)}</span>
                    <div className="flex items-center gap-3">
                      {c.evidenceUrl && (
                        <a
                          href={c.evidenceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[var(--accent)] hover:underline inline-flex items-center gap-1"
                        >
                          Evidence <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {isOwner && c.verificationStatus !== 'DISPUTED' && (
                        <button
                          type="button"
                          onClick={() =>
                            disputeMutation.mutate({
                              id: c.id,
                              reason: 'Contributor requests attribution adjustment or correction.',
                            })
                          }
                          className="inline-flex items-center gap-1 text-[var(--warning)] hover:underline"
                        >
                          <Flag className="h-3 w-3" /> Dispute attribution
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
