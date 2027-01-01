'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  MapPin,
  Camera,
  Bot,
  CloudSun,
  ShoppingCart,
  FileText,
  BarChart3,
  FileSpreadsheet,
  Bell,
  History,
  Activity,
  Settings,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Loader2,
  Menu,
  X,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logoutUser, fetchProfile } from '@/store/authSlice';
import { apiService } from '@/services/apiService';
import { Badge } from '@/components/ui/primitives';
import { SatyamLogo } from '@/components/brand/SatyamLogo';
import { isFarmerOnlyBuild } from '@/lib/appMode';

const NAV_ITEMS = [
  { label: 'Overview', href: '/admin', icon: LayoutDashboard },
  { label: 'Users & Support', href: '/admin/users', icon: Users },
  { label: 'Farms', href: '/admin/farms', icon: MapPin },
  { label: 'Crop AI Scans', href: '/admin/scans', icon: Camera },
  { label: 'Kisan AI Advisor', href: '/admin/advisor', icon: Bot },
  { label: 'Weather Ops', href: '/admin/weather', icon: CloudSun },
  { label: 'Market Data', href: '/admin/market', icon: ShoppingCart },
  { label: 'Content & Schemes', href: '/admin/content', icon: FileText },
  { label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
  { label: 'Reports & Exports', href: '/admin/reports', icon: FileSpreadsheet },
  { label: 'Alerts', href: '/admin/alerts', icon: Bell },
  { label: 'Audit Logs', href: '/admin/audit-logs', icon: History },
  { label: 'System Health', href: '/admin/system', icon: Activity },
  { label: 'Admin Settings', href: '/admin/settings', icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [verifiedRole, setVerifiedRole] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [deniedMsg, setDeniedMsg] = useState<string | null>(null);

  const isLoginRoute = pathname === '/admin/login';
  const farmerOnly = isFarmerOnlyBuild();

  useEffect(() => {
    if (farmerOnly) {
      router.replace('/dashboard');
      return;
    }
    if (isLoginRoute) {
      setChecking(false);
      return;
    }
    let active = true;
    const verify = async () => {
      try {
        if (!isAuthenticated) {
          router.replace('/admin/login');
          return;
        }
        // Server-side permission verification (never relies solely on UI/localStorage)
        const me = (await apiService.getAdminMe()) as { role: string };
        if (active) {
          setVerifiedRole(me.role);
          setDeniedMsg(null);
          if (!user) dispatch(fetchProfile());
        }
      } catch (err) {
        if (!active) return;
        const status = (err as { status?: number })?.status;
        if (status === 401) {
          router.replace('/admin/login');
        } else {
          setDeniedMsg('Access Denied: your account does not have verified administrator permissions.');
        }
      } finally {
        if (active) setChecking(false);
      }
    };
    verify();
    return () => {
      active = false;
    };
  }, [farmerOnly, isLoginRoute, isAuthenticated, router, dispatch, user]);

  if (farmerOnly) return null;
  if (isLoginRoute) return <>{children}</>;

  if (checking) {
    return (
      <div className="min-h-screen bg-[#F7F9F7] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#3B5259]">
          <Loader2 className="w-5 h-5 animate-spin text-[#0E4D5C]" /> Verifying administrative permissions...
        </div>
      </div>
    );
  }

  if (deniedMsg) {
    return (
      <div className="min-h-screen bg-[#F7F9F7] flex items-center justify-center p-6">
        <div className="max-w-md bg-white border border-[#FECDCA] rounded-2xl p-8 text-center shadow-lg">
          <ShieldCheck className="w-10 h-10 text-[#B42318] mx-auto mb-3" />
          <h1 className="text-xl font-bold text-[#0D2026] mb-2">Unauthorized Access</h1>
          <p className="text-sm text-[#3B5259] mb-6">{deniedMsg}</p>
          <div className="flex justify-center gap-3">
            <Link href="/dashboard" className="btn-outline text-sm py-2 px-4">Go to Farmer App</Link>
            <Link href="/admin/login" className="btn-primary text-sm py-2 px-4">Staff Sign In</Link>
          </div>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await dispatch(logoutUser());
    router.replace('/admin/login');
  };

  const renderSidebarLinks = (onSelect?: () => void) => (
    <ul className="space-y-0.5 px-2.5 py-3">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = item.href === '/admin' ? pathname === '/admin' : pathname?.startsWith(item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onSelect}
              title={collapsed ? item.label : undefined}
              className={clsx(
                'flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-colors',
                active
                  ? 'bg-white text-[#081E26] shadow-xs'
                  : 'text-[#C4DFE4] hover:bg-white/10 hover:text-white',
                collapsed && 'justify-center px-2'
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="min-h-screen bg-[#F0F5F4] flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        aria-label="Admin portal navigation"
        className={clsx(
          'hidden lg:flex fixed inset-y-0 left-0 bg-[#081E26] text-white flex-col border-r border-[#0E4D5C] z-40 transition-all',
          collapsed ? 'w-[70px]' : 'w-60'
        )}
      >
        <div className={clsx('h-[64px] px-3 flex items-center border-b border-white/10', collapsed ? 'justify-center flex-col gap-1 py-2 h-auto' : 'justify-between')}>
          {!collapsed ? (
            <div className="min-w-0 flex flex-col leading-tight">
              <SatyamLogo variant="admin" dark href="/admin" priority />
              <span className="pl-[38px] text-[8.5px] font-semibold uppercase tracking-[0.2em] text-[#49B6D6]">
                Admin Portal
              </span>
            </div>
          ) : (
            <SatyamLogo variant="symbol" size={32} href="/admin" priority />
          )}
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-[#C4DFE4] hover:bg-white/10 cursor-pointer shrink-0"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll">{renderSidebarLinks()}</div>

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className={clsx(
              'w-full flex items-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold text-[#FFD5D1] hover:bg-[#B42318]/30 cursor-pointer',
              collapsed && 'justify-center px-0'
            )}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 bg-[#081E26] text-white flex flex-col h-full">
            <div className="h-[64px] px-4 flex items-center justify-between border-b border-white/10">
              <SatyamLogo variant="admin" dark href="/admin" />
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu" className="p-1 text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderSidebarLinks(() => setMobileOpen(false))}</div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className={clsx('flex-1 flex flex-col min-w-0 min-h-screen transition-all', collapsed ? 'lg:pl-[70px]' : 'lg:pl-60')}>
        <header className="sticky top-0 z-30 h-[64px] bg-white border-b border-[#D5E0DE] px-4 md:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open admin menu" className="lg:hidden p-2 rounded-lg hover:bg-[#EDF3F2]">
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs font-semibold text-[#3B5259]">
              Operations Console <span className="text-[#B7C8C5] mx-1.5">/</span>
              <span className="text-[#0E4D5C] font-bold">{NAV_ITEMS.find((i) => i.href === pathname)?.label || 'Workspace'}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge tone="forest">{(verifiedRole || user?.role || 'staff').replace('_', ' ')}</Badge>
            <Link href="/dashboard" className="hidden sm:inline-block text-xs font-semibold text-[#3B5259] hover:text-[#0E4D5C]">
              Farmer App ↗
            </Link>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-[1500px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
