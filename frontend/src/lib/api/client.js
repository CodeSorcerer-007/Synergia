const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const AUTH_SYNC_CHANNEL = 'synergia_auth_sync';
const AUTH_REFRESH_LOCK = 'synergia_auth_refresh';
const RECENT_REFRESH_DEDUP_MS = 4000;

let inMemoryAccessToken = null;
let lastSessionPayload = null;
let lastRefreshCompletedAt = 0;
let refreshPromise = null;
let slowWakeupListener = null;
let activeSlowRequests = 0;
let authChannel = null;
const authSyncListeners = new Set();

function notifySlowState() {
  if (slowWakeupListener) {
    slowWakeupListener(activeSlowRequests > 0);
  }
}

function notifyAuthSync(event) {
  for (const listener of authSyncListeners) {
    try {
      listener(event);
    } catch {
      // Isolate subscriber errors
    }
  }
}

function getAuthChannel() {
  if (authChannel || typeof BroadcastChannel === 'undefined') {
    return authChannel;
  }
  try {
    authChannel = new BroadcastChannel(AUTH_SYNC_CHANNEL);
    authChannel.onmessage = (event) => {
      const msg = event?.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'SESSION_REFRESHED' && msg.payload?.accessToken) {
        inMemoryAccessToken = msg.payload.accessToken;
        lastSessionPayload = msg.payload;
        lastRefreshCompletedAt = msg.refreshedAt || Date.now();
        notifyAuthSync({ type: 'SESSION_REFRESHED', payload: msg.payload });
      } else if (msg.type === 'SESSION_CLEARED') {
        inMemoryAccessToken = null;
        lastSessionPayload = null;
        lastRefreshCompletedAt = 0;
        notifyAuthSync({ type: 'SESSION_CLEARED' });
      }
    };
  } catch {
    authChannel = null;
  }
  return authChannel;
}

export function subscribeAuthSync(listener) {
  getAuthChannel();
  authSyncListeners.add(listener);
  return () => {
    authSyncListeners.delete(listener);
  };
}

export function broadcastAuthSession(payload) {
  if (!payload?.accessToken) return;
  inMemoryAccessToken = payload.accessToken;
  lastSessionPayload = payload;
  lastRefreshCompletedAt = Date.now();
  const channel = getAuthChannel();
  if (channel) {
    try {
      channel.postMessage({
        type: 'SESSION_REFRESHED',
        payload,
        refreshedAt: lastRefreshCompletedAt,
      });
    } catch {
      // Ignore closed channel errors
    }
  }
}

export function broadcastAuthLogout() {
  inMemoryAccessToken = null;
  lastSessionPayload = null;
  lastRefreshCompletedAt = 0;
  const channel = getAuthChannel();
  if (channel) {
    try {
      channel.postMessage({ type: 'SESSION_CLEARED' });
    } catch {
      // Ignore closed channel errors
    }
  }
}

async function withCrossTabRefreshLock(fn) {
  if (
    typeof navigator !== 'undefined' &&
    navigator.locks &&
    typeof navigator.locks.request === 'function'
  ) {
    return navigator.locks.request(AUTH_REFRESH_LOCK, fn);
  }
  return fn();
}

export class ApiError extends Error {
  /**
   * @param {number} status
   * @param {string} code
   * @param {string} detail
   * @param {Array<{ field: string, message: string }>} [fieldErrors]
   * @param {string} [traceId]
   */
  constructor(status, code, detail, fieldErrors = [], traceId = null) {
    super(detail || 'Request failed');
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.detail = detail;
    this.fieldErrors = fieldErrors;
    this.traceId = traceId;
  }
}

export function setAccessToken(token) {
  inMemoryAccessToken = token || null;
  if (!token) {
    lastSessionPayload = null;
    lastRefreshCompletedAt = 0;
  }
}

export function getAccessToken() {
  return inMemoryAccessToken;
}

export function setSlowWakeupListener(cb) {
  slowWakeupListener = cb;
}

function friendlyHttpFallback(status) {
  if (status === 401) return 'Your session expired. Sign in again to continue.';
  if (status === 403) return "You don't have permission to view or change this item.";
  if (status === 404) return "We couldn't find what you were looking for. It may have moved.";
  if (status === 413) return 'That file is too big to upload. Try a smaller file.';
  if (status === 429) return 'Too many quick requests. Please wait a minute and try again.';
  if (status === 502 || status === 503 || status === 504) {
    return 'The service is waking up or busy right now. Wait a moment and try again.';
  }
  if (status >= 500) {
    return 'Something went wrong on our side. Please try again in a moment.';
  }
  return "We couldn't complete that request. Please check your details and try again.";
}

