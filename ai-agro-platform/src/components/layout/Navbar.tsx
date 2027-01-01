'use client';

import Link from 'next/link';
import { Menu, X, ArrowRight, LayoutDashboard } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '@/components/features/LanguageSwitcher';
import { SatyamLogo } from '@/components/brand/SatyamLogo';
import { useAppSelector } from '@/store/hooks';
import { clsx } from 'clsx';

export function Navbar() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const isMounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const pathname = usePathname();

  const links = [
    { label: t('navbar.home', 'Home'), href: '/' },
    { label: t('navbar.solutions', 'Solutions'), href: '/solutions' },
    { label: t('navbar.features', 'Features'), href: '/features' },
    { label: t('navbar.about', 'About'), href: '/about' },
    { label: t('navbar.help', 'Help'), href: '/help' },
    { label: t('navbar.contact', 'Contact'), href: '/contact' },
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#F3F6F5]/95 backdrop-blur-md border-b border-[#CAD8D4]">
      <nav aria-label="Main navigation" className="container-custom h-[72px] flex items-center justify-between gap-4">
        <div className="hidden sm:inline-flex items-center shrink-0">
          <SatyamLogo variant="header" href="/" priority />
        </div>
        <div className="inline-flex sm:hidden items-center gap-2 shrink-0">
          <SatyamLogo variant="symbol" size={36} href="/" priority />
          <span className="text-sm font-extrabold tracking-tight text-[#0D3B46]">Satyam Agrotech</span>
        </div>

        {/* Desktop links */}
        <div className="hidden lg:flex items-center gap-1">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={clsx(
                  'px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  active ? 'bg-[#E6F1F3] text-[#0E4D5C] font-semibold' : 'text-[#496168] hover:text-[#0E4D5C] hover:bg-[#EAF1EF]'
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Desktop actions */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <LanguageSwitcher compact />
          {!isMounted || !isAuthenticated ? (
            <>
              <Link
                href="/login"
                className="px-3.5 py-2 rounded-xl text-sm font-semibold text-[#0E4D5C] hover:bg-[#E6F1F3] transition-colors"
              >
                Sign In
              </Link>
              <Link href="/register" className="btn-primary text-sm py-2 px-4">
                Get Started <ArrowRight className="w-4 h-4" />
              </Link>
            </>
          ) : (
            <Link href="/dashboard" className="btn-primary text-sm py-2 px-4">
              <LayoutDashboard className="w-4 h-4" /> {t('navbar.dashboard', 'Dashboard')}
            </Link>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Close menu' : 'Open menu'}
          className="lg:hidden p-2 rounded-xl text-[#172D32] hover:bg-[#EAF1EF] cursor-pointer"
        >
          {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </nav>

      {/* Mobile drawer */}
      {isOpen && (
        <div className="lg:hidden border-t border-[#CAD8D4] bg-[#F3F6F5] px-4 py-5 space-y-4 shadow-lg">
          <div className="flex flex-col space-y-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className={clsx(
                  'px-3 py-2.5 rounded-xl text-base font-medium',
                  pathname === link.href ? 'bg-[#E6F1F3] text-[#0E4D5C] font-semibold' : 'text-[#172D32] hover:bg-[#EAF1EF]'
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="pt-3 border-t border-[#CAD8D4] space-y-3">
            <LanguageSwitcher />
            {!isMounted || !isAuthenticated ? (
              <div className="grid grid-cols-2 gap-2.5">
                <Link href="/login" onClick={() => setIsOpen(false)} className="btn-outline w-full text-center text-sm py-2.5">
                  Sign In
                </Link>
                <Link href="/register" onClick={() => setIsOpen(false)} className="btn-primary w-full text-center text-sm py-2.5">
                  Get Started
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Link href="/dashboard" onClick={() => setIsOpen(false)} className="btn-primary w-full text-center text-sm py-2.5">
                  {t('navbar.dashboard', 'Dashboard')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
