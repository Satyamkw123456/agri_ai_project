import { isNativePlatform, nativePrefs, nativeSecureStorage } from '@/lib/native/platform';

type TranslatorFn = (key: string, defaultValue: string) => string;
let registeredTranslator: TranslatorFn | null = null;

/**
 * Registers client-side i18next translator without importing react-i18next
 * into server-safe modules (keeps RSC routes like /solutions compatible with static export).
 */
export function registerErrorTranslator(fn: TranslatorFn) {
  registeredTranslator = fn;
}

function tr(key: string, fallback: string): string {
  try {
    return registeredTranslator ? registeredTranslator(key, fallback) : fallback;
  } catch {
    return fallback;
  }
}

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

export const API_ORIGIN = API_BASE_URL.replace(/\/api$/, '');

export const DEFAULT_FETCH_TIMEOUT_MS = 45000;

export function resolveMediaUrl(pathOrUrl: string | null | undefined): string {
  if (!pathOrUrl) return '';
  if (pathOrUrl.startsWith('blob:') || pathOrUrl.startsWith('data:') || /^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  return `${API_ORIGIN}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

export function clearClientSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('kisanai_history');
  localStorage.removeItem('agro_selected_farm_id');
  void nativeSecureStorage.remove('accessToken');
  void nativeSecureStorage.remove('refreshToken');
  // Purge any legacy plaintext token copies from older builds
  void nativePrefs.remove('accessToken');
  void nativePrefs.remove('refreshToken');
}

export function persistSessionTokens(accessToken: string, refreshToken?: string) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('accessToken', accessToken);
  if (isNativePlatform()) {
    // On native Android, persist tokens ONLY in Keystore-backed SecureStorage (not plaintext Preferences)
    void nativeSecureStorage.set('accessToken', accessToken);
    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken);
      void nativeSecureStorage.set('refreshToken', refreshToken);
    }
    void nativePrefs.remove('accessToken');
    void nativePrefs.remove('refreshToken');
  } else if (refreshToken) {
    localStorage.setItem('refreshToken', refreshToken);
  }
}

export async function restoreSessionTokensFromNative(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (localStorage.getItem('accessToken')) return true;
  const [at, rt] = await Promise.all([
    nativeSecureStorage.get('accessToken'),
    nativeSecureStorage.get('refreshToken'),
  ]);
  if (at) {
    localStorage.setItem('accessToken', at);
    if (rt) localStorage.setItem('refreshToken', rt);
    return true;
  }
  return false;
}

export type FriendlyErrorCode =
  | 'offline'
  | 'timeout'
  | 'server_unavailable'
  | 'invalid_credentials'
  | 'session_expired'
  | 'duplicate_account'
  | 'invalid_otp'
  | 'expired_otp'
  | 'otp_max_attempts'
  | 'otp_rate_limited'
  | 'email_delivery_unavailable'
  | 'email_not_verified'
  | 'suspended'
  | 'validation'
  | 'server_error';

export class ApiError extends Error {
  status: number;
  code?: FriendlyErrorCode;
  correlationId?: string;
  constructor(message: string, status: number, correlationId?: string, code?: FriendlyErrorCode) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.correlationId = correlationId;
    this.code = code;
  }
}

/**
 * Translate raw network / HTTP errors into clear, farmer-friendly EN/HI/MR messages.
 * Never surfaces raw "Failed to fetch", stack traces, or internal URLs.
 */
export function classifyUserError(
  err: unknown,
  opts: { status?: number; context?: 'login' | 'register' | 'otp' | 'general'; serverMessage?: string; serverCode?: string } = {}
): { message: string; code: FriendlyErrorCode } {
  const status = opts.status ?? (err instanceof ApiError ? err.status : 0);
  const raw = opts.serverMessage ?? (err instanceof Error ? err.message : String(err || ''));
  const serverCode = (opts.serverCode || '').toUpperCase();

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      code: 'offline',
      message: tr('errors.offline', 'You are offline. Connect to the internet and try again.'),
    };
  }

  if (err instanceof DOMException && err.name === 'AbortError') {
    return {
      code: 'timeout',
      message: tr(
        'errors.timeout',
        'The server is taking longer than expected to respond (it may be waking up). Please try again in a moment.'
      ),
    };
  }

  if (/aborted|timed?\s*out/i.test(raw)) {
    return {
      code: 'timeout',
      message: tr(
        'errors.timeout',
        'The server is taking longer than expected to respond (it may be waking up). Please try again in a moment.'
      ),
    };
  }

  if (/failed to fetch|networkerror|network request failed|load failed|err_connection|econnrefused/i.test(raw)) {
    return {
      code: 'server_unavailable',
      message: tr(
        'errors.serverUnavailable',
        'Cannot reach the Satyam Agrotech server right now. Please check your internet connection or try again shortly.'
      ),
    };
  }

  // Explicit backend error codes take priority so OTP_EXPIRED vs INVALID_OTP vs INVALID_CREDENTIALS never blur
  if (serverCode === 'OTP_EXPIRED') {
    return {
      code: 'expired_otp',
      message: tr('errors.expiredOtp', 'This verification code has expired. Please request a new code.'),
    };
  }

  if (serverCode === 'INVALID_OTP') {
    return {
      code: 'invalid_otp',
      message: tr('errors.invalidOtp', 'The verification code is incorrect. Please check and try again.'),
    };
  }

  if (serverCode === 'OTP_MAX_ATTEMPTS') {
    return {
      code: 'otp_max_attempts',
      message: tr('errors.otpMaxAttempts', 'Too many wrong attempts. Please request a new verification code.'),
    };
  }

  if (serverCode === 'OTP_RATE_LIMITED') {
    return {
      code: 'otp_rate_limited',
      message: raw || tr('errors.otpRateLimited', 'Please wait before requesting another verification code.'),
    };
  }

  if (serverCode === 'EMAIL_DELIVERY_UNAVAILABLE' || serverCode === 'EMAIL_DELIVERY_FAILED') {
    return {
      code: 'email_delivery_unavailable',
      message: tr(
        'errors.emailDeliveryUnavailable',
        'Email verification service is unavailable right now. Please try again later.'
      ),
    };
  }

  if (serverCode === 'EMAIL_NOT_VERIFIED') {
    return {
      code: 'email_not_verified',
      message: tr('errors.emailNotVerified', 'Please verify your email address before signing in.'),
    };
  }

  if (serverCode === 'INVALID_CREDENTIALS' || (status === 401 && opts.context === 'login')) {
    return {
      code: 'invalid_credentials',
      message: tr('errors.invalidCredentials', 'Incorrect email/phone or password.'),
    };
  }

  if (serverCode === 'SESSION_EXPIRED' || serverCode === 'TOKEN_EXPIRED' || (status === 401 && opts.context !== 'otp')) {
    return {
      code: 'session_expired',
      message: tr('errors.sessionExpired', 'Your session has expired. Please sign in again.'),
    };
  }

  if (serverCode === 'ACCOUNT_SUSPENDED' || (status === 403 && /suspended/i.test(raw))) {
    return {
      code: 'suspended',
      message: tr('errors.suspended', 'This account is suspended. Please contact support.'),
    };
  }

  if (status === 400 && opts.context === 'otp') {
    if (/expired/i.test(raw)) {
      return {
        code: 'expired_otp',
        message: tr('errors.expiredOtp', 'This verification code has expired. Please request a new code.'),
      };
    }
    if (/otp|code/i.test(raw)) {
      return {
        code: 'invalid_otp',
        message: tr('errors.invalidOtp', 'The verification code is incorrect. Please check and try again.'),
      };
    }
  }

  if (serverCode === 'DUPLICATE_ACCOUNT' || (status === 409 && opts.context === 'register')) {
    return {
      code: 'duplicate_account',
      message: tr('errors.duplicateAccount', 'An account with this email address or phone number already exists.'),
    };
  }

  if (status === 502 || status === 503 || status === 504) {
    return {
      code: 'server_unavailable',
      message: tr(
        'errors.serverUnavailable',
        'The server is temporarily unavailable. Please try again in a few moments.'
      ),
    };
  }

  if (status >= 500) {
    return {
      code: 'server_error',
      message: tr('errors.serverError', 'Something went wrong on our side. Please try again.'),
    };
  }

  return {
    code: status >= 400 && status < 500 ? 'validation' : 'server_unavailable',
    message: raw || tr('errors.serverUnavailable', 'The server is temporarily unavailable. Please try again.'),
  };
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = DEFAULT_FETCH_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const callerSignal = options.signal;
  if (callerSignal) {
    if (callerSignal.aborted) controller.abort();
    else callerSignal.addEventListener('abort', () => controller.abort(), { once: true });
  }
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function checkServerHealth(timeoutMs = 12000): Promise<{ ok: boolean; status: number }> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/health`, { method: 'GET', cache: 'no-store' }, timeoutMs);
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false, status: 0 };
  }
}

