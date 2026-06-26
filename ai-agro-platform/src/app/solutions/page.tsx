import Image from "next/image";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

import { apiService } from "@/services/apiService";

import { Solution } from "@/types";

export default async function SolutionsPage() {
  let solutions = [];
  try {
    const backendSolutions = await apiService.getSolutions();
    solutions = backendSolutions.map((s: Solution, i: number) => {
      let preciseImage = '/solutions/advisory.png';
      if (s.title.includes('Soil')) preciseImage = '/solutions/soil.png';
      else if (s.title.includes('Weather')) preciseImage = '/solutions/weather.png';
      else if (s.title.includes('Market')) preciseImage = '/solutions/market.png';
      
      return {
        title: s.title,
        desc: s.description,
        features: [s.statLabel, "Precision farming support", "Real-time analytics"],
        image: preciseImage,
        reverse: i % 2 !== 0
      };
    });
  } catch (error) {
    // console.warn("Backend unavailable, using fallback solutions data.");
    solutions = [
      {
        title: "AI Crop Advisory",
        desc: "Harness the power of machine learning for instantaneous disease and pest recognition directly from your smartphone camera.",
        features: ["Early detection of 30+ crop diseases", "Actionable chemical treatment plans", "Growth stage tracking logs"],
        image: "/solutions/advisory.png",
        reverse: false
      },
      {
        title: "Soil Health Analysis",
        desc: "Stop over-fertilizing. Our platform integrates with IoT soil sensors and satellite data to provide block-by-block soil nutrient maps.",
        features: ["Nitrogen, Phosphorus, Potassium (NPK) monitoring", "Soil pH tracking and amendment plans", "Moisture retention analytics"],
        image: "/solutions/soil.png",
        reverse: true
      },
      {
        title: "Weather Intelligence",
        desc: "Standard weather apps fail at the farm level. We use localized meteorological models to give you micro-climate predictions specific to your exact plot.",
        features: ["48-hour precise precipitation forecasts", "Frost and extreme heat alerts", "Optimal spraying window recommendations"],
        image: "/solutions/weather.png",
        reverse: false
      },
      {
        title: "Market Price Insights",
        desc: "Know the right time to sell. Using historical data and national supply algorithms, we predict price trends across nearby Mandis.",
        features: ["Live Mandi prices updated hourly", "7-day future price forecasting", "Buyer connection integration"],
        image: "/solutions/market.png",
        reverse: true
      }
    ];
  }

  return (
    <div className="w-full">
      {/* Page Hero */}
      <section className="bg-warm section-padding text-center border-b border-border">
        <div className="container-custom max-w-3xl animate-fade-up">
          <h2 className="heading-h1 text-charcoal mb-4">Our Solutions</h2>
          <p className="text-body text-grey text-lg">
            Discover a comprehensive suite of AI tools engineered specifically for Indian agriculture, designed to lower input costs and maximize yields.
          </p>
        </div>
      </section>

      {/* Alternating Solutions */}
      {solutions.map((solution: Solution & { icon: React.ReactNode, image: string }, i: number) => (
        <section key={i} className={`section-padding ${i % 2 === 0 ? 'bg-white' : 'bg-warm'} border-b border-border`}>
          <div className="container-custom">
            <div className={`flex flex-col md:flex-row items-center gap-16 ${solution.reverse ? "md:flex-row-reverse" : ""}`}>
              {/* Text Side */}
              <div className="w-full md:w-1/2 animate-fade-up">
                <h3 className="heading-h2 text-charcoal mb-6">{solution.title}</h3>
                <p className="text-body text-grey mb-8 text-lg">{solution.desc}</p>
                
                <ul className="space-y-4 mb-8">
                  {solution.features.map((feature: string, j: number) => (
                    <li key={j} className="flex items-start text-charcoal text-body font-medium">
                      <CheckCircle2 className="text-primary mr-3 shrink-0" size={24} />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Link href="/contact" className="btn-outline inline-block">Learn More</Link>
              </div>

              {/* Image Side */}
              <div className="w-full md:w-1/2">
                <div className="relative h-[400px] w-full rounded-[12px] overflow-hidden border border-border bg-gray-100 shadow-md">
                  <Image 
                    src={solution.image} 
                    alt={solution.title} 
                    fill 
                    className="object-cover hover:scale-105 transition-transform duration-700"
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
