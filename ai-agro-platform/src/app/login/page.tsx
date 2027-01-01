'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { sendOtp, verifyOtp, loginWithPassword, logoutUser, clearError, resetOtp } from '@/store/authSlice';
import { Phone, ShieldCheck, ArrowLeft, Eye, EyeOff, Lock, RefreshCw, KeyRound, CheckCircle2 } from 'lucide-react';
import { DSButton, Input, Label, ErrorBanner } from '@/components/ui/primitives';
import { SatyamLogo } from '@/components/brand/SatyamLogo';
import { EmailOtpInput } from '@/components/auth/EmailOtpInput';
import { isFarmerOnlyBuild } from '@/lib/appMode';
import { API_BASE_URL, checkServerHealth, classifyUserError, fetchWithTimeout } from '@/lib/api';
import { setSession, type User } from '@/store/authSlice';

const ADMIN_ROLES = new Set([
  'admin',
  'super_admin',
  'ops_admin',
  'agri_expert',
  'content_editor',
  'analyst',
  'support_agent',
]);

export default function LoginPage() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { isLoading, otpSent, error, isAuthenticated, user } = useAppSelector((state) => state.auth);

  const [mode, setMode] = useState<'otp' | 'password' | 'reset'>('password');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [devOtp, setDevOtp] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpAvailable, setOtpAvailable] = useState<boolean | null>(null);
  const [otpUnavailableMsg, setOtpUnavailableMsg] = useState<string | null>(null);
  const [emailStatus, setEmailStatus] = useState<{ available: boolean; reason?: string | null } | null>(null);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Email login OTP challenge state (activated when EMAIL_LOGIN_OTP_POLICY=required)
  const [loginChallengeToken, setLoginChallengeToken] = useState<string | null>(null);
  const [loginMaskedEmail, setLoginMaskedEmail] = useState('');
  const [loginOtpDev, setLoginOtpDev] = useState<string | null>(null);
  const [loginOtpBusy, setLoginOtpBusy] = useState(false);
  const [loginOtpError, setLoginOtpError] = useState<string | null>(null);
  const [loginOtpErrCode, setLoginOtpErrCode] = useState<string | null>(null);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [farmerOnlyWarning, setFarmerOnlyWarning] = useState<string | null>(null);
  const [serverUnreachable, setServerUnreachable] = useState(false);
  const [checkingServer, setCheckingServer] = useState(false);

  // Account recovery state (email OTP when Brevo configured, else honest unavailable state)
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [resetDevOtp, setResetDevOtp] = useState('');

  const farmerOnly = isFarmerOnlyBuild();

  const retryHealthCheck = async () => {
    setCheckingServer(true);
    const { ok } = await checkServerHealth();
    setServerUnreachable(!ok);
    if (ok) {
      dispatch(clearError());
      void loadOtpStatus();
    }
    setCheckingServer(false);
  };

  const loadOtpStatus = async () => {
    try {
      const [smsRes, mailRes] = await Promise.allSettled([
        fetchWithTimeout(`${API_BASE_URL}/auth/otp-status`, { method: 'GET', cache: 'no-store' }, 8000),
        fetchWithTimeout(`${API_BASE_URL}/auth/email-status`, { method: 'GET', cache: 'no-store' }, 8000),
      ]);
      if (smsRes.status === 'fulfilled' && smsRes.value.ok) {
        const data = (await smsRes.value.json()) as { available?: boolean; message?: string };
        setOtpAvailable(Boolean(data.available));
        if (!data.available) setOtpUnavailableMsg(data.message || null);
      }
      if (mailRes.status === 'fulfilled' && mailRes.value.ok) {
        const data = (await mailRes.value.json()) as { available?: boolean; message?: string };
        setEmailStatus({ available: Boolean(data.available), reason: data.message || null });
      }
    } catch {
      // keep silent; health check handles connectivity banner
    }
  };

  useEffect(() => {
    let active = true;
    void checkServerHealth(6000).then(({ ok }) => {
      if (!active) return;
      setServerUnreachable(!ok);
      if (ok) void loadOtpStatus();
    });
    return () => {
      active = false;
    };
  }, []);

  // Countdown timer for resend OTP button
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    if (ADMIN_ROLES.has(user.role)) {
      if (farmerOnly) {
        const timer = setTimeout(() => {
          setFarmerOnlyWarning(
            t('errors.farmerOnlyApk', 'Administrator tools are available on the web portal only. Please sign in with a farmer account.')
          );
          void dispatch(logoutUser());
        }, 0);
        return () => clearTimeout(timer);
      }
      router.replace('/admin');
    } else {
      router.replace('/dashboard');
    }
  }, [isAuthenticated, user, router, farmerOnly, dispatch, t]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (phone.length < 10 || resendCooldown > 0) return;
    dispatch(clearError());
    const result = await dispatch(sendOtp(phone));
    if (sendOtp.fulfilled.match(result)) {
      setResendCooldown(60);
      setOtp(['', '', '', '', '', '']);
      if (result.payload?.devOtp) setDevOtp(result.payload.devOtp);
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    }
  };

  const submitOtp = async (code: string) => {
    setFarmerOnlyWarning(null);
    const res = await dispatch(verifyOtp({ phone, otp: code }));
    if (verifyOtp.fulfilled.match(res)) {
      const role = res.payload?.user?.role;
      if (ADMIN_ROLES.has(role) && farmerOnly) {
        setFarmerOnlyWarning(
          t('errors.farmerOnlyApk', 'Administrator tools are available on the web portal only. Please sign in with a farmer account.')
        );
        await dispatch(logoutUser());
        return;
      }
      router.replace(ADMIN_ROLES.has(role) ? '/admin' : '/dashboard');
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, '');
    // Support OS / WebOTP autofill pasting all 6 digits into the first box
    if (cleaned.length === 6) {
      setOtp(cleaned.split(''));
      otpRefs.current[5]?.focus();
      void submitOtp(cleaned);
      return;
    }
    if (!cleaned && value !== '') return;
    const next = [...otp];
    next[index] = cleaned.slice(-1);
    setOtp(next);
    if (cleaned && index < 5) otpRefs.current[index + 1]?.focus();
    const joined = next.join('');
    if (joined.length === 6) void submitOtp(joined);
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(''));
      otpRefs.current[5]?.focus();
      void submitOtp(pasted);
      e.preventDefault();
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFarmerOnlyWarning(null);
    setLoginOtpError(null);
    setLoginOtpErrCode(null);
    dispatch(clearError());
    const res = await dispatch(loginWithPassword({ identifier, password }));
    if (loginWithPassword.fulfilled.match(res)) {
      if (res.payload?.requiresEmailOtp && res.payload.loginChallengeToken) {
        setLoginChallengeToken(res.payload.loginChallengeToken);
        setLoginMaskedEmail(res.payload.maskedEmail || identifier);
        setResendCooldown(res.payload.cooldownSeconds || 60);
        setLoginOtpDev(res.payload.devOtp || null);
        return;
      }
      const role = res.payload?.user?.role;
      if (ADMIN_ROLES.has(role) && farmerOnly) {
        setFarmerOnlyWarning(
          t('errors.farmerOnlyApk', 'Administrator tools are available on the web portal only. Please sign in with a farmer account.')
        );
        await dispatch(logoutUser());
        return;
      }
      router.replace(ADMIN_ROLES.has(role) ? '/admin' : '/dashboard');
    }
  };

  const handleVerifyLoginEmailOtp = async (code: string) => {
    if (!loginChallengeToken) return;
    setLoginOtpBusy(true);
    setLoginOtpError(null);
    setLoginOtpErrCode(null);
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/auth/verify-login-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ otp: code, challengeToken: loginChallengeToken }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        accessToken?: string;
        refreshToken?: string;
        user?: User;
        isProfileComplete?: boolean;
      };
      if (!res.ok) {
        const classified = classifyUserError(null, {
          status: res.status,
          context: 'otp',
          serverMessage: data.error,
          serverCode: data.code,
        });
        setLoginOtpError(classified.message);
        setLoginOtpErrCode(classified.code);
        return;
      }
      if (data.user && ADMIN_ROLES.has(data.user.role) && farmerOnly) {
        setFarmerOnlyWarning(
          t('errors.farmerOnlyApk', 'Administrator tools are available on the web portal only. Please sign in with a farmer account.')
        );
        setLoginChallengeToken(null);
        return;
      }
      if (data.accessToken && data.user) {
        dispatch(
          setSession({
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            user: data.user,
            isProfileComplete: data.isProfileComplete,
          })
        );
        setLoginChallengeToken(null);
        router.replace(ADMIN_ROLES.has(data.user.role) ? '/admin' : '/dashboard');
      }
    } catch (err) {
      const classified = classifyUserError(err, { context: 'otp' });
      setLoginOtpError(classified.message);
      setLoginOtpErrCode(classified.code);
    } finally {
      setLoginOtpBusy(false);
    }
  };

  const handleResendLoginEmailOtp = async () => {
    if (!loginChallengeToken) return;
    setLoginOtpBusy(true);
    setLoginOtpError(null);
    setLoginOtpErrCode(null);
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/auth/resend-login-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ challengeToken: loginChallengeToken }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        cooldownSeconds?: number;
        devOtp?: string;
      };
      if (!res.ok) {
        const classified = classifyUserError(null, {
          status: res.status,
          context: 'otp',
          serverMessage: data.error,
          serverCode: data.code,
        });
        setLoginOtpError(classified.message);
        setLoginOtpErrCode(classified.code);
        return;
      }
      setResendCooldown(data.cooldownSeconds || 60);
      setLoginOtpDev(data.devOtp || null);
    } catch (err) {
      const classified = classifyUserError(err, { context: 'otp' });
      setLoginOtpError(classified.message);
      setLoginOtpErrCode(classified.code);
    } finally {
      setLoginOtpBusy(false);
    }
  };

  const handleRequestResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail.trim())) return;
    setResetBusy(true);
    setResetError(null);
    setResetSuccess(false);
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/auth/forgot-password-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail.trim().toLowerCase() }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string; devOtp?: string };
      if (!res.ok) {
        setResetError(
          classifyUserError(null, { status: res.status, serverMessage: data.error, serverCode: data.code, context: 'otp' }).message
        );
        return;
      }
      setResetOtpSent(true);
      setResendCooldown(60);
      if (data.devOtp) setResetDevOtp(data.devOtp);
    } catch (err) {
      setResetError(classifyUserError(err, { context: 'otp' }).message);
    } finally {
      setResetBusy(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetCode.length !== 6 || resetNewPass.length < 8) return;
    setResetBusy(true);
    setResetError(null);
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/auth/reset-password-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail.trim().toLowerCase(), otp: resetCode, newPassword: resetNewPass }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
      if (!res.ok) {
        setResetError(
          classifyUserError(null, { status: res.status, serverMessage: data.error, serverCode: data.code, context: 'otp' }).message
        );
        return;
      }
      setResetSuccess(true);
      setResetCode('');
      setResetNewPass('');
      setResetDevOtp('');
      setResetOtpSent(false);
    } catch (err) {
      setResetError(classifyUserError(err, { context: 'otp' }).message);
    } finally {
      setResetBusy(false);
    }
  };

  const switchMode = (next: 'otp' | 'password' | 'reset') => {
    setMode(next);
    dispatch(clearError());
    dispatch(resetOtp());
    setOtp(['', '', '', '', '', '']);
    setDevOtp('');
    setLoginChallengeToken(null);
    setLoginOtpError(null);
    setLoginOtpErrCode(null);
    setResetError(null);
    setResetSuccess(false);
  };

  return (
    <div className={`min-h-[calc(100vh-72px)] ${farmerOnly ? 'flex items-center justify-center' : 'grid lg:grid-cols-2'} bg-[#F3F6F5]`}>
      {/* Left editorial panel (web only — omitted from farmer APK bundle) */}
      {!farmerOnly && (
        <div className="hidden lg:flex relative bg-[#0E4D5C] text-white overflow-hidden">
          <Image
            src="/hero-farmer.jpg"
            alt="Farmland sunrise"
            fill
            className="object-cover opacity-35"
            priority
          />
          <div className="relative z-10 flex flex-col justify-between p-14 bg-gradient-to-b from-[#081E26]/90 via-[#0E4D5C]/65 to-[#081E26]/95 w-full">
            <div className="inline-flex items-center">
              <SatyamLogo variant="sidebar" dark href="/" priority />
            </div>
            <div className="max-w-md">
              <h2 className="text-4xl font-extrabold leading-tight mb-4">
                Your farm records, forecasts, and AI advisor in one secure place.
              </h2>
              <p className="text-[#D4ECF2] text-base leading-relaxed">
                Sign in with your email and password to manage farm plots, weather forecasts, crop scans, and daily tasks.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Right form */}
      <div className="flex items-center justify-center p-5 sm:p-10 w-full satyam-screen-enter">
        <div className="w-full max-w-md bg-white border border-[#CAD8D4] rounded-3xl p-6 sm:p-9 shadow-[0_12px_36px_-18px_rgba(14,77,92,0.18)]">
          <div className="mb-6 flex flex-col items-center text-center">
            <SatyamLogo variant="stacked" size={104} href={null} priority className="mb-3" />
            <h1 className="text-2xl font-extrabold text-[#172D32]">
              {loginChallengeToken
                ? t('emailOtp.heading', 'Check your email')
                : mode === 'reset'
                  ? t('otpFlow.resetTitle', 'Reset Password')
                  : t('auth.login.title', 'Sign In')}
            </h1>
            <p className="text-sm text-[#496168] mt-1">
              {loginChallengeToken
                ? t('emailOtp.loginOtpSubtitle', { email: loginMaskedEmail, defaultValue: `Enter the 6-digit sign-in code sent to ${loginMaskedEmail}.` })
                : mode === 'reset'
                  ? t('otpFlow.resetSubtitle', 'Verify your registered email address with a code to set a new password.')
                  : t('auth.login.subtitle', 'Access your farmer workspace.')}
            </p>
          </div>

          {!loginChallengeToken && mode !== 'reset' && otpAvailable === true && (
            <div role="tablist" className="grid grid-cols-2 p-1 rounded-xl bg-[#EAF1EF] border border-[#CAD8D4] mb-6">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'password'}
                onClick={() => switchMode('password')}
                className={`min-h-[44px] py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  mode === 'password' ? 'bg-[#0E4D5C] text-white' : 'text-[#496168] hover:text-[#172D32]'
                }`}
              >
                {t('auth.login.passwordTab', 'Email / Password')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'otp'}
                onClick={() => switchMode('otp')}
                className={`min-h-[44px] py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  mode === 'otp' ? 'bg-[#0E4D5C] text-white' : 'text-[#496168] hover:text-[#172D32]'
                }`}
              >
                {t('auth.login.otpTab', 'Mobile OTP')}
              </button>
            </div>
          )}

          {serverUnreachable && !error && !farmerOnlyWarning && (
            <div className="mb-5 rounded-xl bg-[#FBF3DE] border border-[#EED59B] p-3.5 text-xs text-[#7A4F07] flex items-start justify-between gap-3">
              <span>{t('errors.serverUnavailable', 'Cannot reach the Satyam Agrotech server right now. Please check your internet connection or try again shortly.')}</span>
              <button
                type="button"
                onClick={retryHealthCheck}
                disabled={checkingServer}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#7A4F07] text-white font-semibold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingServer ? 'animate-spin' : ''}`} />
                {t('errors.retry', 'Retry')}
              </button>
            </div>
          )}

          {(farmerOnlyWarning || error || resetError) && (
            <ErrorBanner message={farmerOnlyWarning || resetError || error || ''} className="mb-5" />
          )}

          {loginChallengeToken ? (
            <div className="space-y-4">
              <EmailOtpInput
                maskedEmail={loginMaskedEmail}
                verificationSent
                emailDeliveryAvailable
                resendCooldown={resendCooldown}
                isLoading={loginOtpBusy}
                error={loginOtpError}
                errorCode={loginOtpErrCode}
                devOtp={loginOtpDev}
                submitLabel={t('emailOtp.verifyLoginBtn', 'Verify & Sign in')}
                onVerify={handleVerifyLoginEmailOtp}
                onResend={handleResendLoginEmailOtp}
              />
              <button
                type="button"
                onClick={() => switchMode('password')}
                className="flex items-center gap-1.5 text-xs font-semibold text-[#496168] hover:text-[#0E4D5C] mx-auto min-h-[40px] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> {t('otpFlow.backToLogin', 'Back to Sign In')}
              </button>
            </div>
          ) : mode === 'otp' ? (
            otpAvailable === false ? (
              <div className="space-y-4 rounded-xl bg-[#EAF1EF] border border-[#CAD8D4] p-4 text-center">
                <p className="text-xs font-semibold text-[#172D32] leading-relaxed">
                  {otpUnavailableMsg || t('otpFlow.unavailable', 'SMS OTP login is currently unavailable. Please sign in using your email/phone and password.')}
                </p>
                <DSButton size="lg" className="w-full" onClick={() => switchMode('password')}>
                  <Lock className="w-4 h-4" /> {t('auth.login.passwordTab', 'Email / Password')}
                </DSButton>
              </div>
            ) : !otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <Label htmlFor="login-phone" required>{t('auth.login.phone', 'Mobile Number')}</Label>
                  <div className="flex rounded-xl border border-[#9CB3AD] overflow-hidden focus-within:border-[#0E4D5C] focus-within:ring-2 focus-within:ring-[#0E4D5C]/20">
                    <span className="px-3.5 flex items-center bg-[#EAF1EF] border-r border-[#CAD8D4] text-sm font-semibold text-[#172D32]">
                      +91
                    </span>
                    <input
                      id="login-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit mobile number"
                      className="flex-1 h-12 px-3.5 text-base text-[#172D32] bg-white focus:outline-none"
                      required
                    />
                  </div>
                </div>
                <DSButton type="submit" size="lg" loading={isLoading} disabled={phone.length < 10} className="w-full min-h-[48px]">
                  <Phone className="w-4 h-4" /> {t('auth.login.sendOtp', 'Send 6-Digit OTP')}
                </DSButton>
              </form>
            ) : (
              <div className="space-y-5">
                <div className="text-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#EAF1EF] text-[#0E4D5C] flex items-center justify-center mx-auto mb-3 border border-[#CAD8D4]">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <p className="text-sm text-[#496168]">
                    +91 <strong className="text-[#172D32]">{phone}</strong>
                  </p>
                  <p className="text-[11px] text-[#536B72] mt-1">
                    {t('otpFlow.autoDetectHint', 'Enter the 6-digit code sent via SMS. OS autofill is supported when available.')}
                  </p>
                </div>

                {devOtp && (
                  <div className="bg-[#FBF3DE] border border-[#EED59B] text-[#7A4F07] rounded-xl px-4 py-2.5 text-xs text-center font-mono">
                    Dev-only OTP: <strong className="text-base">{devOtp}</strong>
                  </div>
                )}

                <div className="grid grid-cols-6 gap-2" onPaste={handlePaste}>
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => { otpRefs.current[i] = el; }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={i === 0 ? 'one-time-code' : 'off'}
                      aria-label={`OTP digit ${i + 1}`}
                      maxLength={i === 0 ? 6 : 1}
                      value={digit}
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      className="h-12 text-center text-lg font-bold rounded-xl border border-[#9CB3AD] bg-white text-[#172D32] focus:outline-none focus:border-[#0E4D5C] focus:ring-2 focus:ring-[#0E4D5C]/20"
                    />
                  ))}
                </div>

                <DSButton
                  size="lg"
                  loading={isLoading}
                  disabled={otp.join('').length < 6}
                  onClick={() => void submitOtp(otp.join(''))}
                  className="w-full min-h-[48px]"
                >
                  {t('auth.login.verify', 'Verify & Sign In')}
                </DSButton>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => switchMode('otp')}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#496168] hover:text-[#0E4D5C] min-h-[40px] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> {t('otpFlow.changeNumber', 'Change mobile number')}
                  </button>
                  <button
                    type="button"
                    disabled={resendCooldown > 0 || isLoading}
                    onClick={() => void handleSendOtp()}
                    className="font-semibold text-[#0E4D5C] disabled:text-[#7A9096] min-h-[40px] cursor-pointer disabled:cursor-not-allowed"
                  >
                    {resendCooldown > 0
                      ? t('otpFlow.resendIn', { seconds: resendCooldown, defaultValue: `Resend OTP in ${resendCooldown}s` })
                      : t('otpFlow.resend', 'Resend OTP')}
                  </button>
                </div>
              </div>
            )
          ) : mode === 'reset' ? (
            resetSuccess ? (
              <div className="space-y-4 text-center rounded-xl bg-[#EAF7ED] border border-[#B7DFC0] p-5">
                <CheckCircle2 className="w-8 h-8 text-[#237A3B] mx-auto" />
                <p className="text-sm font-semibold text-[#172D32]">
                  {t('otpFlow.resetSuccess', 'Your password has been updated. Please sign in with your new password.')}
                </p>
                <DSButton size="lg" className="w-full min-h-[48px]" onClick={() => switchMode('password')}>
                  {t('otpFlow.backToLogin', 'Back to Sign In')}
                </DSButton>
              </div>
            ) : emailStatus?.available === false ? (
              <div className="space-y-4 rounded-xl bg-[#FBF3DE] border border-[#EED59B] p-4 text-center">
                <p className="text-xs font-semibold text-[#7A4F07] leading-relaxed">
                  {t('emailOtp.unavailableDesc', 'No free transactional email sender is configured on this server yet. Safe password recovery requires a verified email code.')}
                </p>
                <DSButton size="lg" className="w-full min-h-[48px]" onClick={() => switchMode('password')}>
                  {t('otpFlow.backToLogin', 'Back to Sign In')}
                </DSButton>
              </div>
            ) : !resetOtpSent ? (
              <form onSubmit={handleRequestResetOtp} className="space-y-4">
                <div>
                  <Label htmlFor="reset-email" required>{t('onboarding.account.email', 'Email address')}</Label>
                  <Input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="name@example.com"
                    required
                  />
                </div>
                <DSButton type="submit" size="lg" loading={resetBusy} disabled={!resetEmail.includes('@')} className="w-full min-h-[48px]">
                  <KeyRound className="w-4 h-4" /> {t('otpFlow.sendResetOtp', 'Send Reset Code')}
                </DSButton>
                <button
                  type="button"
                  onClick={() => switchMode('password')}
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#496168] hover:text-[#0E4D5C] mx-auto min-h-[40px] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> {t('otpFlow.backToLogin', 'Back to Sign In')}
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset} className="space-y-4">
                {resetDevOtp && (
                  <div className="bg-[#FBF3DE] border border-[#EED59B] text-[#7A4F07] rounded-xl px-4 py-2 text-xs text-center font-mono">
                    Dev-only reset OTP: <strong className="text-base">{resetDevOtp}</strong>
                  </div>
                )}
                <div>
                  <Label htmlFor="reset-otp" required>{t('auth.login.otp', 'Enter 6-Digit OTP')}</Label>
                  <Input
                    id="reset-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6-digit code"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="reset-new-pw" required>{t('otpFlow.newPassword', 'New Password (min. 8 characters)')}</Label>
                  <Input
                    id="reset-new-pw"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    value={resetNewPass}
                    onChange={(e) => setResetNewPass(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                </div>
                <DSButton type="submit" size="lg" loading={resetBusy} disabled={resetCode.length < 6 || resetNewPass.length < 8} className="w-full min-h-[48px]">
                  {t('otpFlow.confirmReset', 'Update Password')}
                </DSButton>
                <button
                  type="button"
                  onClick={() => switchMode('password')}
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#496168] hover:text-[#0E4D5C] mx-auto min-h-[40px] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> {t('otpFlow.backToLogin', 'Back to Sign In')}
                </button>
              </form>
            )
          ) : (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div>
                <Label htmlFor="login-identifier" required>Email or Phone Number</Label>
                <Input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="farmer@example.com or phone"
                  required
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="login-password" required>Password</Label>
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="text-xs font-semibold text-[#0E4D5C] hover:underline mb-1 cursor-pointer"
                  >
                    {t('otpFlow.forgotPassword', 'Forgot password?')}
                  </button>
                </div>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="pr-11"
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#536B72] hover:text-[#172D32] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <DSButton type="submit" size="lg" loading={isLoading} className="w-full min-h-[48px]">
                <Lock className="w-4 h-4" /> {t('auth.login.title', 'Sign In')}
              </DSButton>
              <p className="text-[11px] text-[#536B72] text-center leading-relaxed">
                Keep your password private. Need help signing in? Visit our <Link href="/help" className="underline">Help Center</Link>.
              </p>
            </form>
          )}

          <div className="mt-7 pt-5 border-t border-[#CAD8D4] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#496168]">
            <span>
              {t('auth.login.noAccount', 'New farmer?')}{' '}
              <Link href={farmerOnly ? '/onboarding?step=2' : '/register'} className="text-[#0E4D5C] font-bold hover:underline">
                {t('auth.login.register', 'Create Account')}
              </Link>
            </span>
            <Link href="/privacy" className="text-[#496168] hover:text-[#0E4D5C] font-medium hover:underline">
              {t('navbar.privacy', 'Privacy Policy')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
