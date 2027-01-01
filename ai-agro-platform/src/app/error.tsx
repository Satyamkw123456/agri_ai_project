'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { DSButton } from '@/components/ui/primitives';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log silently without exposing stack traces to farmers
    console.error('Unhandled page error:', error.digest || error.name);
  }, [error]);

  return (
    <div className="min-h-[70vh] bg-[#F3F6F5] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-[#FECDCA] rounded-2xl p-8 text-center shadow-sm space-y-5">
        <div className="w-12 h-12 rounded-xl bg-[#FEF3F2] text-[#B42318] flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#172D32]">Something went wrong</h1>
          <p className="text-sm text-[#496168] mt-2 leading-relaxed">
            This screen ran into an unexpected issue. Your saved farm records are safe. Please try again or return home.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2.5">
          <DSButton onClick={reset}>
            <RefreshCw className="w-4 h-4" /> Try Again
          </DSButton>
          <Link href="/dashboard">
            <DSButton variant="outline">
              <Home className="w-4 h-4" /> Back to Home
            </DSButton>
          </Link>
        </div>
      </div>
    </div>
  );
}
