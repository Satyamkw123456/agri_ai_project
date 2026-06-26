"use client";
import Link from "next/link";
import { Menu, X, User } from "lucide-react";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { LanguageSwitcher } from "@/components/features/LanguageSwitcher";
import { useTranslation } from "react-i18next";
import { useAppSelector } from "@/store/hooks";
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from "framer-motion";

export function Navbar() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [hidden, setHidden] = useState(false);
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = scrollY.getPrevious() ?? 0;
    // Hide navbar if scrolling down and past 150px
    if (latest > previous && latest > 150) {
      setHidden(true);
      setIsOpen(false); // also close mobile menu if open
    } else {
      setHidden(false);
    }
  });

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const pathname = usePathname();
  const isDashboard = pathname.startsWith('/dashboard');

  const publicLinks = [
    { label: t("navbar.home"), href: "/" },
    { label: t("navbar.solutions"), href: "/solutions" },
    { label: t("navbar.features"), href: "/features" },
    { label: t("navbar.impact"), href: "/impact" },
    { label: t("navbar.about"), href: "/about" },
    { label: t("navbar.contact"), href: "/contact" },
  ];

  const dashboardLinks = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Doctor Chat', href: '/dashboard/chat' },
    { label: 'Disease Detect', href: '/dashboard/disease-detect' },
    { label: 'Fertilizer AI', href: '/dashboard/fertilizer' },
    { label: 'Pest Risk AI', href: '/dashboard/pest' },
    { label: 'Crop Calendar', href: '/dashboard/calendar' },
    { label: 'Yield Estimator', href: '/dashboard/yield' },
    { label: 'Govt Schemes', href: '/dashboard/schemes' },
    { label: 'Farm Mapping', href: '/dashboard/farms' },
    { label: 'Market Prices', href: '/dashboard/market' },
    { label: 'Weather', href: '/dashboard/weather' },
  ];

  const links = isDashboard ? dashboardLinks : publicLinks;

  return (
    <motion.nav 
      variants={{
        visible: { y: 0 },
        hidden: { y: "-100%" }
      }}
      animate={hidden ? "hidden" : "visible"}
      transition={{ duration: 0.35, ease: "easeInOut" }}
      className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-white/20 h-[72px] flex items-center shadow-sm"
    >
      <div className="container-custom w-full flex items-center justify-between">
        <Link href="/" className="heading-h4 text-primary whitespace-nowrap">
          Satyam Agrotech
        </Link>
        
        {/* Desktop Nav */}
        <div className="hidden xl:flex items-center space-x-6">
          {!isDashboard && links.map((link) => (
            <Link key={link.href} href={link.href} className="text-[#1A1A1A] text-sm font-medium hover:text-primary transition-colors">
              {link.label}
            </Link>
          ))}
          <LanguageSwitcher />
          {(!isMounted || !isAuthenticated) ? (
            <Link href="/login" className="btn-primary">
              {t("navbar.getStarted")}
            </Link>
          ) : (
            <Link href="/dashboard" className="flex items-center gap-2 text-charcoal hover:text-primary transition-colors font-medium">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <User size={18} />
              </div>
              <span className="hidden lg:block">{user?.name || 'Dashboard'}</span>
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button className="xl:hidden text-charcoal" onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>

      {/* Mobile Nav Drawer */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/40 z-40 xl:hidden backdrop-blur-sm"
            />
            {/* Slide-in Drawer */}
            <motion.div 
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-screen w-3/4 max-w-sm bg-white/70 backdrop-blur-xl border-l border-white/40 shadow-2xl z-50 flex flex-col p-6 xl:hidden overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-8">
                <span className="font-headline-sm text-primary font-bold">Menu</span>
                <button className="p-2 text-charcoal hover:bg-black/5 rounded-full transition-colors" onClick={() => setIsOpen(false)}>
                  <X size={24} />
                </button>
              </div>

              <div className="flex flex-col space-y-6 flex-1">
                {links.map((link) => (
                  <Link key={link.href} href={link.href} onClick={() => setIsOpen(false)} className="text-[#1A1A1A] font-medium text-lg hover:text-primary transition-colors border-b border-black/5 pb-2">
                    {link.label}
                  </Link>
                ))}
              </div>

              <div className="mt-auto pt-6 flex flex-col gap-4">
                <LanguageSwitcher />
                {(!isMounted || !isAuthenticated) ? (
                  <Link href="/login" onClick={() => setIsOpen(false)} className="btn-primary w-full text-center shadow-lg">
                    {t("navbar.getStarted")}
                  </Link>
                ) : (
                  <Link href="/dashboard" onClick={() => setIsOpen(false)} className="btn-primary w-full text-center flex items-center justify-center gap-2 shadow-lg">
                    <User size={18} /> Dashboard
                  </Link>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
