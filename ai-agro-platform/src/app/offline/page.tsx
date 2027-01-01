'use client';

import Link from 'next/link';
import { WifiOff, RefreshCw, Home } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DSButton } from '@/components/ui/primitives';
import { SatyamLogo } from '@/components/brand/SatyamLogo';

export default function OfflinePage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-[calc(100vh-120px)] bg-[#F3F6F5] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-[#CAD8D4] rounded-2xl p-8 text-center shadow-sm space-y-5">
        <div className="flex justify-center">
          <SatyamLogo variant="symbol" size={56} href={null} />
        </div>
        <div className="w-12 h-12 rounded-xl bg-[#FBF3DE] text-[#80560A] border border-[#EED59B] flex items-center justify-center mx-auto">
          <WifiOff className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-[#172D32]">{t('offline.fallbackTitle', 'You are offline')}</h1>
          <p className="text-sm text-[#496168] leading-relaxed">
            {t(
              'offline.fallbackDesc',
              'Your connection is unavailable right now. Cached pages and locally queued records remain safe on this device and will sync once internet returns.'
            )}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          <DSButton onClick={() => window.location.reload()}>
            <RefreshCw className="w-4 h-4" /> {t('common.retry', 'Retry')}
          </DSButton>
          <Link href="/dashboard">
            <DSButton variant="outline" className="w-full sm:w-auto">
              <Home className="w-4 h-4" /> {t('dashboard.nav.home', 'Home')}
            </DSButton>
          </Link>
        </div>
      </div>
    </div>
  );
}
