'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Bell, MapPin, Check, Loader2 } from 'lucide-react';
import { Sidebar } from '@/components/dashboard/Sidebar';
import { FarmerProvider, useFarmerContext } from '@/components/dashboard/FarmerContext';
import { LanguageSwitcher } from '@/components/features/LanguageSwitcher';
import { KisanAIWidget } from '@/components/chat/KisanAIWidget';
import { SatyamLogo } from '@/components/brand/SatyamLogo';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchProfile } from '@/store/authSlice';
import { apiService } from '@/services/apiService';

const emptySubscribe = () => () => {};

function DashboardTopBar() {
  const { t } = useTranslation();
  const { farms, selectedFarmId, setSelectedFarmId, notifications, unreadCount, reloadNotifications } =
    useFarmerContext();
  const { user } = useAppSelector((state) => state.auth);
  const [notifOpen, setNotifOpen] = useState(false);

  const handleMarkAll = async () => {
    await apiService.markAllNotificationsRead().catch(() => {});
    reloadNotifications();
  };

  const handleMarkOne = async (id: string) => {
    await apiService.markNotificationRead(id).catch(() => {});
    reloadNotifications();
  };

  return (
    <header className="sticky top-0 z-30 h-[64px] bg-[#F3F6F5]/95 backdrop-blur-md border-b border-[#CAD8D4] px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2.5">
      {/* Compact Mobile Brand + Farm Selector */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <div className="lg:hidden shrink-0">
          <SatyamLogo variant="symbol" size={30} href="/dashboard" priority />
        </div>
        <MapPin className="w-4 h-4 text-[#0E4D5C] shrink-0 hidden sm:block" />
        <label htmlFor="global-farm-select" className="sr-only">
          {t('dashboard.selectFarm', 'Select active farm')}
        </label>
        {farms.length > 0 ? (
          <select
            id="global-farm-select"
            value={selectedFarmId}
            onChange={(e) => setSelectedFarmId(e.target.value)}
            className="min-h-[38px] w-full max-w-[138px] sm:max-w-[260px] px-2.5 sm:px-3 rounded-[8px] bg-white border border-[#9CB3AD] text-xs sm:text-sm font-semibold text-[#172D32] truncate focus:outline-none focus:border-[#0E4D5C]"
          >
            {farms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name || 'Unnamed Farm'} {f.cropType ? `(${f.cropType})` : ''}
              </option>
            ))}
          </select>
        ) : (
          <Link
            href="/dashboard/farms"
            className="text-xs sm:text-sm font-semibold text-[#0E4D5C] hover:underline truncate"
          >
            {t('dashboard.addFirstFarm', '+ Add your first farm')}
          </Link>
        )}
      </div>

      {/* Right utility actions (strictly farmer-only — no admin links) */}
      <div className="flex items-center gap-2 shrink-0">
        <LanguageSwitcher compact />

        {/* Notifications Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen(!notifOpen)}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative w-10 h-10 rounded-[9px] bg-white border border-[#CAD8D4] flex items-center justify-center text-[#496168] hover:text-[#0E4D5C] hover:bg-[#EAF1EF] cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B42318] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
              <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm bg-white border border-[#CAD8D4] rounded-[12px] shadow-xl z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-[#EAF1EF] flex items-center justify-between">
                  <span className="text-sm font-bold text-[#172D32]">Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAll}
                      className="text-xs font-semibold text-[#0E4D5C] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-[#EAF1EF]">
                  {notifications.length === 0 ? (
                    <p className="p-6 text-center text-xs text-[#496168]">No notifications yet.</p>
                  ) : (
                    notifications.slice(0, 10).map((n) => (
                      <div
                        key={n.id}
                        className={`px-4 py-3 text-xs ${n.readAt ? 'bg-white' : 'bg-[#EAF1EF]/60'}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-[#172D32]">{n.title}</p>
                          {!n.readAt && (
                            <button
                              type="button"
                              onClick={() => handleMarkOne(n.id)}
                              className="text-[10px] text-[#237A3B] font-semibold hover:underline shrink-0 cursor-pointer"
                            >
                              Mark read
                            </button>
                          )}
                        </div>
                        <p className="text-[#496168] mt-1 leading-relaxed">{n.body}</p>
                        <span className="text-[10px] text-[#536B72] block mt-1">
                          {new Date(n.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <Link
          href="/dashboard/settings"
          className="hidden md:inline-flex items-center gap-2 pl-1 pr-3 py-1 min-h-[40px] rounded-[9px] bg-white border border-[#CAD8D4] hover:border-[#0E4D5C] text-xs font-semibold text-[#172D32]"
        >
          <span className="w-7 h-7 rounded-[7px] bg-[#0E4D5C] text-white flex items-center justify-center font-bold">
            {(user?.name || 'F').charAt(0).toUpperCase()}
          </span>
          <span className="max-w-[110px] truncate">{user?.name || t('dashboard.nav.settings', 'Settings')}</span>
        </Link>
      </div>
    </header>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  useEffect(() => {
    if (!mounted) return;
    if (!isAuthenticated && !isLoading) {
      router.replace('/login');
    } else if (isAuthenticated && !user) {
      dispatch(fetchProfile());
    }
  }, [isAuthenticated, isLoading, user, dispatch, router, mounted]);

  if (!mounted || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F7F9F7] flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm font-medium text-[#3B5259]">
          <Loader2 className="w-5 h-5 animate-spin text-[#0E4D5C]" /> Loading workspace...
        </div>
      </div>
    );
  }

  const isChatRoute = pathname === '/dashboard/crop-ai' || pathname === '/dashboard/chat';

  return (
    <FarmerProvider>
      <div className="min-h-screen bg-[#F7F9F7] flex">
        <Sidebar />
        <div className="flex-1 lg:pl-64 flex flex-col min-w-0 min-h-screen">
          <DashboardTopBar />
          <main className="flex-1 pb-24 lg:pb-8">{children}</main>
        </div>
        {!isChatRoute && (
          <div className="hidden lg:block">
            <KisanAIWidget />
          </div>
        )}
      </div>
    </FarmerProvider>
  );
}
