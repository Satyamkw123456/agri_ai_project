import Link from 'next/link';
import { Trash2, ShieldCheck, ArrowRight, Mail, Phone } from 'lucide-react';

export const metadata = {
  title: 'Account & Data Deletion',
  description: 'How to permanently delete your Satyam Agrotech account and associated farm records.',
};

export default function AccountDeletionPage() {
  return (
    <div className="container-custom py-14 max-w-3xl">
      <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#B42318] mb-3">
        <Trash2 className="w-4 h-4" /> Account &amp; Data Deletion
      </div>
      <h1 className="heading-h2 mb-3">Delete your Satyam Agrotech account</h1>
      <p className="text-sm text-[#496168] mb-8">
        In accordance with India&apos;s Digital Personal Data Protection principles and Google Play User Data policies, you can permanently delete your account and associated farm records at any time.
      </p>

      <div className="space-y-6 bg-white border border-[#CAD8D4] rounded-2xl p-6 sm:p-8 text-sm text-[#496168] leading-relaxed">
        <section>
          <h2 className="text-base font-bold text-[#172D32] mb-2">Option 1: Delete directly inside the app (Instant)</h2>
          <ol className="list-decimal list-inside space-y-1.5">
            <li>Sign in to your Satyam Agrotech farmer account.</li>
            <li>Open <strong>Settings</strong> from the navigation menu.</li>
            <li>Scroll to <strong>Privacy &amp; Account Data</strong> and select <strong>Delete Account</strong>.</li>
            <li>Type <strong>DELETE</strong> to permanently remove your profile and linked data.</li>
          </ol>
          <div className="mt-4">
            <Link
              href="/dashboard/settings"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#0E4D5C] text-white text-xs font-semibold hover:bg-[#0D3B46]"
            >
              Open Account Settings <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        <section className="pt-5 border-t border-[#E3ECEB]">
          <h2 className="text-base font-bold text-[#172D32] mb-2">Option 2: Request deletion without reinstalling</h2>
          <p className="mb-3">
            If you have uninstalled the app or lost access to your phone, email or call our support team from your registered contact details with the subject <strong>&quot;Account Deletion Request&quot;</strong>. We verify ownership and complete deletion within 7 working days.
          </p>
          <div className="flex flex-wrap gap-4 text-[#0E4D5C] font-semibold">
            <span className="inline-flex items-center gap-1.5"><Mail className="w-4 h-4" /> info@satyamagrotech.in</span>
            <span className="inline-flex items-center gap-1.5"><Phone className="w-4 h-4" /> +91 9284456077</span>
          </div>
        </section>

        <section className="pt-5 border-t border-[#E3ECEB]">
          <h2 className="text-base font-bold text-[#172D32] mb-2">What gets deleted</h2>
          <p>
            Deleting your account permanently removes your profile, farm plots and boundaries, crop cycles, soil records, fertilizer logs, irrigation logs, calendar tasks, crop scan history, uploaded photos, advisor conversations, and yield estimates. Temporary security audit records may be retained briefly where legally required, with personal identifiers removed.
          </p>
        </section>

        <div className="flex items-center gap-2 pt-3 text-xs text-[#237A3B] font-semibold">
          <ShieldCheck className="w-4 h-4" />
          <Link href="/privacy" className="underline">Review our full Privacy Policy</Link>
        </div>
      </div>
    </div>
  );
}
