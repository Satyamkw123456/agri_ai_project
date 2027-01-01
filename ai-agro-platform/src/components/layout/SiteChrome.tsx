"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { isFarmerOnlyBuild } from "@/lib/appMode";

/**
 * Strictly separates the three application experiences:
 *  - Public website (/, /solutions, /features, /impact, /about, /contact, /privacy, /terms, /help, /login, /register)
 *  - Farmer application (/dashboard/*, /onboarding)
 *  - Administrator portal (/admin/*)
 *
 * In farmer-only mobile APK builds, marketing Navbar & Footer are ALWAYS omitted.
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const farmerOnly = isFarmerOnlyBuild();
  const isDashboard = pathname?.startsWith("/dashboard");
  const isAdmin = pathname?.startsWith("/admin");
  const isOnboarding = pathname?.startsWith("/onboarding");

  if (isDashboard || isAdmin || isOnboarding) {
    return <div id="main-content" className="flex-1 min-h-screen">{children}</div>;
  }

  if (farmerOnly) {
    const isAuthEntry = pathname === "/" || pathname?.startsWith("/login") || pathname?.startsWith("/register");
    if (isAuthEntry) {
      return <main id="main-content" className="flex-1 min-h-screen">{children}</main>;
    }
    return (
      <>
        <header className="sticky top-0 z-40 h-14 bg-[#F3F6F5]/95 backdrop-blur-md border-b border-[#CAD8D4] px-4 flex items-center">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E4D5C] min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4" /> Satyam Agrotech
          </Link>
        </header>
        <main id="main-content" className="flex-1">
          {children}
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer />
    </>
  );
}
