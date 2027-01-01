'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LaunchIntro } from '@/components/brand/LaunchIntro';
import { useAppSelector } from '@/store/hooks';
import { nativePrefs } from '@/lib/native/platform';

/**
 * Mobile APK entry point — strictly farmer-only.
 * Never displays the public marketing website landing page.
 * Plays the lightweight Ocean-Teal launch intro once per cold session, then routes:
 *  - Authenticated + onboarded -> /dashboard
 *  - Otherwise                 -> /onboarding (Welcome / Resume saved step)
 */
export function MobileEntry() {
  const router = useRouter();
  const { isAuthenticated, user } = useAppSelector((s) => s.auth);
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    if (!introDone) return;
    let active = true;
    async function route() {
      const donePref = await nativePrefs.get('satyam_onboarding_done');
      const savedDraft = await nativePrefs.get('satyam_onboarding_state');
      if (!active) return;

      if (isAuthenticated && (user?.onboardingCompleted || donePref === '1' || !savedDraft)) {
        router.replace('/dashboard');
        return;
      }
      router.replace('/onboarding');
    }
    void route();
    return () => {
      active = false;
    };
  }, [introDone, isAuthenticated, user, router]);

  return (
    <div className="min-h-screen bg-[#081E26] flex items-center justify-center">
      {!introDone && <LaunchIntro onComplete={() => setIntroDone(true)} />}
    </div>
  );
}
