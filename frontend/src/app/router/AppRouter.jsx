import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { PageSkeleton } from '@/components/feedback/Feedback';
import { usePageMeta } from '@/lib/seo';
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
const PresentationPage = lazyNamed(() => import('@/pages/PresentationPage'), 'PresentationPage');
const LegalPage = lazyNamed(() => import('@/pages/StaticInfoPages'), 'LegalPage');
const NotFoundPage = lazyNamed(() => import('@/pages/StaticInfoPages'), 'NotFoundPage');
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
        <PageSkeleton rows={3} />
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

const ROUTE_META = {
  '/': {
    title: null,
    description:
      'SYNERGIA connects organizations facing real engineering, civic, climate, healthcare, and education challenges with multidisciplinary teams who collaborate in structured workspaces and publish verified outcomes.',
  },
  '/challenges': {
    title: 'Challenge Directory',
    description:
      'Browse open civic, climate, healthcare, accessibility, and education problem briefs with upfront scoring rules.',
  },
  '/solutions': {
    title: 'Public Impact Registry',
    description:
      'Explore completed solutions with transparent validation methods, baselines, and verification tiers.',
  },
  '/how-it-works': {
    title: 'How It Works',
    description:
      'Learn how organizations and builders move from a clear problem brief to a private workspace and verified case study.',
  },
  '/for-organizations': {
    title: 'For Organizations',
    description:
      'Publish structured problem briefs, review applicants side by side, and verify completed team work.',
  },
  '/presentation': {
    title: 'Project Presentation',
    description:
      'Interactive 7-slide SYNERGIA project overview, screenshots, sample code, and downloadable .pptx deck.',
  },
  '/trust-and-safety': {
    title: 'Trust, Safety & Verification Policy',
    description:
      'Understand SYNERGIA verification tiers, workspace privacy protections, confidential reporting, and off-platform grant rules.',
  },
  '/privacy': {
    title: 'Privacy Notice',
    description:
      'How SYNERGIA protects member data, profile visibility controls, and full account export rights.',
  },
  '/terms': {
    title: 'Terms of Participation',
    description:
      'Participation guidelines, attribution integrity, and off-platform grant disclosures on SYNERGIA.',
  },
  '/login': {
    title: 'Sign In',
    description: 'Sign in to your SYNERGIA account to manage applications, workspaces, and teams.',
  },
  '/register': {
    title: 'Join SYNERGIA',
    description:
      'Create a free account to join challenge teams or publish briefs for your organization.',
  },
  '/recover': {
    title: 'Recover Account',
    description: 'Reset your SYNERGIA password using one of your saved recovery codes.',
  },
  '/verify-email': {
    title: 'Verify Email',
    description: 'Confirm your SYNERGIA account email address.',
  },
  '/dashboard': {
    title: 'Builder Dashboard',
    description: 'Track your matched challenges, active applications, and team tasks.',
  },
  '/applications': {
    title: 'My Applications',
    description: 'Review challenge application statuses, clarifications, and team invitations.',
  },
  '/workspaces': {
    title: 'Team Workspaces',
    description: 'Access your private team workspaces, tasks, files, and evaluations.',
  },
  '/notifications': {
    title: 'Notifications',
    description: 'View updates from your teams, applications, and review cycles.',
  },
  '/settings/profile': {
    title: 'Profile Settings',
    description: 'Update your skills, availability, matching preferences, and public profile.',
  },
  '/settings/account': {
    title: 'Account & Security Settings',
    description: 'Manage password, recovery codes, data exports, and account controls.',
  },
  '/organizations/new': {
    title: 'Create Organization',
    description: 'Set up an organization console to publish challenges and collaborate with teams.',
  },
  '/admin': {
    title: 'Moderation Console',
    description: 'Review pending challenges, confidential reports, and platform governance.',
  },
};

function resolveRouteMeta(pathname) {
  if (ROUTE_META[pathname]) return ROUTE_META[pathname];
  if (pathname.startsWith('/challenges/')) return { title: 'Challenge Brief' };
  if (pathname.startsWith('/solutions/')) return { title: 'Solution Case Study' };
  if (pathname.startsWith('/organizations/')) return { title: 'Organization Profile' };
  if (pathname.startsWith('/builders/')) return { title: 'Builder Profile' };
  if (pathname.startsWith('/workspaces/')) return { title: 'Team Workspace' };
  if (pathname.startsWith('/org/')) return { title: 'Organization Console' };
  return { title: 'Page Not Found' };
}

function RouteMetaSync() {
  const { pathname } = useLocation();
  const meta = resolveRouteMeta(pathname);
  usePageMeta({ title: meta.title, description: meta.description, path: pathname });
  return null;
}

export function AppRouter() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <PageSkeleton rows={4} />
        </div>
      }
    >
      <RouteMetaSync />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/for-organizations" element={<ForOrganizationsPage />} />
        <Route path="/trust-and-safety" element={<TrustAndSafetyPage />} />
        <Route path="/presentation" element={<PresentationPage />} />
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

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
