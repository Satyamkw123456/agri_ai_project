"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { MapPin, Loader2, ServerCrash } from "lucide-react";

// Fallback data if Postgres is not running and backend throws 500
const FALLBACK_STATS = [
  { value: "12M+", label: "Acres Monitored", unit: "" },
  { value: "35", label: "Average Yield Increase", unit: "%" },
  { value: "22k", label: "Input Cost Savings", unit: "₹" },
];

export default function Impact() {
  const [stats, setStats] = useState<any[]>([]);
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState(false);

  useEffect(() => {
    async function fetchBackendImpact() {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/impact`);
        if (!res.ok) throw new Error("Database offline");
        const data = await res.json();
        
        // Map Prisma DB response if available
        if (data.stats && data.stats.length > 0) {
           setStats(data.stats);
           setTestimonials(data.testimonials);
        } else {
           throw new Error("Empty DB");
        }
        setDbError(false);
      } catch (err) {
        console.warn("Backend unavailable or Empty DB, falling back to static visual layout.");
        setDbError(true);
        setStats(FALLBACK_STATS);
      } finally {
        setLoading(false);
      }
    }
    
    fetchBackendImpact();
  }, []);

  return (
    <div className="w-full">
      {/* 2. Impact Numbers Section */}
      <section className="bg-white section-padding border-b border-border text-center">
        <div className="container-custom">
          {dbError && (
             <div className="mb-8 inline-flex items-center gap-2 bg-amber-50 text-amber-800 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest border border-amber-200">
               <ServerCrash size={14} /> Database Connection Offline — Displaying Fallback UI Elements
             </div>
          )}
          
          <h1 className="heading-h2 text-charcoal mb-16 animate-fade-up">Transforming Indian Agriculture</h1>
          
          {loading ? (
             <div className="flex justify-center items-center py-20 text-primary">
               <Loader2 size={48} className="animate-spin" />
             </div>
          ) : (
             <div className="grid md:grid-cols-3 gap-12 max-w-5xl mx-auto">
                {stats.map((s, i) => (
                  <div key={i} className="animate-fade-up" style={{ animationDelay: `${i * 0.1}s` }}>
                    <div className="font-heading text-6xl text-primary font-bold mb-4">{s.unit === '₹' && '₹'}{s.value}{s.unit === '%' && '%'}{s.unit === 'x' && 'x'}</div>
                    <h3 className="text-charcoal font-bold text-xl mb-2">{s.label}</h3>
                    <p className="text-body text-grey text-sm">Empowered heavily by the AI Agrotech ecosystem algorithms.</p>
                  </div>
                ))}
             </div>
          )}
        </div>
      </section>

      {/* 3. Testimonials Section */}
      <section className="bg-warm section-padding border-b border-border">
        <div className="container-custom">
          <h3 className="heading-h3 text-center text-charcoal mb-12 animate-fade-up">Stories from the Field</h3>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="card text-center animate-fade-up" style={{ animationDelay: '0.1s' }}>
              <div className="w-20 h-20 rounded-full bg-gray-200 mx-auto mb-6 border-2 border-primary overflow-hidden relative">
                <Image src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=200" fill className="object-cover" alt="Farmer" />
              </div>
              <p className="text-body text-grey italic mb-6">"I caught early blight on my tomato crop exactly 4 days before it would have destroyed my field. The app's camera scan saved my livelihood."</p>
              <h4 className="font-heading font-bold text-lg text-charcoal">Sundar S.</h4>
              <p className="text-label text-primary mt-1">Solapur, Maharashtra</p>
            </div>

            <div className="card text-center animate-fade-up" style={{ animationDelay: '0.2s' }}>
              <div className="w-20 h-20 rounded-full bg-gray-200 mx-auto mb-6 border-2 border-primary overflow-hidden relative">
                <Image src="https://images.unsplash.com/photo-1592982537447-6f23349635e9?auto=format&fit=crop&q=80&w=200" fill className="object-cover" alt="Farmer" />
              </div>
              <p className="text-body text-grey italic mb-6">"Getting Mandi prices directly on my phone means the intermediaries can no longer trick me. The AI price predictor is incredibly accurate."</p>
              <h4 className="font-heading font-bold text-lg text-charcoal">Pooja Devi</h4>
              <p className="text-label text-primary mt-1">Karnal, Haryana</p>
            </div>

            <div className="card text-center animate-fade-up" style={{ animationDelay: '0.3s' }}>
              <div className="w-20 h-20 rounded-full bg-gray-200 mx-auto mb-6 border-2 border-primary overflow-hidden relative">
                <Image src="https://images.unsplash.com/photo-1628189569736-21820bdae6eb?auto=format&fit=crop&q=80&w=200" fill className="object-cover" alt="Farmer" />
              </div>
              <p className="text-body text-grey italic mb-6">"Before this, I watered every third day out of habit. The weather and soil intelligence alert me only when soil moisture drops below 40%."</p>
              <h4 className="font-heading font-bold text-lg text-charcoal">Anil Mehta</h4>
              <p className="text-label text-primary mt-1">Indore, MP</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Map Section */}
      <section className="bg-white section-padding text-center">
        <div className="container-custom animate-fade-up">
           <h3 className="heading-h3 text-charcoal mb-4">Our Growing Network</h3>
           <p className="text-body text-grey max-w-xl mx-auto mb-12">We are currently operating in 10 major agricultural states, scaling rapidly to support the entire nation.</p>
           
           <div className="max-w-4xl mx-auto rounded-2xl bg-warm border border-border p-12 h-[500px] flex items-center justify-center relative shadow-inner">
             <div className="text-center">
                <MapPin size={48} className="text-primary mx-auto mb-4 opacity-50" />
                <h4 className="font-heading text-2xl text-charcoal/50">National Coverage Map</h4>
                <p className="text-label text-grey mt-2">Displaying 10,000+ active rural nodes</p>
             </div>
             
             {/* Fake map dots */}
             <div className="absolute top-1/4 left-1/3 w-3 h-3 bg-primary rounded-full animate-ping"></div>
             <div className="absolute top-1/3 left-1/2 w-4 h-4 bg-primary rounded-full opacity-80"></div>
             <div className="absolute top-2/3 left-1/4 w-3 h-3 bg-primary rounded-full opacity-80"></div>
             <div className="absolute top-1/2 right-1/3 w-2 h-2 bg-primary rounded-full animate-ping"></div>
             <div className="absolute bottom-1/4 right-1/4 w-4 h-4 bg-primary rounded-full opacity-80"></div>
           </div>
        </div>
      </section>
    </div>
  );
}
