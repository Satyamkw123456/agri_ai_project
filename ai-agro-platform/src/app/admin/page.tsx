'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import {
  Users, MapPin, Camera, Bot, RefreshCw, AlertCircle, Activity, FileSpreadsheet,
} from 'lucide-react';
import { apiService } from '@/services/apiService';
import {
  PageHeader, DSCard, DSCardHeader, DSCardContent, DSButton, StatCard, Badge, DataStatusBadge, ErrorBanner, Select, LoadingSkeleton,
} from '@/components/ui/primitives';

interface OverviewResponse {
  stats: {
    totalUsers: number;
    newRegistrations: number;
    dau: number;
    wau: number;
    mau: number;
    totalFarms: number;
    totalScans: number;
    completedScans: number;
    failedScans: number;
    pendingReviews: number;
    totalChats: number;
    advisorQueriesWindow: number;
    openSupportRequests: number;
  };
  integrations: {
    ai: { mockMode: boolean; primary: string; vision: string };
    weather: string;
    weatherCachedRegions: number;
    market: string;
    marketLastSync: string | null;
  };
  charts: {
    registrationsTrend: Array<{ date: string; count: number }>;
    scanVolumeTrend: Array<{ date: string; count: number }>;
    cropDistribution: Array<{ crop: string; count: number }>;
    regionalFarms: Array<{ state: string; count: number }>;
  };
  recentUsers: Array<{ id: string; name: string | null; phone: string; state: string | null; role: string; status: string; createdAt: string }>;
  recentScans: Array<{ id: string; cropType: string; diseaseName: string | null; severity: string | null; status: string; reviewStatus: string; userName: string; createdAt: string }>;
  recentActions: Array<{ id: string; actorRole: string | null; action: string; resourceType: string; outcome: string; createdAt: string }>;
}

