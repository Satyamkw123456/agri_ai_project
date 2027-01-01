'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function LegacyDashboardAdminRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/admin');
  }, [router]);
  return (
    <div className="p-12 text-center text-sm text-[#496168]">
      Redirecting to the dedicated Administrator Portal (/admin)...
    </div>
  );
}
