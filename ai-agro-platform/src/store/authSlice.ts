import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  API_BASE_URL,
  clearClientSession,
  classifyUserError,
  fetchWithTimeout,
  persistSessionTokens,
} from '@/lib/api';
import { offlineService } from '@/services/offlineService';

export interface NotificationPrefs {
  weatherAlerts: boolean;
  calendarReminders: boolean;
  pestAlerts: boolean;
  marketAlerts: boolean;
}

export interface ConsentPrefs {
  analytics: boolean;
  dataRetention: boolean;
  marketing: boolean;
}

export interface User {
  id: string;
  phone: string | null;
  email?: string | null;
  emailVerified?: boolean;
  emailVerifiedAt?: string | null;
  name: string | null;
  village: string | null;
  taluka: string | null;
  district: string | null;
  state: string | null;
  language: string;
  role: string;
  status?: string;
  permissions?: string[];
  farmSize: number | null;
  mainCrops: string | null;
  areaUnit?: 'acres' | 'hectares' | 'guntha';
  tempUnit?: 'C' | 'F';
  defaultFarmId?: string | null;
  onboardingStep?: number;
  onboardingCompleted?: boolean;
  notificationPrefs?: NotificationPrefs;
  consentPrefs?: ConsentPrefs;
  hasPassword?: boolean;
  _count?: {
    scans: number;
    chats: number;
    farms: number;
    advisories: number;
    calendarEvents?: number;
  };
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  otpSent: boolean;
  isProfileComplete: boolean;
  error: string | null;
}

function getStoredTokens() {
  if (typeof window === 'undefined') return { accessToken: null, refreshToken: null };
  return {
    accessToken: localStorage.getItem('accessToken'),
    refreshToken: localStorage.getItem('refreshToken'),
  };
}

function storeTokens(accessToken: string, refreshToken?: string) {
  persistSessionTokens(accessToken, refreshToken);
}

interface AuthResponse {
  success?: boolean;
  accessToken: string;
  refreshToken: string;
  user: User;
  isProfileComplete: boolean;
}

interface SendOtpResponse {
  success?: boolean;
  message?: string;
  devOtp?: string;
}

async function parseJsonSafe(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export const sendOtp = createAsyncThunk<SendOtpResponse, string>(
  'auth/sendOtp',
  async (phone: string, { rejectWithValue }) => {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ phone }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        const msg = classifyUserError(null, {
          status: res.status,
          context: 'otp',
          serverMessage: typeof data.error === 'string' ? data.error : undefined,
          serverCode: typeof data.code === 'string' ? data.code : undefined,
        }).message;
        return rejectWithValue(msg);
      }
      return data as unknown as SendOtpResponse;
    } catch (err) {
      return rejectWithValue(classifyUserError(err, { context: 'otp' }).message);
    }
  }
);

export const verifyOtp = createAsyncThunk<AuthResponse, { phone: string; otp: string }>(
  'auth/verifyOtp',
  async ({ phone, otp }: { phone: string; otp: string }, { rejectWithValue }) => {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ phone, otp }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        const msg = classifyUserError(null, {
          status: res.status,
          context: 'otp',
          serverMessage: typeof data.error === 'string' ? data.error : undefined,
          serverCode: typeof data.code === 'string' ? data.code : undefined,
        }).message;
        return rejectWithValue(msg);
      }
      storeTokens(String(data.accessToken), typeof data.refreshToken === 'string' ? data.refreshToken : undefined);
      return data as unknown as AuthResponse;
    } catch (err) {
      return rejectWithValue(classifyUserError(err, { context: 'otp' }).message);
    }
  }
);

export const registerWithPassword = createAsyncThunk<
  AuthResponse,
  {
    name: string;
    phone?: string | null;
    email: string;
    password: string;
    state?: string;
    district?: string;
    farmSize?: number | null;
    language?: string;
  }
