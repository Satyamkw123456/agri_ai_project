"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

/**
 * Strictly separates the three web application experiences:
 *  - Public website (/, /solutions, /features, /impact, /about, /contact, /privacy, /terms, /help, /account/delete, /login, /register)
 *  - Farmer web dashboard (/dashboard/*)
 *  - Separate protected web admin portal (/admin/*)
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isDashboard = pathname?.startsWith("/dashboard");
  const isAdmin = pathname?.startsWith("/admin");

  if (isDashboard || isAdmin) {
    return <div id="main-content" className="flex-1 min-h-screen">{children}</div>;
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
