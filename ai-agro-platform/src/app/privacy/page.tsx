import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="container-custom py-16 max-w-3xl">
      <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#237A3B] mb-3">
        <ShieldCheck className="w-4 h-4" /> Privacy Policy
      </div>
      <h1 className="heading-h2 mb-4">Your Farm Data & Privacy</h1>
      <p className="text-sm text-[#536B72] mb-8">Last updated: December 2026</p>

      <div className="space-y-6 text-sm sm:text-base text-[#496168] leading-relaxed bg-white border border-[#CAD8D4] rounded-2xl p-6 sm:p-8">
        <section>
          <h2 className="text-lg font-bold text-[#172D32] mb-2">1. Data We Collect</h2>
          <p>We collect only the information required to operate your farm workspace: account contact details (phone/email), preferred language, farm plots you choose to register, crop scan images you upload, calendar tasks, yield/soil inputs, and advisor conversations.</p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172D32] mb-2">2. How Data Is Protected</h2>
          <p>Every record is scoped to your verified user ID on the backend. Precise farm coordinates are hidden or rounded in general administrative reporting. Passwords are hashed with bcrypt, sessions use rotated refresh tokens, and provider API keys stay strictly server-side.</p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172D32] mb-2">3. Voice & Camera Controls</h2>
          <p>Voice input and camera capture are only activated by your explicit click. Speech recognition runs through your browser&apos;s supported Web Speech API; this platform does not store audio recordings on our servers.</p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172D32] mb-2">4. Data Portability & Erasure</h2>
          <p>Aligned with India&apos;s Digital Personal Data Protection principles, signed-in users can export their structured records or permanently delete their account and associated data at any time from <Link href="/dashboard/settings" className="text-[#0E4D5C] font-semibold underline">Settings</Link>.</p>
        </section>
      </div>
    </div>
  );
}
