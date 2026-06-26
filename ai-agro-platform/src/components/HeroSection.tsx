import React from "react";
import Link from "next/link";
import Image from "next/image";

export default function HeroSection() {
  return (
    <div className="relative w-full h-[600px] md:h-[800px] overflow-hidden bg-black">
      {/* Background Image with Transparency Adjustment */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/hero-farmer.jpg"
          alt="Farmer with AI technology"
          fill
          className="object-cover opacity-60" /* Adjusted transparency */
          priority
        />
        {/* Overlay Gradient to ensure text readability */}
        <div className="absolute inset-0 bg-linear-to-b from-black/40 via-black/20 to-black/80" />
      </div>

      {/* Title/Tagline Layer */}
      <div className="absolute top-[28px] left-1/2 -translate-x-1/2 text-center pointer-events-none z-10 text-white/60 text-[11px] tracking-[0.25em] uppercase font-sans">
        Satyam Agrotech &nbsp;·&nbsp; Growing Tomorrow
      </div>

      {/* Center Content Over Image */}
      <div className="relative z-10 flex flex-col items-center justify-center h-full w-full max-w-7xl mx-auto px-4 md:px-8 text-center animate-fade-up">
        <h1 className="w-full max-w-4xl mx-auto text-center text-5xl md:text-7xl font-extrabold text-white mb-6 drop-shadow-lg tracking-tight">
          SATYAM <span className="text-primary">AGROTECH</span>
        </h1>
        <p className="w-full max-w-2xl mx-auto text-center text-xl md:text-2xl text-white/90 font-medium mb-10 drop-shadow-md">
          Empowering Farmers with Artificial Intelligence
        </p>
      </div>

      {/* Call to actions */}
      <div className="absolute inset-0 z-10 flex flex-col justify-end items-center pb-24 md:pb-32 pointer-events-none">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full px-4 max-w-2xl mx-auto pointer-events-auto">
          <Link href="/register" className="btn-primary w-full sm:w-auto text-center px-8 py-3 rounded-md font-semibold transition-all shadow-lg hover:scale-105">
            Get Started
          </Link>
          <Link href="/solutions" className="btn-outline border border-white/50 text-white hover:bg-white hover:text-black w-full sm:w-auto text-center px-8 py-3 rounded-md font-semibold transition-all backdrop-blur-sm shadow-lg hover:scale-105">
            Our Solutions
          </Link>
        </div>
      </div>
    </div>
  );
}
