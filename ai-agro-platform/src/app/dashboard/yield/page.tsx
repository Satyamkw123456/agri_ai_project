'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import { Calculator, Trash2, Save, LineChart } from 'lucide-react';
import { apiService } from '@/services/apiService';
import { useYieldAI } from '@/hooks/useLiveFeeds';
import { useFarmerContext } from '@/components/dashboard/FarmerContext';
import {
  PageHeader,
  DSCard,
  DSCardHeader,
  DSCardContent,
  DSButton,
  Badge,
  Input,
  Label,
  Select,
  InfoBanner,
  ErrorBanner,
  EmptyState,
  ConfirmDialog,
  useToast,
} from '@/components/ui/primitives';

interface SavedEstimate {
  id: string;
  crop: string;
  area: number;
  areaUnit: string;
  season?: string | null;
  estimatedLow: number;
  estimatedExpected: number;
  estimatedHigh: number;
  unit: string;
  netProfitInr?: number | null;
  roiPercent?: number | null;
  isHistorical?: boolean;
  needsRecalculation?: boolean;
  recalculationReason?: string | null;
  priceSource?: string;
  createdAt: string;
}

export default function YieldPage() {
  const { farms, selectedFarmId, selectedFarm } = useFarmerContext();
  const { data, loading, error, calculateYield } = useYieldAI();
  const { notify } = useToast();

  const [history, setHistory] = useState<SavedEstimate[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({
    farmId: selectedFarmId || '',
    crop: selectedFarm?.cropType || 'Wheat',
    farmSize: String(selectedFarm?.area || 2),
    areaUnit: (selectedFarm?.areaUnit as 'acres' | 'hectares' | 'guntha') || 'acres',
    region: 'Maharashtra',
    season: 'rabi',
    sowingDate: '',
    irrigationType: 'borewell',
    soilType: 'Loamy',
    historicalYield: '',
    expectedPrice: '',
    investmentCost: '',
  });

  const loadHistory = useCallback(async () => {
    try {
      const res = (await apiService.getYieldHistory()) as { estimates: SavedEstimate[] };
      setHistory(res.estimates || []);
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadHistory();
    }, 0);
    return () => clearTimeout(id);
  }, [loadHistory]);

  const runEstimate = async (save: boolean) => {
    try {
      await calculateYield({
        ...form,
        farmId: form.farmId || null,
        farmSize: Number(form.farmSize),
        historicalYield: form.historicalYield ? Number(form.historicalYield) : undefined,
        expectedPrice: form.expectedPrice ? Number(form.expectedPrice) : undefined,
        investmentCost: form.investmentCost ? Number(form.investmentCost) : undefined,
        save,
      });
      if (save) {
        notify('Yield estimate saved to your history.', 'success');
        loadHistory();
      }
    } catch {
      // error shown by hook
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    await apiService.deleteYieldEstimate(deleteId).catch(() => {});
    setDeleteId(null);
    loadHistory();
    notify('Saved estimate removed.', 'success');
  };

  const rangeChartData = data?.mlAnalysis?.yieldRangeQuintals
    ? [
        { band: 'Low (-15%)', value: data.mlAnalysis.yieldRangeQuintals.low, color: '#C26B2B' },
        { band: 'Baseline', value: data.mlAnalysis.yieldRangeQuintals.expected, color: '#237A3B' },
        { band: 'High (+15%)', value: data.mlAnalysis.yieldRangeQuintals.high, color: '#0E4D5C' },
      ]
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Yield Estimator' }]}
        title="Yield & Profit Estimator"
        description="Heuristic harvest planning with explicit assumptions, unit conversion, and break-even analysis."
      />

      <InfoBanner tone="amber">
        <strong>Planning Estimate Only:</strong> Model outputs represent a heuristic ±15% planning range — <strong>not a guaranteed harvest outcome</strong>. Actual yield depends on weather, soil fertility, seed genetics, and pest pressure. Expected price is left optional (no arbitrary default price is injected).
      </InfoBanner>

      {history.some((h) => !h.isHistorical && h.needsRecalculation) && (
        <div role="status" className="p-4 rounded-[12px] bg-[#FBF3DE] border border-[#EED59B] text-xs sm:text-sm text-[#6B4506]">
          <strong>Review Recommended:</strong> Farm records changed since your last estimate was saved:{' '}
          {history.find((h) => !h.isHistorical && h.needsRecalculation)?.recalculationReason}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <DSCard className="lg:col-span-5">
          <DSCardHeader>
            <h2 className="text-base font-bold text-[#172D32]">Estimate Inputs</h2>
          </DSCardHeader>
          <DSCardContent>
            <form
              onSubmit={(e) => { e.preventDefault(); runEstimate(false); }}
              className="space-y-4"
            >
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="y-crop" required>Crop</Label>
                  <Select id="y-crop" value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })}>
                    {['Wheat', 'Rice', 'Onion', 'Tomato', 'Soybean', 'Cotton', 'Sugarcane', 'Pomegranate', 'Maize', 'Potato'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="y-farm">Linked Farm</Label>
                  <Select id="y-farm" value={form.farmId} onChange={(e) => setForm({ ...form, farmId: e.target.value })}>
                    <option value="">Optional</option>
                    {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Label htmlFor="y-area" required>Farm Area</Label>
                  <Input id="y-area" type="number" step="0.1" min="0.1" value={form.farmSize} onChange={(e) => setForm({ ...form, farmSize: e.target.value })} required />
                </div>
                <div>
                  <Label htmlFor="y-unit">Unit</Label>
                  <Select id="y-unit" value={form.areaUnit} onChange={(e) => setForm({ ...form, areaUnit: e.target.value as 'acres' | 'hectares' | 'guntha' })}>
                    <option value="acres">Acres</option>
                    <option value="hectares">Hectares</option>
                    <option value="guntha">Guntha</option>
                  </Select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="y-region">Region / State</Label>
                  <Input id="y-region" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="y-season">Season</Label>
                  <Select id="y-season" value={form.season} onChange={(e) => setForm({ ...form, season: e.target.value })}>
                    <option value="kharif">Kharif</option>
                    <option value="rabi">Rabi</option>
                    <option value="zaid">Zaid</option>
                    <option value="perennial">Perennial</option>
                  </Select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="y-irr">Irrigation</Label>
                  <Select id="y-irr" value={form.irrigationType} onChange={(e) => setForm({ ...form, irrigationType: e.target.value })}>
                    <option value="rainfed">Rainfed</option>
                    <option value="canal">Canal</option>
                    <option value="borewell">Borewell</option>
                    <option value="drip">Drip</option>
                    <option value="sprinkler">Sprinkler</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="y-sow">Sowing Date</Label>
                  <Input id="y-sow" type="date" value={form.sowingDate} onChange={(e) => setForm({ ...form, sowingDate: e.target.value })} />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="y-price">Expected Price (₹/q)</Label>
                  <Input id="y-price" type="number" min="0" value={form.expectedPrice} onChange={(e) => setForm({ ...form, expectedPrice: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="y-cost">Investment Cost (₹)</Label>
                  <Input id="y-cost" type="number" min="0" value={form.investmentCost} onChange={(e) => setForm({ ...form, investmentCost: e.target.value })} placeholder="Auto baseline if blank" />
                </div>
              </div>

              <div>
                <Label htmlFor="y-hist">Historical Yield (q/acre, optional)</Label>
                <Input id="y-hist" type="number" step="0.1" min="0" value={form.historicalYield} onChange={(e) => setForm({ ...form, historicalYield: e.target.value })} placeholder="Used as context note" />
              </div>

              {error && <ErrorBanner message={error.message} />}

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <DSButton type="submit" loading={loading}>
                  <Calculator className="w-4 h-4" /> Calculate
                </DSButton>
                <DSButton type="button" variant="secondary" loading={loading} onClick={() => runEstimate(true)}>
                  <Save className="w-4 h-4" /> Calculate & Save
                </DSButton>
              </div>
            </form>
          </DSCardContent>
        </DSCard>

        <div className="lg:col-span-7 space-y-6">
          <DSCard>
            <DSCardHeader>
              <h2 className="text-base font-bold text-[#172D32]">Projection & Assumptions</h2>
              {data?.mlAnalysis?.modelVersion && <Badge tone="neutral">{data.mlAnalysis.modelVersion}</Badge>}
            </DSCardHeader>
            <DSCardContent>
              {!data ? (
                <EmptyState
                  icon={<LineChart className="w-5 h-5" />}
                  title="Enter crop inputs to estimate range"
                  description="See low/baseline/high yield bands, break-even price, and documented model assumptions."
                />
              ) : (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4]">
                      <span className="text-[10px] font-bold uppercase text-[#536B72]">Est. Range</span>
                      <p className="text-base font-extrabold text-[#0E4D5C] mt-1 tabular-nums">{data.estimatedYield}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4]">
                      <span className="text-[10px] font-bold uppercase text-[#536B72]">Gross Value</span>
                      <p className="text-base font-extrabold text-[#172D32] mt-1 tabular-nums">{data.grossIncome}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#E6F1F3] border border-[#BDD8DC]">
                      <span className="text-[10px] font-bold uppercase text-[#237A3B]">Est. Net</span>
                      <p className="text-base font-extrabold text-[#0E4D5C] mt-1 tabular-nums">{data.netProfit}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4]">
                      <span className="text-[10px] font-bold uppercase text-[#536B72]">Break-Even</span>
                      <p className="text-base font-extrabold text-[#172D32] mt-1 tabular-nums">
                        {data.mlAnalysis?.breakEvenPricePerQuintal ? `₹${data.mlAnalysis.breakEvenPricePerQuintal}/q` : '—'}
                      </p>
                    </div>
                  </div>

                  {rangeChartData.length > 0 && (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={rangeChartData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DCE7E4" />
                          <XAxis dataKey="band" tick={{ fontSize: 12, fill: '#496168' }} />
                          <YAxis tick={{ fontSize: 12, fill: '#496168' }} unit=" q" />
                          <Tooltip />
                          <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={64}>
                            {rangeChartData.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {data.assumptions && data.assumptions.length > 0 && (
                    <div className="p-4 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4] text-xs space-y-1">
                      <strong className="text-[#172D32] uppercase tracking-wider text-[11px] block mb-1">Calculation Assumptions</strong>
                      {data.assumptions.map((a, i) => <p key={i} className="text-[#496168]">• {a}</p>)}
                    </div>
                  )}

                  {data.limitations && (
                    <p className="text-xs text-[#7A4F07] bg-[#FBF3DE] border border-[#EED59B] rounded-xl p-3">
                      <strong>Limitations:</strong> {data.limitations}
                    </p>
                  )}
                </div>
              )}
            </DSCardContent>
          </DSCard>

          <DSCard>
            <DSCardHeader>
              <h2 className="text-base font-bold text-[#172D32]">Saved Estimates ({history.length})</h2>
            </DSCardHeader>
            <DSCardContent>
              {history.length === 0 ? (
                <p className="text-xs text-[#536B72] text-center py-6">No saved estimates yet. Use &quot;Calculate &amp; Save&quot; to persist scenarios.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#EAF1EF] text-[#496168]">
                      <tr>
                        <th className="px-3 py-2">Crop</th>
                        <th className="px-3 py-2">Area</th>
                        <th className="px-3 py-2">Range</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">ROI</th>
                        <th className="px-3 py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE7E4]">
                      {history.map((h) => (
                        <tr key={h.id}>
                          <td className="px-3 py-2.5 font-semibold text-[#172D32]">{h.crop}</td>
                          <td className="px-3 py-2.5 tabular-nums">{h.area} {h.areaUnit}</td>
                          <td className="px-3 py-2.5 tabular-nums">{h.estimatedLow}–{h.estimatedHigh} {h.unit}</td>
                          <td className="px-3 py-2.5">
                            {h.isHistorical ? (
                              <Badge tone="neutral">Historical</Badge>
                            ) : h.needsRecalculation ? (
                              <Badge tone="amber">Needs Review</Badge>
                            ) : (
                              <Badge tone="sage">Active</Badge>
                            )}
                          </td>
                          <td className="px-3 py-2.5 tabular-nums">{h.roiPercent != null ? `${h.roiPercent}%` : '—'}</td>
                          <td className="px-3 py-2.5 text-right">
                            <button type="button" onClick={() => setDeleteId(h.id)} aria-label="Delete estimate" className="text-[#B42318] hover:underline cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5 inline" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </DSCardContent>
          </DSCard>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        title="Delete Saved Estimate?"
        description="This removes the saved yield projection from your account."
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}
