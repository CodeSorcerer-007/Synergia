import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { ChallengeCard } from '@/components/challenges/ChallengeCard';
import { Button } from '@/components/ui/button';
import { SectionHeader, ShowcaseNotice } from '@/components/ui/primitives';
import { CardGridSkeleton, EmptyState, ErrorState } from '@/components/feedback/Feedback';
import { HeroSection } from '@/pages/landing/HeroSection';
import {
  AudienceAndWorkspaceSections,
  HowItWorksStrip,
} from '@/pages/landing/WorkflowAndRolesSection';
import { SolutionsAndTrustSections } from '@/pages/landing/SolutionsAndTrustSection';

export function LandingPage() {
  const { isAuthenticated, capabilities } = useAuth();

  const challengesQuery = useQuery({
    queryKey: ['landing', 'challenges'],
    queryFn: () => api.get('/challenges?size=6&sort=popularity'),
  });

  const solutionsQuery = useQuery({
    queryKey: ['landing', 'solutions'],
    queryFn: () => api.get('/solutions?size=3'),
  });

  const challenges = challengesQuery.data?.content || [];
  const hasShowcase = challenges.some((c) => c.showcase) || capabilities?.showcaseCatalogEnabled;

  return (
    <div className="divide-y divide-[var(--border-hairline)]">
      <HeroSection isAuthenticated={isAuthenticated} />
      <HowItWorksStrip />

      <section className="py-12 sm:py-16">
        <div className="synergia-container space-y-6">
          <SectionHeader
            title="Open challenges seeking project teams"
            description={
              hasShowcase
                ? 'Active organization briefs alongside clearly labeled showcase examples illustrating real civic, climate, healthcare, and education workflows.'
                : 'Active briefs published by organizations with structured evaluation criteria, timelines, and team workspaces.'
            }
            actions={
              <Button asChild variant="outline" size="sm">
                <Link to="/challenges">Browse all challenges</Link>
              </Button>
            }
          />

          {hasShowcase ? <ShowcaseNotice compact /> : null}

          {challengesQuery.isLoading ? (
            <CardGridSkeleton count={6} />
          ) : challengesQuery.isError ? (
            <ErrorState
              message="Could not fetch challenges right now."
              onRetry={() => challengesQuery.refetch()}
            />
          ) : challenges.length === 0 ? (
            <EmptyState
              title="No open challenges yet"
              description="Create an organization to publish the first real-world challenge brief for builders."
              action={
                <Button asChild size="sm">
                  <Link to={isAuthenticated ? '/organizations/new' : '/register'}>
                    {isAuthenticated ? 'Create Organization' : 'Register to Publish'}
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {challenges.map((ch) => (
                <ChallengeCard key={ch.id} challenge={ch} />
              ))}
            </div>
          )}
        </div>
      </section>

      <AudienceAndWorkspaceSections />
      <SolutionsAndTrustSections
        solutionsQuery={solutionsQuery}
        isAuthenticated={isAuthenticated}
      />
    </div>
  );
}
