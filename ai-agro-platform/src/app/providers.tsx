'use client';

import { useEffect } from 'react';
import { Provider } from 'react-redux';
import { store } from '@/store/store';
import { fetchProfile } from '@/store/authSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setLanguage } from '@/store/i18nSlice';
import { registerErrorTranslator } from '@/lib/api';
import i18n, { normalizeAppLang, getLocaleTag } from '@/utils/i18n';

registerErrorTranslator((key, fallback) => i18n.t(key, fallback));

function AppInit({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const userLang = useAppSelector((state) => state.auth.user?.language);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) dispatch(fetchProfile());

    // Restore saved language preference without reload
    const stored = localStorage.getItem('agro_lang');
    if (stored) {
      const norm = normalizeAppLang(stored);
      i18n.changeLanguage(norm);
      dispatch(setLanguage(getLocaleTag(norm) as 'en-IN' | 'hi-IN' | 'mr-IN'));
      document.documentElement.lang = norm;
    }
  }, [dispatch]);

  // Restore server-saved language preference after login (only if user hasn't explicitly picked another in this session)
  useEffect(() => {
    if (!userLang) return;
    const stored = localStorage.getItem('agro_lang');
    if (!stored) {
      const norm = normalizeAppLang(userLang);
      i18n.changeLanguage(norm);
      dispatch(setLanguage(getLocaleTag(norm) as 'en-IN' | 'hi-IN' | 'mr-IN'));
      localStorage.setItem('agro_lang', norm);
      document.documentElement.lang = norm;
    }
  }, [userLang, dispatch]);

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <AppInit>{children}</AppInit>
    </Provider>
  );
}
