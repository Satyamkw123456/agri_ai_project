'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Camera,
  CloudSun,
  CalendarDays,
  TrendingUp,
  MapPin,
  Calculator,
  Bot,
  FlaskConical,
  Landmark,
  ArrowRight,
  ChevronDown,
  ShieldCheck,
  WifiOff,
  Languages,
  AlertTriangle,
  CheckCircle2,
  Pause,
  Play,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { SatyamLogo } from '@/components/brand/SatyamLogo';

const HERO_VIDEO_URL = process.env.NEXT_PUBLIC_HERO_VIDEO_URL || '';

const CORE_FEATURES = [
  {
    icon: Camera,
    title: 'AI Crop Diagnosis',
    desc: 'Upload or capture leaf photos for preliminary disease screening with severity notes and KVK escalation reminders.',
    href: '/dashboard/disease-detect',
  },
  {
    icon: CloudSun,
    title: 'Weather Intelligence',
    desc: 'Farm-coordinate forecasts, rain probability, heat stress notes, and wind-aware spray window guidelines.',
    href: '/dashboard/weather',
  },
  {
    icon: CalendarDays,
    title: 'Smart Crop Calendar',
    desc: 'Month, week, and agenda planning with persisted field tasks plus reviewable crop-stage suggestions.',
    href: '/dashboard/calendar',
  },
  {
    icon: TrendingUp,
    title: 'Market Prices',
    desc: 'Filterable mandi commodity rates with source attribution, reported dates, and clear freshness labels.',
    href: '/dashboard/market',
  },
  {
    icon: MapPin,
    title: 'Farm Mapping',
    desc: 'Interactive satellite and street maps with boundary drawing, editing, and unit conversion (acres, hectares, guntha).',
    href: '/dashboard/farms',
  },
  {
    icon: Calculator,
    title: 'Yield Estimation',
    desc: 'Heuristic harvest range and break-even planning that explicitly shows every input assumption and limitation.',
    href: '/dashboard/yield',
  },
  {
    icon: Bot,
    title: 'Kisan AI Advisor',
    desc: 'Context-aware multilingual chat using your saved farm plots, live weather, and mandi records when available.',
    href: '/dashboard/crop-ai',
  },
  {
    icon: FlaskConical,
    title: 'Fertilizer Planning',
    desc: 'Soil Health Card NPK and pH balance calculator translating deficits into Urea, DAP, and MOP planning rates.',
    href: '/dashboard/fertilizer',
  },
  {
    icon: Landmark,
    title: 'Government Schemes',
    desc: 'Curated national and state agricultural scheme summaries linking directly to official .gov.in portals.',
    href: '/dashboard/schemes',
  },
];

const CHALLENGES = [
  {
    problem: 'Delayed crop disease identification',
    solution: 'Upload a leaf photo anytime to get preliminary screening notes and save a timestamped scan record.',
  },
  {
    problem: 'Uncertain weather & spray drift',
    solution: 'Review provider forecasts paired with wind speed, humidity, and rain probability before field work.',
  },
  {
    problem: 'Scattered farm records & schedules',
    solution: 'Keep plots, sowing dates, irrigation tasks, fertilizer plans, and yield estimates organized per farm.',
  },
  {
    problem: 'Opaque mandi market prices',
    solution: 'Inspect reported commodity prices with explicit freshness indicators (live, delayed, stale, or seed).',
  },
  {
    problem: 'Language & connectivity barriers',
    solution: 'Switch smoothly between English, हिन्दी, and मराठी with clear offline-queued scan status indicators.',
  },
  {
    problem: 'Confusing scheme discovery',
    solution: 'Browse verified official scheme links like PM-KISAN, PMFBY, KCC, Soil Health Card, and e-NAM.',
  },
];

const JOURNEY_STEPS = [
  { step: '01', title: 'Create an account', desc: 'Sign up with mobile OTP or email and password in under a minute.' },
  { step: '02', title: 'Register a farm', desc: 'Save your plot name, crop, area unit, and map location or boundary.' },
  { step: '03', title: 'Add crop details', desc: 'Record sowing schedules, soil readings, and irrigation availability.' },
  { step: '04', title: 'Scan or ask Kisan AI', desc: 'Screen leaf photos or ask practical farming questions with optional voice input.' },
  { step: '05', title: 'Check weather & markets', desc: 'Track forecasts, spray guidelines, and mandi commodity price updates.' },
  { step: '06', title: 'Manage tasks & records', desc: 'Track completed activities, historical scans, and export your own data.' },
];

