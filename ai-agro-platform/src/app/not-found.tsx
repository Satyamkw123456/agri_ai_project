import Link from 'next/link';
import { Home, MapPin, HelpCircle } from 'lucide-react';
import { SatyamLogo } from '@/components/brand/SatyamLogo';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] bg-[#F3F6F5] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-[#CAD8D4] rounded-2xl p-8 text-center shadow-sm space-y-5">
        <div className="flex justify-center">
          <SatyamLogo variant="symbol" size={52} href="/" />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#237A3B] mb-1">404 — Page Not Found</p>
          <h1 className="text-2xl font-extrabold text-[#172D32]">We couldn&apos;t find that page</h1>
          <p className="text-sm text-[#496168] mt-2 leading-relaxed">
            The link may have moved or been mistyped. Return to your farm workspace or visit our help center.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#0E4D5C] text-white text-sm font-semibold hover:bg-[#0D3B46]"
          >
            <Home className="w-4 h-4" /> Home
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#EAF1EF] text-[#0E4D5C] border border-[#CAD8D4] text-sm font-semibold hover:bg-[#DCE7E4]"
          >
            <MapPin className="w-4 h-4" /> Farmer App
          </Link>
          <Link
            href="/help"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-white text-[#172D32] border border-[#CAD8D4] text-sm font-semibold hover:bg-[#EAF1EF]"
          >
            <HelpCircle className="w-4 h-4" /> Help
          </Link>
        </div>
      </div>
    </div>
  );
}
