import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal } from 'lucide-react';
import { api } from '@/lib/api/client';
import { ChallengeCard } from '@/components/challenges/ChallengeCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/overlay';
import { EmptyState, ErrorState, PageSkeleton } from '@/components/feedback/Feedback';

export function ChallengesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || 'ALL';
  const difficulty = searchParams.get('difficulty') || 'ALL';
  const mode = searchParams.get('mode') || 'ALL';
  const status = searchParams.get('status') || 'PUBLISHED';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page') || 0);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'ALL') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const categoriesQuery = useQuery({
    queryKey: ['taxonomy', 'categories'],
    queryFn: () => api.get('/taxonomy/categories', { skipAuthRefresh: true }),
    staleTime: 10 * 60_000,
  });

  const challengesQuery = useQuery({
    queryKey: ['challenges', { q, category, difficulty, mode, status, sort, page }],
    queryFn: () => {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (category !== 'ALL') params.set('category', category);
      if (difficulty !== 'ALL') params.set('difficulty', difficulty);
      if (mode !== 'ALL') params.set('mode', mode);
      if (status) params.set('status', status);
      params.set('sort', sort);
      params.set('page', String(page));
      params.set('size', '12');
      return api.get(`/challenges?${params.toString()}`);
    },
  });

  const categories = categoriesQuery.data ?? [];
  const data = challengesQuery.data;
  const items = data?.content ?? [];
  const totalPages = data?.totalPages ?? 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
            Challenge Directory
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Discover real engineering, civic, climate, and education problems seeking structured
            execution teams.
          </p>
        </div>
        {data && (
          <p className="text-sm text-[var(--text-muted)]">
            Showing <strong className="text-[var(--text)]">{data.totalElements}</strong> challenges
          </p>
        )}
      </div>

      <div className="mt-6 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-4 relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
            <Input
              aria-label="Search challenges"
              placeholder="Search challenges, skills, keywords…"
              className="pl-9"
              value={q}
              onChange={(e) => updateFilter('q', e.target.value)}
            />
          </div>

          <div className="md:col-span-2">
            <Select value={category} onValueChange={(v) => updateFilter('category', v)}>
              <SelectTrigger aria-label="Filter by category">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select value={difficulty} onValueChange={(v) => updateFilter('difficulty', v)}>
              <SelectTrigger aria-label="Filter by difficulty">
                <SelectValue placeholder="Difficulty" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All levels</SelectItem>
                <SelectItem value="BEGINNER">Beginner</SelectItem>
                <SelectItem value="INTERMEDIATE">Intermediate</SelectItem>
                <SelectItem value="ADVANCED">Advanced</SelectItem>
                <SelectItem value="EXPERT">Expert</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select value={mode} onValueChange={(v) => updateFilter('mode', v)}>
              <SelectTrigger aria-label="Filter by participation mode">
                <SelectValue placeholder="Participation" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Solo &amp; Team</SelectItem>
                <SelectItem value="SOLO">Solo only</SelectItem>
                <SelectItem value="TEAM">Team only</SelectItem>
                <SelectItem value="EITHER">Either</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select value={sort} onValueChange={(v) => updateFilter('sort', v)}>
              <SelectTrigger aria-label="Sort challenges">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest</SelectItem>
                <SelectItem value="popular">Most Popular</SelectItem>
                <SelectItem value="deadline">Closing Soonest</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span className="text-[var(--text-muted)]">Lifecycle:</span>
            {['PUBLISHED', 'CLOSED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => updateFilter('status', st)}
                className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                  status === st
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {(q ||
            category !== 'ALL' ||
            difficulty !== 'ALL' ||
            mode !== 'ALL' ||
            status !== 'PUBLISHED') && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-medium text-[var(--accent)] hover:underline"
            >
              Reset all filters
            </button>
          )}
        </div>
      </div>

      {challengesQuery.isLoading ? (
        <div className="mt-8">
          <PageSkeleton cards={6} />
        </div>
      ) : challengesQuery.isError ? (
        <div className="mt-8">
          <ErrorState
            message={challengesQuery.error?.message || 'Unable to load challenges.'}
            onRetry={() => challengesQuery.refetch()}
          />
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No challenges match these filters"
            description="Try clearing search keywords or switching category and difficulty filters."
            action={
              <Button variant="outline" onClick={resetFilters}>
                Reset filters
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {items.map((c) => (
              <ChallengeCard key={c.id} challenge={c} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-between border-t border-[var(--border)] pt-5 text-sm">
              <span className="text-[var(--text-muted)]">
                Page {page + 1} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 0}
                  onClick={() => updateFilter('page', String(page - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page + 1 >= totalPages}
                  onClick={() => updateFilter('page', String(page + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
