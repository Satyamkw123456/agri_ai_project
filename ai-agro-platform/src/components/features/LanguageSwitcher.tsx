'use client';

import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { clsx } from 'clsx';
import { useAppDispatch } from '@/store/hooks';
import { setLanguage } from '@/store/i18nSlice';
import { nativePrefs } from '@/lib/native/platform';

const LANGUAGES = [
  { code: 'en', locale: 'en-IN', label: 'EN', name: 'English' },
  { code: 'hi', locale: 'hi-IN', label: 'हि', name: 'Hindi (हिन्दी)' },
  { code: 'mr', locale: 'mr-IN', label: 'म', name: 'Marathi (मराठी)' },
] as const;

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const active = (i18n.language || 'en').slice(0, 2);

  useEffect(() => {
    document.documentElement.lang = active;
  }, [active]);

  const handleSwitch = (code: 'en' | 'hi' | 'mr', locale: 'en-IN' | 'hi-IN' | 'mr-IN') => {
    i18n.changeLanguage(code);
    dispatch(setLanguage(locale));
    void nativePrefs.set('agro_lang', code);
  };

  return (
    <div
      role="group"
      aria-label="Language selector"
      className={clsx(
        'inline-flex items-center gap-0.5 p-1 rounded-xl bg-[#EDF3F2] border border-[#D5E0DE]',
        compact && 'p-0.5'
      )}
    >
      {!compact && <Globe className="w-3.5 h-3.5 text-[#536B72] mx-1.5 shrink-0" />}
      {LANGUAGES.map((lang) => {
        const isSelected = active === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => handleSwitch(lang.code, lang.locale)}
            aria-label={lang.name}
            aria-pressed={isSelected}
            title={lang.name}
            className={clsx(
              'rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
              compact ? 'px-2 py-1 text-[11px] min-h-[32px]' : 'px-2.5 py-1 min-h-[34px]',
              isSelected
                ? 'bg-[#0E4D5C] text-white shadow-xs'
                : 'text-[#3B5259] hover:text-[#0E4D5C] hover:bg-white/70'
            )}
          >
            {compact ? lang.label : lang.code === 'en' ? 'EN' : lang.code === 'hi' ? 'हिन्दी' : 'मराठी'}
          </button>
        );
      })}
    </div>
  );
}
