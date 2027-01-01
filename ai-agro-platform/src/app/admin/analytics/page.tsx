'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { RefreshCw, FileSpreadsheet, Download } from 'lucide-react';
import { apiService } from '@/services/apiService';
import { downloadBlob } from '@/lib/browserUtils';
import {
  PageHeader, DSCard, DSCardHeader, DSCardContent, DSButton, StatCard, Select, Input, InfoBanner, ErrorBanner, LoadingSkeleton, useToast,
} from '@/components/ui/primitives';

interface AnalyticsPayload {
  generatedAt: string;
  previousPeriod?: {
    days: number;
    from: string;
    to: string;
    newUsers: number;
    totalScans: number;
    trackedEvents: number;
    yieldEstimatorSaves: number;
    calendarEventsCreated: number;
  };
  definitions: { activeUsers: string; scanCompletionRate: string; observedVsConfirmed: string };
  userAnalytics: {
    newUsers: number;
    dau: number;
    wau: number;
    mau: number;
    registrationsTrend: Array<{ date: string; count: number }>;
    byLanguage: Array<{ language: string; count: number }>;
    byRegion: Array<{ state: string; count: number }>;
  };
  agriculturalAnalytics: {
    activeFarms: number;
    mappedFarmsCount?: number;
    totalScans: number;
    scanCompletionRatePercent: number | null;
    yieldEstimatorSaves: number;
    calendarEventsCreated: number;
    scanTrend: Array<{ date: string; count: number }>;
    byCrop: Array<{ crop: string; count: number }>;
    predictedDiseases: Array<{ disease: string; count: number }>;
  };
  productAnalytics: {
    trackedEvents: number;
    voiceFailures?: number;
    mapBoundarySaves?: number;
    farmSyncOk?: number;
    farmSyncFailures?: number;
    yieldRecalculations?: number;
    featureUsage: Array<{ feature: string; count: number }>;
  };
  integrationAvailability?: {
    weather: string;
    market: string;
    ai: string;
    storage: string;
    sms: string;
  };
  systemAnalytics: {
    totalRequests: number;
    errorRatePercent: number;
    avgLatencyMs: number;
    p95LatencyMs: number;
  };
}

const COLORS = ['#0E4D5C', '#237A3B', '#3FA34D', '#D9A441', '#1D74A8', '#496168'];

