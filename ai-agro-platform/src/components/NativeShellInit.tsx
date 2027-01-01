'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { initializeNativeShell, isNativePlatform, nativePrefs } from '@/lib/native/platform';
import { offlineService } from '@/services/offlineService';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { setLanguage } from '@/store/i18nSlice';
import { hydrateTokens, fetchProfile } from '@/store/authSlice';
import { restoreSessionTokensFromNative } from '@/lib/api';
import i18n, { normalizeAppLang, getLocaleTag } from '@/utils/i18n';
import { useToast } from '@/components/ui/primitives';

/**
 * Handles Android/Capacitor native lifecycle, StatusBar, SplashScreen,
 * Hardware Back Button, Preferences language sync, and notification taps.
 * No-op on regular web browsers.
 */
export function NativeShellInit() {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { notify } = useToast();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const pathRef = useRef(pathname);
  const userIdRef = useRef(userId);
  const lastBackRef = useRef(0);

  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);

  // Restore saved language AND resilient session tokens from native Capacitor Preferences if WebView cleared localStorage
  useEffect(() => {
    if (!isNativePlatform()) return;
    void nativePrefs.get('agro_lang').then((stored) => {
      if (!stored) return;
      const norm = normalizeAppLang(stored);
      i18n.changeLanguage(norm);
      dispatch(setLanguage(getLocaleTag(norm) as 'en-IN' | 'hi-IN' | 'mr-IN'));
      document.documentElement.lang = norm;
    });
    void restoreSessionTokensFromNative().then((hasToken) => {
      if (hasToken) {
        const at = localStorage.getItem('accessToken');
        const rt = localStorage.getItem('refreshToken');
        if (at) {
          dispatch(hydrateTokens({ accessToken: at, refreshToken: rt }));
          void dispatch(fetchProfile());
        }
      }
    });
  }, [dispatch]);

  useEffect(() => {
    if (!isNativePlatform()) return;
    let dispose: (() => void) | undefined;

    void initializeNativeShell({
      onBackButton: () => {
        // 1. Close any open modal/dialog first before leaving the screen
        const openDialog = document.querySelector('[role="dialog"]');
        if (openDialog) {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          const closeBtn = openDialog.querySelector(
            'button[aria-label="Close"], button[aria-label="Cancel"], button[aria-label="बंद करें"], button[aria-label="बंद करा"]'
          ) as HTMLButtonElement | null;
          closeBtn?.click();
          return;
        }

        // 2. Root screen double-tap-to-exit safeguard
        const p = (pathRef.current || '/').replace(/\/+$/, '') || '/';
        const isRoot = p === '/' || p === '/dashboard' || p === '/login' || p === '/onboarding';
        if (!isRoot && window.history.length > 1) {
          window.history.back();
          return;
        }

        const now = Date.now();
        if (now - lastBackRef.current < 2000) {
          void import('@capacitor/app').then(({ App }) => App.exitApp()).catch(() => {});
        } else {
          lastBackRef.current = now;
          notify('Press back again to exit Satyam Agrotech.', 'info');
        }
      },
      onResume: () => {
        if (navigator.onLine && userIdRef.current) {
          void offlineService.sync(userIdRef.current);
        }
      },
      onNotificationRoute: (route) => {
        router.push(route);
      },
    }).then((fn) => {
      dispose = fn;
    });

    return () => {
      dispose?.();
    };
  }, [router, notify]);

  return null;
}
