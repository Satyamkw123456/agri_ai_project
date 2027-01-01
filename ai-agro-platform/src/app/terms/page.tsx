import { FileText } from 'lucide-react';

export default function TermsPage() {
  return (
    <div className="container-custom py-16 max-w-3xl">
      <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#237A3B] mb-3">
        <FileText className="w-4 h-4" /> Terms of Use
      </div>
      <h1 className="heading-h2 mb-4">Terms of Service</h1>
      <p className="text-sm text-[#536B72] mb-8">Last updated: December 2026</p>

      <div className="space-y-6 text-sm sm:text-base text-[#496168] leading-relaxed bg-white border border-[#CAD8D4] rounded-2xl p-6 sm:p-8">
        <section>
          <h2 className="text-lg font-bold text-[#172D32] mb-2">1. Preliminary Decision Support Only</h2>
          <p>AI crop diagnosis, fertilizer recommendations, yield estimates, pest risk scores, and advisor responses are informational planning tools — not certified agronomic, chemical, financial, or legal advice. Always verify consequential decisions with a qualified agronomist or local Krishi Vigyan Kendra (KVK).</p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172D32] mb-2">2. Third-Party Data Sources</h2>
          <p>Weather forecasts and mandi commodity prices depend on external services (such as OpenWeatherMap and Agmarknet / data.gov.in). We display source attribution and freshness labels, but cannot guarantee uninterrupted availability or real-time accuracy.</p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172D32] mb-2">3. Account Responsibilities</h2>
          <p>You agree to keep your login credentials confidential, upload only lawful images you have permission to use, and avoid attempting to access other accounts or administrative endpoints.</p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172D32] mb-2">4. Government Schemes</h2>
          <p>Scheme summaries link to official government portals for convenience. Eligibility rules and application windows change periodically — confirm details directly on the official portal before applying.</p>
        </section>
      </div>
    </div>
  );
}
