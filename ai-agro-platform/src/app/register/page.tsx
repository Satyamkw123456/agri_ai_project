'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  sendOtp,
  verifyOtp,
  updateProfile,
  registerWithPassword,
  clearError,
  resetOtp,
} from '@/store/authSlice';
import { Eye, EyeOff, ArrowLeft, ShieldCheck } from 'lucide-react';
import { DSButton, Input, Label, Select, ErrorBanner } from '@/components/ui/primitives';
import { SatyamLogo } from '@/components/brand/SatyamLogo';

const INDIAN_STATES = [
  'Maharashtra', 'Karnataka', 'Gujarat', 'Madhya Pradesh', 'Punjab', 'Haryana',
  'Uttar Pradesh', 'Rajasthan', 'Tamil Nadu', 'Andhra Pradesh', 'Telangana',
  'West Bengal', 'Bihar', 'Odisha', 'Kerala',
];

export default function RegisterPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { isLoading, otpSent, error, isAuthenticated } = useAppSelector((state) => state.auth);

  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [state, setState] = useState('Maharashtra');
  const [farmSize, setFarmSize] = useState('');

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [devOtp, setDevOtp] = useState('');
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isAuthenticated) router.replace('/dashboard');
  }, [isAuthenticated, router]);

  const handlePasswordRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    dispatch(clearError());
    const res = await dispatch(
      registerWithPassword({
        name,
        phone: phone.trim() || null,
        email,
        password,
        state,
        farmSize: farmSize ? parseFloat(farmSize) : null,
      })
    );
    if (registerWithPassword.fulfilled.match(res)) {
      router.replace('/onboarding?step=4');
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length < 10) return;
    dispatch(clearError());
    const result = await dispatch(sendOtp(phone));
    if (sendOtp.fulfilled.match(result)) {
      if (result.payload?.devOtp) setDevOtp(result.payload.devOtp);
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    }
  };

  const handleVerify = async (code: string) => {
    const result = await dispatch(verifyOtp({ phone, otp: code }));
    if (verifyOtp.fulfilled.match(result)) {
      await dispatch(
        updateProfile({
          name,
          state,
          farmSize: farmSize ? parseFloat(farmSize) : null,
        })
      );
      router.replace('/dashboard');
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...otp];
    next[index] = value.slice(-1);
    setOtp(next);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
    const joined = next.join('');
    if (joined.length === 6) handleVerify(joined);
  };

  return (
    <div className="min-h-[calc(100vh-72px)] flex items-center justify-center py-12 px-4 surface-grid-bg">
      <div className="w-full max-w-lg bg-white border border-[#D5E0DE] rounded-3xl p-7 sm:p-9 shadow-[0_12px_36px_-18px_rgba(14,77,92,0.18)]">
        <div className="flex flex-col items-center text-center mb-5">
          <SatyamLogo variant="stacked" size={104} href="/" priority className="mb-3" />
          <h1 className="text-xl font-extrabold text-[#0D2026]">Create Farmer Account</h1>
          <p className="text-xs text-[#536B72] mt-1">Public sign-ups are created as standard farmer accounts.</p>
        </div>

        <div role="tablist" className="grid grid-cols-2 p-1 rounded-xl bg-[#EDF3F2] border border-[#D5E0DE] mb-6">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'password'}
            onClick={() => { setMode('password'); dispatch(clearError()); dispatch(resetOtp()); }}
            className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
              mode === 'password' ? 'bg-[#0E4D5C] text-white' : 'text-[#3B5259]'
            }`}
          >
            Email & Password
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'otp'}
            onClick={() => { setMode('otp'); dispatch(clearError()); dispatch(resetOtp()); }}
            className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
              mode === 'otp' ? 'bg-[#0E4D5C] text-white' : 'text-[#3B5259]'
            }`}
          >
            Mobile OTP Only
          </button>
        </div>

        {error && <ErrorBanner message={error} className="mb-5" />}

        {mode === 'password' ? (
          <form onSubmit={handlePasswordRegister} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="reg-name" required>Full Name</Label>
                <Input id="reg-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required />
              </div>
              <div>
                <Label htmlFor="reg-phone">Mobile Number (Optional)</Label>
                <Input
                  id="reg-phone"
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="Optional 10-digit mobile"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="reg-email" required>Email Address</Label>
              <Input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
              />
            </div>
            <div>
              <Label htmlFor="reg-pass" required>Password (min. 8 characters)</Label>
              <div className="relative">
                <Input
                  id="reg-pass"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  placeholder="Create a strong password"
                  className="pr-11"
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#536B72] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="reg-state">State</Label>
                <Select id="reg-state" value={state} onChange={(e) => setState(e.target.value)}>
                  {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
              </div>
              <div>
                <Label htmlFor="reg-size">Farm Size (Acres)</Label>
                <Input
                  id="reg-size"
                  type="number"
                  step="0.1"
                  min="0"
                  value={farmSize}
                  onChange={(e) => setFarmSize(e.target.value)}
                  placeholder="Optional"
                />
              </div>
            </div>
            <DSButton type="submit" size="lg" loading={isLoading} className="w-full mt-2">
              Create Account
            </DSButton>
          </form>
        ) : !otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <Label htmlFor="otp-name" required>Full Name</Label>
              <Input id="otp-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required />
            </div>
            <div>
              <Label htmlFor="otp-phone" required>Mobile Number</Label>
              <div className="flex rounded-xl border border-[#B7C8C5] overflow-hidden">
                <span className="px-3.5 flex items-center bg-[#EDF3F2] border-r border-[#B7C8C5] text-sm font-semibold text-[#3B5259]">
                  +91
                </span>
                <input
                  id="otp-phone"
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit mobile number"
                  className="flex-1 h-11 px-3.5 text-sm bg-white focus:outline-none"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="otp-state">State</Label>
                <Select id="otp-state" value={state} onChange={(e) => setState(e.target.value)}>
                  {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
              </div>
              <div>
                <Label htmlFor="otp-size">Farm Size (Acres)</Label>
                <Input id="otp-size" type="number" step="0.1" value={farmSize} onChange={(e) => setFarmSize(e.target.value)} placeholder="Optional" />
              </div>
            </div>
            <DSButton type="submit" size="lg" loading={isLoading} disabled={phone.length < 10} className="w-full">
              Send OTP & Register
            </DSButton>
          </form>
        ) : (
          <div className="space-y-5">
            <div className="text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#E6F1F3] text-[#0E4D5C] flex items-center justify-center mx-auto mb-3">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <p className="text-sm text-[#3B5259]">
                Enter the 6-digit code sent to <strong>+91 {phone}</strong>
              </p>
            </div>
            {devOtp && (
              <div className="bg-[#FBF3DE] border border-[#EED59B] text-[#7A4F07] rounded-xl px-4 py-2 text-xs text-center font-mono">
                Development OTP: <strong className="text-base">{devOtp}</strong>
              </div>
            )}
            <div className="grid grid-cols-6 gap-2">
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => { otpRefs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  aria-label={`OTP digit ${i + 1}`}
                  value={digit}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  className="h-12 text-center text-lg font-bold rounded-xl border border-[#B7C8C5] focus:outline-none focus:border-[#237A3B]"
                />
              ))}
            </div>
            <DSButton size="lg" loading={isLoading} disabled={otp.join('').length < 6} onClick={() => handleVerify(otp.join(''))} className="w-full">
              Verify & Continue
            </DSButton>
            <button
              type="button"
              onClick={() => { dispatch(resetOtp()); setOtp(['', '', '', '', '', '']); }}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#3B5259] mx-auto cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Change phone number
            </button>
          </div>
        )}

        <p className="text-center text-[11px] text-[#496168] mt-4">
          By creating an account, you agree to our{' '}
          <Link href="/terms" className="text-[#0E4D5C] underline font-semibold">Terms of Use</Link>{' '}
          and{' '}
          <Link href="/privacy" className="text-[#0E4D5C] underline font-semibold">Privacy Policy</Link>.
        </p>

        <p className="text-center text-xs text-[#536B72] mt-4 pt-4 border-t border-[#E3ECEB]">
          Already have an account?{' '}
          <Link href="/login" className="text-[#0E4D5C] font-bold hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
