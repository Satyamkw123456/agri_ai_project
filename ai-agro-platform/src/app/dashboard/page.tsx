'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import {
  Camera,
  Bot,
  MapPin,
  ShoppingCart,
  CalendarDays,
  CheckCircle2,
  ArrowRight,
  Sprout,
  Droplets,
  Wind,
  FlaskConical,
  Clock,
  Activity,
} from 'lucide-react';
import { useAppSelector } from '@/store/hooks';
import { useFarmerContext } from '@/components/dashboard/FarmerContext';
import { apiService } from '@/services/apiService';
import { useWeatherBundle, type MarketPriceRecord } from '@/hooks/useLiveFeeds';
import { formatLocaleDate } from '@/utils/i18n';
import {
  DSCard,
  DSCardHeader,
  DSCardContent,
  DSButton,
  Badge,
  DataStatusBadge,
  EmptyState,
  LoadingSkeleton,
  ActionCard,
  StatusCard,
  InfoCard,
} from '@/components/ui/primitives';

interface ScanSummary {
  id: string;
  cropType: string;
  diseaseName: string;
  severity: string;
  status: string;
  createdAt: string;
}

interface CalendarItem {
  id: string;
  title: string;
  crop?: string | null;
  activityType: string;
  startAt: string;
  status: string;
  source?: string;
}

interface YieldSummary {
  id: string;
  crop: string;
  estimatedLow: number;
  estimatedHigh: number;
  unit: string;
  roiPercent?: number | null;
  isHistorical?: boolean;
  needsRecalculation?: boolean;
  recalculationReason?: string | null;
  createdAt: string;
}

interface AlertItem {
  id: string;
  title: string;
  description: string;
  severity: string;
  sourceType: string;
  sourceName?: string | null;
}

interface TimelineItem {
  id: string;
  module: string;
  action: string;
  summary: string;
  createdAt: string;
  farm?: { id: string; name: string } | null;
}

