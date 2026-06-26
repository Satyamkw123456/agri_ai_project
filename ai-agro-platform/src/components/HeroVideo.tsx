import React from "react";
import Link from "next/link";

export default function HeroVideo() {
  return (
    <div className="relative w-full h-[600px] md:h-[800px] overflow-hidden bg-black">
      {/* Video Background */}
      <video
        className="absolute top-1/2 left-1/2 min-w-full min-h-full w-auto h-auto -translate-x-1/2 -translate-y-1/2 object-cover opacity-70"
        autoPlay
        muted
        loop
        playsInline
      >
        {/* Replace this src with your own recorded video file (e.g., /hero-bg.mp4) once you record the 3D scene */}
        <source src="https://cdn.pixabay.com/video/2021/08/04/83866-584742614_large.mp4" type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      {/* Overlay Gradient */}
      <div className="absolute inset-0 bg-linear-to-b from-black/40 via-black/20 to-black/80" />

      {/* Title/Tagline Layer */}
      <div className="absolute top-[28px] left-1/2 -translate-x-1/2 text-center pointer-events-none z-10 text-white/60 text-[11px] tracking-[0.25em] uppercase font-sans">
        Satyam Agrotech &nbsp;·&nbsp; Growing Tomorrow
      </div>

      {/* Center Content Over Video */}
      <div className="relative z-10 flex flex-col items-center justify-center h-full text-center px-4 animate-fade-up">
        <h1 className="text-5xl md:text-7xl font-extrabold text-white mb-6 drop-shadow-lg tracking-tight">
          SATYAM <span className="text-primary">AGROTECH</span>
        </h1>
        <p className="text-xl md:text-2xl text-white/90 font-medium mb-10 max-w-2xl drop-shadow-md">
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
