'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SatyamLogo } from '@/components/brand/SatyamLogo';

interface LaunchIntroProps {
  /** Called when the launch intro finishes or is skipped. */
  onComplete: () => void;
  /** Play only once per cold app session unless explicitly forced. */
  force?: boolean;
}

const SESSION_FLAG = 'satyam_launch_intro_seen';

/**
 * Lightweight, GPU-composited brand launch intro aligned to the Ocean-Teal brand kit.
 *
 * Timeline:
 *   0–300 ms   : Deep ocean-teal background appears
 *   300–750 ms : Official symbol fades in & scales 0.96 -> 1.00 (450 ms, ease-out)
 *   750–1100 ms: "Satyam Agrotech" wordmark appears below the symbol
 *   1100–1500ms: "Smart farming, made simple." appears
 *   1500 ms+   : Smooth 220 ms fade out into onboarding or dashboard
 *
 * Skips immediately when prefers-reduced-motion is enabled or on warm session visits.
 */
export function LaunchIntro({ onComplete, force = false }: LaunchIntroProps) {
  const { t } = useTranslation();
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const alreadySeen = sessionStorage.getItem(SESSION_FLAG) === '1';

    if (prefersReduced || (alreadySeen && !force)) {
      sessionStorage.setItem(SESSION_FLAG, '1');
      onComplete();
      return;
    }

    sessionStorage.setItem(SESSION_FLAG, '1');

    const exitTimer = setTimeout(() => setExiting(true), 1520);
    const doneTimer = setTimeout(() => onComplete(), 1760);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [onComplete, force]);

  const handleSkip = () => {
    setExiting(true);
    setTimeout(onComplete, 120);
  };

  return (
    <div
      role="status"
      aria-label="Satyam Agrotech"
      onClick={handleSkip}
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#081E26] px-6 text-center transition-opacity duration-[220ms] ease-out cursor-pointer select-none ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-5 max-w-xs">
        <div className="satyam-logo-reveal">
          <SatyamLogo variant="symbol" size={112} href={null} priority alt="Satyam Agrotech" />
        </div>

        <div className="satyam-wordmark-reveal space-y-1">
          <p className="text-[28px] font-extrabold tracking-[0.06em] text-[#F7F9F7] leading-tight">
            SATYAM{' '}
            <span className="font-semibold text-[#7CE063] tracking-[0.08em]">AGROTECH</span>
          </p>
        </div>

        <p className="satyam-tagline-reveal text-sm font-medium text-[#CBE4EB] tracking-wide">
          {t('launch.tagline', 'Smart farming, made simple.')}
        </p>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleSkip();
        }}
        className="fixed bottom-10 right-6 min-h-[40px] px-4 rounded-full text-xs font-semibold text-[#CBE4EB] border border-white/20 hover:bg-white/10 transition-colors cursor-pointer"
      >
        {t('launch.skip', 'Skip')}
      </button>
    </div>
  );
}
