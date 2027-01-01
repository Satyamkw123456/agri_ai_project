'use client';

import { useState, useEffect, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiService } from '@/services/apiService';
import { PageHeader, DSCard, DSCardHeader, DSButton, StatCard, DataStatusBadge, ErrorBanner, useToast } from '@/components/ui/primitives';

interface SystemHealth {
  checkedAt: string;
  services: {
    backend: { status: string; version: string; nodeVersion: string };
    database: { status: string; latencyMs: number | null };
    ai: { status: string; mockMode: boolean; primary: string; vision: string };
    weather: { status: string; configured: boolean };
    market: { status: string; configured: boolean; lastSync: string | null };
    storage: { status: string; driver: string };
  };
  metrics: {
    uptimeSeconds: number;
    totalRequests: number;
    totalErrors: number;
    errorRatePercent: number;
    avgLatencyMs: number;
    p95LatencyMs: number;
    topRoutes: Array<{ route: string; count: number; errors: number; avgLatencyMs: number }>;
  };
}

export default function AdminSystemPage() {
  const { notify } = useToast();
  const [data, setData] = useState<SystemHealth | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  const load = useCallback(async () => {
    try {
      setData((await apiService.getAdminSystem()) as SystemHealth);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to check system health.');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleMarketRetry = async () => {
    setRetrying(true);
    try {
      await apiService.triggerAdminMarketSync();
      notify('Market sync retry dispatched.', 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Retry failed.', 'error');
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Health & Telemetry"
        description={data ? `Last checked: ${new Date(data.checkedAt).toLocaleString()}` : 'Live status of backend, database, AI, weather, market, and storage.'}
        actions={
          <>
            <DSButton size="sm" variant="outline" onClick={load}><RefreshCw className="w-4 h-4" /> Re-check</DSButton>
            <DSButton size="sm" loading={retrying} onClick={handleMarketRetry}>Retry Market Sync</DSButton>
          </>
        }
      />
      {error && <ErrorBanner message={error} onRetry={load} />}
      {data && (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <DSCard className="p-5 space-y-2"><div className="flex justify-between"><strong>Backend API</strong><DataStatusBadge status={data.services.backend.status} /></div><p className="text-xs text-[#536B72]">v{data.services.backend.version} · Node {data.services.backend.nodeVersion}</p></DSCard>
            <DSCard className="p-5 space-y-2"><div className="flex justify-between"><strong>PostgreSQL</strong><DataStatusBadge status={data.services.database.status} /></div><p className="text-xs text-[#536B72]">Ping latency: {data.services.database.latencyMs != null ? `${data.services.database.latencyMs}ms` : 'Unavailable'}</p></DSCard>
            <DSCard className="p-5 space-y-2"><div className="flex justify-between"><strong>AI Router</strong><DataStatusBadge status={data.services.ai.status} /></div><p className="text-xs text-[#536B72]">{data.services.ai.primary}</p></DSCard>
            <DSCard className="p-5 space-y-2"><div className="flex justify-between"><strong>Weather Provider</strong><DataStatusBadge status={data.services.weather.status} /></div><p className="text-xs text-[#536B72]">Configured: {data.services.weather.configured ? 'Yes' : 'No'}</p></DSCard>
            <DSCard className="p-5 space-y-2"><div className="flex justify-between"><strong>Market Sync</strong><DataStatusBadge status={data.services.market.status} /></div><p className="text-xs text-[#536B72]">Last sync: {data.services.market.lastSync ? new Date(data.services.market.lastSync).toLocaleString() : 'Never'}</p></DSCard>
            <DSCard className="p-5 space-y-2"><div className="flex justify-between"><strong>Object Storage</strong><DataStatusBadge status={data.services.storage.status} /></div><p className="text-xs text-[#536B72]">Driver: {data.services.storage.driver}</p></DSCard>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Process Uptime" value={`${data.metrics.uptimeSeconds}s`} />
            <StatCard label="Requests" value={data.metrics.totalRequests} />
            <StatCard label="5xx Error Rate" value={`${data.metrics.errorRatePercent}%`} tone={data.metrics.errorRatePercent > 2 ? 'danger' : 'sage'} />
            <StatCard label="P95 Latency" value={`${data.metrics.p95LatencyMs} ms`} sublabel={`Avg: ${data.metrics.avgLatencyMs} ms`} tone="info" />
          </div>

          <DSCard className="overflow-hidden">
            <DSCardHeader><h2 className="text-sm font-bold">Route Latency Breakdown</h2></DSCardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#EDF3F2] uppercase text-[#3B5259]">
                  <tr><th className="px-4 py-3">Route</th><th className="px-4 py-3">Requests</th><th className="px-4 py-3">4xx/5xx</th><th className="px-4 py-3">Avg Latency</th></tr>
                </thead>
                <tbody className="divide-y divide-[#E3ECEB]">
                  {data.metrics.topRoutes.map((r) => (
                    <tr key={r.route}>
                      <td className="px-4 py-2.5 font-mono">{r.route}</td>
                      <td className="px-4 py-2.5 tabular-nums">{r.count}</td>
                      <td className="px-4 py-2.5 tabular-nums">{r.errors}</td>
                      <td className="px-4 py-2.5 tabular-nums">{r.avgLatencyMs} ms</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </DSCard>
        </>
      )}
    </div>
  );
}
