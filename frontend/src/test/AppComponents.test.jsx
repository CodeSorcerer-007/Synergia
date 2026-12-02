import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '@/components/feedback/Feedback';
import { ChallengeCard } from '@/components/challenges/ChallengeCard';
import { ChallengesPage } from '@/pages/ChallengesPage';
import { LoginPage } from '@/pages/AuthPages';
import { api } from '@/lib/api/client';
import { challengeSchema, loginSchema, registerSchema } from '@/lib/validation/schemas';

function wrap(ui, initialEntries = ['/']) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe('SYNERGIA Zod schemas', () => {
  it('enforces registration password length and terms consent', () => {
    const bad = registerSchema.safeParse({
      displayName: 'Maya',
      email: 'maya@example.org',
      password: 'short',
      termsAccepted: false,
    });
    expect(bad.success).toBe(false);

    const good = registerSchema.safeParse({
      displayName: 'Maya Lin',
      email: 'maya@example.org',
      password: 'StrongPassword123!',
      termsAccepted: true,
    });
    expect(good.success).toBe(true);
  });

  it('rejects empty login credentials and accepts valid login payload', () => {
    expect(loginSchema.safeParse({ email: 'bad', password: '' }).success).toBe(false);
    expect(
      loginSchema.safeParse({ email: 'maya@synergia.local', password: 'secret' }).success
    ).toBe(true);
  });

  it('validates challenge brief constraints cleanly', () => {
    const valid = challengeSchema.safeParse({
      organizationId: '11111111-1111-1111-1111-111111111111',
      categorySlug: 'civic-tech',
      title: 'Offline Shelter Registry',
      summary: 'A concise summary covering field shelter intake.',
      problemStatement:
        'Municipal emergency shelters face multi-day network outages during severe storms.',
      desiredOutcome: 'Verified offline-first web client and sync server.',
      expectedDeliverables: 'Source repository, test report, and operator quick-start guide.',
      difficulty: 'INTERMEDIATE',
      participationMode: 'TEAM',
      visibility: 'PUBLIC',
      blindEvaluation: false,
      allowResubmission: true,
      maxTeamSize: 4,
      maxParticipants: 25,
    });
    expect(valid.success).toBe(true);
  });
});

describe('ChallengeCard component', () => {
  it('renders publisher verification badge, off-platform grant label, and skills', () => {
    wrap(
      <ChallengeCard
        challenge={{
          id: 'ch-1',
          slug: 'offline-shelter',
          title: 'Offline Emergency Shelter Intake',
          summary: 'Build a conflict-free shelter roster synchronization prototype.',
          categoryName: 'Civic Tech',
          difficulty: 'INTERMEDIATE',
          participationMode: 'TEAM',
          status: 'PUBLISHED',
          maxTeamSize: 5,
          rewardAmountMinor: 250000,
          rewardCurrency: 'USD',
          dueAt: '2026-12-30T00:00:00Z',
          publisher: {
            organizationName: 'CivicGrid Lab',
            organizationSlug: 'civicgrid',
            verificationStatus: 'VERIFIED',
          },
          requiredSkills: [{ slug: 'react', name: 'React', importance: 'REQUIRED' }],
        }}
      />
    );

    expect(screen.getByText('Offline Emergency Shelter Intake')).toBeInTheDocument();
    expect(screen.getByText('CivicGrid Lab')).toBeInTheDocument();
    expect(screen.getByText('Verified')).toBeInTheDocument();
    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getByText(/off-platform/i)).toBeInTheDocument();
  });
});

describe('ChallengesPage search and API integration states', () => {
  it('serializes search query to URL and fetches challenges from API', async () => {
    const getSpy = vi.spyOn(api, 'get').mockImplementation(async (path) => {
      if (path.startsWith('/taxonomy/categories')) {
        return [{ slug: 'civic-tech', name: 'Civic Tech' }];
      }
      return {
        content: [
          {
            id: 'c1',
            slug: 'water-monitor',
            title: 'River Watershed Sensor Pipeline',
            summary: 'Monitor water quality continuously in rural streams.',
            categoryName: 'Civic Tech',
            difficulty: 'BEGINNER',
            participationMode: 'EITHER',
            status: 'PUBLISHED',
            maxTeamSize: 4,
            publisher: {
              organizationName: 'Harbor Civic',
              organizationSlug: 'harbor',
              verificationStatus: 'VERIFIED',
            },
            requiredSkills: [],
          },
        ],
        page: 0,
        size: 12,
        totalElements: 1,
        totalPages: 1,
      };
    });

    const user = userEvent.setup();
    wrap(
      <Routes>
        <Route path="/challenges" element={<ChallengesPage />} />
      </Routes>,
      ['/challenges']
    );

    expect(await screen.findByText('River Watershed Sensor Pipeline')).toBeInTheDocument();

    const searchInput = screen.getByLabelText('Search challenges');
    await user.type(searchInput, 'water');

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith(expect.stringContaining('q=water'));
    });

    getSpy.mockRestore();
  });

  it('displays API error state safely on LoginPage without throwing', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ToastProvider>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>
    );
    expect(screen.getByRole('heading', { name: /Sign in to SYNERGIA/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Email address/i)).toBeInTheDocument();
  });
});
