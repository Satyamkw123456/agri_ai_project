'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search } from 'lucide-react';
import { apiService } from '@/services/apiService';
import { PageHeader, DSCard, DSCardContent, Badge, Input, Pagination, TableSkeleton, ErrorBanner } from '@/components/ui/primitives';

interface AuditRow {
  id: string;
  actorName: string;
  actorRole: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  outcome: string;
  reason: string | null;
  correlationId: string | null;
  createdAt: string;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await apiService.getAdminAuditLogs({ page, limit: 25, search: search || undefined })) as {
        logs: AuditRow[];
        pagination: { pages: number; total: number };
      };
      setLogs(res.logs || []);
      setPages(res.pagination?.pages || 1);
      setTotal(res.pagination?.total || 0);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load audit logs.');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader title="Audit Logs (Append-Only)" description="Immutable record of privileged logins, role/status changes, reviews, corrections, and report exports." />
      {error && <ErrorBanner message={error} onRetry={load} />}
      <DSCard>
        <DSCardContent>
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#536B72] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input aria-label="Search audit logs" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search action, reason, resource ID, correlation ID..." className="pl-9" />
          </div>
        </DSCardContent>
      </DSCard>
      <DSCard className="overflow-hidden">
        {loading ? <TableSkeleton rows={6} cols={6} /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#EDF3F2] uppercase text-[#3B5259]">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Resource</th>
                    <th className="px-4 py-3">Outcome</th>
                    <th className="px-4 py-3">Reason / Correlation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3ECEB]">
                  {logs.length === 0 ? (
                    <tr><td colSpan={6} className="p-8 text-center text-[#536B72]">No audit entries recorded.</td></tr>
                  ) : logs.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-3 tabular-nums whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                      <td className="px-4 py-3"><p className="font-semibold">{l.actorName}</p><p className="text-[10px] text-[#536B72]">{l.actorRole}</p></td>
                      <td className="px-4 py-3 font-mono font-semibold text-[#0E4D5C]">{l.action}</td>
                      <td className="px-4 py-3">{l.resourceType} {l.resourceId ? `(${l.resourceId.slice(0, 8)})` : ''}</td>
                      <td className="px-4 py-3"><Badge tone={l.outcome === 'success' ? 'sage' : 'danger'}>{l.outcome}</Badge></td>
                      <td className="px-4 py-3 max-w-xs truncate text-[#3B5259]">{l.reason || l.correlationId || '—'}</td>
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
