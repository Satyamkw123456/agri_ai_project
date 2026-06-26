"use client";

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { sendOtp, verifyOtp, clearError, resetOtp, updateProfile } from '@/store/authSlice';
import { Phone, ShieldCheck, ArrowLeft, Loader2 } from 'lucide-react';

export default function RegisterPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { isLoading, otpSent, error, isAuthenticated } = useAppSelector((state) => state.auth);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState('Maharashtra');
  const [farmSize, setFarmSize] = useState('');

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [devOtp, setDevOtp] = useState('');
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, router]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length < 10) return;
    dispatch(clearError());
    const result = await dispatch(sendOtp(phone));
    if (sendOtp.fulfilled.match(result)) {
      if (result.payload.devOtp) {
        setDevOtp(result.payload.devOtp);
      }
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }

    const fullOtp = newOtp.join('');
    if (fullOtp.length === 6) {
      handleVerify(fullOtp);
    }
  };

  const handleVerify = async (fullOtp: string) => {
    const result = await dispatch(verifyOtp({ phone, otp: fullOtp }));
    if (verifyOtp.fulfilled.match(result)) {
      // Upon successful verification, update the profile with the info collected
      await dispatch(updateProfile({
        name,
        state,
        farmSize: farmSize ? parseFloat(farmSize) : null
      }));
      router.push('/dashboard');
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      const newOtp = pasted.split('');
      setOtp(newOtp);
      otpRefs.current[5]?.focus();
      handleVerify(pasted);
      e.preventDefault();
    }
  };

  const handleGoBack = () => {
    dispatch(resetOtp());
    setOtp(['', '', '', '', '', '']);
    setDevOtp('');
  };

  return (
    <main className="min-h-[80vh] flex items-center justify-center bg-warm py-16 px-4">
      <div className="w-full max-w-[450px] min-w-[300px] animate-fade-up bg-white p-8 rounded-3xl shadow-xl border border-border shrink-0 overflow-hidden">
        {!otpSent ? (
          <>
            <h1 className="heading-h3 text-charcoal text-center mb-2">Create Profile</h1>
            <p className="text-body text-grey text-center mb-8">Join thousands of farmers using AI</p>
            
            <form className="space-y-5" onSubmit={handleRegister}>
              <div>
                <label className="block text-label text-grey mb-2" htmlFor="name">Full Name</label>
                <input type="text" id="name" value={name} onChange={(e) => setName(e.target.value)} required className="w-full border border-border rounded-[8px] px-4 py-3 text-[14px] text-charcoal focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary" placeholder="Enter your full name" />
              </div>

              <div>
                <label className="block text-label text-grey mb-2" htmlFor="phone">Phone Number</label>
                <div className="flex border border-border rounded-[8px] focus-within:border-primary focus-within:ring-1 focus-within:ring-primary overflow-hidden">
                  <span className="bg-warm px-4 py-3 text-grey border-r border-border font-body font-medium border-y-0 border-l-0 bg-gray-50">+91</span>
                  <input type="tel" id="phone" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} required className="w-full px-4 py-3 text-[14px] text-charcoal focus:outline-none" placeholder="10-digit mobile number" maxLength={10} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-label text-grey mb-2" htmlFor="state">State</label>
                  <select id="state" value={state} onChange={(e) => setState(e.target.value)} className="w-full border border-border rounded-[8px] px-4 py-3 text-[14px] text-charcoal focus:outline-none focus:border-primary bg-white">
                    <option>Maharashtra</option>
                    <option>Punjab</option>
                    <option>Haryana</option>
                  </select>
                </div>
                <div>
                  <label className="block text-label text-grey mb-2" htmlFor="acres">Farm Size (Acres)</label>
                  <input type="number" id="acres" value={farmSize} onChange={(e) => setFarmSize(e.target.value)} className="w-full border border-border rounded-[8px] px-4 py-3 text-[14px] text-charcoal focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary" placeholder="e.g. 5" />
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-600 font-medium">
                  {error}
                </div>
              )}

              <button type="submit" disabled={isLoading || phone.length < 10} className="btn-primary w-full text-center mt-6 py-4 text-[15px] flex items-center justify-center gap-2">
                {isLoading ? <Loader2 className="animate-spin" size={18} /> : 'Register & Continue'}
              </button>
            </form>

            <p className="text-center text-body text-sm text-grey mt-6">
              Already have an account? <Link href="/login" className="text-primary hover:underline font-medium">Login</Link>
            </p>
          </>
        ) : (
          <>
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShieldCheck className="text-primary" size={28} />
              </div>
              <h1 className="heading-h3 text-charcoal mb-2">Verify OTP</h1>
              <p className="text-body text-grey">
                Enter the 6-digit code sent to <b className="text-charcoal">+91 {phone}</b>
              </p>
            </div>

            {devOtp && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-700 font-mono text-center mb-6">
                🔧 Dev OTP: <b className="text-lg">{devOtp}</b>
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-6" onPaste={handlePaste}>
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => { otpRefs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(i, e)}
                  className="w-10 h-14 sm:w-12 sm:h-14 text-center text-xl font-bold border-2 border-border rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-charcoal transition-all shrink-0"
                />
              ))}
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-600 font-medium mb-4 text-center">
                {error}
              </div>
            )}

            {isLoading && (
              <div className="flex items-center justify-center gap-2 text-primary font-medium mb-4">
                <Loader2 className="animate-spin" size={18} />
                Verifying...
              </div>
            )}

            <button
              onClick={handleGoBack}
              className="flex items-center gap-2 text-grey hover:text-charcoal text-sm mx-auto transition-colors"
            >
              <ArrowLeft size={16} /> Change phone number
            </button>
          </>
        )}
      </div>
    </main>
  );
}
