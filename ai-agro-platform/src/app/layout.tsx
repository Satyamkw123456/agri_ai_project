import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { ThemeProvider } from "@/context/ThemeContext";
import { OfflineIndicator } from "@/components/ui/OfflineIndicator";
import { PWAInit } from "@/components/PWAInit";
import { NativeShellInit } from "@/components/NativeShellInit";
import { ToastProvider } from "@/components/ui/primitives";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F9F7" },
    { media: "(prefers-color-scheme: dark)", color: "#081E26" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: {
    default: "Satyam Agrotech — Smarter Farming Intelligence for India",
    template: "%s | Satyam Agrotech",
  },
  description:
    "AI-powered intelligent agricultural technology platform protecting Earth's natural environment — crop screening, weather intelligence, farm mapping, smart calendars, mandi prices, and secure operations.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [
      { url: "/icons/app-icon-192.png", sizes: "192x192", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans bg-ivory text-ink antialiased" suppressHydrationWarning>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <ThemeProvider>
          <Providers>
            <ToastProvider>
              <PWAInit />
              <NativeShellInit />
              <div className="relative flex flex-col min-h-screen">
                <OfflineIndicator />
                <SiteChrome>{children}</SiteChrome>
              </div>
            </ToastProvider>
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