async function parseErrorResponse(res) {
  const fallback = friendlyHttpFallback(res.status);
  try {
    const rawText = await res.text();
    if (!rawText) {
      return new ApiError(res.status, 'HTTP_ERROR', fallback, [], res.headers.get('X-Trace-Id'));
    }
    try {
      const data = JSON.parse(rawText);
      const serverMsg = data.detail || data.title;
      const safeDetail =
        res.status >= 500 && (!serverMsg || /internal server error|unexpected/i.test(serverMsg))
          ? fallback
          : serverMsg || fallback;
      return new ApiError(
        res.status,
        data.code || 'HTTP_ERROR',
        safeDetail,
        Array.isArray(data.fieldErrors) ? data.fieldErrors : [],
        data.traceId || res.headers.get('X-Trace-Id')
      );
    } catch {
      const cleanText = rawText.trim().startsWith('<') ? fallback : rawText.slice(0, 220);
      return new ApiError(
        res.status,
        'HTTP_ERROR',
        res.status >= 500 ? fallback : cleanText || fallback,
        [],
        res.headers.get('X-Trace-Id')
      );
    }
  } catch {
    return new ApiError(res.status, 'HTTP_ERROR', fallback, [], res.headers.get('X-Trace-Id'));
  }
}

export async function refreshSessionToken() {
  if (refreshPromise) {
    return refreshPromise;
  }
  getAuthChannel();
  const tokenBeforeLock = inMemoryAccessToken;
  const promise = withCrossTabRefreshLock(async () => {
    try {
      // If another tab completed a refresh while we waited on the cross-tab lock, reuse its new token.
      if (
        inMemoryAccessToken &&
        inMemoryAccessToken !== tokenBeforeLock &&
        lastSessionPayload &&
        Date.now() - lastRefreshCompletedAt < RECENT_REFRESH_DEDUP_MS
      ) {
        return lastSessionPayload;
      }
      const res = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) {
        inMemoryAccessToken = null;
        lastSessionPayload = null;
        lastRefreshCompletedAt = 0;
        return null;
      }
      const data = await res.json();
      broadcastAuthSession(data);
      return data;
    } catch {
      inMemoryAccessToken = null;
      lastSessionPayload = null;
      lastRefreshCompletedAt = 0;
      return null;
    }
  });
  refreshPromise = promise;
  promise.finally(() => {
    if (refreshPromise === promise) {
      refreshPromise = null;
    }
  });
  return promise;
}

/**
 * Central authenticated API client supporting JWT bearer auth, single-flight refresh,
 * AbortSignal cancellation, multipart uploads, and Render free-tier cold-start notices.
 *
 * @template T
 * @param {string} path
 * @param {{
 *   method?: string,
 *   body?: any,
 *   headers?: Record<string, string>,
 *   signal?: AbortSignal,
 *   skipAuthRefresh?: boolean,
 *   isMultipart?: boolean
 * }} [options]
 * @returns {Promise<T>}
 */
export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    signal,
    skipAuthRefresh = false,
    isMultipart = false,
  } = options;

  const url = path.startsWith('http')
    ? path
    : `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  const buildInit = () => {
    const reqHeaders = { ...headers };
    if (!isMultipart && body !== undefined && !reqHeaders['Content-Type']) {
      reqHeaders['Content-Type'] = 'application/json';
    }
    if (inMemoryAccessToken) {
      reqHeaders['Authorization'] = `Bearer ${inMemoryAccessToken}`;
    }
    return {
      method,
      credentials: 'include',
      headers: reqHeaders,
      signal,
      body:
        body === undefined
          ? undefined
          : isMultipart
            ? body
            : typeof body === 'string'
              ? body
              : JSON.stringify(body),
    };
  };

  let slowTimer = null;
  let markedSlow = false;
  if (slowWakeupListener) {
    slowTimer = window.setTimeout(() => {
      markedSlow = true;
      activeSlowRequests += 1;
      notifySlowState();
    }, 4500);
  }

  try {
    let res = await fetch(url, buildInit());
    if (res.status === 401 && !skipAuthRefresh && !path.startsWith('/auth/')) {
      const refreshed = await refreshSessionToken();
      if (refreshed?.accessToken) {
        res = await fetch(url, buildInit());
      }
    }

    if (!res.ok) {
      throw await parseErrorResponse(res);
    }

    if (res.status === 204) {
      return null;
    }
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      return await res.json();
    }
    return await res.text();
  } catch (err) {
    if (err instanceof ApiError || err?.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(
      0,
      'NETWORK_UNAVAILABLE',
      "We couldn't connect to SYNERGIA right now. Check your internet connection or try again in a few seconds."
    );
  } finally {
    if (slowTimer !== null) {
      window.clearTimeout(slowTimer);
    }
    if (markedSlow) {
      activeSlowRequests = Math.max(0, activeSlowRequests - 1);
      notifySlowState();
    }
  }
}

export const api = {
  get: (path, opts) => apiRequest(path, { ...opts, method: 'GET' }),
  post: (path, body, opts) => apiRequest(path, { ...opts, method: 'POST', body }),
  patch: (path, body, opts) => apiRequest(path, { ...opts, method: 'PATCH', body }),
  put: (path, body, opts) => apiRequest(path, { ...opts, method: 'PUT', body }),
  delete: (path, opts) => apiRequest(path, { ...opts, method: 'DELETE' }),
  upload: (path, formData, opts) =>
    apiRequest(path, { ...opts, method: 'POST', body: formData, isMultipart: true }),
};
