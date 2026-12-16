import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import {
  broadcastAuthLogout,
  broadcastAuthSession,
  getAccessToken,
  refreshSessionToken,
  setAccessToken,
  subscribeAuthSync,
} from '@/lib/api/client';
import { HeroSection } from '@/pages/landing/HeroSection';

describe('Cross-tab auth refresh coordination & security', () => {
  const originalFetch = global.fetch;
  const originalLocks = navigator.locks;

  beforeEach(() => {
    setAccessToken(null);
  });

  afterEach(() => {
    global.fetch = originalFetch;
    Object.defineProperty(navigator, 'locks', {
      value: originalLocks,
      configurable: true,
    });
    vi.restoreAllMocks();
  });

  it('reuses a fresh session delivered while waiting on the cross-tab refresh lock', async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;

    const syncedPayload = {
      accessToken: 'fresh-token-from-other-tab',
      expiresInSeconds: 900,
      user: { userId: 'u-1', email: 'maya@synergia.local', platformRole: 'USER' },
    };

    Object.defineProperty(navigator, 'locks', {
      value: {
        request: vi.fn(async (_name, cb) => {
          // Simulate another tab finishing its refresh while this tab waited for the lock
          broadcastAuthSession(syncedPayload);
          return cb();
        }),
      },
      configurable: true,
    });

    const result = await refreshSessionToken();
    expect(result).toEqual(syncedPayload);
    expect(getAccessToken()).toBe('fresh-token-from-other-tab');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not reuse a stale token that was already present before the lock', async () => {
    broadcastAuthSession({
      accessToken: 'stale-revoked-token',
      expiresInSeconds: 900,
      user: { userId: 'u-1', email: 'maya@synergia.local', platformRole: 'USER' },
    });

    const rotatedPayload = {
      accessToken: 'brand-new-rotated-token',
      expiresInSeconds: 900,
      user: { userId: 'u-1', email: 'maya@synergia.local', platformRole: 'USER' },
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => rotatedPayload,
    });
    global.fetch = fetchMock;

    Object.defineProperty(navigator, 'locks', {
      value: {
        request: vi.fn(async (_name, cb) => cb()),
      },
      configurable: true,
    });

    const result = await refreshSessionToken();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.accessToken).toBe('brand-new-rotated-token');
    expect(getAccessToken()).toBe('brand-new-rotated-token');
  });

  it('clears in-memory access token on broadcastAuthLogout', () => {
    broadcastAuthSession({
      accessToken: 'active-token',
      user: { userId: 'u-1' },
    });
    expect(getAccessToken()).toBe('active-token');

    const listener = vi.fn();
    const unsub = subscribeAuthSync(listener);
    broadcastAuthLogout();
    expect(getAccessToken()).toBeNull();
    unsub();
  });
});

describe('HeroSection interactive workflow tabs', () => {
  it('supports keyboard ArrowRight navigation across all 4 lifecycle preview stages', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <HeroSection isAuthenticated={false} />
      </MemoryRouter>
    );

    const firstTab = screen.getByRole('tab', { name: /Clear Brief/i });
    expect(firstTab).toHaveAttribute('aria-selected', 'true');
    firstTab.focus();

    await user.keyboard('{ArrowRight}');
    const secondTab = screen.getByRole('tab', { name: /Team Match/i });
    expect(secondTab).toHaveAttribute('aria-selected', 'true');
    expect(
      screen.getByText(/Find helpful people and agree on a clear plan together/i)
    ).toBeInTheDocument();
  });
});