export default function AdminOverviewPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = (await apiService.getAdminOverview(days)) as OverviewResponse;
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin overview.');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Operations Overview"
        description="Real database-backed counts, active-user rolling windows, integration health, and recent administrative activity."
        actions={
          <>
            <Select aria-label="Date range" value={String(days)} onChange={(e) => setDays(Number(e.target.value))} className="w-36 h-9">
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </Select>
            <DSButton size="sm" variant="outline" onClick={load}><RefreshCw className="w-4 h-4" /> Refresh</DSButton>
            <Link href="/admin/reports"><DSButton size="sm"><FileSpreadsheet className="w-4 h-4" /> Export Center</DSButton></Link>
          </>
        }
      />

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading && !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <LoadingSkeleton key={i} className="h-28" />)}
        </div>
      ) : data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Registered Farmers" value={data.stats.totalUsers} sublabel={`+${data.stats.newRegistrations} in last ${days}d`} icon={<Users className="w-4 h-4" />} />
            <StatCard label="Active Users (DAU/MAU)" value={`${data.stats.dau} / ${data.stats.mau}`} sublabel={`WAU (7d): ${data.stats.wau} distinct accounts`} icon={<Activity className="w-4 h-4" />} tone="info" />
            <StatCard label="Active Farms" value={data.stats.totalFarms} sublabel={`${data.charts.regionalFarms.length} states represented`} icon={<MapPin className="w-4 h-4" />} />
            <StatCard label="Crop Scans" value={data.stats.totalScans} sublabel={`${data.stats.completedScans} done · ${data.stats.failedScans} failed`} icon={<Camera className="w-4 h-4" />} tone="amber" />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Pending Expert Reviews" value={data.stats.pendingReviews} sublabel="Completed scans awaiting review" icon={<AlertCircle className="w-4 h-4" />} tone="amber" />
            <StatCard label="AI Advisor Queries" value={data.stats.advisorQueriesWindow} sublabel={`${data.stats.totalChats} total conversations`} icon={<Bot className="w-4 h-4" />} />
            <StatCard label="Open Support Requests" value={data.stats.openSupportRequests} sublabel="New & in-progress inquiries" icon={<Users className="w-4 h-4" />} tone="info" />
            <DSCard className="p-5 space-y-2 text-xs">
              <span className="font-semibold uppercase tracking-wider text-[#536B72]">Integrations</span>
              <div className="flex justify-between items-center"><span>Weather API</span><DataStatusBadge status={data.integrations.weather === 'configured' ? 'healthy' : 'unconfigured'} /></div>
              <div className="flex justify-between items-center"><span>Market Sync</span><DataStatusBadge status={data.integrations.market === 'configured' ? 'healthy' : 'unconfigured'} /></div>
              <div className="flex justify-between items-center"><span>AI Router</span><DataStatusBadge status={data.integrations.ai.mockMode ? 'degraded' : 'healthy'} /></div>
            </DSCard>
          </div>

          {/* Charts */}
          <div className="grid lg:grid-cols-2 gap-6">
            <DSCard>
              <DSCardHeader><h2 className="text-sm font-bold text-[#172D32]">Registrations Over Time ({days}d)</h2></DSCardHeader>
              <DSCardContent>
                <div className="h-60">
                  {data.charts.registrationsTrend.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={data.charts.registrationsTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#DCE7E4" vertical={false} />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="count" stroke="#0E4D5C" strokeWidth={2.5} dot={{ r: 3 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : <p className="text-xs text-[#536B72] text-center py-20">No registration events in selected window.</p>}
                </div>
              </DSCardContent>
            </DSCard>
            <DSCard>
              <DSCardHeader><h2 className="text-sm font-bold text-[#172D32]">Crop Distribution (Active Farms)</h2></DSCardHeader>
              <DSCardContent>
                <div className="h-60">
                  {data.charts.cropDistribution.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.charts.cropDistribution}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#DCE7E4" vertical={false} />
                        <XAxis dataKey="crop" tick={{ fontSize: 10 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#237A3B" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <p className="text-xs text-[#536B72] text-center py-20">No registered farms yet.</p>}
                </div>
              </DSCardContent>
            </DSCard>
          </div>

          {/* Tables */}
          <div className="grid lg:grid-cols-3 gap-6">
            <DSCard>
              <DSCardHeader>
                <h2 className="text-sm font-bold text-[#172D32]">Recent Users</h2>
                <Link href="/admin/users" className="text-xs font-semibold text-[#0E4D5C] hover:underline">View all</Link>
              </DSCardHeader>
              <DSCardContent className="p-0">
                <ul className="divide-y divide-[#DCE7E4] text-xs">
                  {data.recentUsers.length === 0 ? <li className="p-6 text-center text-[#536B72]">No users yet.</li> : data.recentUsers.map((u) => (
                    <li key={u.id} className="px-5 py-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#172D32] truncate">{u.name || 'Unnamed'}</p>
                        <p className="text-[#536B72]">{u.phone} · {u.state || '—'}</p>
                      </div>
                      <Badge tone={u.status === 'suspended' ? 'danger' : 'sage'}>{u.role}</Badge>
                    </li>
                  ))}
                </ul>
              </DSCardContent>
            </DSCard>

            <DSCard>
              <DSCardHeader>
                <h2 className="text-sm font-bold text-[#172D32]">Recent Scans</h2>
                <Link href="/admin/scans" className="text-xs font-semibold text-[#0E4D5C] hover:underline">Queue</Link>
              </DSCardHeader>
              <DSCardContent className="p-0">
                <ul className="divide-y divide-[#DCE7E4] text-xs">
                  {data.recentScans.length === 0 ? <li className="p-6 text-center text-[#536B72]">No scans yet.</li> : data.recentScans.map((s) => (
                    <li key={s.id} className="px-5 py-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#172D32] truncate">{s.diseaseName || 'Unknown'}</p>
                        <p className="text-[#536B72]">{s.cropType} · {s.userName}</p>
                      </div>
                      <Badge tone={s.reviewStatus === 'unreviewed' ? 'amber' : 'sage'}>{s.reviewStatus}</Badge>
                    </li>
                  ))}
                </ul>
              </DSCardContent>
            </DSCard>

            <DSCard>
              <DSCardHeader>
                <h2 className="text-sm font-bold text-[#172D32]">Recent Admin Actions</h2>
                <Link href="/admin/audit-logs" className="text-xs font-semibold text-[#0E4D5C] hover:underline">Audit log</Link>
              </DSCardHeader>
              <DSCardContent className="p-0">
                <ul className="divide-y divide-[#DCE7E4] text-xs">
                  {data.recentActions.length === 0 ? <li className="p-6 text-center text-[#536B72]">No audit actions yet.</li> : data.recentActions.map((a) => (
                    <li key={a.id} className="px-5 py-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#172D32] truncate">{a.action}</p>
                        <p className="text-[#536B72]">{a.actorRole || 'system'} · {new Date(a.createdAt).toLocaleString()}</p>
                      </div>
                      <Badge tone={a.outcome === 'success' ? 'sage' : 'danger'}>{a.outcome}</Badge>
                    </li>
                  ))}
                </ul>
              </DSCardContent>
            </DSCard>
          </div>
        </>
      )}
    </div>
  );
}
