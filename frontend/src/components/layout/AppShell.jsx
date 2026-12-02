import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Building2,
  Compass,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useTheme } from '@/app/providers/ThemeProvider';
import { api } from '@/lib/api/client';
import { SynergiaLogo } from '@/components/brand/SynergiaLogo';
import { Button } from '@/components/ui/button';
import { InlineAlert } from '@/components/feedback/Feedback';
import { cn } from '@/lib/utils';
import { PLATFORM_DEFAULTS } from '@/models/types';

function NavItem({ to, icon: Icon, label, onClick, badge }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          'inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap',
          isActive
            ? 'bg-[var(--surface-muted)] text-[var(--text)]'
            : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
        )
      }
    >
      {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
      <span>{label}</span>
      {badge > 0 && (
        <span className="ml-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </NavLink>
  );
}

export function AppShell({ children }) {
  const { user, isAuthenticated, isSlowWakeup, capabilities, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const notificationsQuery = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => api.get('/notifications?unreadOnly=true&size=1'),
    enabled: isAuthenticated,
    staleTime: 25_000,
    refetchInterval: 45_000,
  });

  const orgsQuery = useQuery({
    queryKey: ['users', 'me', 'organizations'],
    queryFn: () => api.get('/users/me/organizations'),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;
  const myOrgs = orgsQuery.data ?? [];
  const isModOrAdmin =
    user?.platformRole === 'PLATFORM_ADMIN' || user?.platformRole === 'MODERATOR';

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[var(--radius-sm)] focus:bg-[var(--accent)] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6 min-w-0">
            <Link
              to="/"
              className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-sm"
            >
              <SynergiaLogo variant="lockup" height={28} />
            </Link>

            <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
              <NavItem to="/challenges" icon={Compass} label="Challenges" />
              <NavItem to="/solutions" icon={Sparkles} label="Solutions" />
              {!isAuthenticated && (
                <>
                  <NavItem to="/how-it-works" label="How it Works" />
                  <NavItem to="/for-organizations" label="For Organizations" />
                </>
              )}
              {isAuthenticated && (
                <>
                  <NavItem to="/dashboard" icon={LayoutDashboard} label="Dashboard" />
                  <NavItem to="/workspaces" icon={FolderKanban} label="Workspaces" />
                  <NavItem
                    to={myOrgs.length > 0 ? `/org/${myOrgs[0].slug}` : '/organizations/new'}
                    icon={Building2}
                    label={myOrgs.length > 0 ? 'Org Console' : 'Start Org'}
                  />
                  {isModOrAdmin && <NavItem to="/admin" icon={ShieldCheck} label="Moderation" />}
                </>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            {isAuthenticated ? (
              <div className="hidden sm:flex items-center gap-2">
                <Button variant="ghost" size="icon" asChild aria-label="Notifications">
                  <Link to="/notifications" className="relative">
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </Link>
                </Button>
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/settings/profile" className="gap-1.5">
                    <User className="h-4 w-4" />
                    <span className="max-w-28 truncate">{user.displayName}</span>
                  </Link>
                </Button>
                <Button variant="ghost" size="icon" asChild aria-label="Account Settings">
                  <Link to="/settings/account">
                    <Settings className="h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </Button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/login">Sign in</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link to="/register">Join SYNERGIA</Link>
                </Button>
              </div>
            )}

            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 lg:hidden">
            <div className="flex flex-col gap-1">
              <NavItem
                to="/challenges"
                icon={Compass}
                label="Challenges"
                onClick={() => setMobileOpen(false)}
              />
              <NavItem
                to="/solutions"
                icon={Sparkles}
                label="Solutions"
                onClick={() => setMobileOpen(false)}
              />
              <NavItem
                to="/how-it-works"
                label="How it Works"
                onClick={() => setMobileOpen(false)}
              />
              <NavItem
                to="/for-organizations"
                label="For Organizations"
                onClick={() => setMobileOpen(false)}
              />
              {isAuthenticated ? (
                <>
                  <NavItem
                    to="/dashboard"
                    icon={LayoutDashboard}
                    label="Dashboard"
                    onClick={() => setMobileOpen(false)}
                  />
                  <NavItem
                    to="/applications"
                    label="My Applications"
                    onClick={() => setMobileOpen(false)}
                  />
                  <NavItem
                    to="/workspaces"
                    icon={FolderKanban}
                    label="Workspaces"
                    onClick={() => setMobileOpen(false)}
                  />
                  <NavItem
                    to={myOrgs.length > 0 ? `/org/${myOrgs[0].slug}` : '/organizations/new'}
                    icon={Building2}
                    label={myOrgs.length > 0 ? 'Org Console' : 'Start Org'}
                    onClick={() => setMobileOpen(false)}
                  />
                  <NavItem
                    to="/notifications"
                    icon={Bell}
                    label="Notifications"
                    badge={unreadCount}
                    onClick={() => setMobileOpen(false)}
                  />
                  {isModOrAdmin && (
                    <NavItem
                      to="/admin"
                      icon={ShieldCheck}
                      label="Moderation & Admin"
                      onClick={() => setMobileOpen(false)}
                    />
                  )}
                  <NavItem
                    to="/settings/profile"
                    icon={User}
                    label="Profile Settings"
                    onClick={() => setMobileOpen(false)}
                  />
                  <NavItem
                    to="/settings/account"
                    icon={Settings}
                    label="Account & Security"
                    onClick={() => setMobileOpen(false)}
                  />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 flex items-center gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-left text-sm font-medium text-[var(--danger)] hover:bg-[var(--surface-muted)]"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </>
              ) : (
                <div className="mt-2 flex gap-2 border-t border-[var(--border)] pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    asChild
                    onClick={() => setMobileOpen(false)}
                  >
                    <Link to="/login">Sign in</Link>
                  </Button>
                  <Button size="sm" className="flex-1" asChild onClick={() => setMobileOpen(false)}>
                    <Link to="/register">Join SYNERGIA</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {isSlowWakeup && (
        <div className="mx-auto mt-3 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <InlineAlert
            tone="info"
            title="Waking up API server"
            description="The backend is warming up from idle state. Requests will resume automatically in a few seconds."
          />
        </div>
      )}

      {capabilities?.demoAccountsEnabled && (
        <div className="border-b border-[var(--border)] bg-[var(--surface-muted)]/70">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs text-[var(--text-muted)] sm:px-6 lg:px-8">
            <span>
              Local Dev Environment · Storage:{' '}
              <strong className="text-[var(--text)]">{capabilities.storageProvider}</strong> ·
              Email: <strong className="text-[var(--text)]">{capabilities.emailProvider}</strong>
            </span>
            <span>Deterministic skill &amp; availability matching active</span>
          </div>
        </div>
      )}

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="mt-16 border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <SynergiaLogo variant="lockup" height={24} />
              <p className="mt-3 max-w-md text-sm text-[var(--text-muted)]">
                Where challenges meet builders and become measurable solutions. Structured problem
                statements, transparent team formation, verifiable deliverables, and evidence-backed
                impact.
              </p>
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                {PLATFORM_DEFAULTS.paymentDisclaimer}
              </p>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text)]">
                Platform
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-[var(--text-muted)]">
                <li>
                  <Link to="/challenges" className="hover:text-[var(--text)]">
                    Browse Challenges
                  </Link>
                </li>
                <li>
                  <Link to="/solutions" className="hover:text-[var(--text)]">
                    Impact Registry
                  </Link>
                </li>
                <li>
                  <Link to="/how-it-works" className="hover:text-[var(--text)]">
                    How it Works
                  </Link>
                </li>
                <li>
                  <Link to="/for-organizations" className="hover:text-[var(--text)]">
                    For Organizations
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text)]">
                Governance
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-[var(--text-muted)]">
                <li>
                  <Link to="/trust-and-safety" className="hover:text-[var(--text)]">
                    Trust &amp; Safety
                  </Link>
                </li>
                <li>
                  <Link to="/organizations/new" className="hover:text-[var(--text)]">
                    Publish a Challenge
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-[var(--text)]">
                    Create Builder Account
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-[var(--border)] pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
            <span>SYNERGIA Collaborative Innovation Platform</span>
            <span>Open-access verification &amp; off-platform grant transparency</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
