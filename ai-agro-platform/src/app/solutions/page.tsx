import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { apiService } from '@/services/apiService';
import { Solution } from '@/types';

interface DisplaySolution {
  title: string;
  desc: string;
  features: string[];
  image: string;
  reverse: boolean;
}

const FALLBACK_SOLUTIONS: DisplaySolution[] = [
  {
    title: 'AI Crop Screening',
    desc: 'Capture or upload a clear leaf photo for preliminary disease screening guidance, severity notes, and safety reminders before consulting a local expert.',
    features: [
      'Camera capture or gallery upload on mobile',
      'Saved screening history linked to each farm plot',
      'Clear distinction between AI predictions and expert reviews',
    ],
    image: '/solutions/advisory.png',
    reverse: false,
  },
  {
    title: 'Manual Soil & Fertilizer Records',
    desc: 'No special sensors required. Record Soil Health Card readings, fertilizer applications, and irrigation logs manually — all connected to your farm timeline.',
    features: [
      'NPK & soil pH planning calculator with transparent units',
      'Product, concentration, method, and quantity logs',
      'Flags saved yield estimates when key farm inputs change',
    ],
    image: '/solutions/soil.png',
    reverse: true,
  },
  {
    title: 'Weather Intelligence',
    desc: 'Review weather forecasts matched to your farm plot coordinates so you can plan irrigation, labor, and spraying windows with better clarity.',
    features: [
      '5-day temperature and rainfall probability outlook',
      'Wind and humidity awareness before spraying',
      'Source attribution and last-updated timestamps',
    ],
    image: '/solutions/weather.png',
    reverse: false,
  },
  {
    title: 'Market Price Insights',
    desc: 'Browse reported mandi commodity prices across states, districts, and crops with clear source and freshness labels.',
    features: [
      'Searchable and filterable mandi directory',
      'Clear labels for live, delayed, stale, or sample data',
      'One-tap spreadsheet export of filtered market rows',
    ],
    image: '/solutions/market.png',
    reverse: true,
  },
];

export default async function SolutionsPage() {
  let solutions: DisplaySolution[] = FALLBACK_SOLUTIONS;
  try {
    const backendSolutions = (await apiService.getSolutions()) as Solution[];
    if (Array.isArray(backendSolutions) && backendSolutions.length > 0) {
      solutions = backendSolutions.map((s: Solution, i: number) => {
        let preciseImage = '/solutions/advisory.png';
        if (s.title.includes('Soil')) preciseImage = '/solutions/soil.png';
        else if (s.title.includes('Weather')) preciseImage = '/solutions/weather.png';
        else if (s.title.includes('Market')) preciseImage = '/solutions/market.png';

        return {
          title: s.title,
          desc: s.description || '',
          features: [s.statLabel || 'Integrated workflow', 'Manual farmer-entered records supported', 'Works on mobile phones'],
          image: preciseImage,
          reverse: i % 2 !== 0,
        };
      });
    }
  } catch {
    solutions = FALLBACK_SOLUTIONS;
  }

  return (
    <div className="w-full bg-[#F3F6F5]">
      <section className="bg-[#EAF1EF] section-padding text-center border-b border-[#CAD8D4]">
        <div className="container-custom max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-widest text-[#237A3B]">Solutions</span>
          <h1 className="heading-h1 text-[#172D32] mt-2 mb-4">Our Solutions</h1>
          <p className="text-body text-[#496168] text-lg">
            Practical, connected agricultural tools built for Indian farmers — no hardware sensors required.
          </p>
        </div>
      </section>

      {solutions.map((solution: DisplaySolution, i: number) => (
        <section key={solution.title} className={`section-padding ${i % 2 === 0 ? 'bg-white' : 'bg-[#F3F6F5]'} border-b border-[#CAD8D4]`}>
          <div className="container-custom">
            <div className={`flex flex-col md:flex-row items-center gap-10 lg:gap-16 ${solution.reverse ? 'md:flex-row-reverse' : ''}`}>
              <div className="w-full md:w-1/2">
                <h2 className="heading-h2 text-[#172D32] mb-4">{solution.title}</h2>
                <p className="text-body text-[#496168] mb-6 text-base sm:text-lg">{solution.desc}</p>

                <ul className="space-y-3 mb-8">
                  {solution.features.map((feature: string) => (
                    <li key={feature} className="flex items-start text-[#172D32] text-sm sm:text-base font-medium">
                      <CheckCircle2 className="text-[#237A3B] mr-3 shrink-0 mt-0.5" size={20} />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Link href="/register" className="btn-outline inline-flex">
                  Try It Free <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="w-full md:w-1/2">
                <div className="relative h-[320px] sm:h-[380px] w-full rounded-[16px] overflow-hidden border border-[#CAD8D4] bg-[#EAF1EF]">
                  <Image
                    src={solution.image}
                    alt={solution.title}
                    fill
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
