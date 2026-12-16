import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { useAuth } from '@/app/providers/AuthProvider';
import { ChallengeCard } from '@/components/challenges/ChallengeCard';
import { Button } from '@/components/ui/button';
import { SectionHeader } from '@/components/ui/primitives';
import { CardGridSkeleton, ErrorState } from '@/components/feedback/Feedback';
import { HeroSection } from '@/pages/landing/HeroSection';
import {
  AudienceAndWorkspaceSections,
  HowItWorksStrip,
} from '@/pages/landing/WorkflowAndRolesSection';
import { SolutionsAndTrustSections } from '@/pages/landing/SolutionsAndTrustSection';

export function LandingPage() {
  const { isAuthenticated } = useAuth();

  const challengesQuery = useQuery({
    queryKey: ['landing', 'challenges'],
    queryFn: () => api.get('/challenges?size=6&sort=popularity'),
  });

  const solutionsQuery = useQuery({
    queryKey: ['landing', 'solutions'],
    queryFn: () => api.get('/solutions?size=3'),
  });

  const challenges = challengesQuery.data?.content || [];

  return (
    <div className="divide-y divide-[var(--border-hairline)]">
      <HeroSection isAuthenticated={isAuthenticated} />
      <HowItWorksStrip />

      <section className="py-12 sm:py-16">
        <div className="synergia-container space-y-8">
          <SectionHeader
            title="Open challenges seeking project teams"
            description="Active briefs published by Indian municipal corporations, watershed trusts, transit labs, clinics, and schools."
            actions={
              <Button asChild variant="outline" size="sm">
                <Link to="/challenges">Browse all challenges</Link>
              </Button>
            }
          />

          {challengesQuery.isLoading ? (
            <CardGridSkeleton count={6} />
          ) : challengesQuery.isError ? (
            <ErrorState
              message="Could not fetch challenges right now."
              onRetry={() => challengesQuery.refetch()}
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
