const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

let inMemoryAccessToken = null;
let refreshPromise = null;
let slowWakeupListener = null;
let activeSlowRequests = 0;

function notifySlowState() {
  if (slowWakeupListener) {
    slowWakeupListener(activeSlowRequests > 0);
  }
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
}

export function getAccessToken() {
  return inMemoryAccessToken;
}

export function setSlowWakeupListener(cb) {
  slowWakeupListener = cb;
}

async function parseErrorResponse(res) {
  const fallback = `Request failed (${res.status})`;
  try {
    const rawText = await res.text();
    if (!rawText) {
      return new ApiError(res.status, 'HTTP_ERROR', fallback, [], res.headers.get('X-Trace-Id'));
    }
    try {
      const data = JSON.parse(rawText);
      return new ApiError(
        res.status,
        data.code || 'HTTP_ERROR',
        data.detail || data.title || fallback,
        Array.isArray(data.fieldErrors) ? data.fieldErrors : [],
        data.traceId || res.headers.get('X-Trace-Id')
      );
    } catch {
      const cleanText = rawText.trim().startsWith('<') ? fallback : rawText.slice(0, 220);
      return new ApiError(
        res.status,
        'HTTP_ERROR',
        cleanText || fallback,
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
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) {
        inMemoryAccessToken = null;
        return null;
      }
      const data = await res.json();
      inMemoryAccessToken = data.accessToken || null;
      return data;
    } catch {
      inMemoryAccessToken = null;
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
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
