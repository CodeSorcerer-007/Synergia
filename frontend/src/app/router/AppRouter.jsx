import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { PageSkeleton } from '@/components/feedback/Feedback';
import { LandingPage } from '@/pages/LandingPage';
import { HowItWorksPage, ForOrganizationsPage, TrustAndSafetyPage } from '@/pages/StaticInfoPages';
import { LoginPage, RegisterPage, RecoverPage, VerifyEmailPage } from '@/pages/AuthPages';
import { ChallengesPage } from '@/pages/ChallengesPage';
import { ChallengeDetailPage } from '@/pages/ChallengeDetailPage';
import { SolutionsPage, SolutionDetailPage } from '@/pages/SolutionsPages';
import { OrganizationProfilePage, BuilderProfilePage } from '@/pages/PublicEntityPages';
import { BuilderDashboardPage, MyApplicationsPage } from '@/pages/BuilderDashboardPage';
import { WorkspacesIndexPage } from '@/pages/WorkspacesIndexPage';
import { WorkspacePage } from '@/pages/WorkspacePage';
import { ProfileSettingsPage, AccountSettingsPage, NotificationsPage } from '@/pages/SettingsPages';
import { CreateOrganizationPage, OrgDashboardPage } from '@/pages/OrganizationPages';
import { ChallengeEditorPage } from '@/pages/ChallengeEditorPage';
import { ApplicationReviewPage } from '@/pages/ApplicationReviewPage';
import { AdminPage } from '@/pages/AdminPage';

function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <PageSkeleton cards={3} />
      </div>
    );
  }

  if (!isAuthenticated) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  if (roles && !roles.includes(user?.platformRole)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/for-organizations" element={<ForOrganizationsPage />} />
      <Route path="/trust-and-safety" element={<TrustAndSafetyPage />} />

      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/recover" element={<RecoverPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />

      <Route path="/challenges" element={<ChallengesPage />} />
      <Route path="/challenges/:slug" element={<ChallengeDetailPage />} />
      <Route path="/solutions" element={<SolutionsPage />} />
      <Route path="/solutions/:slug" element={<SolutionDetailPage />} />
      <Route path="/organizations/:slug" element={<OrganizationProfilePage />} />
      <Route path="/builders/:username" element={<BuilderProfilePage />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <BuilderDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/applications"
        element={
          <ProtectedRoute>
            <MyApplicationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/workspaces"
        element={
          <ProtectedRoute>
            <WorkspacesIndexPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/workspaces/:workspaceId"
        element={
          <ProtectedRoute>
            <WorkspacePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <NotificationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings/profile"
        element={
          <ProtectedRoute>
            <ProfileSettingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings/account"
        element={
          <ProtectedRoute>
            <AccountSettingsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/organizations/new"
        element={
          <ProtectedRoute>
            <CreateOrganizationPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/org/:slug"
        element={
          <ProtectedRoute>
            <OrgDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/org/:slug/challenges/new"
        element={
          <ProtectedRoute>
            <ChallengeEditorPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/org/:slug/challenges/:challengeId/edit"
        element={
          <ProtectedRoute>
            <ChallengeEditorPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/org/:slug/challenges/:challengeId/applications"
        element={
          <ProtectedRoute>
            <ApplicationReviewPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute roles={['MODERATOR', 'PLATFORM_ADMIN']}>
            <AdminPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
