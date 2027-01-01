'use client';

import { useState, useEffect, useCallback } from 'react';
import { Bot, RefreshCw } from 'lucide-react';
import { apiService } from '@/services/apiService';
import { PageHeader, DSCard, DSCardHeader, DSCardContent, DSButton, StatCard, Badge, InfoBanner, ErrorBanner, TableSkeleton } from '@/components/ui/primitives';

interface AdvisorData {
  providerStatus: { mockMode: boolean; primary: string; vision: string; fallback: string };
  metrics: {
    totalChats: number;
    totalAssistantResponses: number;
    avgLatencyMs: number | null;
    positiveFeedback: number;
    negativeFeedback: number;
    flaggedResponses: number;
  };
  samples: Array<{
    id: string;
    provider: string;
    latencyMs: number | null;
    feedback: string | null;
    flagged: boolean;
    flagReason: string | null;
    redactedExcerpt: string;
    createdAt: string;
  }>;
}

export default function AdminAdvisorPage() {
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [data, setData] = useState<AdvisorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData((await apiService.getAdminAdvisor(flaggedOnly)) as AdvisorData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load advisor metrics.');
    } finally {
      setLoading(false);
    }
  }, [flaggedOnly]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kisan AI Advisor Operations"
        description="Latency, feedback trends, provider slot status (secrets hidden), and redacted excerpts for quality review."
        actions={<DSButton size="sm" variant="outline" onClick={load}><RefreshCw className="w-4 h-4" /> Refresh</DSButton>}
      />
      <InfoBanner tone="info">Raw private farmer conversations are never exposed. Excerpts shown below automatically redact phone numbers, emails, and numeric IDs.</InfoBanner>
      {error && <ErrorBanner message={error} onRetry={load} />}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Conversations" value={data.metrics.totalChats} icon={<Bot className="w-4 h-4" />} />
            <StatCard label="Avg Response Latency" value={data.metrics.avgLatencyMs != null ? `${data.metrics.avgLatencyMs} ms` : '—'} sublabel="Across recent assistant turns" tone="info" />
            <StatCard label="Feedback (Up / Down)" value={`${data.metrics.positiveFeedback} / ${data.metrics.negativeFeedback}`} />
            <StatCard label="Flagged Responses" value={data.metrics.flaggedResponses} tone="amber" />
          </div>

          <DSCard>
            <DSCardHeader><h2 className="text-sm font-bold">Configured Model Slots (Credentials Never Exposed)</h2></DSCardHeader>
            <DSCardContent className="grid sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4]"><strong>Primary:</strong> {data.providerStatus.primary}</div>
              <div className="p-3 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4]"><strong>Vision:</strong> {data.providerStatus.vision}</div>
              <div className="p-3 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4]"><strong>Fallback:</strong> {data.providerStatus.fallback}</div>
            </DSCardContent>
          </DSCard>
        </>
      )}

      <DSCard className="overflow-hidden">
        <DSCardHeader>
          <h2 className="text-sm font-bold">Redacted Quality Review Samples</h2>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={flaggedOnly} onChange={(e) => setFlaggedOnly(e.target.checked)} className="accent-[#0E4D5C]" />
            Flagged only
          </label>
        </DSCardHeader>
        {loading ? <TableSkeleton rows={5} cols={4} /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#EAF1EF] text-[#496168] uppercase">
                <tr>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Latency</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Redacted Excerpt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE7E4]">
                {(!data?.samples || data.samples.length === 0) ? (
                  <tr><td colSpan={4} className="p-8 text-center text-[#536B72]">No samples match current filter.</td></tr>
                ) : data.samples.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-medium whitespace-nowrap">{s.provider}</td>
                    <td className="px-4 py-3 tabular-nums">{s.latencyMs != null ? `${s.latencyMs}ms` : '—'}</td>
                    <td className="px-4 py-3 space-x-1 whitespace-nowrap">
                      {s.flagged && <Badge tone="danger">Flagged</Badge>}
                      {s.feedback && <Badge tone={s.feedback === 'up' ? 'sage' : 'amber'}>{s.feedback}</Badge>}
                    </td>
                    <td className="px-4 py-3 text-[#496168] max-w-xl">{s.redactedExcerpt}</td>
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
