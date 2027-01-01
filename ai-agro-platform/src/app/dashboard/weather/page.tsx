'use client';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  CloudSun,
  Droplets,
  Wind,
  Thermometer,
  RefreshCw,
  AlertTriangle,
  Sparkles,
  MapPin,
} from 'lucide-react';
import Link from 'next/link';
import { useAppSelector } from '@/store/hooks';
import { useFarmerContext } from '@/components/dashboard/FarmerContext';
import { useWeatherBundle } from '@/hooks/useLiveFeeds';
import {
  PageHeader,
  DSCard,
  DSCardHeader,
  DSCardContent,
  DSButton,
  DataStatusBadge,
  Badge,
  InfoBanner,
  ErrorBanner,
  EmptyState,
  LoadingSkeleton,
} from '@/components/ui/primitives';

export default function WeatherPage() {
  const { user } = useAppSelector((state) => state.auth);
  const { selectedFarm } = useFarmerContext();
  const { data, loading, error, reload } = useWeatherBundle(
    selectedFarm?.latitude,
    selectedFarm?.longitude
  );

  const convertTemp = (c: number | null | undefined) => {
    if (c == null) return '--';
    return user?.tempUnit === 'F' ? `${Math.round((c * 9) / 5 + 32)}°F` : `${Math.round(c)}°C`;
  };

  const chartData = (data?.forecast || []).map((d) => ({
    day: new Date(d.date).toLocaleDateString('default', { weekday: 'short', day: 'numeric' }),
    max: user?.tempUnit === 'F' ? Math.round((d.tempMax * 9) / 5 + 32) : d.tempMax,
    min: user?.tempUnit === 'F' ? Math.round((d.tempMin * 9) / 5 + 32) : d.tempMin,
    rainMm: d.precipitation,
    rainProb: d.precipProbability,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Weather Intelligence' }]}
        title="Weather Intelligence"
        description={
          selectedFarm
            ? `Provider forecast for ${selectedFarm.name} (${selectedFarm.latitude?.toFixed(2) ?? 'default'}, ${selectedFarm.longitude?.toFixed(2) ?? 'default'}).`
            : 'Using default reference coordinates (Pune). Register a farm plot to view your exact farm forecast.'
        }
        actions={
          <>
            <DataStatusBadge status={loading ? 'cache' : data?.source} />
            <DSButton size="sm" variant="outline" onClick={reload}>
              <RefreshCw className="w-4 h-4" /> Refresh
            </DSButton>
          </>
        }
      />

      {!selectedFarm?.latitude && (
        <InfoBanner tone="info">
          No farm GPS coordinates selected. Showing regional fallback coordinates.{' '}
          <Link href="/dashboard/farms" className="font-bold underline">Pin your farm location</Link> for localized forecasts.
        </InfoBanner>
      )}

      {error && <ErrorBanner message={error.message} onRetry={reload} />}

      {loading ? (
        <div className="grid md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <LoadingSkeleton key={i} className="h-28" />)}
        </div>
      ) : data?.source === 'unconfigured' ? (
        <EmptyState
          icon={<CloudSun className="w-6 h-6" />}
          title="Live weather feed unavailable"
          description="Live forecasts are not currently connected for this workspace. Please try again later or check local weather advisories before spraying."
        />
      ) : (
        <>
          <div className="flex items-center justify-between flex-wrap gap-2 text-xs text-[#536B72]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#237A3B]" />
              Provider: <strong className="text-[#172D32]">{data?.provider}</strong>
              {data?.current?.placeName ? ` · Station: ${data.current.placeName}` : ''}
            </span>
            <span>
              Last updated: <strong>{data?.lastUpdated ? new Date(data.lastUpdated).toLocaleString() : '—'}</strong>
            </span>
          </div>

          {/* Current Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <DSCard className="p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#536B72] uppercase">
                <span>Temperature</span><Thermometer className="w-4 h-4 text-[#C26B2B]" />
              </div>
              <p className="text-3xl font-extrabold text-[#172D32] mt-2 tabular-nums">{convertTemp(data?.current?.temperature)}</p>
              <p className="text-xs text-[#536B72] mt-1 capitalize">{data?.current?.condition}</p>
            </DSCard>
            <DSCard className="p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#536B72] uppercase">
                <span>Feels Like</span><CloudSun className="w-4 h-4 text-[#237A3B]" />
              </div>
              <p className="text-3xl font-extrabold text-[#172D32] mt-2 tabular-nums">{convertTemp(data?.current?.feelsLike)}</p>
              <p className="text-xs text-[#536B72] mt-1">Apparent surface temperature</p>
            </DSCard>
            <DSCard className="p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#536B72] uppercase">
                <span>Humidity</span><Droplets className="w-4 h-4 text-[#1D74A8]" />
              </div>
              <p className="text-3xl font-extrabold text-[#172D32] mt-2 tabular-nums">{data?.current?.humidity ?? '--'}%</p>
              <p className="text-xs text-[#536B72] mt-1">Rain (1h): {data?.current?.precipitation ?? 0} mm</p>
            </DSCard>
            <DSCard className="p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#536B72] uppercase">
                <span>Wind Speed</span><Wind className="w-4 h-4 text-[#0E4D5C]" />
              </div>
              <p className="text-3xl font-extrabold text-[#172D32] mt-2 tabular-nums">{data?.current?.windSpeed ?? '--'} km/h</p>
              <p className="text-xs text-[#536B72] mt-1">Spray limit: &lt; 15 km/h</p>
            </DSCard>
          </div>

          {/* Alerts */}
          {data?.alerts && data.alerts.length > 0 && (
            <div className="space-y-2">
              {data.alerts.map((al, i) => (
                <div key={i} className="p-4 rounded-2xl bg-[#FBF3DE] border border-[#EED59B] flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-[#C26B2B] shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="text-[#172D32]">{al.title}</strong>
                      <Badge tone="amber">Forecast-derived</Badge>
                    </div>
                    <p className="text-xs text-[#6B4506] mt-0.5">{al.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid lg:grid-cols-12 gap-6">
            {/* 5-Day Provider Forecast Chart */}
            <DSCard className="lg:col-span-8">
              <DSCardHeader>
                <div>
                  <h2 className="text-base font-bold text-[#172D32]">5-Day Temperature Forecast</h2>
                  <p className="text-xs text-[#536B72]">Direct meteorological provider forecast</p>
                </div>
                <Badge tone="info">Provider Data</Badge>
              </DSCardHeader>
              <DSCardContent>
                {chartData.length > 0 ? (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#DCE7E4" vertical={false} />
                        <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#496168' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#496168' }} />
                        <Tooltip />
                        <Area type="monotone" dataKey="max" name="Max Temp" stroke="#C26B2B" fill="#FDF0E5" strokeWidth={2} />
                        <Area type="monotone" dataKey="min" name="Min Temp" stroke="#237A3B" fill="#E6F1F3" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-sm text-[#536B72] text-center py-10">No forecast series returned.</p>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mt-4">
                  {(data?.forecast || []).map((f) => (
                    <div key={f.date} className="p-3 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4] text-center text-xs">
                      <p className="font-bold text-[#172D32]">
                        {new Date(f.date).toLocaleDateString('default', { weekday: 'short', day: 'numeric' })}
                      </p>
                      <p className="text-[11px] text-[#536B72] capitalize truncate mt-0.5">{f.desc}</p>
                      <p className="font-bold text-[#0E4D5C] mt-1 tabular-nums">
                        {Math.round(f.tempMax)}° / {Math.round(f.tempMin)}°
                      </p>
                      <p className="text-[10px] text-[#1D74A8] mt-0.5 tabular-nums">Rain: {f.precipProbability}%</p>
                    </div>
                  ))}
                </div>
              </DSCardContent>
            </DSCard>

            {/* Platform-Generated Agricultural Insights (explicitly separated) */}
            <DSCard className="lg:col-span-4">
              <DSCardHeader>
                <div>
                  <h2 className="text-base font-bold text-[#172D32] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#237A3B]" /> Field Insights
                  </h2>
                  <p className="text-xs text-[#536B72]">Platform-generated guidelines</p>
                </div>
                <Badge tone="sage">Advisory</Badge>
              </DSCardHeader>
              <DSCardContent className="space-y-3">
                <div className="p-3.5 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#536B72]">Spray Window</span>
                  <p className="text-sm font-bold text-[#172D32] mt-1">{data?.spray?.status}</p>
                  <p className="text-xs text-[#496168] mt-1 leading-relaxed">{data?.spray?.recommendation}</p>
                </div>
                {(data?.insights || []).map((ins, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-white border border-[#DCE7E4]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#237A3B]">{ins.category}</span>
                    <p className="text-xs text-[#496168] mt-1 leading-relaxed">{ins.message}</p>
                  </div>
                ))}
                <p className="text-[11px] text-[#536B72] leading-relaxed">
                  Guidelines above are derived by the platform from forecast thresholds and do not replace local agronomic judgment or official IMD warnings.
                </p>
              </DSCardContent>
            </DSCard>
          </div>
        </>
      )}
    </div>
  );
}
