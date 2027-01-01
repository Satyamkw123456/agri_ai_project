'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { WifiOff, Wifi, RefreshCw, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { offlineService } from '@/services/offlineService';
import { nativeNetwork } from '@/lib/native/platform';
import { useAppSelector } from '@/store/hooks';

export function OfflineIndicator() {
  const { t } = useTranslation();
  const { user } = useAppSelector((state) => state.auth);
  const userId = user?.id;
  const [isOffline, setIsOffline] = useState(false);
  const [showBackOnline, setShowBackOnline] = useState(false);
  const [queueCount, setQueueCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const refreshQueue = useCallback(async () => {
    const q = await offlineService.getQueue(userId);
    setQueueCount(q.length);
    setFailedCount(q.filter((i) => i.status === 'sync_failed').length);
  }, [userId]);

  const handleRetrySync = useCallback(async () => {
    if (!userId || !navigator.onLine) return;
    setSyncing(true);
    await offlineService.sync(userId);
    await refreshQueue();
    setSyncing(false);
  }, [userId, refreshQueue]);

  useEffect(() => {
    let active = true;
    const initTimer = setTimeout(() => {
      void nativeNetwork.getOnline().then((online) => {
        if (active) setIsOffline(!online);
      });
      void refreshQueue();
    }, 0);

    let unsubscribe: (() => void) | undefined;
    void nativeNetwork
      .subscribe(async (connected) => {
        if (!active) return;
        if (connected) {
          setIsOffline(false);
          setShowBackOnline(true);
          if (userId) {
            setSyncing(true);
            await offlineService.sync(userId);
            await refreshQueue();
            setSyncing(false);
          }
          setTimeout(() => {
            if (active) setShowBackOnline(false);
          }, 3500);
        } else {
          setIsOffline(true);
          void refreshQueue();
        }
      })
      .then((fn) => {
        unsubscribe = fn;
      });

    const timer = setInterval(() => void refreshQueue(), 8000);
    return () => {
      active = false;
      clearTimeout(initTimer);
      unsubscribe?.();
      clearInterval(timer);
    };
  }, [userId, refreshQueue]);

  if (!isOffline && !showBackOnline && queueCount === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[76px] lg:bottom-5 left-1/2 -translate-x-1/2 z-[90] px-4 max-w-[calc(100vw-1rem)]"
    >
      {isOffline ? (
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#80560A] text-white shadow-lg text-xs font-semibold border border-[#6E4707]">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span className="leading-snug">{t('offline.bannerTitle', 'Offline mode — AI, weather & live sync require internet')}</span>
          {queueCount > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-white/20 tabular-nums whitespace-nowrap">
              {t('offline.queued', { count: queueCount, defaultValue: `${queueCount} queued` })}
            </span>
          )}
        </div>
      ) : showBackOnline ? (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0E4D5C] text-white shadow-lg text-xs font-semibold border border-[#0D3B46]">
          {syncing ? <RefreshCw className="w-4 h-4 animate-spin shrink-0" /> : <Wifi className="w-4 h-4 shrink-0" />}
          <span>{syncing ? t('offline.syncing', 'Back online — syncing queued records...') : t('offline.backOnline', 'Back online')}</span>
        </div>
      ) : failedCount > 0 ? (
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#B42318] text-white shadow-lg text-xs font-semibold border border-[#912018]">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{t('offline.syncFailed', 'Sync failed — tap Retry')} ({failedCount})</span>
          <button
            type="button"
            disabled={syncing}
            onClick={handleRetrySync}
            className="px-2.5 py-1 rounded-md bg-white text-[#B42318] font-bold cursor-pointer whitespace-nowrap"
          >
            {t('offline.retrySync', 'Retry Sync')}
          </button>
        </div>
      ) : queueCount > 0 ? (
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#1D74A8] text-white shadow-lg text-xs font-semibold">
          <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${syncing ? 'animate-spin' : ''}`} />
          <span>{t('offline.waitingToSync', 'Waiting to sync')} ({queueCount})</span>
          <button
            type="button"
            disabled={syncing}
            onClick={handleRetrySync}
            className="px-2.5 py-1 rounded-md bg-white/20 hover:bg-white/30 text-white font-bold cursor-pointer whitespace-nowrap"
          >
            {t('offline.retrySync', 'Retry Sync')}
          </button>
        </div>
      ) : null}
    </div>
  );
}
