'use client';

import { useEffect, useState, useCallback } from 'react';
import { Download, RefreshCw, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { API_BASE_URL } from '@/lib/api';
import { isNativePlatform } from '@/lib/native/platform';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PWAInit() {
  const { t } = useTranslation();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallHint, setShowInstallHint] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [updateWaiting, setUpdateWaiting] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || isNativePlatform()) return;

    const initTimer = setTimeout(() => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
      setIsInstalled(standalone);
      setDismissed(sessionStorage.getItem('pwa_install_dismissed') === '1');
    }, 0);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowInstallHint(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    const isMobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
    const hintTimer = isMobile ? setTimeout(() => setShowInstallHint(true), 4000) : null;

    return () => {
      clearTimeout(initTimer);
      if (hintTimer) clearTimeout(hintTimer);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || isNativePlatform() || !('serviceWorker' in navigator)) return;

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
      } catch (err) {
        console.error('ServiceWorker registration failed:', err);
      }
    };

    if (document.readyState === 'complete') {
      void register();
    } else {
      window.addEventListener('load', () => void register(), { once: true });
    }
  }, []);

  const handleInstall = useCallback(async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
      setIsInstalled(true);
    }
  }, [deferredPrompt]);

  const handleDismiss = () => {
    setDismissed(true);
    setShowInstallHint(false);
    sessionStorage.setItem('pwa_install_dismissed', '1');
  };

  const applyUpdate = () => {
    updateWaiting?.postMessage({ type: 'SKIP_WAITING' });
    setUpdateWaiting(null);
    window.location.reload();
  };

  if (updateWaiting) {
    return (
      <div
        role="status"
        className="fixed top-4 left-1/2 -translate-x-1/2 z-[110] bg-[#081E26] text-white border border-[#0E4D5C] px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-3 text-xs font-semibold max-w-[calc(100vw-2rem)]"
      >
        <RefreshCw className="w-4 h-4 text-[#7CE063] shrink-0" />
        <span>New version available</span>
        <button
          type="button"
          onClick={applyUpdate}
          className="px-2.5 py-1 rounded-lg bg-[#7CE063] text-[#081E26] font-bold cursor-pointer"
        >
          Update
        </button>
      </div>
    );
  }

  if (isInstalled || dismissed || (!deferredPrompt && !showInstallHint)) return null;

  return (
    <div
      role="region"
      aria-label="Install Satyam Agrotech app"
      className="fixed bottom-20 lg:bottom-5 left-4 z-[85] max-w-xs bg-white border border-[#CAD8D4] rounded-xl shadow-lg p-3.5 flex items-start gap-3"
    >
      <div className="w-9 h-9 rounded-lg bg-[#EAF1EF] text-[#0E4D5C] flex items-center justify-center shrink-0">
        <Download className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-[#172D32]">{t('common.installApp', 'Install App')}</p>
        {deferredPrompt ? (
          <>
            <p className="text-[11px] text-[#496168] mt-0.5 leading-snug">
              Add Satyam Agrotech to your home screen for quick, app-like access.
            </p>
            <button
              type="button"
              onClick={handleInstall}
              className="mt-2 h-9 px-3 rounded-lg bg-[#0E4D5C] text-white text-xs font-semibold hover:bg-[#0D3B46] cursor-pointer"
            >
              {t('common.installApp', 'Install App')}
            </button>
          </>
        ) : (
          <p className="text-[11px] text-[#496168] mt-0.5 leading-snug">
            Tap your browser menu (⋮ or Share) and choose <strong>Add to Home Screen</strong>.
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label={t('common.close', 'Close')}
        className="p-1 rounded-lg text-[#496168] hover:bg-[#EAF1EF] cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
