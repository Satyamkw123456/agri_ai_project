"use client";

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { sendOtp, verifyOtp, clearError, resetOtp } from '@/store/authSlice';
import { Phone, ShieldCheck, ArrowLeft, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { isLoading, otpSent, error, isAuthenticated } = useAppSelector((state) => state.auth);
  
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [devOtp, setDevOtp] = useState('');
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, router]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length < 10) return;
    dispatch(clearError());
    const result = await dispatch(sendOtp(phone));
    if (sendOtp.fulfilled.match(result)) {
      // In dev mode, show the OTP from the response
      if (result.payload.devOtp) {
        setDevOtp(result.payload.devOtp);
      }
      // Focus first OTP input
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return; // Only digits
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1); // Only last digit
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }

    // Auto-verify when all 6 digits are entered
    const fullOtp = newOtp.join('');
    if (fullOtp.length === 6) {
      dispatch(verifyOtp({ phone, otp: fullOtp }));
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
      dispatch(verifyOtp({ phone, otp: pasted }));
      e.preventDefault();
    }
  };

  const handleGoBack = () => {
    dispatch(resetOtp());
    setOtp(['', '', '', '', '', '']);
    setDevOtp('');
  };

  return (
    <main className="min-h-screen flex bg-animated-mesh">
      {/* Left Side - Image/Branding */}
      <div className="hidden lg:flex w-1/2 relative overflow-hidden">
        <div className="absolute inset-0 bg-linear-to-br from-primary/80 to-charcoal/90 z-10 mix-blend-multiply" />
        <img 
          src="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&q=80&w=1200" 
          alt="Agriculture Tech" 
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="relative z-20 flex flex-col justify-center p-16 text-white w-full">
          <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mb-8 border border-white/30 shadow-lg">
            <ShieldCheck size={32} className="text-white" />
          </div>
          <h2 className="text-5xl font-bold mb-6 leading-tight">Secure Your<br/>Farm\'s Future.</h2>
          <p className="text-lg text-white/80 max-w-md">
            Access AI-driven insights, hyper-local weather, and market analytics all in one place.
          </p>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-2 sm:p-4 lg:p-16 relative">
        {/* Decorative Blurred Orbs */}
        <div className="absolute top-10 right-10 w-64 h-64 bg-primary/20 rounded-full blur-[80px]" />
        <div className="absolute bottom-10 left-10 w-64 h-64 bg-secondary/30 rounded-full blur-[80px]" />
        
        <div className="glass-card w-full max-w-[450px] min-w-[300px] p-8 rounded-xl animate-fade-up relative z-10 shrink-0 overflow-hidden">
          {/* Phone Input Stage */}
          {!otpSent ? (
            <>
              <div className="text-center mb-10">
                <div className="w-16 h-16 bg-linear-to-br from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-primary/20 text-white">
                  <Phone size={28} />
                </div>
                <h1 className="text-3xl font-bold text-charcoal mb-2">Welcome Back</h1>
                <p className="text-body text-grey">Login with your mobile number</p>
              </div>
              
              <form className="space-y-6" onSubmit={handleSendOtp}>
                <div>
                  <label className="block text-sm font-semibold text-charcoal mb-2" htmlFor="phone">Phone Number</label>
                  <div className="flex bg-white/50 border border-white/50 backdrop-blur-sm rounded-xl focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 overflow-hidden transition-all shadow-sm">
                    <span className="bg-white/40 px-4 py-4 text-charcoal border-r border-white/50 font-bold">+91</span>
                    <input 
                      type="tel" 
                      id="phone" 
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="w-full px-4 py-4 text-[16px] text-charcoal focus:outline-none bg-(--neu-surface)" 
                      placeholder="Enter 10-digit number"
                      maxLength={10}
                      required
                      autoFocus
                    />
                  </div>
                </div>

                {error && (
                  <div className="bg-red-50/80 backdrop-blur-sm border border-red-200 rounded-xl p-4 text-sm text-red-600 font-medium">
                    {error}
                  </div>
                )}

                <button 
                  type="submit" 
                  className="w-full bg-charcoal hover:bg-primary text-white rounded-xl py-4 font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg hover:-translate-y-1"
                  disabled={isLoading || phone.length < 10}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      Sending OTP...
                    </>
                  ) : (
                    'Send OTP'
                  )}
                </button>
              </form>
            </>
          ) : (
            /* OTP Verification Stage */
            <>
              <div className="text-center mb-10">
                <div className="w-16 h-16 bg-linear-to-br from-secondary to-primary rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-primary/20 text-white">
                  <ShieldCheck size={28} />
                </div>
                <h1 className="text-3xl font-bold text-charcoal mb-2">Verify OTP</h1>
                <p className="text-body text-grey">
                  Enter the 6-digit code sent to <b className="text-charcoal">+91 {phone}</b>
                </p>
              </div>

              {/* Dev mode OTP display */}
              {devOtp && (
                <div className="bg-amber-50/80 backdrop-blur-sm border border-amber-200 rounded-xl p-4 text-sm text-amber-700 font-mono text-center mb-8 shadow-sm">
                  🔧 Dev OTP: <b className="text-xl">{devOtp}</b>
                </div>
              )}

              {/* OTP Input Grid */}
              <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-8" onPaste={handlePaste}>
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
                    className="w-10 h-14 sm:w-12 sm:h-16 text-center text-xl sm:text-2xl font-bold bg-white/50 border border-white/60 rounded-xl focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 text-charcoal transition-all shadow-sm shrink-0"
                  />
                ))}
              </div>

              {error && (
                <div className="bg-red-50/80 backdrop-blur-sm border border-red-200 rounded-xl p-4 text-sm text-red-600 font-medium mb-6 text-center">
                  {error}
                </div>
              )}

              {isLoading && (
                <div className="flex items-center justify-center gap-2 text-primary font-bold mb-6">
                  <Loader2 className="animate-spin" size={20} />
                  Verifying...
                </div>
              )}

              <button
                onClick={handleGoBack}
                className="flex items-center gap-2 text-grey hover:text-charcoal text-sm font-semibold mx-auto transition-colors"
              >
                <ArrowLeft size={16} /> Change phone number
              </button>
            </>
          )}

          <div className="mt-10 pt-6 border-t border-white/40 text-center">
            <p className="text-body text-sm text-grey font-medium">
              Don\'t have an account? <Link href="/register" className="text-primary hover:text-charcoal font-bold transition-colors">Register Farm</Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
