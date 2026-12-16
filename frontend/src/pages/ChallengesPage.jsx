import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Compass, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { api } from '@/lib/api/client';
import { ChallengeCard } from '@/components/challenges/ChallengeCard';
import { Button } from '@/components/ui/button';
import { Input, SelectNative } from '@/components/ui/input';
import { Badge, Card, Pagination, ShowcaseNotice } from '@/components/ui/primitives';
import { CardGridSkeleton, EmptyState, ErrorState } from '@/components/feedback/Feedback';
import { cn } from '@/lib/utils';
import { humanizeToken } from '@/lib/formatters';

export function ChallengesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get('q') || '';
  const [searchText, setSearchText] = useState(qParam);

  const category = searchParams.get('category') || '';
  const skill = searchParams.get('skill') || '';
  const difficulty = searchParams.get('difficulty') || '';
  const participationMode = searchParams.get('participationMode') || '';
  const hasReward = searchParams.get('hasReward') || '';
  const status = searchParams.get('status') || 'PUBLISHED';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page') || 0);

  useEffect(() => {
    setSearchText(qParam);
  }, [qParam]);

  useEffect(() => {
    if (searchText === qParam) return undefined;
    const handle = window.setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (searchText.trim()) {
            next.set('q', searchText.trim());
          } else {
            next.delete('q');
          }
          next.delete('page');
          return next;
        },
        { replace: true }
      );
    }, 180);
    return () => window.clearTimeout(handle);
  }, [searchText, qParam, setSearchParams]);

  const categoriesQuery = useQuery({
    queryKey: ['taxonomy', 'categories'],
    queryFn: () => api.get('/taxonomy/categories'),
    staleTime: 10 * 60_000,
  });

  const skillsQuery = useQuery({
    queryKey: ['taxonomy', 'skills'],
    queryFn: () => api.get('/taxonomy/skills'),
    staleTime: 10 * 60_000,
  });

  const queryString = (() => {
    const p = new URLSearchParams();
    if (qParam) p.set('q', qParam);
    if (category) p.set('category', category);
    if (skill) p.set('skill', skill);
    if (difficulty) p.set('difficulty', difficulty);
    if (participationMode) p.set('participationMode', participationMode);
    if (hasReward === 'true') p.set('hasReward', 'true');
    if (status) p.set('status', status);
    p.set('sort', sort);
    p.set('page', String(page));
    p.set('size', '12');
    return p.toString();
  })();

  const challengesQuery = useQuery({
    queryKey: ['challenges', 'list', queryString],
    queryFn: () => api.get(`/challenges?${queryString}`),
    placeholderData: (prev) => prev,
  });

  const updateParam = (key, value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (key !== 'q' && searchText.trim()) {
        next.set('q', searchText.trim());
      }
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
      if (key !== 'page') next.delete('page');
      return next;
    });
  };

  const clearAllFilters = () => {
    setSearchText('');
    setSearchParams({});
  };

  const activeChips = [];
  if (qParam) activeChips.push({ key: 'q', label: `Search: "${qParam}"` });
  if (category)
    activeChips.push({ key: 'category', label: `Category: ${humanizeToken(category)}` });
  if (skill) activeChips.push({ key: 'skill', label: `Skill: ${humanizeToken(skill)}` });
  if (difficulty)
    activeChips.push({ key: 'difficulty', label: `Level: ${humanizeToken(difficulty)}` });
  if (participationMode) {
    activeChips.push({
      key: 'participationMode',
      label: `Mode: ${humanizeToken(participationMode)}`,
    });
  }
  if (hasReward === 'true')
    activeChips.push({ key: 'hasReward', label: 'Off-platform grant listed' });
  if (status && status !== 'PUBLISHED') {
    activeChips.push({ key: 'status', label: `Status: ${humanizeToken(status)}` });
  }

  const categories = Array.isArray(categoriesQuery.data) ? categoriesQuery.data : [];
  const skillsList = Array.isArray(skillsQuery.data) ? skillsQuery.data : [];
  const data = challengesQuery.data;
  const items = data?.content || [];

  return (
    <div className="synergia-container py-10 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-hairline)] pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            Challenge Directory
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Browse real civic, climate, school, clinic, and neighborhood problems looking for
            collaborators.
          </p>
        </div>
        {data ? (
          <Badge variant="outline" className="self-start sm:self-auto tnum">
            Showing {items.length} of {data.totalElements} challenges
          </Badge>
        ) : null}
      </div>

      <Card className="p-4 space-y-3">
        <form
          className="grid gap-3 md:grid-cols-12"
          onSubmit={(e) => {
            e.preventDefault();
            updateParam('q', searchText.trim());
          }}
        >
          <div className="relative md:col-span-4">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search challenges, skills, keywords..."
              aria-label="Search challenges"
              className="pl-9 pr-8"
            />
            {searchText ? (
              <button
                type="button"
                onClick={() => {
                  setSearchText('');
                  updateParam('q', '');
                }}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="md:col-span-2">
            <SelectNative
              aria-label="Filter by category"
              value={category}
              onChange={(e) => updateParam('category', e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </SelectNative>
          </div>

          <div className="md:col-span-2">
            <SelectNative
              aria-label="Filter by required skill"
              value={skill}
              onChange={(e) => updateParam('skill', e.target.value)}
            >
              <option value="">All skills</option>
              {skillsList.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </SelectNative>
          </div>

          <div className="md:col-span-2">
            <SelectNative
              aria-label="Filter by difficulty"
              value={difficulty}
              onChange={(e) => updateParam('difficulty', e.target.value)}
            >
              <option value="">All levels</option>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
              <option value="EXPERT">Expert</option>
            </SelectNative>
          </div>

          <div className="md:col-span-2">
            <SelectNative
              aria-label="Sort challenges"
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
            >
              <option value="newest">Newest</option>
              <option value="popularity">Most popular</option>
              <option value="deadline">Earliest deadline</option>
            </SelectNative>
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-medium text-[var(--text-muted)]">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show:</span>
            </span>
            {[
              { id: 'PUBLISHED', label: 'Open Now' },
              { id: 'CLOSED', label: 'Closed / Finished' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                aria-pressed={status === st.id}
                onClick={() => updateParam('status', st.id)}
                className={cn(
                  'rounded-[var(--radius-sm)] border px-2.5 py-1 font-medium transition-colors cursor-pointer',
                  status === st.id
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                {st.label}
              </button>
            ))}

            <span className="mx-1 h-4 w-px bg-[var(--border-hairline)]" aria-hidden="true" />

            <SelectNative
              aria-label="Filter by participation mode"
              value={participationMode}
              onChange={(e) => updateParam('participationMode', e.target.value)}
              className="h-7 w-auto min-w-[130px] text-xs py-0.5"
            >
              <option value="">Solo &amp; Team</option>
              <option value="SOLO">Solo only</option>
              <option value="TEAM">Team only</option>
              <option value="EITHER">Solo or Team</option>
            </SelectNative>

            <button
              type="button"
              aria-pressed={hasReward === 'true'}
              onClick={() => updateParam('hasReward', hasReward === 'true' ? '' : 'true')}
              className={cn(
                'rounded-[var(--radius-sm)] border px-2.5 py-1 font-medium transition-colors cursor-pointer',
                hasReward === 'true'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              )}
            >
              Includes grant or stipend
            </button>
          </div>

          {activeChips.length > 0 ? (
            <Button type="button" variant="ghost" size="xs" onClick={clearAllFilters}>
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset filters
            </Button>
          ) : null}
        </div>

        {activeChips.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-hairline)] pt-3">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                aria-label={`Remove ${chip.label} filter`}
                onClick={() => {
                  if (chip.key === 'q') setSearchText('');
                  updateParam(chip.key, '');
                }}
                className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)] hover:brightness-95 cursor-pointer"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : null}
      </Card>

      {items.some((ch) => ch.showcase) ? <ShowcaseNotice compact /> : null}

      {challengesQuery.isLoading ? (
        <CardGridSkeleton count={6} />
      ) : challengesQuery.isError ? (
        <ErrorState
          message={challengesQuery.error?.message || 'Unable to load challenge directory.'}
          onRetry={() => challengesQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-5 w-5" aria-hidden="true" />}
          title="No challenges match your active filters"
          description="Try broadening your keyword search, switching skill or difficulty filters, or viewing closed challenges."
          action={
            <Button type="button" variant="outline" onClick={clearAllFilters}>
              Clear all filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((ch) => (
              <ChallengeCard key={ch.id} challenge={ch} />
            ))}
          </div>

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalElements={data.totalElements}
            onPageChange={(nextPage) => updateParam('page', String(nextPage))}
          />
        </>
      )}
    </div>
  );
}
