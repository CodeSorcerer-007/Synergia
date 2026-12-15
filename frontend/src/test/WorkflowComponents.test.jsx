import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { ToastProvider } from '@/components/feedback/Feedback';
import { LoginPage } from '@/pages/AuthPages';
import { PlanTab } from '@/components/workspace/PlanTab';
import { EvaluationTab } from '@/components/workspace/DeliveryAndImpactTabs';
import { AccountSettingsPage } from '@/pages/SettingsPages';
import { AdminPage } from '@/pages/AdminPage';
import { BuilderProfilePage } from '@/pages/PublicEntityPages';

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

describe('SYNERGIA workflow components & guardrails', () => {
  it('toggles password visibility accessibly on LoginPage', async () => {
    const user = userEvent.setup();
    wrap(<LoginPage />);

    const pwdInput = screen.getByLabelText(/Password/i);
    expect(pwdInput).toHaveAttribute('type', 'password');

    const toggleBtn = screen.getByRole('button', { name: 'Reveal characters' });
    await user.click(toggleBtn);
    expect(pwdInput).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide characters' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('switches between List and Board views cleanly in PlanTab', async () => {
    const getSpy = vi.spyOn(api, 'get').mockImplementation(async (path) => {
      if (path.includes('/milestones')) {
        return [
          {
            id: 'ms-1',
            title: 'M1 Intake',
            status: 'IN_PROGRESS',
            progressPercent: 50,
            doneTasks: 1,
            activeTasks: 2,
          },
        ];
      }
      if (path.includes('/tasks')) {
        return [
          {
            id: 't-1',
            title: 'Implement offline sync',
            status: 'TODO',
            priority: 'HIGH',
            milestoneId: 'ms-1',
            milestoneTitle: 'M1 Intake',
            assigneeDisplayName: 'Maya Lin',
            version: 1,
          },
        ];
      }
      return [];
    });

    const user = userEvent.setup();
    wrap(
      <PlanTab
        workspace={{
          id: 'ws-1',
          canWriteCollaboration: true,
          team: { activeMembers: [] },
        }}
      />
    );

    expect(await screen.findByText('Implement offline sync')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Board' }));
    expect(screen.getByText('TODO')).toBeInTheDocument();
    expect(screen.getByText('IN_PROGRESS')).toBeInTheDocument();

    getSpy.mockRestore();
  });

  it('computes live weighted rubric score preview in EvaluationTab', async () => {
    const getSpy = vi.spyOn(api, 'get').mockImplementation(async (path) => {
      if (path.includes('/submissions')) {
        return [
          {
            id: 'sub-1',
            versionNumber: 1,
            title: 'Release v1',
            status: 'SUBMITTED',
            evaluations: [],
          },
        ];
      }
      return [];
    });

    const user = userEvent.setup();
    wrap(
      <EvaluationTab
        workspace={{
          id: 'ws-1',
          challengeId: 'ch-1',
          isEvaluator: true,
          isOrgManager: false,
          team: { name: 'Civic Sync' },
        }}
        challenge={{
          evaluationCriteria: [
            { id: 'c1', name: 'Fit', maxScore: 10, weightPercent: 50 },
            { id: 'c2', name: 'Reliability', maxScore: 10, weightPercent: 50 },
          ],
        }}
      />
    );

    expect(await screen.findByText('100.0 / 100')).toBeInTheDocument();
    const fitScoreInput = screen.getByLabelText('Score for Fit');
    await user.clear(fitScoreInput);
    await user.type(fitScoreInput, '6');

    expect(await screen.findByText('80.0 / 100')).toBeInTheDocument();
    getSpy.mockRestore();
  });

  it('opens ConfirmDialog before account deactivation on AccountSettingsPage', async () => {
    const user = userEvent.setup();
    wrap(<AccountSettingsPage />);

    await user.click(screen.getByRole('button', { name: 'Deactivate Account' }));
    expect(
      await screen.findByRole('heading', { name: /Deactivate your SYNERGIA account/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm Deactivation' })).toBeInTheDocument();
  });

  it('opens moderation confirmation dialog before rejecting a pending challenge in AdminPage', async () => {
    const getSpy = vi.spyOn(api, 'get').mockImplementation(async (path) => {
      if (path.includes('/admin/overview')) {
        return {
          totalUsers: 10,
          totalOrganizations: 3,
          totalChallenges: 5,
          publishedChallenges: 4,
          pendingReviewChallenges: 1,
          openReports: 0,
          escalatedReports: 0,
          totalSolutions: 2,
        };
      }
      if (path.includes('/admin/challenges/pending')) {
        return {
          content: [
            {
              id: 'ch-pending-1',
              slug: 'pending-test',
              title: 'Pending Flood Sensor Brief',
              summary: 'Needs moderator check.',
              status: 'PENDING_REVIEW',
              publisher: { organizationName: 'Unverified Lab' },
            },
          ],
        };
      }
      return { content: [] };
    });

    const user = userEvent.setup();
    wrap(<AdminPage />);

    expect(await screen.findByText('Pending Flood Sensor Brief')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reject' }));

    expect(
      await screen.findByRole('heading', { name: /Reject "Pending Flood Sensor Brief"/i })
    ).toBeInTheDocument();

    getSpy.mockRestore();
  });

  it('renders BuilderProfilePage without crashing on empty contributions', async () => {
    const getSpy = vi.spyOn(api, 'get').mockImplementation(async (path) => {
      if (path.includes('/contributions')) return [];
      return {
        userId: 'u-1',
        username: 'maya-lin',
        displayName: 'Maya Lin',
        headline: 'Civic Systems Lead',
        availability: 'AVAILABLE',
        weeklyHours: 15,
        experienceLevel: 'SENIOR',
        skills: [{ slug: 'react', name: 'React', proficiency: 'ADVANCED', yearsExperience: 4 }],
        preferredRoles: [],
        interests: [],
        portfolioLinks: [],
      };
    });

    wrap(
      <Routes>
        <Route path="/builders/:username" element={<BuilderProfilePage />} />
      </Routes>,
      ['/builders/maya-lin']
    );

    await waitFor(() => {
      expect(screen.getByText('Maya Lin')).toBeInTheDocument();
      expect(screen.getByText('No recorded contributions yet')).toBeInTheDocument();
    });

    getSpy.mockRestore();
  });
});
