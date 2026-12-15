import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind CSS class names safely without style collisions.
 * @param {...import('clsx').ClassValue} inputs
 * @returns {string}
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Format an ISO timestamp in a consistent, timezone-aware human string.
 * @param {string | Date | null | undefined} value
 * @param {{ includeTime?: boolean }} [options]
 * @returns {string}
 */
export function formatDate(value, options = {}) {
  if (!value) return 'No date set';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return 'Invalid date';

  const fmt = new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(options.includeTime ? { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' } : {}),
  });
  return fmt.format(date);
}

/**
 * Format integer minor currency units (e.g. cents) safely without floating-point errors.
 * @param {number | null | undefined} amountMinor
 * @param {string | null | undefined} currency
 * @returns {string | null}
 */
export function formatMinorMoney(amountMinor, currency) {
  if (amountMinor == null) return null;
  const code = (currency || 'USD').toUpperCase();
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 0,
    }).format(amountMinor / 100);
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${code}`;
  }
}

/**
 * Validate post-login redirect paths so open-redirect / protocol-relative / JS URLs are rejected.
 * @param {string | null | undefined} rawRedirect
 * @param {string} [fallback='/dashboard']
 * @returns {string}
 */
export function sanitizeRedirectPath(rawRedirect, fallback = '/dashboard') {
  if (!rawRedirect || typeof rawRedirect !== 'string') {
    return fallback;
  }
  let candidate = rawRedirect.trim();
  try {
    candidate = decodeURIComponent(candidate).trim();
  } catch {
    // Keep original trimmed string if malformed URI sequence
  }
  if (!candidate.startsWith('/') || candidate.startsWith('//') || candidate.startsWith('/\\')) {
    return fallback;
  }
  if ([...candidate].some((ch) => ch.charCodeAt(0) < 32 || ch === '\\')) {
    return fallback;
  }
  const blockedPrefixes = ['/login', '/register', '/recover', '/verify-email'];
  if (
    blockedPrefixes.some((prefix) => candidate === prefix || candidate.startsWith(`${prefix}?`))
  ) {
    return fallback;
  }
  return candidate;
}

/**
 * Resolve STOMP WebSocket broker URL across Vite proxy, direct env override, and Vercel -> Render.
 * @returns {string}
 */
export function resolveWsBrokerUrl() {
  const configured = import.meta.env?.VITE_WS_URL;
  if (configured && String(configured).trim()) {
    return String(configured).trim();
  }
  if (typeof window === 'undefined') {
    return 'ws://localhost:8080/ws';
  }
  if (window.location.hostname.endsWith('.vercel.app')) {
    return 'wss://synergia-api.onrender.com/ws';
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}
