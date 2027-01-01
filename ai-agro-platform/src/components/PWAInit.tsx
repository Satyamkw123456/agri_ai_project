'use client';

import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { API_BASE_URL } from '@/lib/api';

/**
 * Web-only Service Worker lifecycle helper.
 * Registers the static shell service worker quietly and shows an update bar
 * only when a newer web deployment is waiting. No APK/app-install banners.
 */
export function PWAInit() {
  const [updateWaiting, setUpdateWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    const register = async () => {
      try {
        const swUrl = `/sw.js?apiBase=${encodeURIComponent(API_BASE_URL)}`;
        const reg = await navigator.serviceWorker.register(swUrl);
        if (reg.waiting) setUpdateWaiting(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              setUpdateWaiting(worker);
            }
          });
        });
      } catch {
        // Non-fatal in private/restricted browsers
      }
    };

    if (document.readyState === 'complete') {
      void register();
    } else {
      window.addEventListener('load', () => void register(), { once: true });
    }
  }, []);

  const applyUpdate = () => {
    updateWaiting?.postMessage({ type: 'SKIP_WAITING' });
    setUpdateWaiting(null);
    window.location.reload();
  };

  if (!updateWaiting) return null;

  return (
    <div
      role="status"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[110] bg-[#081E26] text-white border border-[#0E4D5C] px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-3 text-xs font-semibold max-w-[calc(100vw-2rem)]"
    >
      <RefreshCw className="w-4 h-4 text-[#7CE063] shrink-0" />
      <span>New web version available</span>
      <button
        type="button"
        onClick={applyUpdate}
        className="px-2.5 py-1 rounded-lg bg-[#7CE063] text-[#081E26] font-bold cursor-pointer"
      >
        Reload
      </button>
    </div>
  );
}