export async function fetchApi<T = unknown>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetchWithTimeout(url, { ...options, headers, credentials: 'include' });
  } catch (err) {
    const classified = classifyUserError(err, { context: 'general' });
    throw new ApiError(classified.message, 0, undefined, classified.code);
  }

  // Automatic silent refresh with token rotation on 401
  if (res.status === 401 && typeof window !== 'undefined' && !endpoint.startsWith('/auth/refresh')) {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
      try {
        const refreshRes = await fetchWithTimeout(
          `${API_BASE_URL}/auth/refresh`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ refreshToken }),
          },
          20000
        );
        if (refreshRes.ok) {
          const refreshed = (await refreshRes.json()) as { accessToken?: string; refreshToken?: string };
          if (refreshed.accessToken) {
            persistSessionTokens(refreshed.accessToken, refreshed.refreshToken);
            headers.set('Authorization', `Bearer ${refreshed.accessToken}`);
            res = await fetchWithTimeout(url, { ...options, headers, credentials: 'include' });
          }
        }
      } catch {
        // leave original 401 response
      }
    }
  }

  if (!res.ok) {
    let rawMsg = `Request failed (${res.status})`;
    let correlationId: string | undefined;
    let serverCode: string | undefined;
    try {
      const errBody = (await res.json()) as { error?: string; message?: string; code?: string; correlationId?: string };
      rawMsg = errBody.error || errBody.message || rawMsg;
      correlationId = errBody.correlationId;
      serverCode = errBody.code;
    } catch {
      // keep default
    }
    const classified = classifyUserError(null, {
      status: res.status,
      serverMessage: rawMsg,
      serverCode,
      context: 'general',
    });
    throw new ApiError(classified.message, res.status, correlationId, classified.code);
  }

  return (await res.json()) as T;
}

export async function downloadAuthorizedBlob(endpoint: string, options: RequestInit = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetchWithTimeout(url, { ...options, headers, credentials: 'include' });
  } catch (err) {
    const classified = classifyUserError(err, { context: 'general' });
    throw new ApiError(classified.message, 0, undefined, classified.code);
  }
  if (!res.ok) {
    let rawMsg = `Download failed (${res.status})`;
    try {
      const err = (await res.json()) as { error?: string };
      rawMsg = err.error || rawMsg;
    } catch {
      // ignore
    }
    const classified = classifyUserError(null, { status: res.status, serverMessage: rawMsg });
    throw new ApiError(classified.message, res.status, undefined, classified.code);
  }
  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || 'report';
  const recordCount = Number(res.headers.get('X-Export-Record-Count') || '0');
  return { blob, filename, recordCount };
}
