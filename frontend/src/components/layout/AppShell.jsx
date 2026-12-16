import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  Bell,
  Building2,
  ChevronDown,
  Compass,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Presentation,
  Settings,
  ShieldAlert,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useTheme } from '@/app/providers/ThemeProvider';
import { api } from '@/lib/api/client';
import { SynergiaLogo } from '@/components/brand/SynergiaLogo';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/primitives';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/overlay';
import { cn } from '@/lib/utils';

export function AppShell({ children }) {
  const { isAuthenticated, user, logout, isSlowWakeup, capabilities } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const notificationsQuery = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => api.get('/notifications?unreadOnly=true&size=1'),
    enabled: isAuthenticated,
    staleTime: 30_000,
  });

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const unreadCount = notificationsQuery.data?.unreadCount || 0;
  const isModOrAdmin =
    user?.platformRole === 'MODERATOR' || user?.platformRole === 'PLATFORM_ADMIN';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    cn(
      'inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap',
      isActive
        ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/70 hover:text-[var(--text-primary)]'
    );

  return (
    <TooltipProvider delayDuration={300}>
      <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[var(--z-toast)] focus:rounded-[var(--radius-md)] focus:bg-[var(--accent-solid)] focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>

        <header className="sticky top-0 z-[var(--z-header)] border-b border-[var(--border-hairline)] bg-[var(--bg-header)] backdrop-blur-md">
          <div className="synergia-container flex h-[60px] items-center justify-between gap-4">
            <div className="flex items-center gap-6 min-w-0">
              <Link
                to="/"
                className="flex shrink-0 items-center rounded-[var(--radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                aria-label="SYNERGIA Home"
              >
                <SynergiaLogo lockup />
              </Link>

              <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
                <NavLink to="/challenges" className={navLinkClass}>
                  <Compass className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                  Challenges
                </NavLink>
                <NavLink to="/solutions" className={navLinkClass}>
                  <Award className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                  Solutions
                </NavLink>
                {isAuthenticated ? (
                  <>
                    <NavLink to="/dashboard" className={navLinkClass}>
                      <LayoutDashboard className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                      Dashboard
                    </NavLink>
                    <NavLink to="/workspaces" className={navLinkClass}>
                      <FolderKanban className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                      Workspaces
                    </NavLink>
                  </>
                ) : (
                  <>
                    <NavLink to="/how-it-works" className={navLinkClass}>
                      How it Works
                    </NavLink>
                    <NavLink to="/for-organizations" className={navLinkClass}>
                      For Organizations
                    </NavLink>
                  </>
                )}
                {isModOrAdmin ? (
                  <NavLink to="/admin" className={navLinkClass}>
                    <ShieldAlert className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                    Moderation
                  </NavLink>
                ) : null}
              </nav>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={toggleTheme}
                    aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  >
                    {theme === 'dark' ? (
                      <Sun className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Moon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</TooltipContent>
              </Tooltip>

              {isAuthenticated ? (
                <>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="relative"
                        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
                        onClick={() => navigate('/notifications')}
                      >
                        <Bell className="h-4 w-4" aria-hidden="true" />
                        {unreadCount > 0 ? (
                          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent-solid)] px-1 text-[10px] font-semibold text-white tnum">
                            {unreadCount > 9 ? '9+' : unreadCount}
                          </span>
                        ) : null}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Notifications</TooltipContent>
                  </Tooltip>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        aria-label="Open account menu"
                        className="hidden sm:inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1 pl-1.5 pr-2.5 text-xs font-medium text-[var(--text-primary)] shadow-[var(--shadow-xs)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                      >
                        <Avatar size="xs" name={user?.displayName || user?.username} />
                        <span className="max-w-[128px] truncate">
                          {user?.displayName || user?.username}
                        </span>
                        <ChevronDown
                          className="h-3.5 w-3.5 text-[var(--text-muted)]"
                          aria-hidden="true"
                        />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuLabel>
                        <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {user?.displayName}
                        </p>
                        <p className="truncate text-[11px] font-normal text-[var(--text-muted)]">
                          @{user?.username}
                        </p>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => navigate('/dashboard')}>
                        <LayoutDashboard
                          className="h-4 w-4 text-[var(--text-muted)]"
                          aria-hidden="true"
                        />
                        Builder Dashboard
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => navigate('/applications')}>
                        <Compass className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                        My Applications
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => navigate('/workspaces')}>
                        <FolderKanban
                          className="h-4 w-4 text-[var(--text-muted)]"
                          aria-hidden="true"
                        />
                        Team Workspaces
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => navigate('/organizations/new')}>
                        <Building2
                          className="h-4 w-4 text-[var(--text-muted)]"
                          aria-hidden="true"
                        />
                        New Organization
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => navigate(`/builders/${user?.username}`)}>
                        <UserIcon className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                        Public Profile
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => navigate('/settings/profile')}>
                        <Settings className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                        Profile &amp; Security
                      </DropdownMenuItem>
                      {isModOrAdmin ? (
                        <DropdownMenuItem onSelect={() => navigate('/admin')}>
                          <ShieldAlert
                            className="h-4 w-4 text-[var(--text-muted)]"
                            aria-hidden="true"
                          />
                          Moderation Console
                        </DropdownMenuItem>
                      ) : null}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onSelect={handleLogout}
                        className="text-[var(--danger)] focus:bg-[var(--danger-soft)]"
                      >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        Sign out
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              ) : (
                <div className="hidden sm:flex items-center gap-2">
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/login">Sign in</Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link to="/register">Join SYNERGIA</Link>
                  </Button>
                </div>
              )}

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="md:hidden"
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav-drawer"
                onClick={() => setMobileOpen((prev) => !prev)}
              >
                {mobileOpen ? (
                  <X className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Menu className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
            </div>
          </div>

          {isSlowWakeup ? (
            <div
              role="status"
              aria-live="polite"
              className="border-t border-[var(--warning-border)] bg-[var(--warning-soft)] px-4 py-1.5 text-center text-xs text-[var(--warning)]"
            >
              Waking API instance from cold sleep; initial request may take a few seconds.
            </div>
          ) : null}

          {mobileOpen ? (
            <div
              id="mobile-nav-drawer"
              className="md:hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-4 shadow-[var(--shadow-md)] animate-synergia-popover"
            >
              <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
                <NavLink to="/challenges" className={navLinkClass}>
                  Challenges
                </NavLink>
                <NavLink to="/solutions" className={navLinkClass}>
                  Solutions
                </NavLink>
                <NavLink to="/how-it-works" className={navLinkClass}>
                  How it Works
                </NavLink>
                <NavLink to="/for-organizations" className={navLinkClass}>
                  For Organizations
                </NavLink>
                {isAuthenticated ? (
                  <>
                    <div className="my-2 h-px bg-[var(--border-hairline)]" />
                    <NavLink to="/dashboard" className={navLinkClass}>
                      Dashboard
                    </NavLink>
                    <NavLink to="/applications" className={navLinkClass}>
                      My Applications
                    </NavLink>
                    <NavLink to="/workspaces" className={navLinkClass}>
                      Workspaces
                    </NavLink>
                    {user?.username ? (
                      <NavLink to={`/builders/${user.username}`} className={navLinkClass}>
                        Public Profile
                      </NavLink>
                    ) : null}
                    <NavLink to="/settings/profile" className={navLinkClass}>
                      Profile &amp; Settings
                    </NavLink>
                    <NavLink to="/organizations/new" className={navLinkClass}>
                      New Organization
                    </NavLink>
                    {isModOrAdmin ? (
                      <NavLink to="/admin" className={navLinkClass}>
                        Moderation Console
                      </NavLink>
                    ) : null}
                    <div className="pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={handleLogout}
                      >
                        Sign out
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="mt-3 grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border-hairline)]">
                    <Button asChild variant="outline" size="sm">
                      <Link to="/login">Sign in</Link>
                    </Button>
                    <Button asChild size="sm">
                      <Link to="/register">Join SYNERGIA</Link>
                    </Button>
                  </div>
                )}
              </nav>
            </div>
          ) : null}
        </header>

        <main id="main-content" className="flex-1 min-h-[75vh]">
          {children}
        </main>

        <footer className="mt-20 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <div className="synergia-container py-12">
            <div className="grid gap-10 md:grid-cols-12">
              <div className="md:col-span-5 space-y-3">
                <SynergiaLogo lockup />
                <p className="max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
                  A calm workspace where real-world problems meet capable teams, from first question
                  to tested solution.
                </p>
                <div className="inline-flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                  <span>Private team spaces, zero platform fees.</span>
                  {capabilities?.demoAccountsEnabled ? (
                    <span className="rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--accent)]">
                      Local Demo Active
                    </span>
                  ) : capabilities?.showcaseCatalogEnabled ? (
                    <span className="rounded-[var(--radius-sm)] border border-[var(--warning-border)] bg-[var(--warning-soft)] px-2 py-0.5 font-mono text-[11px] text-[var(--warning)]">
                      Illustrative Showcase Catalog
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="md:col-span-2 space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Platform
                </p>
                <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                  <li>
                    <Link to="/challenges" className="hover:text-[var(--text-primary)]">
                      Challenge Directory
                    </Link>
                  </li>
                  <li>
                    <Link to="/solutions" className="hover:text-[var(--text-primary)]">
                      Impact Registry
                    </Link>
                  </li>
                  <li>
                    <Link to="/how-it-works" className="hover:text-[var(--text-primary)]">
                      Methodology
                    </Link>
                  </li>
                  <li>
                    <Link to="/for-organizations" className="hover:text-[var(--text-primary)]">
                      For Organizations
                    </Link>
                  </li>
                  <li>
                    <Link to="/presentation" className="hover:text-[var(--text-primary)]">
                      Project Presentation
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="md:col-span-2 space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Workspace
                </p>
                <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                  <li>
                    <Link to="/dashboard" className="hover:text-[var(--text-primary)]">
                      Builder Dashboard
                    </Link>
                  </li>
                  <li>
                    <Link to="/workspaces" className="hover:text-[var(--text-primary)]">
                      Team Workspaces
                    </Link>
                  </li>
                  <li>
                    <Link to="/organizations/new" className="hover:text-[var(--text-primary)]">
                      Create Organization
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="md:col-span-3 space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Governance &amp; Trust
                </p>
                <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                  <li>
                    <Link to="/trust-and-safety" className="hover:text-[var(--text-primary)]">
                      Trust, Safety &amp; Verification Policy
                    </Link>
                  </li>
                  <li>
                    <Link to="/privacy" className="hover:text-[var(--text-primary)]">
                      Privacy Notice
                    </Link>
                  </li>
                  <li>
                    <Link to="/terms" className="hover:text-[var(--text-primary)]">
                      Terms of Participation
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-10 flex flex-col gap-2 border-t border-[var(--border-hairline)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
              <p>SYNERGIA: Real-World Challenges to Verified Solutions</p>
              <div className="flex flex-wrap items-center gap-3">
                <span>Clear scoring rules, private team spaces, zero payment fees</span>
                <Link
                  to="/presentation"
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                >
                  <Presentation className="h-3 w-3" aria-hidden="true" />
                  <span>Project Presentation</span>
                </Link>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
}
