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
import { BuilderDashboardPage } from '@/pages/BuilderDashboardPage';
import { WorkspacePage } from '@/pages/WorkspacePage';
import { FilesTab, ResearchTab } from '@/components/workspace/KnowledgeAndFilesTabs';
import { ApplicationReviewPage } from '@/pages/ApplicationReviewPage';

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
            assigneeDisplayName: 'Ananya Rao',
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
    expect(screen.getByText('To Do', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByText('In Progress', { selector: 'span' })).toBeInTheDocument();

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

    const postSpy = vi.spyOn(api, 'post').mockResolvedValue({});
    await user.type(
      screen.getByLabelText(/Moderation Feedback Note/i),
      'Need clearer acceptance tests'
    );
    await user.click(screen.getByRole('button', { name: 'Confirm Rejection' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/admin/challenges/ch-pending-1/decide', {
        decision: 'REJECT',
        note: 'Need clearer acceptance tests',
      });
    });

    postSpy.mockRestore();
    getSpy.mockRestore();
  });

  it('surfaces unanswered clarification requests cleanly on BuilderDashboardPage', async () => {
    const getSpy = vi.spyOn(api, 'get').mockImplementation(async (path) => {
      if (path === '/users/me/dashboard') {
        return {
          profile: {
            displayName: 'Ananya Rao',
            username: 'ananya-rao',
            availability: 'AVAILABLE',
            profileCompletion: { completionPercent: 100 },
          },
          recommendations: [],
          applications: [
            {
              id: 'app-pending-clarify',
              challengeTitle: 'Sensor Mesh',
              clarificationPrompt: 'Provide bench test plan',
              clarificationResponse: null,
              status: 'UNDER_REVIEW',
            },
            {
              id: 'app-already-answered',
              challengeTitle: 'Water Grid',
              clarificationPrompt: 'Already confirmed?',
              clarificationResponse: 'Yes confirmed',
              status: 'UNDER_REVIEW',
            },
          ],
          workspaces: [],
          assignedTasks: [],
          contributions: [],
          unreadNotifications: 0,
        };
      }
      return [];
    });

    wrap(<BuilderDashboardPage />);

    expect(await screen.findByText('Clarification requested on "Sensor Mesh"')).toBeInTheDocument();
    expect(screen.getByText('Provide bench test plan')).toBeInTheDocument();
    expect(screen.queryByText('Clarification requested on "Water Grid"')).not.toBeInTheDocument();

    getSpy.mockRestore();
  });

  it('shows Invite Collaborator form only to TEAM_LEAD or org managers in WorkspacePage', async () => {
    let role = 'CONTRIBUTOR';
    const getSpy = vi.spyOn(api, 'get').mockImplementation(async (path) => {
      if (path === '/workspaces/ws-role-test') {
        return {
          id: 'ws-role-test',
          title: 'River Telemetry Workspace',
          challengeId: 'ch-1',
          challengeTitle: 'River Telemetry',
          status: 'ACTIVE',
          workspaceRole: role,
          isOrgManager: false,
          canWriteCollaboration: true,
          overallProgressPercent: 40,
          totalTasks: 5,
          doneTasks: 2,
          blockedTasks: 0,
          problemStatement: 'Measure river levels offline.',
          expectedDeliverables: 'Firmware and gateway software.',
          milestones: [],
          team: {
            name: 'Telemetry Crew',
            inviteCode: null,
            activeMembers: [{ id: 'm1', username: 'ananya-rao', displayName: 'Ananya Rao', role }],
          },
        };
      }
      if (path === '/challenges/ch-1') {
        return { id: 'ch-1', evaluationCriteria: [] };
      }
      return [];
    });
    const postSpy = vi.spyOn(api, 'post').mockRejectedValue(new Error('No WS needed in test'));

    const contribView = wrap(
      <Routes>
        <Route path="/workspaces/:workspaceId" element={<WorkspacePage />} />
      </Routes>,
      ['/workspaces/ws-role-test']
    );

    expect(await screen.findByText('River Telemetry Workspace')).toBeInTheDocument();
    expect(screen.queryByText('Invite Collaborator')).not.toBeInTheDocument();
    contribView.unmount();

    role = 'TEAM_LEAD';
    const leadView = wrap(
      <Routes>
        <Route path="/workspaces/:workspaceId" element={<WorkspacePage />} />
      </Routes>,
      ['/workspaces/ws-role-test']
    );

    expect(await screen.findByText('Invite Collaborator')).toBeInTheDocument();
    expect(screen.getByLabelText('Teammate username or email')).toBeInTheDocument();
    leadView.unmount();

    postSpy.mockRestore();
    getSpy.mockRestore();
  });

  it('renders BuilderProfilePage without crashing on empty contributions', async () => {
    const getSpy = vi.spyOn(api, 'get').mockImplementation(async (path) => {
      if (path.includes('/contributions')) return [];
      return {
        userId: 'u-1',
        username: 'ananya-rao',
        displayName: 'Ananya Rao',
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
      ['/builders/ananya-rao']
    );

    await waitFor(() => {
      expect(screen.getByText('Ananya Rao')).toBeInTheDocument();
      expect(screen.getByText('No recorded contributions yet')).toBeInTheDocument();
    });

    getSpy.mockRestore();
  });

  it('uses download-access SIGNED_URL directly in FilesTab without cross-origin fetch', async () => {
    const getSpy = vi.spyOn(api, 'get').mockImplementation(async (path) => {
      if (path === '/workspaces/ws-dl/attachments') {
        return [
          {
            id: 'att-1',
            displayFilename: 'concentrator-spec.md',
            mimeType: 'text/markdown',
            sizeBytes: 2048,
            createdAt: '2026-12-16T08:00:00Z',
          },
        ];
      }
      if (path === '/attachments/att-1/download-access') {
        return {
          mode: 'SIGNED_URL',
          signedUrl: 'https://s3.us-east-005.backblazeb2.com/synergia/signed-spec',
          filename: 'concentrator-spec.md',
        };
      }
      return [];
    });
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const user = userEvent.setup();
    wrap(<FilesTab workspace={{ id: 'ws-dl', canWriteCollaboration: true }} />);

    expect(await screen.findByText('concentrator-spec.md')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Download' }));

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith('/attachments/att-1/download-access');
      expect(clickSpy).toHaveBeenCalledTimes(1);
    });
    expect(fetchSpy).not.toHaveBeenCalled();

    clickSpy.mockRestore();
    fetchSpy.mockRestore();
    getSpy.mockRestore();
  });

  it('submits ResearchTab field interview without URL and links workspace attachment cleanly', async () => {
    const getSpy = vi.spyOn(api, 'get').mockImplementation(async (path) => {
      if (path === '/workspaces/ws-res/attachments') {
        return [{ id: 'att-9', displayFilename: 'ward-checklist.md' }];
      }
      return [];
    });
    const postSpy = vi.spyOn(api, 'post').mockResolvedValue({ id: 'res-1' });

    const user = userEvent.setup();
    wrap(<ResearchTab workspace={{ id: 'ws-res', canWriteCollaboration: true }} />);

    await screen.findByLabelText(/Workspace Attachment/i);
    await user.type(screen.getByLabelText(/Title/i), 'Night Shift Ward Notes');
    await user.selectOptions(screen.getByLabelText(/Source Type/i), 'INTERVIEW');
    await user.selectOptions(screen.getByLabelText(/Workspace Attachment/i), 'att-9');
    await user.type(
      screen.getByLabelText(/Key Findings \/ Notes/i),
      'Captured offline log intervals from 4 ward nurses.'
    );
    await user.click(screen.getByRole('button', { name: 'Save Research Reference' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/workspaces/ws-res/research-items', {
        title: 'Night Shift Ward Notes',
        sourceType: 'INTERVIEW',
        url: null,
        attachmentId: 'att-9',
        summary: 'Captured offline log intervals from 4 ward nurses.',
      });
    });

    postSpy.mockRestore();
    getSpy.mockRestore();
  });

  it('shows Awaiting Reply badge alongside Shortlisted stage in ApplicationReviewPage', async () => {
    const getSpy = vi.spyOn(api, 'get').mockImplementation(async (path) => {
      if (path.includes('/applications')) {
        return {
          content: [
            {
              id: 'app-1',
              applicantDisplayName: 'Meera Nair',
              applicantUsername: 'meera-nair-1',
              applicantHeadline: 'Embedded telemetry engineer',
              availabilityNote: '18 hrs/week',
              status: 'SHORTLISTED',
              motivation: 'Field clinic support.',
              proposedContribution: 'Offline IndexedDB queue.',
              clarificationPrompt: 'Share test plan for blackout recovery.',
              clarificationResponse: null,
              createdAt: '2026-12-16T08:00:00Z',
            },
          ],
        };
      }
      return { id: 'ch-1', title: 'Oxygen Logbook' };
    });

    wrap(
      <Routes>
        <Route path="/challenges/:challengeId/applications" element={<ApplicationReviewPage />} />
      </Routes>,
      ['/challenges/ch-1/applications']
    );

    expect(await screen.findByText('Meera Nair')).toBeInTheDocument();
    expect(screen.getAllByText('Shortlisted').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Awaiting Reply').length).toBeGreaterThanOrEqual(2);

    getSpy.mockRestore();
  });
});
