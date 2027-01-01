import { Camera, CloudRain, Shield, Smartphone, MapPin, Mic, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

const HERO_VIDEO_URL = process.env.NEXT_PUBLIC_HERO_VIDEO_URL || '';

export default function Features() {
  const features = [
    {
      icon: <Camera size={22} />,
      title: 'Crop Leaf Screening',
      desc: 'Capture or upload a clear leaf photo for preliminary screening guidance with safety notes and review reminders.',
    },
    {
      icon: <MapPin size={22} />,
      title: 'Satellite Farm Mapping',
      desc: 'View standard and satellite map layers, draw or refine field boundaries, and measure area in acres, hectares, or guntha.',
    },
    {
      icon: <CloudRain size={22} />,
      title: 'Localized Weather & Spray Guidance',
      desc: 'Check provider forecasts pinned to your farm coordinates alongside wind speed, humidity, and rain probability notes.',
    },
    {
      icon: <Mic size={22} />,
      title: 'Multilingual Voice Calendar',
      desc: 'Speak tasks in English, Hindi, or Marathi, review the extracted date and activity before saving, and track completion.',
    },
    {
      icon: <Smartphone size={22} />,
      title: 'Low-Connectivity Ready',
      desc: 'Installable on Android phones with clear offline indicators, locally queued records, and honest sync status tracking.',
    },
    {
      icon: <Shield size={22} />,
      title: 'Private & Connected Farm Records',
      desc: 'Keep soil tests, fertilizer logs, irrigation records, and crop cycles linked to your farm with export and deletion controls.',
    },
  ];

  return (
    <div className="w-full bg-[#F3F6F5]">
      <section className="bg-[#EAF1EF] py-20 border-b border-[#CAD8D4] text-center">
        <div className="container-custom max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-widest text-[#237A3B]">Platform Capabilities</span>
          <h1 className="heading-h2 text-[#172D32] mt-2 mb-4">Built for everyday farming clarity</h1>
          <p className="text-body text-[#496168] text-lg">
            Practical digital tools designed for affordable Android phones, regional Indian languages, and manual farm record-keeping — no hardware sensors required.
          </p>
        </div>
      </section>

      <section className="section-padding bg-white border-b border-[#CAD8D4]">
        <div className="container-custom grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feat) => (
            <div
              key={feat.title}
              className="bg-[#FAFDFC] border border-[#CAD8D4] rounded-[12px] p-6 flex flex-col gap-3"
            >
              <div className="text-[#0E4D5C] bg-[#EAF1EF] border border-[#CAD8D4] w-11 h-11 rounded-[10px] flex items-center justify-center">
                {feat.icon}
              </div>
              <h2 className="text-lg font-bold text-[#172D32]">{feat.title}</h2>
              <p className="text-sm text-[#496168] leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Honest Preview Showcase — renders real video ONLY when licensed URL is configured */}
      <section className="section-padding bg-[#F3F6F5] text-center">
        <div className="container-custom max-w-4xl space-y-6">
          <h2 className="heading-h3 text-[#172D32]">Explore the Farmer Workspace</h2>
          <div className="relative w-full aspect-video rounded-[16px] overflow-hidden border border-[#CAD8D4] bg-[#081E26] shadow-sm">
            {HERO_VIDEO_URL ? (
              <video
                className="w-full h-full object-cover"
                controls
                muted
                playsInline
                poster="/hero-farmer.jpg"
              >
                <source src={HERO_VIDEO_URL} type="video/mp4" />
              </video>
            ) : (
              <>
                <Image
                  src="/hero-farmer.jpg"
                  alt="Indian farmland at sunrise"
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#081E26]/85 via-[#081E26]/20 to-transparent flex flex-col items-center justify-end p-8 text-white">
                  <p className="text-sm sm:text-base font-medium max-w-xl mb-4">
                    Create a free farmer account to explore satellite mapping, crop screening, voice tasks, and connected farm records directly on your phone.
                  </p>
                </div>
              </>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/register" className="btn-primary">
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/contact" className="btn-outline">
              Contact Our Team
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
