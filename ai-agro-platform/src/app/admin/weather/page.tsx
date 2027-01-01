'use client';

import { useState, useEffect, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiService } from '@/services/apiService';
import { PageHeader, DSCard, DSCardHeader, DSButton, StatCard, DataStatusBadge, Badge, ErrorBanner, TableSkeleton } from '@/components/ui/primitives';

interface WeatherOpsData {
  providerConfigured: boolean;
  provider: string;
  summary: { cachedRegions: number; staleRegions: number; regionsWithErrors: number };
  regions: Array<{ id: string; grid: string; provider: string; errorCount: number; lastError: string | null; fetchedAt: string; isStale: boolean }>;
}

export default function AdminWeatherPage() {
  const [data, setData] = useState<WeatherOpsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData((await apiService.getAdminWeather()) as WeatherOpsData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load weather ops.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Weather Provider Operations"
        description="Monitor cache freshness, provider configuration, and failed grid refreshes."
        actions={<DSButton size="sm" variant="outline" onClick={load}><RefreshCw className="w-4 h-4" /> Refresh</DSButton>}
      />
      {error && <ErrorBanner message={error} onRetry={load} />}
      {data && (
        <div className="grid sm:grid-cols-4 gap-4">
          <StatCard label="Provider Status" value={<DataStatusBadge status={data.providerConfigured ? 'healthy' : 'unconfigured'} />} sublabel={data.provider} />
          <StatCard label="Cached Grid Points" value={data.summary.cachedRegions} />
          <StatCard label="Stale Grids (>1h)" value={data.summary.staleRegions} tone="amber" />
          <StatCard label="Grids With Errors" value={data.summary.regionsWithErrors} tone="danger" />
        </div>
      )}
      <DSCard className="overflow-hidden">
        <DSCardHeader><h2 className="text-sm font-bold">Cached Weather Regions</h2></DSCardHeader>
        {loading ? <TableSkeleton rows={4} cols={5} /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#EDF3F2] uppercase text-[#3B5259]">
                <tr>
                  <th className="px-4 py-3">Rounded Grid</th>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Freshness</th>
                  <th className="px-4 py-3">Errors</th>
                  <th className="px-4 py-3">Last Refreshed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3ECEB]">
                {(!data?.regions || data.regions.length === 0) ? (
                  <tr><td colSpan={5} className="p-8 text-center text-[#536B72]">No weather cache entries yet.</td></tr>
                ) : data.regions.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-semibold tabular-nums">{r.grid}</td>
                    <td className="px-4 py-3">{r.provider}</td>
                    <td className="px-4 py-3"><Badge tone={r.isStale ? 'amber' : 'sage'}>{r.isStale ? 'Stale' : 'Fresh'}</Badge></td>
                    <td className="px-4 py-3 text-[#B42318]">{r.errorCount}{r.lastError ? ` — ${r.lastError}` : ''}</td>
                    <td className="px-4 py-3 tabular-nums">{new Date(r.fetchedAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DSCard>
    </div>
  );
}