>(
  'auth/registerWithPassword',
  async (
    payload: {
      name: string;
      phone?: string | null;
      email: string;
      password: string;
      state?: string;
      district?: string;
      farmSize?: number | null;
      language?: string;
    },
    { rejectWithValue }
  ) => {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        const msg = classifyUserError(null, {
          status: res.status,
          context: 'register',
          serverMessage: typeof data.error === 'string' ? data.error : undefined,
          serverCode: typeof data.code === 'string' ? data.code : undefined,
        }).message;
        return rejectWithValue(msg);
      }
      if (data.accessToken) {
        storeTokens(String(data.accessToken), typeof data.refreshToken === 'string' ? data.refreshToken : undefined);
      }
      return data as unknown as AuthResponse;
    } catch (err) {
      return rejectWithValue(classifyUserError(err, { context: 'register' }).message);
    }
  }
);

export const loginWithPassword = createAsyncThunk<
  AuthResponse & {
    requiresEmailOtp?: boolean;
    loginChallengeToken?: string;
    maskedEmail?: string;
    cooldownSeconds?: number;
    devOtp?: string;
  },
  { identifier: string; password: string }
>(
  'auth/loginWithPassword',
  async ({ identifier, password }: { identifier: string; password: string }, { rejectWithValue }) => {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        const msg = classifyUserError(null, {
          status: res.status,
          context: 'login',
          serverMessage: typeof data.error === 'string' ? data.error : undefined,
          serverCode: typeof data.code === 'string' ? data.code : undefined,
        }).message;
        return rejectWithValue(msg);
      }
      if (!data.requiresEmailOtp && data.accessToken) {
        storeTokens(String(data.accessToken), typeof data.refreshToken === 'string' ? data.refreshToken : undefined);
      }
      return data as unknown as AuthResponse & {
        requiresEmailOtp?: boolean;
        loginChallengeToken?: string;
        maskedEmail?: string;
        cooldownSeconds?: number;
        devOtp?: string;
      };
    } catch (err) {
      return rejectWithValue(classifyUserError(err, { context: 'login' }).message);
    }
  }
);

export const fetchProfile = createAsyncThunk(
  'auth/fetchProfile',
  async (_, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { auth: AuthState };
      const token = state.auth.accessToken || getStoredTokens().accessToken;
      if (!token) throw new Error('No token');

      let res = await fetchWithTimeout(`${API_BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });

      if (res.status === 401) {
        const refreshToken = state.auth.refreshToken || getStoredTokens().refreshToken;
        if (refreshToken) {
          const refreshRes = await fetchWithTimeout(`${API_BASE_URL}/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ refreshToken }),
          });
          if (refreshRes.ok) {
            const refreshData = await parseJsonSafe(refreshRes);
            const nextAt = String(refreshData.accessToken || '');
            const nextRt = typeof refreshData.refreshToken === 'string' ? refreshData.refreshToken : refreshToken;
            if (nextAt) {
              storeTokens(nextAt, nextRt);
              res = await fetchWithTimeout(`${API_BASE_URL}/auth/me`, {
                headers: { Authorization: `Bearer ${nextAt}` },
                credentials: 'include',
              });
            }
          }
        }
      }

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          return rejectWithValue('SESSION_INVALID');
        }
        return rejectWithValue('SERVER_TEMP_ERROR');
      }
      return await res.json();
    } catch {
      // Do NOT wipe local session on transient network outage / cold start
      return rejectWithValue('NETWORK_UNAVAILABLE');
    }
  }
);

