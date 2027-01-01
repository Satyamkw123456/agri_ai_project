'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Lock, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { useAppDispatch } from '@/store/hooks';
import { loginWithPassword, logoutUser } from '@/store/authSlice';
import { DSButton, Input, Label, ErrorBanner } from '@/components/ui/primitives';
import { SatyamLogo } from '@/components/brand/SatyamLogo';

const ADMIN_ROLES = new Set([
  'admin',
  'super_admin',
  'ops_admin',
  'agri_expert',
  'content_editor',
  'analyst',
  'support_agent',
]);

export default function AdminLoginPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await dispatch(loginWithPassword({ identifier, password }));
      if (loginWithPassword.rejected.match(res)) {
        setError((res.payload as string) || 'Invalid credentials');
        return;
      }
      const role = res.payload?.user?.role;
      if (!ADMIN_ROLES.has(role)) {
        await dispatch(logoutUser());
        setError('Access denied: this account does not have administrative permissions.');
        return;
      }
      router.replace('/admin');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D3B46] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#CAD8D4] shadow-2xl p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <SatyamLogo variant="header" href="/" priority className="mb-4" />
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F1F3] border border-[#BDD8DC] text-[11px] font-bold uppercase tracking-wider text-[#0E4D5C] mb-2">
            <ShieldCheck className="w-3.5 h-3.5" /> Admin Operations Portal
          </div>
          <h1 className="text-lg font-extrabold text-[#172D32]">Staff Sign In</h1>
          <p className="text-xs text-[#536B72] mt-0.5">Server-verified administrative authentication required</p>
        </div>

        {error && <ErrorBanner message={error} className="mb-5" />}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="adm-id" required>Staff Email or Phone</Label>
            <Input
              id="adm-id"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoComplete="username"
              placeholder="admin@satyamagrotech.in"
              required
            />
          </div>
          <div>
            <Label htmlFor="adm-pw" required>Password</Label>
            <div className="relative">
              <Input
                id="adm-pw"
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Enter provisioned password"
                className="pr-10"
                required
              />
              <button
                type="button"
                aria-label={showPw ? 'Hide password' : 'Show password'}
                onClick={() => setShowPw(!showPw)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#536B72] cursor-pointer"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <DSButton type="submit" size="lg" loading={loading} className="w-full">
            <Lock className="w-4 h-4" /> Sign In to Admin Portal
          </DSButton>
        </form>

        <div className="mt-6 pt-5 border-t border-[#DCE7E4] text-center space-y-2 text-xs text-[#536B72]">
          <p>
            Admin accounts cannot be created via public registration. Use <code className="bg-[#EAF1EF] px-1 rounded">scripts/provision-admin.js</code>.
          </p>
          <Link href="/" className="inline-flex items-center gap-1 font-semibold text-[#0E4D5C] hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Public Site
          </Link>
        </div>
      </div>
    </div>
  );
}
