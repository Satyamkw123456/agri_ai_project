import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '@/locales/en.json';
import hi from '@/locales/hi.json';
import mr from '@/locales/mr.json';

export const SUPPORTED_LANGS = ['en', 'hi', 'mr'] as const;
export type AppLang = (typeof SUPPORTED_LANGS)[number];

export function normalizeAppLang(raw?: string | null): AppLang {
  const code = String(raw || 'en').slice(0, 2).toLowerCase();
  if (code === 'hi') return 'hi';
  if (code === 'mr') return 'mr';
  return 'en';
}

export function getLocaleTag(lang?: string | null): string {
  const norm = normalizeAppLang(lang);
  if (norm === 'hi') return 'hi-IN';
  if (norm === 'mr') return 'mr-IN';
  return 'en-IN';
}

export function formatLocaleDate(value: string | Date, lang?: string | null, opts?: Intl.DateTimeFormatOptions): string {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(getLocaleTag(lang), opts || { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatLocaleNumber(value: number, lang?: string | null, opts?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(getLocaleTag(lang), opts).format(value);
}

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      hi: { translation: hi },
      mr: { translation: mr },
    },
    lng: 'en', // Keep SSR initial render deterministic to avoid hydration mismatch
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
}

export default i18n;
