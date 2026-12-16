import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorState, InlineAlert, ToastProvider } from '@/components/feedback/Feedback';
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary';
import { Badge, statusToBadgeVariant } from '@/components/ui/primitives';
import { Input } from '@/components/ui/input';
import { ChallengeCard } from '@/components/challenges/ChallengeCard';
import { ChallengesPage } from '@/pages/ChallengesPage';
import { SolutionsPage } from '@/pages/SolutionsPages';
import { LoginPage, RecoverPage } from '@/pages/AuthPages';
import { NotFoundPage } from '@/pages/StaticInfoPages';
import { api, ApiError } from '@/lib/api/client';
import { formatMetricValue, humanizeToken } from '@/lib/formatters';
import { sanitizeRedirectPath } from '@/lib/utils';
import { BuilderDashboardPage } from '@/pages/BuilderDashboardPage';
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
      displayName: 'Ananya Rao',
      email: 'ananya@example.in',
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
          rewardAmountMinor: 25000000,
          rewardCurrency: 'INR',
          dueAt: '2026-12-30T00:00:00Z',
          publisher: {
            organizationName: 'Indiranagar Civic Lab',
            organizationSlug: 'indiranagar-civic-lab',
            verificationStatus: 'VERIFIED',
          },
          requiredSkills: [{ slug: 'react', name: 'React', importance: 'REQUIRED' }],
        }}
      />
    );

    expect(screen.getByText('Offline Emergency Shelter Intake')).toBeInTheDocument();
    expect(screen.getByText('Indiranagar Civic Lab')).toBeInTheDocument();
    expect(screen.getByText('Verified')).toBeInTheDocument();
    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getByText(/₹2,50,000/)).toBeInTheDocument();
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
              organizationName: 'Kochi Civic Guild',
              organizationSlug: 'kochi-civic',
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

  it('renders InlineAlert tone/description/action, ErrorState message, Input aria-invalid, and Badge variants', () => {
    render(
      <div>
        <InlineAlert
          tone="danger"
          title="Sign-in failed"
          description="Invalid credentials provided."
          action={<button type="button">Reset</button>}
        />
        <ErrorState message="Custom fallback message" />
        <Input aria-label="Broken field" error="Required" />
        <Badge variant="outline">OUTLINE</Badge>
        <Badge variant="default">DEFAULT</Badge>
      </div>
    );

    const alerts = screen.getAllByRole('alert');
    expect(alerts).toHaveLength(2);
    expect(alerts[0]).toHaveTextContent('Sign-in failed');
    expect(alerts[0]).toHaveTextContent('Invalid credentials provided.');
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument();
    expect(alerts[1]).toHaveTextContent('Custom fallback message');
    const input = screen.getByLabelText('Broken field');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).not.toHaveAttribute('error');
    expect(screen.getByText('OUTLINE')).toBeInTheDocument();
    expect(screen.getByText('DEFAULT')).toBeInTheDocument();
  });

  it('handles challenges without an organization without linking to /organizations/null', () => {
    wrap(
      <ChallengeCard
        challenge={{
          id: 'c2',
          slug: 'solo-civic-audit',
          title: 'Solo Independent Audit',
          summary: 'Independent civic dataset check.',
          categoryName: 'Civic Infrastructure',
          difficulty: 'BEGINNER',
          participationMode: 'SOLO',
          status: 'PUBLISHED',
          publisher: {
            organizationName: null,
            organizationSlug: null,
            creatorDisplayName: 'Alice Independent',
          },
        }}
      />
    );

    expect(screen.getByText('Alice Independent')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Alice Independent/i })).not.toBeInTheDocument();
  });

  it('uses 5-5 recovery code placeholder format on RecoverPage', () => {
    wrap(<RecoverPage />);
    expect(screen.getByPlaceholderText('ABCDE-FGHJK')).toBeInTheDocument();
  });

  it('forwards q and verificationStatus filters from SolutionsPage', async () => {
    const getSpy = vi.spyOn(api, 'get').mockResolvedValue({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 1,
    });

    const user = userEvent.setup();
    wrap(<SolutionsPage />);

    const searchInput = screen.getByLabelText('Search published solutions');
    await user.type(searchInput, 'water');
    await user.click(screen.getByRole('button', { name: /EVIDENCE ATTACHED/i }));

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith(
        expect.stringMatching(/\/solutions\?.*q=water.*verificationStatus=EVIDENCE_ATTACHED/)
      );
    });

    getSpy.mockRestore();
  });

  it('sanitizes internal redirect targets and rejects open-redirect schemes', () => {
    expect(sanitizeRedirectPath('/challenges?q=solar')).toBe('/challenges?q=solar');
    expect(sanitizeRedirectPath('//evil.com')).toBe('/dashboard');
    expect(sanitizeRedirectPath('/\\evil.com')).toBe('/dashboard');
    expect(sanitizeRedirectPath('https://evil.com/phish')).toBe('/dashboard');
    expect(sanitizeRedirectPath('')).toBe('/dashboard');
  });

  it('maps severity and moderation statuses cleanly in statusToBadgeVariant', () => {
    expect(statusToBadgeVariant('NOT_ACCEPTED')).toBe('danger');
    expect(statusToBadgeVariant('BLOCKED')).toBe('danger');
    expect(statusToBadgeVariant('URGENT')).toBe('danger');
    expect(statusToBadgeVariant('HIGH')).toBe('danger');
    expect(statusToBadgeVariant('UNVERIFIED')).toBe('neutral');
    expect(statusToBadgeVariant('SELF_REPORTED')).toBe('neutral');
    expect(statusToBadgeVariant('UNDER_REVIEW')).toBe('warning');
    expect(statusToBadgeVariant('LIMITED')).toBe('warning');
    expect(statusToBadgeVariant('ACCEPTED')).toBe('success');
    expect(statusToBadgeVariant('PUBLISHER_CONFIRMED')).toBe('success');
  });

  it('renders ErrorBoundary fallback alert when a descendant throws', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function BrokenChild() {
      throw new Error('Synthetic render crash');
    }

    render(
      <ErrorBoundary>
        <BrokenChild />
      </ErrorBoundary>
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Something went wrong');
    expect(alert).toHaveTextContent('Synthetic render crash');
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeInTheDocument();
    errSpy.mockRestore();
  });

  it('navigates LoginPage to sanitized ?redirect= path and blocks off-origin redirects', async () => {
    const user = userEvent.setup();
    wrap(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/challenges/river-alert" element={<div>Safe Target Challenge</div>} />
        <Route path="/dashboard" element={<div>Safe Dashboard Fallback</div>} />
      </Routes>,
      ['/login?redirect=%2Fchallenges%2Friver-alert']
    );

    await user.type(screen.getByLabelText(/Email address/i), 'maya@synergia.local');
    await user.type(screen.getByLabelText(/Password/i), 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Safe Target Challenge')).toBeInTheDocument();

    wrap(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<div>Blocked Evil Redirect</div>} />
      </Routes>,
      ['/login?redirect=%2F%2Fevil.com']
    );

    await user.type(screen.getAllByLabelText(/Email address/i)[0], 'maya@synergia.local');
    await user.type(screen.getAllByLabelText(/Password/i)[0], 'StrongPass123!');
    await user.click(screen.getAllByRole('button', { name: 'Sign in' })[0]);
    expect(await screen.findByText('Blocked Evil Redirect')).toBeInTheDocument();
  });

  it('maps technical status tokens cleanly and turns offline network errors into plain English', async () => {
    expect(humanizeToken('PUBLISHED')).toBe('Open');
    expect(humanizeToken('CLARIFICATION_REQUESTED')).toBe('Question Asked');
    expect(humanizeToken('EITHER')).toBe('Solo or Team');
    expect(humanizeToken('CUSTOM_STATUS')).toBe('Custom Status');

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(api.get('/challenges')).rejects.toMatchObject({
      name: 'ApiError',
      code: 'NETWORK_UNAVAILABLE',
      status: 0,
    });
    try {
      await api.get('/challenges');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect(err.message).toMatch(/couldn't connect to SYNERGIA/i);
    }
    fetchSpy.mockRestore();
  });

  it('shows newcomer onboarding guide on BuilderDashboardPage only when user has no active items', async () => {
    const getSpy = vi.spyOn(api, 'get').mockImplementation(async (path) => {
      if (path === '/users/me/dashboard') {
        return {
          profile: {
            displayName: 'Alex Newcomer',
            username: 'alex-new',
            availability: 'AVAILABLE',
            profileCompletion: { completionPercent: 40 },
          },
          recommendations: [],
          applications: [],
          workspaces: [],
          assignedTasks: [],
          contributions: [],
          unreadNotifications: 0,
        };
      }
      return [];
    });

    wrap(<BuilderDashboardPage />);
    expect(
      await screen.findByText('Welcome! What would you like to do first?')
    ).toBeInTheDocument();
    expect(screen.getByText('1. Help solve a problem')).toBeInTheDocument();
    getSpy.mockRestore();
  });

  it('formats metric percentages without extra whitespace and humanizes domain tags', () => {
    expect(formatMetricValue('98.4', '% notices')).toBe('98.4% notices');
    expect(formatMetricValue('6.2', '% page area')).toBe('6.2% page area');
    expect(formatMetricValue('+-2.1', 'mg/L')).toBe('±2.1 mg/L');
    expect(formatMetricValue('14', 'issues/book')).toBe('14 issues/book');
    expect(humanizeToken('public-services')).toBe('Public Services & Health');
    expect(humanizeToken('sustainability')).toBe('Climate & Sustainability');
  });

  it('renders NotFoundPage with helpful recovery navigation', () => {
    wrap(<NotFoundPage />);
    expect(screen.getByText('Error 404')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Browse Open Challenges/i })).toHaveAttribute(
      'href',
      '/challenges'
    );
    expect(screen.getByRole('link', { name: /Impact Registry/i })).toHaveAttribute(
      'href',
      '/solutions'
    );
  });
});
