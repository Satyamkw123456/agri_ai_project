'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { apiService } from '@/services/apiService';

interface TeamRow {
  name: string;
  role?: string;
  bio?: string;
  photoUrl?: string;
}

const DEFAULT_TEAM: TeamRow[] = [
  {
    name: 'Satyam Wagaskar',
    role: 'Founder & Head of AI',
    bio: 'Building practical AI and data systems focused on Indian smallholder agriculture.',
    photoUrl: '/satyam-new.jpg',
  },
  {
    name: 'Chetan Gawali',
    role: 'Agronomy & Product Engineering',
    bio: 'Focused on sustainable farming workflows and reliable field-ready software.',
    photoUrl: '/chetan.jpg',
  },
];

// Per-image focal positioning so every face is naturally centered with no awkward cropping
function getPhotoFocalPosition(member: TeamRow): string {
  const name = (member.name || '').toLowerCase();
  const url = (member.photoUrl || '').toLowerCase();
  if (name.includes('satyam') || url.includes('satyam-new')) return '50% 36%';
  if (name.includes('chetan') || url.includes('chetan')) return '64% 22%';
  return '50% 25%';
}

export default function AboutPage() {
  const [team, setTeam] = useState<TeamRow[]>(DEFAULT_TEAM);

  useEffect(() => {
    let active = true;
    apiService
      .getTeam()
      .then((res) => {
        if (active && Array.isArray(res) && res.length > 0) {
          setTeam(res as TeamRow[]);
        }
      })
      .catch(() => {
        // Keep verified baseline team entries
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bg-[#F3F6F5]">
      <section className="container-custom section-padding max-w-4xl">
        <span className="text-xs font-bold uppercase tracking-widest text-[#237A3B]">Our Mission</span>
        <h1 className="heading-h1 mt-3 mb-6">Practical technology for everyday Indian farming</h1>
        <div className="space-y-4 text-body text-lg">
          <p>
            Satyam Agrotech builds clear, trustworthy software for smallholder farmers and agricultural advisors. Instead of flashy claims or opaque predictions, we focus on real farm records, transparent limitations, multilingual usability, and dependable workflows.
          </p>
          <p>
            By uniting crop leaf screening, location-based weather forecasts, voice-friendly farming calendars, manual soil, fertilizer, and irrigation logs, mandi price freshness tracking, and government scheme references, we help farmers keep their decisions organized across every season.
          </p>
        </div>
      </section>

      <section className="bg-white border-y border-[#CAD8D4] section-padding">
        <div className="container-custom max-w-4xl">
          <h2 className="heading-h2 text-center mb-10">Core Team</h2>
          <div className="grid sm:grid-cols-2 gap-8 items-stretch">
            {team.map((member) => {
              const focal = getPhotoFocalPosition(member);
              return (
                <div
                  key={member.name}
                  className="bg-[#F3F6F5] border border-[#CAD8D4] rounded-[16px] overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[4/5] w-full bg-[#DFE9E8] overflow-hidden">
                    <Image
                      src={member.photoUrl || '/satyam-new.jpg'}
                      alt={member.name}
                      fill
                      sizes="(max-width: 640px) 100vw, 420px"
                      className="object-cover"
                      style={{ objectPosition: focal }}
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="text-xl font-bold text-[#172D32]">{member.name}</h3>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#237A3B] mt-1 mb-3">
                      {member.role}
                    </p>
                    <p className="text-sm text-[#496168] leading-relaxed">{member.bio}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