const FAQS = [
  {
    q: 'How do I create a farmer account?',
    a: 'Click Get Started to register using your mobile number with OTP verification or with your email and password. New public registrations are always created as standard farmer accounts.',
  },
  {
    q: 'Are crop AI scan results confirmed diagnoses?',
    a: 'No. Vision AI outputs are preliminary screening guidance only and may be wrong for look-alike diseases, lighting issues, or nutrient deficiencies. Always confirm consequential treatments with your local Krishi Vigyan Kendra (KVK) or agronomist.',
  },
  {
    q: 'Where do weather forecasts and alerts come from?',
    a: 'Weather forecasts are retrieved server-side from the configured meteorological provider (OpenWeatherMap) using your selected farm coordinates, cached for reliability, and clearly separated from platform-generated field suggestions.',
  },
  {
    q: 'How current are mandi market prices?',
    a: 'Market data syncs from Agmarknet (data.gov.in) when configured. Every table and card displays the source and freshness status (Live, Delayed, Stale, Manual Entry, or Sample Seed) so you never mistake old records for live quotes.',
  },
  {
    q: 'Does the platform work offline?',
    a: 'The app shell and queued scan uploads can be accessed without internet. Queued offline scans are clearly labeled as pending synchronization and are only marked saved once uploaded to the server.',
  },
  {
    q: 'How is my farm location and personal data protected?',
    a: 'Farms, scans, calendar events, and conversations are strictly scoped to your account with server-side ownership checks. Administrative reporting aggregates geographic data by default. You can export your data or delete your account inside Settings.',
  },
];

