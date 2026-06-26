"use client";

import Link from "next/link";
import { Facebook, Twitter, Linkedin, Instagram } from "lucide-react";
import { useRef, useState } from "react";

export function Footer() {
  const footerRef = useRef<HTMLElement>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!footerRef.current) return;
    const rect = footerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMousePosition({ x, y });
  };

  return (
    <footer 
      ref={footerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative bg-[#111111] text-white overflow-hidden"
    >
      {/* Dynamic Glowing Spotlight */}
      <div 
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 ease-out"
        style={{
          opacity: isHovered ? 1 : 0,
          background: `radial-gradient(800px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(34,197,94,0.15), transparent 40%)`
        }}
      />
      
      {/* Glassmorphic Content Container */}
      <div className="relative z-10 w-full h-full pt-16 pb-8 backdrop-blur-2xl bg-white/5 border-t border-white/10">
        <div className="container-custom">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12 relative z-20">
            {/* Col 1 */}
            <div>
              <h4 className="text-xl md:text-2xl mb-4 text-white font-bold tracking-tight drop-shadow-sm">Satyam Agrotech</h4>
              <p className="text-body text-gray-300 leading-relaxed font-medium">
                Empowering farmers with intelligent crop insights, market access, and weather precision.
              </p>
            </div>
            {/* Col 2 */}
            <div>
              <h4 className="text-xl md:text-2xl font-bold mb-4 text-white drop-shadow-sm tracking-tight">Platform</h4>
              <ul className="space-y-3 font-medium">
                <li><Link href="/solutions" className="text-gray-300 hover:text-white transition-colors">AI Crop Advisory</Link></li>
                <li><Link href="/solutions" className="text-gray-300 hover:text-white transition-colors">Soil Health</Link></li>
                <li><Link href="/features" className="text-gray-300 hover:text-white transition-colors">Weather Intelligence</Link></li>
                <li><Link href="/features" className="text-gray-300 hover:text-white transition-colors">Market Prices</Link></li>
              </ul>
            </div>
            {/* Col 3 */}
            <div>
              <h4 className="text-xl md:text-2xl font-bold mb-4 text-white drop-shadow-sm tracking-tight">Company</h4>
              <ul className="space-y-3 font-medium">
                <li><Link href="/about" className="text-gray-300 hover:text-white transition-colors">About Us</Link></li>
                <li><Link href="/impact" className="text-gray-300 hover:text-white transition-colors">Our Impact</Link></li>
                <li><Link href="/contact" className="text-gray-300 hover:text-white transition-colors">Contact</Link></li>
              </ul>
            </div>
            {/* Col 4 */}
            <div>
              <h4 className="text-xl md:text-2xl font-bold mb-4 text-white drop-shadow-sm tracking-tight">Contact</h4>
              <ul className="space-y-3 text-gray-300 text-body font-medium">
                <li>satyamagriinfo.in</li>
                <li>+91 9284456077</li>
                <li>Pune, India</li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0 relative z-20">
            <p className="text-body text-gray-400 text-sm font-medium">© {new Date().getFullYear()} Satyam Agrotech. All rights reserved.</p>
            <div className="flex space-x-6 text-gray-300">
              <Link href="#" className="hover:text-white hover:scale-110 transition-all drop-shadow-md"><Facebook size={20} /></Link>
              <Link href="#" className="hover:text-white hover:scale-110 transition-all drop-shadow-md"><Twitter size={20} /></Link>
              <Link href="#" className="hover:text-white hover:scale-110 transition-all drop-shadow-md"><Linkedin size={20} /></Link>
              <Link href="#" className="hover:text-white hover:scale-110 transition-all drop-shadow-md"><Instagram size={20} /></Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
