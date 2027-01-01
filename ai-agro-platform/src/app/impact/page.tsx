'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, BarChart3, Users, FileCheck2, ArrowRight } from 'lucide-react';
import { apiService } from '@/services/apiService';

interface StatRow {
  id?: number;
  label: string;
  value: string;
  unit: string;
}

export default function ImpactPage() {
  const [stats, setStats] = useState<StatRow[]>([]);
  const [sourceLive, setSourceLive] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiService
      .getImpact()
      .then((res) => {
        const data = res as { stats?: StatRow[] };
        if (active && Array.isArray(data?.stats) && data.stats.length > 0) {
          setStats(data.stats);
          setSourceLive(true);
        }
      })
      .catch(() => {
        if (active) setSourceLive(false);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bg-[#F7F9F7]">
      <section className="container-custom section-padding text-center max-w-4xl">
        <span className="text-xs font-bold uppercase tracking-widest text-[#237A3B]">Evidence-First Approach</span>
        <h1 className="heading-h1 mt-3">Transparent Impact & Measurement</h1>
        <p className="text-body text-lg mt-4 max-w-2xl mx-auto">
          We avoid publishing unverified farmer counts, accuracy percentages, or income claims. Every operational metric inside the platform is computed directly from persisted records and labeled expert reviews.
        </p>
      </section>

      <section className="container-custom pb-16">
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-28 rounded-2xl bg-[#EAF1EF] border border-[#CAD8D4] animate-pulse" />
            ))}
          </div>
        ) : sourceLive ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {stats.map((s) => (
              <div key={s.label} className="bg-white border border-[#D5E0DE] rounded-2xl p-6 text-center shadow-xs">
                <div className="text-3xl font-extrabold text-[#0E4D5C] tabular-nums">{s.value}</div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#237A3B] mt-1">{s.unit}</div>
                <p className="text-sm text-[#3B5259] mt-2">{s.label}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-dashed border-[#B7C8C5] rounded-2xl p-8 text-center">
            <p className="text-sm font-semibold text-[#0D2026]">Live metrics are currently unavailable.</p>
            <p className="text-xs text-[#536B72] mt-1">
              Rather than displaying fabricated fallback statistics, connect to the live service to view verified platform metrics.
            </p>
          </div>
        )}
      </section>

      <section className="bg-[#EDF3F2] border-y border-[#D5E0DE] section-padding">
        <div className="container-custom">
          <h2 className="heading-h2 text-center mb-10">How We Measure Success Honestly</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: FileCheck2,
                title: 'Expert-Labeled Accuracy',
                desc: 'Model accuracy is reported only when calculated from agronomist-reviewed scans with sample size disclosed — never from confidence scores.',
              },
              {
                icon: BarChart3,
                title: 'Freshness Accountability',
                desc: 'Weather forecasts and mandi prices carry explicit timestamps and status badges separating live feeds from delayed or sample records.',
              },
              {
                icon: Users,
                title: 'Distinct Active Usage',
                desc: 'DAU, WAU, and MAU count distinct accounts with recorded platform activity during clearly stated rolling date windows.',
              },
              {
                icon: ShieldCheck,
                title: 'Consent & Privacy',
                desc: 'Testimonials and adoption figures are published only with verified attribution and explicit farmer consent.',
              },
            ].map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.title} className="bg-white border border-[#D5E0DE] rounded-2xl p-6">
                  <div className="w-10 h-10 rounded-xl bg-[#E6F1F3] text-[#0E4D5C] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-[#0D2026] mb-2">{p.title}</h3>
                  <p className="text-sm text-[#3B5259] leading-relaxed">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container-custom py-16 text-center">
        <h2 className="heading-h3 mb-3">Partner with us for pilot evaluation</h2>
        <p className="text-body max-w-xl mx-auto mb-6">
          Interested in collaborating with FPOs, KVKs, or state extension departments?
        </p>
        <Link href="/contact" className="btn-primary">
          Get in Touch <ArrowRight className="w-4 h-4" />
        </Link>
      </section>
    </div>
  );
}