function csvCell(v: unknown): string {
  const s = String(v ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function formatComparison(current: number, previous: number | undefined, days: string): string {
  if (typeof previous !== 'number') return `vs prior ${days}d: unavailable`;
  if (previous === 0) return current > 0 ? `+${current} (no prior ${days}d baseline)` : `0 vs 0 in prior ${days}d`;
  const diff = current - previous;
  const pct = Number(((diff / previous) * 100).toFixed(1));
  return `${diff >= 0 ? '+' : ''}${diff} (${pct >= 0 ? '+' : ''}${pct}% vs prior ${days}d)`;
}

export default function AdminAnalyticsPage() {
  const { notify } = useToast();
  const [days, setDays] = useState('30');
  const [region, setRegion] = useState('');
  const [crop, setCrop] = useState('');
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const exportSnapshotCsv = () => {
    if (!data) return;
    setExportingCsv(true);
    try {
      const rows: unknown[][] = [
        ['Section', 'Metric', 'Value', 'Previous Period', 'Window / Filter'],
        ['Users', 'New Users', data.userAnalytics.newUsers, data.previousPeriod?.newUsers ?? '', `${days}d | region=${region || 'ALL'} | crop=${crop || 'ALL'}`],
        ['Users', 'DAU', data.userAnalytics.dau, '', '24h'],
        ['Users', 'WAU', data.userAnalytics.wau, '', '7d'],
        ['Users', 'MAU', data.userAnalytics.mau, '', '30d'],
        ['Agriculture', 'Active Farms', data.agriculturalAnalytics.activeFarms, '', `${days}d`],
        ['Agriculture', 'Total Scans', data.agriculturalAnalytics.totalScans, data.previousPeriod?.totalScans ?? '', `${days}d`],
        ['Agriculture', 'Scan Completion Rate (%)', data.agriculturalAnalytics.scanCompletionRatePercent ?? '', '', `${days}d`],
        ['Agriculture', 'Yield Estimates Saved', data.agriculturalAnalytics.yieldEstimatorSaves, data.previousPeriod?.yieldEstimatorSaves ?? '', `${days}d`],
        ['Agriculture', 'Calendar Events Created', data.agriculturalAnalytics.calendarEventsCreated, data.previousPeriod?.calendarEventsCreated ?? '', `${days}d`],
        ['Product', 'Tracked Events', data.productAnalytics.trackedEvents, data.previousPeriod?.trackedEvents ?? '', `${days}d`],
        ['System', 'API Requests', data.systemAnalytics.totalRequests, '', 'runtime'],
        ['System', 'Error Rate (%)', data.systemAnalytics.errorRatePercent, '', 'runtime'],
        ['System', 'Avg Latency (ms)', data.systemAnalytics.avgLatencyMs, '', 'runtime'],
        ['System', 'P95 Latency (ms)', data.systemAnalytics.p95LatencyMs, '', 'runtime'],
        ...data.agriculturalAnalytics.byCrop.map((c) => ['Crop Scans', c.crop, c.count, '', `${days}d`]),
        ...data.userAnalytics.byRegion.map((r) => ['Region Users', r.state, r.count, '', `${days}d`]),
      ];
      const csv = `\uFEFF${rows.map((r) => r.map(csvCell).join(',')).join('\r\n')}`;
      const ok = downloadBlob(
        new Blob([csv], { type: 'text/csv;charset=utf-8' }),
        `satyam-analytics-${days}d-${new Date().toISOString().slice(0, 10)}.csv`
      );
      notify(ok ? 'Analytics CSV downloaded.' : 'Could not download CSV file.', ok ? 'success' : 'error');
    } finally {
      setExportingCsv(false);
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await apiService.getAdminAnalytics({ days, region: region || undefined, crop: crop || undefined })) as AnalyticsPayload;
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [days, region, crop]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics & Business Intelligence"
        description="Real database records and runtime telemetry across user growth, agriculture activity, product usage, and system health."
        actions={
          <>
            <DSButton size="sm" variant="outline" onClick={load}><RefreshCw className="w-4 h-4" /> Refresh</DSButton>
            <DSButton size="sm" variant="outline" onClick={exportSnapshotCsv} disabled={!data || exportingCsv} loading={exportingCsv}>
              <Download className="w-4 h-4" /> Export CSV
            </DSButton>
            <Link href="/admin/reports"><DSButton size="sm"><FileSpreadsheet className="w-4 h-4" /> Export Center</DSButton></Link>
          </>
        }
      />

      <DSCard>
        <DSCardContent className="grid sm:grid-cols-3 gap-3">
          <Select aria-label="Time window" value={days} onChange={(e) => setDays(e.target.value)}>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last 12 months</option>
          </Select>
          <Input aria-label="Region filter" value={region} onChange={(e) => setRegion(e.target.value)} placeholder="Filter state / region..." />
          <Input aria-label="Crop filter" value={crop} onChange={(e) => setCrop(e.target.value)} placeholder="Filter crop..." />
        </DSCardContent>
      </DSCard>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading && !data ? (
        <div className="grid sm:grid-cols-4 gap-4">{[1, 2, 3, 4].map((i) => <LoadingSkeleton key={i} className="h-28" />)}</div>
      ) : data && (
        <>
          <InfoBanner tone="info">
            <strong>Metric Definitions:</strong> {data.definitions.activeUsers} | {data.definitions.scanCompletionRate} | {data.definitions.observedVsConfirmed}
          </InfoBanner>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="DAU / WAU / MAU"
              value={`${data.userAnalytics.dau} / ${data.userAnalytics.wau} / ${data.userAnalytics.mau}`}
              sublabel={`+${data.userAnalytics.newUsers} new users · ${formatComparison(data.userAnalytics.newUsers, data.previousPeriod?.newUsers, days)}`}
            />
            <StatCard
              label="Scan Completion Rate"
              value={data.agriculturalAnalytics.scanCompletionRatePercent != null ? `${data.agriculturalAnalytics.scanCompletionRatePercent}%` : '—'}
              sublabel={`${data.agriculturalAnalytics.totalScans} scans · ${formatComparison(data.agriculturalAnalytics.totalScans, data.previousPeriod?.totalScans, days)}`}
              tone="info"
            />
            <StatCard
              label="Product Events"
              value={data.productAnalytics.trackedEvents}
              sublabel={`${formatComparison(data.productAnalytics.trackedEvents, data.previousPeriod?.trackedEvents, days)}`}
              tone="amber"
            />
            <StatCard label="API Latency (Avg / P95)" value={`${data.systemAnalytics.avgLatencyMs} / ${data.systemAnalytics.p95LatencyMs} ms`} sublabel={`Error rate: ${data.systemAnalytics.errorRatePercent}% (${data.systemAnalytics.totalRequests} req)`} />
          </div>

          {/* Operational Monitoring: Mapping, Voice, Sync, Yield & Integrations */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <StatCard label="Mapped Boundaries" value={data.agriculturalAnalytics.mappedFarmsCount ?? 0} sublabel={`${data.productAnalytics.mapBoundarySaves ?? 0} saved in window`} />
            <StatCard label="Voice Failures" value={data.productAnalytics.voiceFailures ?? 0} sublabel="In selected window" tone={(data.productAnalytics.voiceFailures ?? 0) > 0 ? 'amber' : 'sage'} />
            <StatCard label="Farm Record Syncs" value={`${data.productAnalytics.farmSyncOk ?? 0} ok`} sublabel={`${data.productAnalytics.farmSyncFailures ?? 0} failed`} tone={(data.productAnalytics.farmSyncFailures ?? 0) > 0 ? 'danger' : 'sage'} />
            <StatCard label="Yield Recalculations" value={data.productAnalytics.yieldRecalculations ?? 0} sublabel="Saved recalculations" tone="info" />
            <StatCard
              label="Integrations"
              value={data.integrationAvailability?.weather === 'configured' ? 'Partial/Live' : 'Degraded'}
              sublabel={`Weather: ${data.integrationAvailability?.weather ?? '—'} · Market: ${data.integrationAvailability?.market ?? '—'} · AI: ${data.integrationAvailability?.ai ?? '—'}`}
              tone={data.integrationAvailability?.weather === 'configured' && data.integrationAvailability?.market === 'configured' ? 'sage' : 'amber'}
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <DSCard>
              <DSCardHeader><h2 className="text-sm font-bold">Registration & Scan Trends</h2></DSCardHeader>
              <DSCardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.userAnalytics.registrationsTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DCE7E4" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" name="Registrations" stroke="#0E4D5C" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </DSCardContent>
            </DSCard>

            <DSCard>
              <DSCardHeader><h2 className="text-sm font-bold">Scan Volume by Crop</h2></DSCardHeader>
              <DSCardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.agriculturalAnalytics.byCrop}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DCE7E4" vertical={false} />
                    <XAxis dataKey="crop" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#237A3B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </DSCardContent>
            </DSCard>

            <DSCard>
              <DSCardHeader><h2 className="text-sm font-bold">Language Distribution</h2></DSCardHeader>
              <DSCardContent className="h-64 flex items-center justify-center">
                {data.userAnalytics.byLanguage.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={data.userAnalytics.byLanguage} dataKey="count" nameKey="language" outerRadius={80} label>
                        {data.userAnalytics.byLanguage.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : <p className="text-xs text-[#536B72]">No language distribution data.</p>}
              </DSCardContent>
            </DSCard>

            <DSCard>
              <DSCardHeader><h2 className="text-sm font-bold">Feature Usage Events</h2></DSCardHeader>
              <DSCardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.productAnalytics.featureUsage} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#DCE7E4" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                    <YAxis type="category" dataKey="feature" tick={{ fontSize: 10 }} width={120} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#C26B2B" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </DSCardContent>
            </DSCard>
          </div>
          <p className="text-[11px] text-[#536B72] text-right">Generated at {new Date(data.generatedAt).toLocaleString()}</p>

          {/* Accessible Data Tables for Screen Readers & Keyboard Users */}
          <DSCard>
            <DSCardContent>
              <details className="text-xs">
                <summary className="cursor-pointer font-bold text-[#0E4D5C]">View Accessible Data Tables</summary>
                <div className="grid md:grid-cols-2 gap-6 mt-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border border-[#CAD8D4]">
                      <caption className="text-left font-bold text-[#172D32] mb-1">Language Usage</caption>
                      <thead className="bg-[#EAF1EF]"><tr><th className="p-2">Language</th><th className="p-2">Users</th></tr></thead>
                      <tbody>{data.userAnalytics.byLanguage.map((r) => <tr key={r.language} className="border-t border-[#CAD8D4]"><td className="p-2 uppercase">{r.language}</td><td className="p-2 tabular-nums">{r.count}</td></tr>)}</tbody>
                    </table>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border border-[#CAD8D4]">
                      <caption className="text-left font-bold text-[#172D32] mb-1">Crop Scan Volume</caption>
                      <thead className="bg-[#EAF1EF]"><tr><th className="p-2">Crop</th><th className="p-2">Scans</th></tr></thead>
                      <tbody>{data.agriculturalAnalytics.byCrop.map((r) => <tr key={r.crop} className="border-t border-[#CAD8D4]"><td className="p-2">{r.crop}</td><td className="p-2 tabular-nums">{r.count}</td></tr>)}</tbody>
                    </table>
                  </div>
                </div>
              </details>
            </DSCardContent>
          </DSCard>
        </>
      )}
    </div>
  );
}