export const updateProfile = createAsyncThunk(
  'auth/updateProfile',
  async (profileData: Partial<User>, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { auth: AuthState };
      const token = state.auth.accessToken || getStoredTokens().accessToken;

      const res = await fetchWithTimeout(`${API_BASE_URL}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify(profileData),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        return rejectWithValue(
          classifyUserError(null, {
            status: res.status,
            serverMessage: typeof data.error === 'string' ? data.error : undefined,
          }).message
        );
      }
      if (typeof data.accessToken === 'string') {
        storeTokens(data.accessToken);
      }
      return data.user as User;
    } catch (err) {
      return rejectWithValue(classifyUserError(err, { context: 'general' }).message);
    }
  }
);

export const logoutUser = createAsyncThunk('auth/logout', async (_, { getState }) => {
  try {
    const state = getState() as { auth: AuthState };
    const token = state.auth.accessToken || getStoredTokens().accessToken;
    const refreshToken = state.auth.refreshToken || getStoredTokens().refreshToken;
    await fetchWithTimeout(
      `${API_BASE_URL}/auth/logout`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({ refreshToken }),
      },
      8000
    );
  } catch {
    // Ignore network failures during sign-out
  }
  await offlineService.clearAllForLogout().catch(() => {});
  clearClientSession();
});

const { accessToken, refreshToken } = getStoredTokens();

const initialState: AuthState = {
  user: null,
  accessToken,
  refreshToken,
  isAuthenticated: Boolean(accessToken),
  isLoading: false,
  otpSent: false,
  isProfileComplete: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    resetOtp: (state) => {
      state.otpSent = false;
    },
    hydrateTokens: (state, action: { payload: { accessToken: string; refreshToken?: string | null } }) => {
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken ?? state.refreshToken;
      state.isAuthenticated = Boolean(action.payload.accessToken);
    },
    setSession: (
      state,
      action: { payload: { accessToken: string; refreshToken?: string | null; user: User; isProfileComplete?: boolean } }
    ) => {
      storeTokens(action.payload.accessToken, action.payload.refreshToken || undefined);
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken ?? state.refreshToken;
      state.user = action.payload.user;
      state.isAuthenticated = true;
      state.isProfileComplete = Boolean(action.payload.isProfileComplete);
      state.isLoading = false;
      state.error = null;
    },
    setUserState: (state, action: { payload: User }) => {
      state.user = action.payload;
    },
  },
  extraReducers: (builder) => {
    const onAuthFulfilled = (
      state: AuthState,
      action: { payload: AuthResponse }
    ) => {
      state.isLoading = false;
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken || null;
      state.isProfileComplete = Boolean(action.payload.isProfileComplete);
      state.otpSent = false;
      state.error = null;
    };

    builder
      .addCase(sendOtp.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(sendOtp.fulfilled, (state) => {
        state.isLoading = false;
        state.otpSent = true;
      })
      .addCase(sendOtp.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      .addCase(verifyOtp.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(verifyOtp.fulfilled, onAuthFulfilled)
      .addCase(verifyOtp.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      .addCase(registerWithPassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(registerWithPassword.fulfilled, (state, action) => {
        state.isLoading = false;
        state.error = null;
        if (action.payload.accessToken) {
          state.isAuthenticated = true;
          state.accessToken = action.payload.accessToken;
          state.refreshToken = action.payload.refreshToken || null;
        }
        if (action.payload.user) state.user = action.payload.user;
        state.isProfileComplete = Boolean(action.payload.isProfileComplete);
      })
      .addCase(registerWithPassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      .addCase(loginWithPassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginWithPassword.fulfilled, (state, action) => {
        state.isLoading = false;
        state.error = null;
        if (!action.payload.requiresEmailOtp && action.payload.accessToken) {
          state.isAuthenticated = true;
          state.user = action.payload.user;
          state.accessToken = action.payload.accessToken;
          state.refreshToken = action.payload.refreshToken || null;
          state.isProfileComplete = Boolean(action.payload.isProfileComplete);
          state.otpSent = false;
        }
      })
      .addCase(loginWithPassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.user = action.payload as User;
        state.isAuthenticated = true;
        state.isProfileComplete = Boolean((action.payload as User).name && (action.payload as User).state);
      })
      .addCase(fetchProfile.rejected, (state, action) => {
        // Only clear session when the backend explicitly rejected the token (401/403).
        // Preserve offline sessions during temporary outages or cold starts.
        if (action.payload === 'SESSION_INVALID') {
          state.user = null;
          state.isAuthenticated = false;
          state.accessToken = null;
          state.refreshToken = null;
          clearClientSession();
        }
      })

      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isProfileComplete = Boolean(action.payload.name && action.payload.state);
      })

      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.accessToken = null;
        state.refreshToken = null;
        state.isProfileComplete = false;
        state.otpSent = false;
      });
  },
});

export const { clearError, resetOtp, hydrateTokens, setSession, setUserState } = authSlice.actions;
export default authSlice.reducer;