export default function DashboardHomePage() {
  const { t, i18n } = useTranslation();
  const { user } = useAppSelector((state) => state.auth);
  const { farms, selectedFarm, selectedFarmId, farmsLoading } = useFarmerContext();
  const { data: weather, loading: weatherLoading } = useWeatherBundle(
    selectedFarm?.latitude,
    selectedFarm?.longitude
  );

  const [scans, setScans] = useState<ScanSummary[]>([]);
  const [events, setEvents] = useState<CalendarItem[]>([]);
  const [yields, setYields] = useState<YieldSummary[]>([]);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [market, setMarket] = useState<{ prices: MarketPriceRecord[]; dataStatus: string; lastUpdated: string | null }>({
    prices: [],
    dataStatus: 'unavailable',
    lastUpdated: null,
  });
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [scanRes, calRes, yieldRes, mktRes, alertRes, tlRes] = await Promise.allSettled([
      apiService.getScanHistory({ limit: 4 }) as Promise<{ scans: ScanSummary[] }>,
      apiService.getCalendarEvents({ status: 'pending', farmId: selectedFarmId || undefined }) as Promise<{ events: CalendarItem[] }>,
      apiService.getYieldHistory() as Promise<{ estimates: YieldSummary[] }>,
      apiService.getMarketPricesMeta({ state: user?.state || undefined, limit: 5 }) as Promise<{
        prices: MarketPriceRecord[];
        dataStatus: string;
        lastUpdated: string | null;
      }>,
      apiService.getActiveAlerts(user?.state || undefined) as Promise<{ alerts: AlertItem[] }>,
      apiService.getFarmTimeline(selectedFarmId || undefined, 8) as Promise<{ activities: TimelineItem[] }>,
    ]);

    if (scanRes.status === 'fulfilled') setScans(scanRes.value.scans || []);
    if (calRes.status === 'fulfilled') setEvents((calRes.value.events || []).slice(0, 6));
    if (yieldRes.status === 'fulfilled') setYields(yieldRes.value.estimates || []);
    if (mktRes.status === 'fulfilled') {
      setMarket({
        prices: mktRes.value.prices || [],
        dataStatus: mktRes.value.dataStatus || 'unavailable',
        lastUpdated: mktRes.value.lastUpdated || null,
      });
    }
    if (alertRes.status === 'fulfilled') setAlerts(alertRes.value.alerts || []);
    if (tlRes.status === 'fulfilled') setTimeline(tlRes.value.activities || []);
    setLoading(false);
  }, [user?.state, selectedFarmId]);

  useEffect(() => {
    const id = setTimeout(() => void loadData(), 0);
    return () => clearTimeout(id);
  }, [loadData]);

  const toggleEventDone = async (ev: CalendarItem) => {
    await apiService.updateCalendarEvent(ev.id, { status: 'completed' }).catch(() => {});
    loadData();
  };

  const lang = i18n.language || 'en';
  const firstName = user?.name?.split(' ')[0] || 'Farmer';
  const todayIso = new Date().toISOString().slice(0, 10);
  const todayTasks = events.filter((e) => new Date(e.startAt).toISOString().slice(0, 10) <= todayIso);
  const upcomingTasks = events.filter((e) => new Date(e.startAt).toISOString().slice(0, 10) > todayIso);

  const activeEstimate = yields.find((y) => !y.isHistorical && (!selectedFarmId || true)) || yields[0] || null;
  const recalcFlagged = yields.find((y) => !y.isHistorical && y.needsRecalculation);

  const tempVal = weather?.current?.temperature;
  const displayTemp =
    tempVal == null
      ? '--'
      : user?.tempUnit === 'F'
        ? `${Math.round((tempVal * 9) / 5 + 32)}°F`
        : `${Math.round(tempVal)}°C`;

  const quickActions = [
    { label: t('dashboard.quickActions.scanCrop', 'Scan Crop'), href: '/dashboard/disease-detect', icon: Camera },
    { label: t('dashboard.quickActions.addTask', 'Add Task'), href: '/dashboard/calendar', icon: CalendarDays },
    { label: t('dashboard.quickActions.askAi', 'Ask Kisan AI'), href: '/dashboard/crop-ai', icon: Bot },
    { label: t('dashboard.quickActions.recordIrrigation', 'Record Irrigation'), href: '/dashboard/farms?tab=irrigation', icon: Droplets },
    { label: t('dashboard.quickActions.recordFertilizer', 'Record Fertilizer'), href: '/dashboard/farms?tab=fertilizer', icon: FlaskConical },
    { label: t('dashboard.quickActions.viewMap', 'View Farm Map'), href: '/dashboard/farms', icon: MapPin },
  ];

  const isBrandNewUser =
    !loading && !farmsLoading && farms.length === 0 && scans.length === 0 && events.length === 0;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-5 sm:py-6 space-y-6 satyam-screen-enter">
      {/* Unverified email honest notice */}
      {user?.email && user.emailVerified === false && (
        <StatusCard
          tone="amber"
          title={t('onboarding.ready.emailStatusLabel', 'Email status')}
          statusLabel={t('onboarding.ready.unverified', 'Pending verification')}
          description={t('onboarding.verify.unverifiedNote', 'Your email address will stay marked unverified until a real code is verified.')}
          action={
            <Link href="/dashboard/settings">
              <DSButton size="sm" variant="outline">{t('dashboard.nav.settings', 'Settings')}</DSButton>
            </Link>
          }
        />
      )}

      {/* Top Daily Briefing Header */}
      <section className="rounded-[16px] bg-[#0E4D5C] border border-[#0D3B46] text-white p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#7CE063]">
            {t('dashboard.workspaceLabel', 'Farmer Workspace')} · {formatLocaleDate(new Date(), lang, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {t('dashboard.welcome', { name: firstName, defaultValue: `Namaste, ${firstName}` })}
          </h1>
          <p className="text-sm text-[#D6E9ED] flex items-center gap-1.5 flex-wrap">
            <MapPin className="w-4 h-4 text-[#7CE063] shrink-0" />
            {selectedFarm ? (
              <span>
                <strong>{selectedFarm.name}</strong>
                {selectedFarm.cropType ? ` · ${selectedFarm.cropType}` : ''}
                {selectedFarm.area ? ` · ${selectedFarm.area} ${selectedFarm.areaUnit || 'acres'}` : ''}
              </span>
            ) : (
              <span>{[user?.district, user?.state].filter(Boolean).join(', ') || t('dashboard.empty.noFarms', 'No farm selected')}</span>
            )}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Weather Pill Card */}
          <Link
            href="/dashboard/weather"
            className="bg-white/10 hover:bg-white/15 border border-white/20 rounded-[12px] p-3.5 sm:min-w-[230px] transition-colors"
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#CBE4EB]">
                {t('dashboard.weatherSnapshot', 'Weather Snapshot')}
              </span>
              <DataStatusBadge status={weatherLoading ? 'cache' : weather?.source} />
            </div>
            {weatherLoading ? (
              <div className="h-9 bg-white/10 rounded animate-pulse" />
            ) : !weather || weather.source === 'unconfigured' || tempVal == null ? (
              <p className="text-xs text-[#D6E9ED]">{t('common.unavailable', 'Unavailable')}</p>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-2xl font-extrabold tabular-nums">{displayTemp}</div>
                  <div className="text-[11px] text-[#D6E9ED] capitalize truncate max-w-[120px]">{weather.current.condition}</div>
                </div>
                <div className="text-[11px] text-[#D6E9ED] space-y-0.5">
                  <div className="flex items-center gap-1"><Droplets className="w-3 h-3 text-[#7CE063]" /> {weather.current.humidity ?? '--'}%</div>
                  <div className="flex items-center gap-1"><Wind className="w-3 h-3 text-[#7CE063]" /> {weather.current.windSpeed ?? '--'} km/h</div>
                </div>
              </div>
            )}
          </Link>

          <Link href="/dashboard/disease-detect" className="shrink-0">
            <DSButton variant="secondary" size="lg" className="w-full sm:w-auto">
              <Camera className="w-4 h-4" /> {t('dashboard.quickActions.scanCrop', 'Scan Crop')}
            </DSButton>
          </Link>
        </div>
      </section>

      {/* Quick Actions — responsive 2x3 / 3x2 / 6x1 with zero label truncation */}
      <div className="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-6 gap-2.5">
        {quickActions.map((qa) => {
          const Icon = qa.icon;
          return (
            <Link
              key={qa.href + qa.label}
              href={qa.href}
              className="flex items-center gap-2.5 px-3.5 min-h-[48px] rounded-[10px] bg-white border border-[#CAD8D4] hover:border-[#0E4D5C] hover:bg-[#F5FAFA] text-xs sm:text-[13px] font-semibold text-[#172D32] satyam-card-press"
            >
              <Icon className="w-4 h-4 text-[#0E4D5C] shrink-0" />
              <span className="truncate">{qa.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Connected Yield Recalculation Warning */}
      {recalcFlagged && (
        <StatusCard
          tone="amber"
          title={`${t('dashboard.needsRecalc', 'Needs Recalculation')}: ${recalcFlagged.crop}`}
          statusLabel="Review Input"
          description={recalcFlagged.recalculationReason || 'Farm records changed since this estimate was saved.'}
          action={
            <Link href="/dashboard/yield">
              <DSButton size="sm" variant="primary">Review Estimate</DSButton>
            </Link>
          }
        />
      )}

      {/* Published Platform Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.slice(0, 2).map((alert) => (
            <StatusCard
              key={alert.id}
              tone={alert.sourceType === 'official_warning' ? 'danger' : 'amber'}
              title={alert.title}
              statusLabel={alert.sourceType === 'official_warning' ? 'Official Warning' : 'Advisory'}
              description={alert.description}
            />
          ))}
        </div>
      )}

      {/* Onboarding for brand-new farmers */}
      {isBrandNewUser && (
        <ActionCard
          icon={<Sprout className="w-5 h-5" />}
          title={t('dashboard.empty.noFarms', 'No farms registered yet')}
          description={t('dashboard.empty.noFarmsDesc', 'Add your first field plot so weather, records, and advisories use your real farm details.')}
          action={
            <div className="flex flex-wrap gap-2">
              <Link href="/dashboard/farms"><DSButton size="sm"><MapPin className="w-4 h-4" /> {t('farms.controls.saveFarm', 'Add Farm')}</DSButton></Link>
              <Link href="/dashboard/calendar"><DSButton size="sm" variant="outline"><CalendarDays className="w-4 h-4" /> {t('dashboard.quickActions.addTask', 'Add Task')}</DSButton></Link>
            </div>
          }
        />
      )}

      {/* Priority Grid: Today's Tasks + Selected Farm Summary + Weather */}
      <div className="grid lg:grid-cols-12 gap-5">
        <DSCard className="lg:col-span-7 flex flex-col">
          <DSCardHeader>
            <div>
              <h2 className="text-base font-bold text-[#172D32]">
                {todayTasks.length > 0 ? t('dashboard.todayTasks', "Today's Tasks") : t('dashboard.upcomingTasks', 'Upcoming Tasks')}
              </h2>
              <p className="text-xs text-[#496168]">
                {todayTasks.length} due · {upcomingTasks.length} upcoming
              </p>
            </div>
            <Link href="/dashboard/calendar" className="text-xs font-semibold text-[#0E4D5C] hover:underline inline-flex items-center gap-1">
              {t('dashboard.nav.calendar', 'Calendar')} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </DSCardHeader>
          <DSCardContent className="flex-1">
            {loading ? (
              <div className="space-y-3"><LoadingSkeleton className="h-12" /><LoadingSkeleton className="h-12" /></div>
            ) : events.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="w-5 h-5" />}
                title={t('dashboard.empty.noTasks', 'No upcoming tasks scheduled')}
                description={t('dashboard.empty.noTasksDesc', 'Create irrigation, sowing, fertilizer, or harvest reminders — or speak a task using voice.')}
                action={<Link href="/dashboard/calendar"><DSButton size="sm">{t('dashboard.quickActions.addTask', 'Add Task')}</DSButton></Link>}
              />
            ) : (
              <ul className="divide-y divide-[#EAF1EF]">
                {events.map((ev) => {
                  const overdue = new Date(ev.startAt).toISOString().slice(0, 10) < todayIso;
                  return (
                    <li key={ev.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleEventDone(ev)}
                          aria-label={`Mark "${ev.title}" complete`}
                          className="mt-0.5 w-6 h-6 rounded-[6px] border-2 border-[#9CB3AD] hover:border-[#0E4D5C] hover:bg-[#EAF1EF] flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-transparent hover:text-[#0E4D5C]" />
                        </button>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#172D32] truncate">{ev.title}</p>
                          <p className="text-xs text-[#496168]">
                            {formatLocaleDate(ev.startAt, lang)} · <span className="capitalize">{ev.activityType.replace('_', ' ')}</span>
                            {ev.crop ? ` · ${ev.crop}` : ''}
                            {ev.source === 'voice' ? ' · Voice' : ''}
                          </p>
                        </div>
                      </div>
                      <Badge tone={overdue ? 'danger' : 'amber'}>{overdue ? 'Due' : 'Pending'}</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </DSCardContent>
        </DSCard>

        {/* Selected Farm Summary + Yield Status */}
        <div className="lg:col-span-5 space-y-5">
          <InfoCard
            title={t('dashboard.selectedFarmSummary', 'Selected Farm Summary')}
            badge={selectedFarm?.cropType ? <Badge tone="sage">{selectedFarm.cropType}</Badge> : undefined}
            primary={selectedFarm ? selectedFarm.name || 'Unnamed Plot' : `${farms.length} farm(s)`}
            details={
              selectedFarm ? (
                <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                  <div className="p-2.5 rounded-[8px] bg-[#F3F6F5] border border-[#CAD8D4]">
                    <span className="block text-[10px] font-semibold uppercase text-[#496168]">Area</span>
                    <span className="text-xs font-bold text-[#172D32] tabular-nums">
                      {selectedFarm.area != null ? `${selectedFarm.area} ${selectedFarm.areaUnit || 'ac'}` : '—'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-[8px] bg-[#F3F6F5] border border-[#CAD8D4]">
                    <span className="block text-[10px] font-semibold uppercase text-[#496168]">Scans</span>
                    <span className="text-xs font-bold text-[#172D32] tabular-nums">{selectedFarm._count?.scans ?? 0}</span>
                  </div>
                  <div className="p-2.5 rounded-[8px] bg-[#F3F6F5] border border-[#CAD8D4]">
                    <span className="block text-[10px] font-semibold uppercase text-[#496168]">Tasks</span>
                    <span className="text-xs font-bold text-[#172D32] tabular-nums">{selectedFarm._count?.calendarEvents ?? 0}</span>
                  </div>
                </div>
              ) : (
                <p>{t('dashboard.empty.noFarmsDesc', 'Add your first field plot to connect records.')}</p>
              )
            }
          >
            <Link href="/dashboard/farms" className="text-xs font-semibold text-[#0E4D5C] hover:underline inline-flex items-center gap-1">
              {t('dashboard.quickActions.viewMap', 'View Farm Map')} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </InfoCard>

          <InfoCard
            title={t('dashboard.yieldStatus', 'Yield Estimate Status')}
            badge={
              activeEstimate?.needsRecalculation ? (
                <Badge tone="amber">{t('dashboard.needsRecalc', 'Needs Recalculation')}</Badge>
              ) : activeEstimate ? (
                <Badge tone="sage">Saved</Badge>
              ) : undefined
            }
            primary={
              activeEstimate
                ? `${activeEstimate.estimatedLow}–${activeEstimate.estimatedHigh} ${activeEstimate.unit}`
                : 'No estimate saved'
            }
            details={
              activeEstimate
                ? `${activeEstimate.crop}${activeEstimate.roiPercent != null ? ` · Est. ROI ${activeEstimate.roiPercent}%` : ''}`
                : 'Calculate a planning range from your crop and farm area.'
            }
          >
            <Link href="/dashboard/yield" className="text-xs font-semibold text-[#0E4D5C] hover:underline inline-flex items-center gap-1">
              {t('dashboard.nav.yield', 'Yield Estimator')} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </InfoCard>
        </div>
      </div>

      {/* Bottom Row: Activity Timeline + Recent Scans + Market Snapshot */}
      <div className="grid lg:grid-cols-3 gap-5">
        <DSCard>
          <DSCardHeader>
            <h2 className="text-sm font-bold text-[#172D32] flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-[#0E4D5C]" /> {t('dashboard.activityTimeline', 'Farm Activity Timeline')}
            </h2>
            <Link href="/dashboard/farms?tab=timeline" className="text-xs font-semibold text-[#0E4D5C] hover:underline">
              {t('common.viewAll', 'View All')}
            </Link>
          </DSCardHeader>
          <DSCardContent>
            {loading ? (
              <LoadingSkeleton className="h-24" />
            ) : timeline.length === 0 ? (
              <EmptyState
                icon={<Clock className="w-5 h-5" />}
                title={t('dashboard.empty.noActivities', 'No recent farm records yet')}
                description={t('dashboard.empty.noActivitiesDesc', 'Soil tests, fertilizer logs, irrigation logs, and crop updates appear here.')}
              />
            ) : (
              <ul className="space-y-3">
                {timeline.slice(0, 5).map((item) => (
                  <li key={item.id} className="text-xs border-l-2 border-[#0E4D5C] pl-3 py-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold uppercase text-[10px] text-[#0E4D5C]">{item.module.replace('_', ' ')}</span>
                      <span className="text-[#536B72]">· {formatLocaleDate(item.createdAt, lang)}</span>
                    </div>
                    <p className="text-[#172D32] mt-0.5 leading-snug">{item.summary}</p>
                  </li>
                ))}
              </ul>
            )}
          </DSCardContent>
        </DSCard>

        <DSCard>
          <DSCardHeader>
            <h2 className="text-sm font-bold text-[#172D32]">{t('dashboard.recentScans', 'Recent Crop Scans')}</h2>
            <Link href="/dashboard/scan-history" className="text-xs font-semibold text-[#0E4D5C] hover:underline">
              {t('common.viewAll', 'View All')}
            </Link>
          </DSCardHeader>
          <DSCardContent>
            {loading ? (
              <LoadingSkeleton className="h-24" />
            ) : scans.length === 0 ? (
              <EmptyState
                icon={<Camera className="w-5 h-5" />}
                title={t('dashboard.empty.noScans', 'No crop scans yet')}
                description={t('dashboard.empty.noScansDesc', 'Upload a clear leaf photo to save your first check.')}
                action={<Link href="/dashboard/disease-detect"><DSButton size="sm">{t('dashboard.quickActions.scanCrop', 'Scan Crop')}</DSButton></Link>}
              />
            ) : (
              <ul className="divide-y divide-[#EAF1EF]">
                {scans.map((s) => (
                  <li key={s.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#172D32] truncate">{s.diseaseName || 'Screening'}</p>
                      <p className="text-[#496168]">{s.cropType} · {formatLocaleDate(s.createdAt, lang)}</p>
                    </div>
                    <Badge tone={s.status === 'failed' ? 'danger' : 'sage'}>{s.severity || s.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </DSCardContent>
        </DSCard>

        <DSCard className="flex flex-col">
          <DSCardHeader>
            <h2 className="text-sm font-bold text-[#172D32]">{t('dashboard.marketSnapshot', 'Market Snapshot')}</h2>
            <DataStatusBadge status={market.dataStatus} />
          </DSCardHeader>
          <DSCardContent className="flex-1 flex flex-col">
            {loading ? (
              <LoadingSkeleton className="h-24" />
            ) : market.prices.length === 0 ? (
              <EmptyState
                icon={<ShoppingCart className="w-5 h-5" />}
                title={t('common.unavailable', 'Unavailable')}
                description="No mandi rates are currently available for your region."
                action={<Link href="/dashboard/market"><DSButton size="sm" variant="outline">{t('dashboard.nav.market', 'Market Prices')}</DSButton></Link>}
              />
            ) : (
              <ul className="divide-y divide-[#EAF1EF] flex-1">
                {market.prices.slice(0, 5).map((m) => (
                  <li key={m.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#172D32] truncate">{m.crop}</p>
                      <p className="text-[#496168] truncate">{m.mandi}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-[#0E4D5C] tabular-nums">₹{m.price.toLocaleString('en-IN')}</p>
                      <p className={`text-[10px] font-semibold tabular-nums ${m.change > 0 ? 'text-[#237A3B]' : m.change < 0 ? 'text-[#B42318]' : 'text-[#496168]'}`}>
                        {m.change > 0 ? `+${m.change}%` : `${m.change}%`}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/dashboard/market" className="text-xs font-semibold text-[#0E4D5C] hover:underline mt-3 inline-flex items-center gap-1">
              {t('dashboard.nav.market', 'Market Prices')} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </DSCardContent>
        </DSCard>
      </div>
    </div>
  );
}
