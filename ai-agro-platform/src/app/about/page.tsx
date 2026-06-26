import Image from "next/image";

import { apiService } from "@/services/apiService";
import { TeamMember } from "@/types";

export const dynamic = 'force-dynamic';

export default async function About() {
  let team: TeamMember[] = [];
  try {
    const backendTeam = await apiService.getTeam();
    team = backendTeam.map((m: TeamMember) => ({
      name: m.name,
      title: m.role,
      bio: m.bio,
      img: m.photoUrl
    }));
  } catch (error) {
    console.error("Failed to fetch team:", error);
    // Fallback if backend is down
    team = [
      { name: "Dr. SATYAM WAGASKAR", title: "Chief Agronomist", bio: "Ph.D. in Soil Science with 20 years of field research in sustainable practices.", img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80" },
      { name: "CHETAN GAWALI", title: "Head of AI & Data", bio: "Former Silicon Valley engineer applying deep tech to Kronell.", img: "/chetan.jpg" },
      { name: "YASH MOHARE", title: "Operations Director", bio: "15 years building rural supply chains and farmer outreach networks.", img: "/yash-mohare.jpg" },
    ];
  }

  return (
    <div className="w-full">
      {/* 2. Mission Statement */}
      <section className="bg-warm section-padding border-b border-border text-center">
        <div className="container-custom max-w-3xl animate-fade-up">
          <h2 className="heading-h2 text-charcoal mb-6">Our Journey</h2>
          <p className="text-body text-grey text-lg mb-6 text-left">
            Satyam Agrotech began with a simple observation: while agricultural technology was advancing rapidly globally, the smallholder farmers who produce 80% of India&apos;s food were being left behind.
          </p>
          <p className="text-body text-grey text-lg text-left">
            By building an accessible, localized, and highly accurate AI platform, we are tearing down the information barriers that hold farmers back. We envision a world where every agricultural decision is backed by solid data, preserving the earth&apos;s resources while massively boosting farmer income and food security.
          </p>
        </div>
      </section>

      {/* 3. Team Grid */}
      <section className="bg-white section-padding">
        <div className="container-custom">
          <h3 className="heading-h3 text-charcoal text-center mb-12 animate-fade-up">Meet the Team</h3>

          <div className="grid md:grid-cols-4 gap-8">
            {team.map((member: TeamMember, i: number) => (
              <div key={i} className="text-center animate-fade-up" style={{ animationDelay: `${(i + 1) * 0.1}s` }}>
                <div className="relative h-64 w-full bg-gray-100">
                  <Image src={member.img || member.image || ''} alt={member.name} fill className="object-cover grayscale hover:grayscale-0 transition-all duration-500" />
                </div>
                <div className="p-8">
                  <h4 className="heading-h4 text-charcoal mb-1">{member.name}</h4>
                  <p className="text-label text-primary mb-4">{member.title}</p>
                  <p className="text-body text-sm text-grey">
                    {member.bio}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
