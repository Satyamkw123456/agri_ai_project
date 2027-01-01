'use client';

import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Edit3 } from 'lucide-react';
import { apiService } from '@/services/apiService';
import {
  PageHeader, DSCard, DSCardHeader, DSButton, DataStatusBadge, Input, Label, Textarea, Pagination, Modal, ErrorBanner, TableSkeleton, useToast,
} from '@/components/ui/primitives';

interface MandiRow {
  id: string;
  state: string;
  district: string;
  mandi: string;
  crop: string;
  variety: string;
  price: number;
  unit: string;
  source: string;
  dataStatus: string;
  fetchedAt: string;
}

export default function AdminMarketPage() {
  const { notify } = useToast();
  const [prices, setPrices] = useState<MandiRow[]>([]);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [configured, setConfigured] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editRow, setEditRow] = useState<MandiRow | null>(null);
  const [newPrice, setNewPrice] = useState('');
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await apiService.getAdminMarket({ page, limit: 20, search: search || undefined })) as {
        prices: MandiRow[];
        lastSync: string | null;
        agmarknetConfigured: boolean;
        pagination: { pages: number; total: number };
      };
      setPrices(res.prices || []);
      setLastSync(res.lastSync);
      setConfigured(res.agmarknetConfigured);
      setPages(res.pagination?.pages || 1);
      setTotal(res.pagination?.total || 0);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load market records.');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = (await apiService.triggerAdminMarketSync()) as { success: boolean; result?: { updatedCount?: number; error?: string; reason?: string } };
      if (res.success) notify(`Market sync finished (${res.result?.updatedCount ?? 0} updated).`, 'success');
      else notify(res.result?.error || res.result?.reason || 'Sync skipped or failed.', 'warning');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Sync failed.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const submitCorrection = async () => {
    if (!editRow || !reason.trim()) return;
    try {
      await apiService.correctAdminMarketPrice(editRow.id, { price: Number(newPrice), correctionReason: reason });
      notify('Price corrected (marked as Manual Entry — never labeled Live).', 'success');
      setEditRow(null);
      setReason('');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Correction failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Market Data & Sync Operations"
        description={`Agmarknet: ${configured ? 'Configured' : 'Not configured'} · Last sync: ${lastSync ? new Date(lastSync).toLocaleString() : 'Never'}`}
        actions={<DSButton size="sm" loading={syncing} onClick={handleSync}><RefreshCw className="w-4 h-4" /> Trigger Sync</DSButton>}
      />
      {error && <ErrorBanner message={error} onRetry={load} />}
      <DSCard className="overflow-hidden">
        <DSCardHeader>
          <h2 className="text-sm font-bold">Mandi Price Records ({total})</h2>
          <Input aria-label="Search market prices" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search crop or mandi..." className="w-56 h-9" />
        </DSCardHeader>
        {loading ? <TableSkeleton rows={5} cols={6} /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#EAF1EF] uppercase text-xs text-[#496168]">
                  <tr>
                    <th className="px-4 py-3">Commodity</th>
                    <th className="px-4 py-3">Mandi</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Freshness</th>
                    <th className="px-4 py-3 text-right">Correct</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE7E4]">
                  {prices.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-semibold">{p.crop} <span className="text-xs font-normal text-[#536B72]">({p.variety})</span></td>
                      <td className="px-4 py-3 text-xs">{p.mandi}, {p.state}</td>
                      <td className="px-4 py-3 font-bold tabular-nums">₹{p.price} <span className="text-[10px] font-normal text-[#536B72]">{p.unit}</span></td>
                      <td className="px-4 py-3 uppercase text-xs">{p.source}</td>
                      <td className="px-4 py-3"><DataStatusBadge status={p.dataStatus} /></td>
                      <td className="px-4 py-3 text-right">
                        <DSButton size="sm" variant="outline" onClick={() => { setEditRow(p); setNewPrice(String(p.price)); }}>
                          <Edit3 className="w-3.5 h-3.5" />
                        </DSButton>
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

      <Modal open={Boolean(editRow)} onClose={() => setEditRow(null)} title="Correct Price Record" description="Manual overrides are tagged 'manual' and audited.">
        <div className="space-y-4">
          <div><Label htmlFor="mk-price" required>Corrected Price (₹)</Label><Input id="mk-price" type="number" step="0.01" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} /></div>
          <div><Label htmlFor="mk-reason" required>Audit Reason</Label><Textarea id="mk-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="State source or reason for adjustment..." /></div>
          <div className="flex justify-end gap-2"><DSButton variant="outline" onClick={() => setEditRow(null)}>Cancel</DSButton><DSButton onClick={submitCorrection}>Save Correction</DSButton></div>
        </div>
      </Modal>
    </div>
  );
}