export function LandingClient() {
  const { t } = useTranslation();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [videoPaused, setVideoPaused] = useState(false);

  return (
    <div className="bg-[#F3F6F5] text-[#172D32]">
      {/* Hero Section — uses real video ONLY when NEXT_PUBLIC_HERO_VIDEO_URL is configured */}
      <section className="relative overflow-hidden bg-[#0E4D5C] text-white">
        <div className="absolute inset-0">
          {HERO_VIDEO_URL ? (
            <video
              key={String(videoPaused)}
              className="w-full h-full object-cover opacity-35"
              autoPlay={!videoPaused}
              muted
              loop
              playsInline
              poster="/hero-farmer.jpg"
            >
              <source src={HERO_VIDEO_URL} type="video/mp4" />
            </video>
          ) : (
            <Image
              src="/hero-farmer.jpg"
              alt="Lush Indian agricultural fields at golden hour"
              fill
              priority
              className="object-cover object-center opacity-35"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#081E26]/95 via-[#0E4D5C]/88 to-[#0E4D5C]/65" />
        </div>

        <div className="container-custom relative z-10 py-16 md:py-24 lg:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-full bg-[#081E26]/70 border border-[#D9A441]/50 text-xs font-semibold text-[#D4ECF2] mb-6 backdrop-blur-xs">
              <SatyamLogo variant="symbol" size={24} href={null} priority />
              <span>{t('hero.badge', 'Built for Indian Smallholder Farmers & Agronomists')}</span>
            </div>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] mb-5">
              {t('hero.title', 'Smarter Farming')}
              <br className="hidden sm:block" />{' '}
              <span className="text-[#7CE063]">{t('hero.titleHighlight', 'Starts Here')}</span>
            </h1>
            <p className="text-base sm:text-xl text-[#E3F1F4] leading-relaxed max-w-2xl mb-8">
              {t('hero.subtitle', 'Make better-informed field decisions with AI-assisted crop screening, location-based weather forecasts, organized farm records, smart crop calendars, and transparent mandi market data — available in English, हिन्दी, and मराठी.')}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 min-h-[48px] px-6 rounded-[10px] bg-[#E6F1F3] text-[#0E4D5C] font-bold text-base hover:bg-white transition-colors"
              >
                {t('hero.cta', 'Get Started')} <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 min-h-[48px] px-6 rounded-[10px] border-2 border-white/60 bg-white/10 text-white font-semibold text-base hover:bg-white/20 transition-colors"
              >
                {t('hero.secondaryCta', 'Sign In')}
              </Link>
              <a
                href="#core-features"
                className="inline-flex items-center gap-2 min-h-[44px] px-3 text-sm font-semibold text-[#CDE4E8] hover:text-white underline-offset-4 hover:underline"
              >
                {t('hero.exploreFeatures', 'Explore Features')}
              </a>
              {HERO_VIDEO_URL && (
                <button
                  type="button"
                  onClick={() => setVideoPaused(!videoPaused)}
                  aria-label={videoPaused ? 'Play background video' : 'Pause background video'}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-[8px] bg-[#081E26]/70 border border-white/25 text-xs font-semibold text-white cursor-pointer"
                >
                  {videoPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {videoPaused ? 'Play' : 'Pause'}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Transparent Platform Scope Strip (NO unverified marketing claims) */}
      <section className="relative z-20 -mt-8 container-custom">
        <div className="bg-white border border-[#CAD8D4] rounded-2xl shadow-[0_8px_30px_-14px_rgba(14,77,92,0.18)] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#DCE7E4]">
          {[
            { value: '9 Tools', label: 'Integrated Modules', note: 'Scan, weather, calendar, market & more' },
            { value: '3 Languages', label: 'Multilingual UI', note: 'English · हिन्दी · मराठी' },
            { value: '5-Day', label: 'Forecast Window', note: 'Farm-coordinate weather insights' },
            { value: 'CSV · XLSX · PDF', label: 'Verified Exports', note: 'Role-controlled operational reports' },
          ].map((item) => (
            <div key={item.label} className="p-6 text-center">
              <div className="text-xl sm:text-2xl font-extrabold text-[#0E4D5C] tabular-nums">{item.value}</div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#237A3B] mt-1">{item.label}</div>
              <div className="text-xs text-[#536B72] mt-1">{item.note}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Problem & Solution */}
      <section className="section-padding container-custom">
        <div className="max-w-2xl mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-[#237A3B]">Real Field Challenges</span>
          <h2 className="heading-h2 mt-2">Designed around everyday farming realities</h2>
          <p className="text-body mt-3">
            Informed by public Indian agri-extension ecosystems including Kisan Sarathi, e-NAM, Agmarknet, and IMD workflows — focusing on clarity, transparency, and honest data limits.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CHALLENGES.map((item) => (
            <div key={item.problem} className="bg-white border border-[#CAD8D4] rounded-2xl p-6 shadow-xs flex flex-col gap-3">
              <div className="flex items-start gap-2.5 text-sm font-bold text-[#9A4D16]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#C26B2B]" />
                <span>{item.problem}</span>
              </div>
              <div className="flex items-start gap-2.5 text-sm text-[#496168] leading-relaxed">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#237A3B]" />
                <span>{item.solution}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Core Features */}
      <section id="core-features" className="section-padding bg-[#EAF1EF] border-y border-[#CAD8D4]">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-[#237A3B]">Complete Ecosystem</span>
            <h2 className="heading-h2 mt-2">Every tool a modern farm workspace needs</h2>
            <p className="text-body mt-3">
              Connected to real persisted records, authenticated APIs, and honest status indicators — never fabricated dashboard numbers.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {CORE_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="bg-white border border-[#CAD8D4] rounded-2xl p-6 hover:border-[#237A3B]/50 hover:shadow-md transition-all flex flex-col"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#E6F1F3] text-[#0E4D5C] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-[#172D32] mb-2">{feat.title}</h3>
                  <p className="text-sm text-[#496168] leading-relaxed flex-1">{feat.desc}</p>
                  <Link
                    href={feat.href}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E4D5C] hover:text-[#237A3B] mt-4"
                  >
                    Open module <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="section-padding container-custom">
        <div className="max-w-2xl mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-[#237A3B]">How It Works</span>
          <h2 className="heading-h2 mt-2">From sign-up to organized farm decisions</h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {JOURNEY_STEPS.map((s) => (
            <div key={s.step} className="relative bg-white border border-[#CAD8D4] rounded-2xl p-6">
              <span className="text-xs font-extrabold tracking-widest text-[#237A3B] bg-[#E6F1F3] px-2.5 py-1 rounded-full">
                STEP {s.step}
              </span>
              <h3 className="text-lg font-bold text-[#172D32] mt-4 mb-2">{s.title}</h3>
              <p className="text-sm text-[#496168] leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Illustrative Product Preview */}
      <section className="section-padding bg-[#0E4D5C] text-white">
        <div className="container-custom">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-[#7CE063]">Workspace Preview</span>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mt-2">
                Built for daily work in the field and on mobile
              </h2>
              <p className="text-[#D4ECF2] text-sm sm:text-base mt-3">
                Everything a farmer needs — leaf screening, satellite field mapping, voice-enabled calendars, manual soil and fertilizer records, weather forecasts, and mandi price updates — organized in one calm workspace.
              </p>
            </div>
            <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs text-[#CBE4EB] w-fit">
              Illustrative preview — signed-in accounts show real data only
            </span>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { img: '/solutions/advisory.png', title: 'Crop Screening Workspace', sub: 'Image upload, voice input & saved history' },
              { img: '/solutions/weather.png', title: 'Weather & Spray Guidance', sub: '5-day forecast with source timestamps' },
              { img: '/solutions/soil.png', title: 'Soil & NPK Planner', sub: 'Structured deficits with assumptions shown' },
              { img: '/solutions/market.png', title: 'Mandi Price Directory', sub: 'Freshness labels & historical comparisons' },
            ].map((card) => (
              <div key={card.title} className="rounded-2xl overflow-hidden bg-white/10 border border-white/15 backdrop-blur-xs">
                <div className="relative h-44 w-full">
                  <Image src={card.img} alt={card.title} fill className="object-cover" />
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-sm text-white">{card.title}</h3>
                  <p className="text-xs text-[#CBE4EB] mt-1">{card.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Practical Trust Pillars */}
      <section className="section-padding container-custom">
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white border border-[#CAD8D4] rounded-2xl p-6">
            <ShieldCheck className="w-7 h-7 text-[#0E4D5C] mb-4" />
            <h3 className="text-lg font-bold mb-2">Role-Scoped Privacy</h3>
            <p className="text-sm text-[#496168] leading-relaxed">
              Server-enforced ownership checks protect private farm coordinates, scans, and advisor chats. Data export and deletion controls live inside Settings.
            </p>
          </div>
          <div className="bg-white border border-[#CAD8D4] rounded-2xl p-6">
            <Languages className="w-7 h-7 text-[#0E4D5C] mb-4" />
            <h3 className="text-lg font-bold mb-2">English, हिन्दी & मराठी</h3>
            <p className="text-sm text-[#496168] leading-relaxed">
              Switch languages instantly without reloading the page. Rendered with Devanagari typography designed for readability on small Android screens.
            </p>
          </div>
          <div className="bg-white border border-[#CAD8D4] rounded-2xl p-6">
            <WifiOff className="w-7 h-7 text-[#0E4D5C] mb-4" />
            <h3 className="text-lg font-bold mb-2">Low-Connectivity Honest UX</h3>
            <p className="text-sm text-[#496168] leading-relaxed">
              Clearly flags when actions require internet and separates pending offline queues from confirmed server records. Wipes account caches on sign-out.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" className="section-padding bg-[#EAF1EF] border-t border-[#CAD8D4]">
        <div className="container-custom max-w-3xl">
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-[#237A3B]">Frequently Asked Questions</span>
            <h2 className="heading-h2 mt-2">Honest answers before you sign up</h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="bg-white border border-[#CAD8D4] rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-[#172D32] hover:bg-[#F3F6F5] cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={clsx('w-5 h-5 text-[#237A3B] shrink-0 transition-transform', isOpen && 'rotate-180')} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-sm text-[#496168] leading-relaxed border-t border-[#EAF1EF] pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA with Stacked Brand Emblem */}
      <section className="py-16 container-custom">
        <div className="rounded-3xl bg-[#081E26] border border-[#0E4D5C] text-white p-8 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-8 shadow-xl">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
            <div className="bg-[#F3F6F5] rounded-2xl p-4 shadow-md shrink-0">
              <SatyamLogo variant="stacked" size={92} href={null} />
            </div>
            <div className="max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Ready to organize your farm records?</h2>
              <p className="text-[#D4ECF2] text-sm sm:text-base mt-2">
                Create your free farmer account, register your first field plot, and start tracking weather, scans, and activities in one place.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3 shrink-0">
            <Link
              href="/register"
              className="px-6 py-3 rounded-xl bg-[#7CE063] text-[#081E26] font-bold text-sm hover:bg-[#93E87C] transition-colors"
            >
              Create Account
            </Link>
            <Link
              href="/contact"
              className="px-6 py-3 rounded-xl border border-[#49B6D6]/60 text-white font-semibold text-sm hover:bg-white/10 transition-colors"
            >
              Contact Team
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
