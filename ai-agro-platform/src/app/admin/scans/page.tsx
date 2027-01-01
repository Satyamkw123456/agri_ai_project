'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiService } from '@/services/apiService';
import {
  PageHeader, DSCard, DSCardContent, DSButton, Badge, Select, Input, Label, Textarea, Pagination, TableSkeleton, Modal, InfoBanner, ErrorBanner, StatCard, useToast,
} from '@/components/ui/primitives';

interface AdminScan {
  id: string;
  cropType: string;
  diseaseName: string | null;
  confidence: number | null;
  severity: string | null;
  status: string;
  reviewStatus: string;
  confirmedDisease: string | null;
  correctionReason: string | null;
  userFeedback: string | null;
  provider: string | null;
  farmerName: string;
  createdAt: string;
}

export default function AdminScansPage() {
  const { notify } = useToast();
  const [scans, setScans] = useState<AdminScan[]>([]);
  const [evalData, setEvalData] = useState<{ method: string; labeledSampleSize: number; confirmedCount: number; correctedCount: number; measuredAccuracyPercent: number | null } | null>(null);
  const [reviewFilter, setReviewFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reviewTarget, setReviewTarget] = useState<AdminScan | null>(null);
  const [reviewStatus, setReviewStatus] = useState('confirmed');
  const [confirmedDisease, setConfirmedDisease] = useState('');
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await apiService.getAdminScans({ page, limit: 20, reviewStatus })) as {
        scans: AdminScan[];
        evaluation: typeof evalData;
        pagination: { pages: number; total: number };
      };
      setScans(res.scans || []);
      setEvalData(res.evaluation || null);
      setPages(res.pagination?.pages || 1);
      setTotal(res.pagination?.total || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load scan queue.');
    } finally {
      setLoading(false);
    }
  }, [page, reviewStatus]);

  useEffect(() => { load(); }, [load]);

  const submitReview = async () => {
    if (!reviewTarget) return;
    try {
      await apiService.reviewAdminScan(reviewTarget.id, {
        reviewStatus,
        confirmedDisease: confirmedDisease || undefined,
        correctionReason: reason || undefined,
      });
      notify('Expert review saved and audited.', 'success');
      setReviewTarget(null);
      setConfirmedDisease('');
      setReason('');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Review failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Crop AI Monitoring & Expert Review" description="Separate raw AI predictions from agronomist-verified findings." />
      {error && <ErrorBanner message={error} onRetry={load} />}

      {evalData && (
        <div className="grid sm:grid-cols-3 gap-4">
          <StatCard label="Labeled Sample Size" value={evalData.labeledSampleSize} sublabel="Confirmed + corrected reviews" />
          <StatCard label="Measured Accuracy" value={evalData.measuredAccuracyPercent != null ? `${evalData.measuredAccuracyPercent}%` : 'Insufficient data'} sublabel="Calculated only from labeled reviews" tone="info" />
          <StatCard label="Confirmed / Corrected" value={`${evalData.confirmedCount} / ${evalData.correctedCount}`} sublabel="Does not use model confidence" tone="amber" />
        </div>
      )}

      <InfoBanner tone="info">
        Model confidence scores are <strong>not</strong> accuracy metrics. Accuracy is computed only when sufficient expert-labeled evaluation records exist.
      </InfoBanner>

      <DSCard>
        <DSCardContent className="flex items-center gap-3">
          <Select aria-label="Review status filter" value={reviewFilter} onChange={(e) => { setReviewFilter(e.target.value); setPage(1); }} className="w-56">
            <option value="all">All Review States</option>
            <option value="unreviewed">Unreviewed Queue</option>
            <option value="confirmed">Confirmed</option>
            <option value="corrected">Corrected</option>
            <option value="rejected">Rejected</option>
          </Select>
        </DSCardContent>
      </DSCard>

      <DSCard className="overflow-hidden">
        {loading ? <TableSkeleton rows={5} cols={6} /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#EDF3F2] text-[#3B5259] uppercase text-xs">
                  <tr>
                    <th className="px-4 py-3">Prediction</th>
                    <th className="px-4 py-3">Crop / Farmer</th>
                    <th className="px-4 py-3">Confidence</th>
                    <th className="px-4 py-3">Expert Finding</th>
                    <th className="px-4 py-3">Provider</th>
                    <th className="px-4 py-3 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3ECEB]">
                  {scans.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{s.diseaseName || 'Unknown'}</p>
                        <Badge tone={s.status === 'failed' ? 'danger' : 'neutral'}>{s.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs">{s.cropType} · {s.farmerName}</td>
                      <td className="px-4 py-3 tabular-nums text-xs">{s.confidence != null ? `${s.confidence}%` : '—'}</td>
                      <td className="px-4 py-3">
                        <Badge tone={s.reviewStatus === 'confirmed' ? 'sage' : s.reviewStatus === 'corrected' ? 'amber' : 'neutral'}>{s.reviewStatus}</Badge>
                        {s.confirmedDisease && <p className="text-[11px] text-[#3B5259] mt-0.5">{s.confirmedDisease}</p>}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#536B72]">{s.provider || '—'}</td>
                      <td className="px-4 py-3 text-right">
                        <DSButton size="sm" variant="outline" onClick={() => { setReviewTarget(s); setReviewStatus('confirmed'); setConfirmedDisease(s.diseaseName || ''); }}>
                          Review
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

      <Modal open={Boolean(reviewTarget)} onClose={() => setReviewTarget(null)} title="Expert Scan Review">
        <div className="space-y-4">
          <p className="text-xs text-[#3B5259]">AI Predicted: <strong>{reviewTarget?.diseaseName}</strong> on <strong>{reviewTarget?.cropType}</strong></p>
          <div>
            <Label htmlFor="rv-status">Decision</Label>
            <Select id="rv-status" value={reviewStatus} onChange={(e) => setReviewStatus(e.target.value)}>
              <option value="confirmed">Confirm AI prediction</option>
              <option value="corrected">Correct finding</option>
              <option value="rejected">Reject (blurry / invalid image)</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="rv-disease">Confirmed Finding</Label>
            <Input id="rv-disease" value={confirmedDisease} onChange={(e) => setConfirmedDisease(e.target.value)} placeholder="Verified disease or Healthy" />
          </div>
          <div>
            <Label htmlFor="rv-reason">Notes / Correction Reason</Label>
            <Textarea id="rv-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <DSButton variant="outline" onClick={() => setReviewTarget(null)}>Cancel</DSButton>
            <DSButton onClick={submitReview}>Save Review</DSButton>
          </div>
        </div>
      </Modal>
    </div>
  );
}
