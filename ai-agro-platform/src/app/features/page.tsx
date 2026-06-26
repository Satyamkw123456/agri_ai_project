import { Brain, Camera, CloudRain, Shield, Smartphone, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function Features() {
  const features = [
    { icon: <Camera size={24} />, title: "Computer Vision", desc: "Instantly detect over 30 crop diseases by simply pointing your smartphone camera at a leaf." },
    { icon: <Brain size={24} />, title: "Machine Learning Models", desc: "Algorithms continuously train on millions of data points to provide hyper-accurate yield predictions." },
    { icon: <CloudRain size={24} />, title: "Hyper-Local Forecasting", desc: "Grid-based weather tracking down to a 3km radius of your physical farm location." },
    { icon: <Smartphone size={24} />, title: "Offline Accessibility", desc: "Critical advisory systems function even when you have zero cellular reception in the fields." },
    { icon: <Shield size={24} />, title: "Secure Crop Data", desc: "Your farm's yield data and historical logs are encrypted and stored safely." },
    { icon: <Zap size={24} />, title: "Real-Time Alerts", desc: "Push notifications for sudden frost, hailstorms, or extreme heat waves targeting your area." },
  ];

  return (
    <div className="w-full">
      {/* 2. Page Header */}
      <section className="bg-warm py-24 border-b border-border text-center">
        <div className="container-custom max-w-3xl animate-fade-up">
          <h1 className="heading-h2 text-charcoal mb-6">AI Features</h1>
          <p className="text-body text-grey text-lg">
            Built on advanced AI architectures, our system translates complex satellite data and deep learning models into simple, actionable insights for your daily farming operations.
          </p>
        </div>
      </section>

      {/* 3. Feature Grid */}
      <section className="section-padding bg-white border-b border-border">
        <div className="container-custom grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feat, i) => (
            <div key={i} className="card hover:shadow-lg transition-shadow duration-300 animate-fade-up" style={{ animationDelay: `${i * 0.1}s` }}>
              <div className="text-primary mb-4 bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center">
                {feat.icon}
              </div>
              <h4 className="heading-h4 text-charcoal mb-3">{feat.title}</h4>
              <p className="text-body text-grey text-sm">
                {feat.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Demo CTA Section */}
      <section className="section-padding bg-warm text-center">
        <div className="container-custom max-w-4xl animate-fade-up">
          <h3 className="heading-h3 text-charcoal mb-10">See AI in Action</h3>
          {/* Video Placeholder Box */}
          <div className="relative w-full aspect-video rounded-xl overflow-hidden border-2 border-primary mb-8 bg-charcoal shadow-xl flex items-center justify-center">
            <div className="absolute inset-0">
              <Image src="https://images.unsplash.com/photo-1595841696677-6489ff3f8cd1?auto=format&fit=crop&q=80" alt="Video thumbnail" fill className="object-cover opacity-60" />
            </div>
            {/* Play Button Icon */}
            <div className="bg-primary hover:bg-white text-white hover:text-primary transition-colors cursor-pointer rounded-full p-6 z-10 w-24 h-24 flex items-center justify-center shadow-lg">
               <div className="w-0 h-0 border-y-[12px] border-y-transparent border-l-[20px] ml-2 border-l-current"></div>
            </div>
          </div>
          <Link href="/contact" className="btn-primary">Request Live Demo</Link>
        </div>
      </section>
    </div>
  );
}
