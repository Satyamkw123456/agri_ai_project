'use client';

import { useState, useEffect, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { apiService } from '@/services/apiService';
import { PageHeader, DSCard, DSCardHeader, DSCardContent, Badge, Input, Pagination, TableSkeleton, InfoBanner, ErrorBanner } from '@/components/ui/primitives';

interface AdminFarm {
  id: string;
  name: string | null;
  cropType: string | null;
  area: number | null;
  areaUnit: string;
  state: string;
  district: string;
  status: string;
  coordinatesRounded: boolean;
  latitude: number | null;
  longitude: number | null;
  _count: { scans: number; calendarEvents: number };
}

export default function AdminFarmsPage() {
  const [farms, setFarms] = useState<AdminFarm[]>([]);
  const [byState, setByState] = useState<Array<{ state: string; count: number }>>([]);
  const [byCrop, setByCrop] = useState<Array<{ crop: string; count: number }>>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await apiService.getAdminFarms({ page, limit: 20, search: search || undefined })) as {
        farms: AdminFarm[];
        aggregations: { byState: Array<{ state: string; count: number }>; byCrop: Array<{ crop: string; count: number }> };
        pagination: { pages: number; total: number };
      };
      setFarms(res.farms || []);
      setByState(res.aggregations?.byState || []);
      setByCrop(res.aggregations?.byCrop || []);
      setPages(res.pagination?.pages || 1);
      setTotal(res.pagination?.total || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load farms.');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader title="Farm Management (Privacy-Protected)" description="Aggregated crop and regional distributions with table-first reporting." />
      <InfoBanner tone="info">Precise farm coordinates are automatically rounded for non-super-admin roles to protect farmer plot privacy.</InfoBanner>
      {error && <ErrorBanner message={error} onRetry={load} />}

      <div className="grid lg:grid-cols-2 gap-6">
        <DSCard>
          <DSCardHeader><h2 className="text-sm font-bold">Regional Farm Distribution</h2></DSCardHeader>
          <DSCardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byState}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="state" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="count" fill="#0E4D5C" radius={[6, 6, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </DSCardContent>
        </DSCard>
        <DSCard>
          <DSCardHeader><h2 className="text-sm font-bold">Crop Distribution</h2></DSCardHeader>
          <DSCardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCrop}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="crop" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="count" fill="#237A3B" radius={[6, 6, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </DSCardContent>
        </DSCard>
      </div>

      <DSCard className="overflow-hidden">
        <DSCardHeader>
          <h2 className="text-sm font-bold">Registered Farms ({total})</h2>
          <Input aria-label="Search farms" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search farm or crop..." className="w-56 h-9" />
        </DSCardHeader>
        {loading ? <TableSkeleton rows={5} cols={6} /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#EAF1EF] text-[#496168] uppercase text-xs">
                  <tr>
                    <th className="px-4 py-3">Farm</th>
                    <th className="px-4 py-3">Crop</th>
                    <th className="px-4 py-3">Area</th>
                    <th className="px-4 py-3">Region</th>
                    <th className="px-4 py-3">Coords</th>
                    <th className="px-4 py-3">Activity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE7E4]">
                  {farms.map((f) => (
                    <tr key={f.id}>
                      <td className="px-4 py-3 font-semibold">{f.name || 'Unnamed'}</td>
                      <td className="px-4 py-3"><Badge tone="sage">{f.cropType || 'Unset'}</Badge></td>
                      <td className="px-4 py-3 tabular-nums">{f.area ?? '—'} {f.areaUnit}</td>
                      <td className="px-4 py-3 text-xs">{f.district}, {f.state}</td>
                      <td className="px-4 py-3 text-xs text-[#536B72] tabular-nums">
                        {f.latitude != null ? `${f.latitude}, ${f.longitude}` : '—'}
                        {f.coordinatesRounded && ' (rounded)'}
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums">{f._count.scans} scans · {f._count.calendarEvents} tasks</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pages={pages} total={total} onPageChange={setPage} />
          </>
        )}
      </DSCard>
    </div>
  );
}
