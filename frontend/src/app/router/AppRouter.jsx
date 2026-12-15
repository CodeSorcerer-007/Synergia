import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { PageSkeleton } from '@/components/feedback/Feedback';
import { LandingPage } from '@/pages/LandingPage';

function lazyNamed(loader, exportName) {
  return lazy(() => loader().then((mod) => ({ default: mod[exportName] })));
}

const HowItWorksPage = lazyNamed(() => import('@/pages/StaticInfoPages'), 'HowItWorksPage');
const ForOrganizationsPage = lazyNamed(
  () => import('@/pages/StaticInfoPages'),
  'ForOrganizationsPage'
);
const TrustAndSafetyPage = lazyNamed(() => import('@/pages/StaticInfoPages'), 'TrustAndSafetyPage');
const LegalPage = lazyNamed(() => import('@/pages/StaticInfoPages'), 'LegalPage');
const LoginPage = lazyNamed(() => import('@/pages/AuthPages'), 'LoginPage');
const RegisterPage = lazyNamed(() => import('@/pages/AuthPages'), 'RegisterPage');
const RecoverPage = lazyNamed(() => import('@/pages/AuthPages'), 'RecoverPage');
const VerifyEmailPage = lazyNamed(() => import('@/pages/AuthPages'), 'VerifyEmailPage');
const ChallengesPage = lazyNamed(() => import('@/pages/ChallengesPage'), 'ChallengesPage');
const ChallengeDetailPage = lazyNamed(
  () => import('@/pages/ChallengeDetailPage'),
  'ChallengeDetailPage'
);
const SolutionsPage = lazyNamed(() => import('@/pages/SolutionsPages'), 'SolutionsPage');
const SolutionDetailPage = lazyNamed(() => import('@/pages/SolutionsPages'), 'SolutionDetailPage');
const OrganizationProfilePage = lazyNamed(
  () => import('@/pages/PublicEntityPages'),
  'OrganizationProfilePage'
);
const BuilderProfilePage = lazyNamed(
  () => import('@/pages/PublicEntityPages'),
  'BuilderProfilePage'
);
const BuilderDashboardPage = lazyNamed(
  () => import('@/pages/BuilderDashboardPage'),
  'BuilderDashboardPage'
);
const MyApplicationsPage = lazyNamed(
  () => import('@/pages/BuilderDashboardPage'),
  'ApplicationsPage'
);
const WorkspacesIndexPage = lazyNamed(
  () => import('@/pages/WorkspacesIndexPage'),
  'WorkspacesIndexPage'
);
const WorkspacePage = lazyNamed(() => import('@/pages/WorkspacePage'), 'WorkspacePage');
const ProfileSettingsPage = lazyNamed(() => import('@/pages/SettingsPages'), 'ProfileSettingsPage');
const AccountSettingsPage = lazyNamed(() => import('@/pages/SettingsPages'), 'AccountSettingsPage');
const NotificationsPage = lazyNamed(() => import('@/pages/SettingsPages'), 'NotificationsPage');
const CreateOrganizationPage = lazyNamed(
  () => import('@/pages/OrganizationPages'),
  'NewOrganizationPage'
);
const OrgDashboardPage = lazyNamed(() => import('@/pages/OrganizationPages'), 'OrgDashboardPage');
const ChallengeEditorPage = lazyNamed(
  () => import('@/pages/ChallengeEditorPage'),
  'ChallengeEditorPage'
);
const ApplicationReviewPage = lazyNamed(
  () => import('@/pages/ApplicationReviewPage'),
  'ApplicationReviewPage'
);
const AdminPage = lazyNamed(() => import('@/pages/AdminPage'), 'AdminPage');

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
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <PageSkeleton cards={4} />
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/for-organizations" element={<ForOrganizationsPage />} />
        <Route path="/trust-and-safety" element={<TrustAndSafetyPage />} />
        <Route path="/privacy" element={<LegalPage type="privacy" />} />
        <Route path="/terms" element={<LegalPage type="terms" />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/recover" element={<RecoverPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />

        <Route path="/challenges" element={<ChallengesPage />} />
        <Route path="/challenges/:idOrSlug" element={<ChallengeDetailPage />} />
        <Route path="/solutions" element={<SolutionsPage />} />
        <Route path="/solutions/:idOrSlug" element={<SolutionDetailPage />} />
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
    </Suspense>
  );
}
