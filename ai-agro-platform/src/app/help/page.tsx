import Link from 'next/link';
import { HelpCircle, ArrowRight, Phone, Mail } from 'lucide-react';

const GUIDES = [
  { title: 'Registering Your First Farm Plot', body: 'Open My Farms to switch between Standard and Satellite map layers, drop a pin or draw your field boundary, or enter manual coordinates and area units.' },
  { title: 'Scanning a Crop Leaf', body: 'Use clear daylight photos focused on affected leaves. Review the safety reminder and save notes or link the scan to a registered farm.' },
  { title: 'Using Voice Controls Safely', body: 'Tap the microphone button explicitly to start speaking in English, Hindi, or Marathi. Tap Stop anytime or switch to typing if your browser lacks speech support.' },
  { title: 'Understanding Market Freshness Badges', body: 'Live indicates recently synced mandi records; Delayed means 12–48h old; Stale means older than 48h; Manual Entry and Sample Seed are explicitly marked.' },
  { title: 'Managing Offline Records', body: 'When offline, queued scans and records remain in your device browser storage and are labeled pending sync until uploaded to the server.' },
  { title: 'Exporting or Deleting Your Data', body: 'Visit Settings → Privacy & Account Data to download a copy of your records or permanently delete your account.' },
];

export default function HelpPage() {
  return (
    <div className="container-custom py-16 max-w-4xl">
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#237A3B] mb-3">
          <HelpCircle className="w-4 h-4" /> Help Center
        </div>
        <h1 className="heading-h2">How to use Satyam Agrotech</h1>
        <p className="text-body mt-2 max-w-xl mx-auto">
          Quick guides for farmers, extension staff, and administrators.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-5 mb-12">
        {GUIDES.map((g) => (
          <div key={g.title} className="bg-white border border-[#D5E0DE] rounded-2xl p-6">
            <h2 className="font-bold text-base text-[#0D2026] mb-2">{g.title}</h2>
            <p className="text-sm text-[#3B5259] leading-relaxed">{g.body}</p>
          </div>
        ))}
      </div>

      <div className="bg-[#E6F1F3] border border-[#BDD8DC] rounded-2xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <h2 className="text-lg font-bold text-[#0E4D5C]">Still need assistance?</h2>
          <div className="flex flex-wrap gap-4 text-sm text-[#237A3B] mt-2">
            <span className="inline-flex items-center gap-1.5"><Mail className="w-4 h-4" /> info@satyamagrotech.in</span>
            <span className="inline-flex items-center gap-1.5"><Phone className="w-4 h-4" /> +91 9284456077</span>
          </div>
        </div>
        <Link href="/contact" className="btn-primary shrink-0">
          Contact Support <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
