'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  Camera,
  History,
  Bot,
  CalendarDays,
  LineChart,
  Map as MapIcon,
  CloudSun,
  ShoppingCart,
  FlaskConical,
  Bug,
  Landmark,
  Settings,
  LogOut,
  Menu,
  X,
  HelpCircle,
  Shield,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { logoutUser } from '@/store/authSlice';
import { SatyamLogo } from '@/components/brand/SatyamLogo';

/**
 * Farmer Web Dashboard Navigation (Strictly Farmer-Only)
 *
 * Intentionally excludes ALL administrator navigation, buttons, or role switchers
 * so the farmer workspace stays cleanly separated from the protected /admin portal.
 */
export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();
  const { user } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    router.replace('/login');
  };

  const groups = [
    {
      label: t('dashboard.groups.overview', 'Overview'),
      links: [
        { name: t('dashboard.nav.home', 'Home'), href: '/dashboard', icon: LayoutDashboard },
        { name: t('dashboard.nav.cropAi', 'Crop AI'), href: '/dashboard/disease-detect', icon: Camera },
        { name: t('dashboard.nav.scanHistory', 'Scan History'), href: '/dashboard/scan-history', icon: History },
        { name: t('dashboard.nav.advisor', 'Kisan AI Advisor'), href: '/dashboard/crop-ai', icon: Bot },
      ],
    },
    {
      label: t('dashboard.groups.planning', 'Farm Planning'),
      links: [
        { name: t('dashboard.nav.farms', 'My Farms'), href: '/dashboard/farms', icon: MapIcon },
        { name: t('dashboard.nav.calendar', 'Calendar'), href: '/dashboard/calendar', icon: CalendarDays },
        { name: t('dashboard.nav.yield', 'Yield Estimator'), href: '/dashboard/yield', icon: LineChart },
        { name: t('dashboard.nav.fertilizer', 'Fertilizer & Soil'), href: '/dashboard/fertilizer', icon: FlaskConical },
        { name: t('dashboard.nav.pest', 'Pest Monitoring'), href: '/dashboard/pest', icon: Bug },
      ],
    },
    {
      label: t('dashboard.groups.intelligence', 'Intelligence'),
      links: [
        { name: t('dashboard.nav.weather', 'Weather'), href: '/dashboard/weather', icon: CloudSun },
        { name: t('dashboard.nav.market', 'Market Prices'), href: '/dashboard/market', icon: ShoppingCart },
        { name: t('dashboard.nav.schemes', 'Govt Schemes'), href: '/dashboard/schemes', icon: Landmark },
        { name: t('dashboard.nav.settings', 'Settings'), href: '/dashboard/settings', icon: Settings },
      ],
    },
  ];

  // Compact mobile-browser bottom destinations: Home, Farms, Scan, Advisor, More
  const bottomNav = [
    { short: t('dashboard.nav.home', 'Home'), href: '/dashboard', icon: LayoutDashboard },
    { short: t('dashboard.nav.farms', 'Farms'), href: '/dashboard/farms', icon: MapIcon },
    { short: t('dashboard.nav.scanShort', 'Scan'), href: '/dashboard/disease-detect', icon: Camera },
    { short: t('dashboard.nav.advisorShort', 'Advisor'), href: '/dashboard/crop-ai', icon: Bot },
  ];

  return (
    <>
      {/* Desktop Fixed Sidebar — Ocean-Teal Deep */}
      <aside
        aria-label="Farmer workspace navigation"
        className="hidden lg:flex fixed inset-y-0 left-0 w-64 bg-[#081E26] text-white flex-col border-r border-[#0D3B46] z-40"
      >
        <div className="h-[72px] px-4 flex flex-col justify-center gap-0.5 border-b border-white/10 shrink-0">
          <SatyamLogo variant="sidebar" dark href="/dashboard" priority />
          <span className="pl-[46px] text-[9px] font-semibold uppercase tracking-[0.22em] text-[#49B6D6]">
            {t('brand.farmerWorkspace', 'Farmer Workspace')}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll px-3 py-4 space-y-5">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-[#92BFC9]">
                {group.label}
              </p>
              <ul className="space-y-0.5">
                {group.links.map((link) => {
                  const Icon = link.icon;
                  const active =
                    link.href === '/dashboard'
                      ? pathname === '/dashboard'
                      : pathname === link.href ||
                        pathname?.startsWith(`${link.href}/`) ||
                        (link.href === '/dashboard/crop-ai' && pathname === '/dashboard/chat');
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={active ? 'page' : undefined}
                        className={clsx(
                          'flex items-center gap-3 px-3 min-h-[42px] rounded-[10px] text-sm font-medium transition-colors duration-[120ms]',
                          active
                            ? 'bg-white text-[#081E26] font-semibold border border-white'
                            : 'text-[#D6E9ED] hover:bg-white/10 hover:text-white border border-transparent'
                        )}
                      >
                        <Icon className={clsx('w-4 h-4 shrink-0', active ? 'text-[#0E4D5C]' : 'text-[#9EC9D2]')} />
                        <span className="truncate">{link.name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-white/10 shrink-0 space-y-2">
          <div className="flex items-center gap-3 px-2 py-2 rounded-[10px] bg-white/8">
            <div className="w-9 h-9 rounded-full bg-[#0E4D5C] text-white flex items-center justify-center font-bold text-sm shrink-0 border border-[#49B6D6]/40">
              {(user?.name || 'F').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{user?.name || 'Farmer Account'}</p>
              <p className="text-[11px] text-[#B4D3DA] truncate">
                {[user?.district, user?.state].filter(Boolean).join(', ') || user?.phone || ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-[10px] text-xs font-semibold text-[#FFD5D1] hover:bg-[#B42318]/30 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> {t('common.signOut', 'Sign Out')}
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation — 48px touch targets */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-[#CAD8D4] z-40 grid grid-cols-5 px-1 pt-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] shadow-[0_-2px_12px_rgba(8,30,38,0.06)]"
      >
        {bottomNav.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/dashboard'
              ? pathname === '/dashboard'
              : pathname?.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={clsx(
                'flex flex-col items-center justify-center gap-0.5 min-h-[50px] rounded-[8px] text-[10px] font-semibold transition-colors',
                active ? 'text-[#0E4D5C] bg-[#EAF1EF]' : 'text-[#496168]'
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-full px-0.5">{item.short}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-expanded={drawerOpen}
          aria-label={t('dashboard.nav.more', 'More')}
          className={clsx(
            'flex flex-col items-center justify-center gap-0.5 min-h-[50px] rounded-[8px] text-[10px] font-semibold cursor-pointer',
            drawerOpen ? 'text-[#0E4D5C] bg-[#EAF1EF]' : 'text-[#496168]'
          )}
        >
          <Menu className="w-5 h-5" />
          <span>{t('dashboard.nav.more', 'More')}</span>
        </button>
      </nav>

      {/* Mobile "More" Sheet (Farmer-Only) */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={t('dashboard.nav.more', 'More')}>
          <div className="absolute inset-0 bg-[#081E26]/55 backdrop-blur-[1px]" onClick={() => setDrawerOpen(false)} />
          <div className="relative bg-white rounded-t-2xl border-t border-[#CAD8D4] max-h-[85vh] flex flex-col overflow-hidden shadow-2xl satyam-sheet-enter">
            <div className="px-5 py-4 border-b border-[#CAD8D4] flex items-center justify-between">
              <SatyamLogo variant="admin" href="/dashboard" />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={t('common.close', 'Close')}
                className="w-10 h-10 rounded-[10px] bg-[#EAF1EF] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5 text-[#172D32]" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 space-y-4">
              {groups.map((group) => (
                <div key={group.label}>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#496168] px-2 mb-2">{group.label}</p>
                  <div className="grid grid-cols-1 gap-1">
                    {group.links.map((link) => {
                      const Icon = link.icon;
                      const active = pathname === link.href;
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={() => setDrawerOpen(false)}
                          className={clsx(
                            'flex items-center gap-3 px-3 min-h-[46px] rounded-[10px] text-sm font-medium border',
                            active
                              ? 'bg-[#EAF1EF] text-[#0E4D5C] border-[#0E4D5C] font-bold'
                              : 'text-[#172D32] border-transparent hover:bg-[#EAF1EF]'
                          )}
                        >
                          <Icon className="w-4 h-4 text-[#0E4D5C]" />
                          <span>{link.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
              <div className="pt-2 border-t border-[#CAD8D4] grid grid-cols-2 gap-2">
                <Link
                  href="/help"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center justify-center gap-2 min-h-[44px] rounded-[10px] border border-[#CAD8D4] text-xs font-semibold text-[#172D32]"
                >
                  <HelpCircle className="w-4 h-4 text-[#0E4D5C]" /> {t('navbar.help', 'Help')}
                </Link>
                <Link
                  href="/privacy"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center justify-center gap-2 min-h-[44px] rounded-[10px] border border-[#CAD8D4] text-xs font-semibold text-[#172D32]"
                >
                  <Shield className="w-4 h-4 text-[#0E4D5C]" /> {t('navbar.privacy', 'Privacy Policy')}
                </Link>
              </div>
              <button
                type="button"
                onClick={() => { setDrawerOpen(false); handleLogout(); }}
                className="w-full flex items-center justify-center gap-2 min-h-[46px] rounded-[10px] text-sm font-semibold text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> {t('common.signOut', 'Sign Out')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
