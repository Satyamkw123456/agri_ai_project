'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Search, Camera, Trash2, Eye, History as HistoryIcon } from 'lucide-react';
import { apiService } from '@/services/apiService';
import { resolveMediaUrl } from '@/lib/api';
import {
  PageHeader,
  DSCard,
  DSCardHeader,
  DSCardContent,
  DSButton,
  Badge,
  Input,
  Select,
  EmptyState,
  ErrorBanner,
  TableSkeleton,
  Pagination,
  Modal,
  ConfirmDialog,
  useToast,
} from '@/components/ui/primitives';

interface ScanRecord {
  id: string;
  cropType: string;
  diseaseName: string;
  severity: string;
  confidence: number | null;
  status: string;
  reviewStatus: string;
  confirmedDisease?: string | null;
  modelVersion?: string | null;
  provider?: string | null;
  notes?: string | null;
  imageUrl?: string | null;
  treatment?: { chemical?: string; organic?: string; preventive?: string } | null;
  farm?: { id: string; name: string } | null;
  createdAt: string;
}

export default function ScanHistoryPage() {
  const { notify } = useToast();
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [cropFilter, setCropFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [selected, setSelected] = useState<ScanRecord | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const loadScans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = (await apiService.getScanHistory({
        page,
        limit: 12,
        search: search || undefined,
        crop: cropFilter || undefined,
        status: statusFilter || undefined,
        from: dateFrom || undefined,
        to: dateTo || undefined,
      })) as { scans: ScanRecord[]; pagination: { page: number; pages: number; total: number } };
      setScans(res.scans || []);
      setPages(res.pagination?.pages || 1);
      setTotal(res.pagination?.total || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load scan history.');
    } finally {
      setLoading(false);
    }
  }, [page, search, cropFilter, statusFilter, dateFrom, dateTo]);

  useEffect(() => {
    loadScans();
  }, [loadScans]);

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await apiService.deleteScan(deleteId);
      notify('Scan record deleted.', 'success');
      if (selected?.id === deleteId) setSelected(null);
      loadScans();
    } catch {
      notify('Failed to delete scan.', 'error');
    } finally {
      setDeleteId(null);
    }
  };

  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    scans.forEach((s) => map.set(s.cropType || 'Unknown', (map.get(s.cropType || 'Unknown') || 0) + 1));
    return Array.from(map.entries()).map(([crop, count]) => ({ crop, count }));
  }, [scans]);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Scan History' }]}
        title="Scan History"
        description="Search, filter, inspect, and manage your saved crop screening records."
        actions={
          <Link href="/dashboard/disease-detect">
            <DSButton size="sm"><Camera className="w-4 h-4" /> New Scan</DSButton>
          </Link>
        }
      />

      {/* Filter Bar */}
      <DSCard>
        <DSCardContent className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[#536B72] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              aria-label="Search scans"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search finding, crop, or notes..."
              className="pl-9"
            />
          </div>
          <Input
            aria-label="Filter by crop"
            value={cropFilter}
            onChange={(e) => { setCropFilter(e.target.value); setPage(1); }}
            placeholder="Crop (e.g. Tomato)"
          />
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          >
            <option value="">All statuses</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
          </Select>
          <div className="grid grid-cols-2 gap-2">
            <Input type="date" aria-label="From date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} />
            <Input type="date" aria-label="To date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} />
          </div>
        </DSCardContent>
      </DSCard>

      {error && <ErrorBanner message={error} onRetry={loadScans} />}

      <div className="grid lg:grid-cols-12 gap-6">
        <DSCard className="lg:col-span-8 overflow-hidden">
          <DSCardHeader>
            <h2 className="text-base font-bold text-[#172D32]">Recorded Scans ({total})</h2>
          </DSCardHeader>
          {loading ? (
            <TableSkeleton rows={6} cols={5} />
          ) : scans.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<HistoryIcon className="w-5 h-5" />}
                title="No matching scans"
                description="Scans you save in Crop AI will appear here after refreshing and across logins."
                action={<Link href="/dashboard/disease-detect"><DSButton size="sm">Run First Scan</DSButton></Link>}
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#EAF1EF] text-[#496168] text-xs uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Finding</th>
                      <th className="px-4 py-3 font-semibold">Crop / Farm</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Date</th>
                      <th className="px-4 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE7E4]">
                    {scans.map((s) => (
                      <tr key={s.id} className="hover:bg-[#F3F6F5]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {s.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={resolveMediaUrl(s.imageUrl)} alt={s.cropType} className="w-10 h-10 rounded-lg object-cover border border-[#CAD8D4] shrink-0" />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-[#E6F1F3] flex items-center justify-center shrink-0">
                                <Camera className="w-4 h-4 text-[#237A3B]" />
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-[#172D32]">{s.confirmedDisease || s.diseaseName || 'Unknown'}</p>
                              <p className="text-[11px] text-[#536B72]">
                                {s.reviewStatus === 'confirmed' ? 'Expert confirmed' : s.reviewStatus === 'corrected' ? 'Expert corrected' : 'AI prediction'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#496168]">
                          <p className="font-semibold text-[#172D32]">{s.cropType}</p>
                          <p>{s.farm?.name || 'Unlinked'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={s.status === 'failed' ? 'danger' : 'sage'}>{s.status}</Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#536B72] tabular-nums whitespace-nowrap">
                          {new Date(s.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-label="Inspect scan details"
                            onClick={() => setSelected(s)}
                            className="p-1.5 rounded-lg hover:bg-[#E6F1F3] text-[#0E4D5C] cursor-pointer mr-1"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete scan"
                            onClick={() => setDeleteId(s.id)}
                            className="p-1.5 rounded-lg hover:bg-[#FEF3F2] text-[#B42318] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={page} pages={pages} total={total} onPageChange={setPage} />
            </>
          )}
        </DSCard>

        <DSCard className="lg:col-span-4">
          <DSCardHeader>
            <h2 className="text-base font-bold text-[#172D32]">Scans by Crop (Current Page)</h2>
          </DSCardHeader>
          <DSCardContent>
            {chartData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DCE7E4" vertical={false} />
                    <XAxis dataKey="crop" tick={{ fontSize: 11, fill: '#496168' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#496168' }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#237A3B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-xs text-[#536B72] text-center py-12">Chart appears when scans are available.</p>
            )}
          </DSCardContent>
        </DSCard>
      </div>

      {/* Scan Detail Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.diseaseName || 'Scan Detail'}
        description={selected ? `${selected.cropType} · ${new Date(selected.createdAt).toLocaleString()}` : ''}
        size="lg"
      >
        {selected && (
          <div className="space-y-4">
            {selected.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolveMediaUrl(selected.imageUrl)}
                alt={selected.cropType}
                className="w-full max-h-72 object-contain rounded-xl bg-[#F3F6F5] border border-[#CAD8D4]"
              />
            )}
            <div className="flex flex-wrap gap-2">
              <Badge tone="sage">Status: {selected.status}</Badge>
              <Badge tone="neutral">Review: {selected.reviewStatus}</Badge>
              {selected.severity && <Badge tone="amber">Severity: {selected.severity}</Badge>}
              {selected.confidence != null && <Badge tone="info">Model Confidence: {selected.confidence}%</Badge>}
            </div>
            {selected.provider && <p className="text-xs text-[#536B72]">Provider: {selected.provider} ({selected.modelVersion || 'v1'})</p>}
            {selected.notes && (
              <div>
                <h3 className="text-xs font-bold uppercase text-[#536B72] mb-1">Your Notes</h3>
                <p className="text-sm text-[#172D32]">{selected.notes}</p>
              </div>
            )}
            {selected.treatment && (
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#E6F1F3]">
                  <strong className="block mb-1 text-[#0E4D5C]">Organic Guidance</strong>
                  <p>{selected.treatment.organic || '—'}</p>
                </div>
                <div className="p-3 rounded-xl bg-[#FDF0E5]">
                  <strong className="block mb-1 text-[#9A4D16]">Chemical Guidance (verify with KVK)</strong>
                  <p>{selected.treatment.chemical || '—'}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        title="Delete Scan Record?"
        description="This permanently removes the scan record from your account history."
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}
