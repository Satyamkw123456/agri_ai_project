'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { FlaskConical, Save, CalendarPlus, Trash2 } from 'lucide-react';
import { apiService } from '@/services/apiService';
import { useFertilizerAI } from '@/hooks/useLiveFeeds';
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
  useToast,
} from '@/components/ui/primitives';

interface SavedPlan {
  id: string;
  crop: string;
  soilType?: string;
  growthStage?: string;
  area: number;
  areaUnit: string;
  deficiencyScore?: number | null;
  createdAt: string;
  recommendation?: { fertilizer?: string; quantity?: string; cost?: string } | null;
}

export default function FertilizerPage() {
  const { farms, selectedFarmId } = useFarmerContext();
  const { data, loading, error, getRecommendation } = useFertilizerAI();
  const { notify } = useToast();

  const [plans, setPlans] = useState<SavedPlan[]>([]);
  const [form, setForm] = useState({
    farmId: selectedFarmId || '',
    nitrogen: '45',
    phosphorus: '20',
    potassium: '30',
    ph: '6.5',
    soilType: 'Loamy',
    crop: 'Wheat',
    growthStage: 'Vegetative',
    area: '1',
    areaUnit: 'acres',
  });

  const loadPlans = useCallback(async () => {
    try {
      const res = (await apiService.getFertilizerHistory()) as { plans: SavedPlan[] };
      setPlans(res.plans || []);
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadPlans();
    }, 0);
    return () => clearTimeout(id);
  }, [loadPlans]);

  const handleRun = async (save: boolean) => {
    try {
      await getRecommendation({
        ...form,
        farmId: form.farmId || null,
        nitrogen: Number(form.nitrogen),
        phosphorus: Number(form.phosphorus),
        potassium: Number(form.potassium),
        ph: Number(form.ph),
        area: Number(form.area),
        save,
      });
      if (save) {
        notify('Fertilizer plan saved.', 'success');
        loadPlans();
      }
    } catch {
      // handled in hook
    }
  };

  const addToCalendar = async () => {
    if (!data?.fertilizer) return;
    try {
      await apiService.createCalendarEvent({
        title: `Fertilizer (${form.crop}): ${data.fertilizer.slice(0, 60)}`,
        crop: form.crop,
        farmId: form.farmId || null,
        activityType: 'fertilizer',
        description: `${data.quantity || ''} · ${data.applicationMethod || ''}`,
        startAt: new Date(Date.now() + 86400000).toISOString(),
      });
      notify('Fertilizer application added to your calendar for tomorrow.', 'success');
    } catch {
      notify('Failed to add task to calendar.', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Fertilizer Plan' }]}
        title="Fertilizer & Soil Planning"
        description="Calculate baseline NPK deficits from Soil Health Card readings with transparent units and local expert verification reminders."
      />

      <InfoBanner tone="amber">
        Enter actual soil test values (<strong>kg/ha</strong> available N, P, K and pH) for reliable planning. Verify final application rates with your local Krishi Vigyan Kendra (KVK) before applying inputs.
      </InfoBanner>

      <div className="grid lg:grid-cols-12 gap-6">
        <DSCard className="lg:col-span-5">
          <DSCardHeader><h2 className="text-base font-bold text-[#0D2026]">Soil Health Inputs</h2></DSCardHeader>
          <DSCardContent>
            <form onSubmit={(e) => { e.preventDefault(); handleRun(false); }} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label htmlFor="f-n" required>N (kg/ha)</Label>
                  <Input id="f-n" type="number" min="0" value={form.nitrogen} onChange={(e) => setForm({ ...form, nitrogen: e.target.value })} required />
                </div>
                <div>
                  <Label htmlFor="f-p" required>P (kg/ha)</Label>
                  <Input id="f-p" type="number" min="0" value={form.phosphorus} onChange={(e) => setForm({ ...form, phosphorus: e.target.value })} required />
                </div>
                <div>
                  <Label htmlFor="f-k" required>K (kg/ha)</Label>
                  <Input id="f-k" type="number" min="0" value={form.potassium} onChange={(e) => setForm({ ...form, potassium: e.target.value })} required />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="f-ph" required>Soil pH</Label>
                  <Input id="f-ph" type="number" step="0.1" min="0" max="14" value={form.ph} onChange={(e) => setForm({ ...form, ph: e.target.value })} required />
                </div>
                <div>
                  <Label htmlFor="f-soil">Soil Type</Label>
                  <Select id="f-soil" value={form.soilType} onChange={(e) => setForm({ ...form, soilType: e.target.value })}>
                    {['Loamy', 'Black', 'Clay', 'Sandy', 'Silt', 'Red'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </Select>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="f-crop" required>Crop</Label>
                  <Select id="f-crop" value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })}>
                    {['Wheat', 'Rice', 'Cotton', 'Soybean', 'Onion', 'Tomato', 'Potato', 'Maize', 'Sugarcane', 'Pomegranate'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="f-stage">Growth Stage</Label>
                  <Select id="f-stage" value={form.growthStage} onChange={(e) => setForm({ ...form, growthStage: e.target.value })}>
                    {['Pre-sowing', 'Vegetative', 'Flowering', 'Fruiting', 'Maturity'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Label htmlFor="f-farm">Linked Farm</Label>
                  <Select id="f-farm" value={form.farmId} onChange={(e) => setForm({ ...form, farmId: e.target.value })}>
                    <option value="">Optional</option>
                    {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="f-area">Area (ac)</Label>
                  <Input id="f-area" type="number" step="0.1" min="0.1" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
                </div>
              </div>
              {error && <ErrorBanner message={error.message} />}
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <DSButton type="submit" loading={loading}><FlaskConical className="w-4 h-4" /> Calculate</DSButton>
                <DSButton type="button" variant="secondary" loading={loading} onClick={() => handleRun(true)}>
                  <Save className="w-4 h-4" /> Save Plan
                </DSButton>
              </div>
            </form>
          </DSCardContent>
        </DSCard>

        <div className="lg:col-span-7 space-y-6">
          <DSCard>
            <DSCardHeader>
              <h2 className="text-base font-bold text-[#0D2026]">Recommended Nutrient Plan</h2>
              {data && (
                <DSButton size="sm" variant="outline" onClick={addToCalendar}>
                  <CalendarPlus className="w-4 h-4" /> Add to Calendar
                </DSButton>
              )}
            </DSCardHeader>
            <DSCardContent>
              {!data ? (
                <EmptyState
                  icon={<FlaskConical className="w-5 h-5" />}
                  title="Enter soil readings to plan"
                  description="Calculates Urea, DAP, and MOP planning rates per acre plus pH guidance."
                />
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#E6F1F3] border border-[#BDD8DC]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-[#237A3B]">Baseline Plan</span>
                        <h3 className="text-lg font-extrabold text-[#0E4D5C]">{data.fertilizer}</h3>
                      </div>
                      <Badge tone="forest">{data.quantity}</Badge>
                    </div>
                    <p className="text-xs text-[#3B5259] mt-2"><strong>Timing:</strong> {data.timing} · <strong>Indicative Cost:</strong> {data.cost}</p>
                    <p className="text-xs text-[#0D2026] mt-1">{data.applicationMethod}</p>
                  </div>

                  {data.mlAnalysis?.dosagePerAcreKg && (
                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="p-3 rounded-xl bg-[#F7F9F7] border border-[#D5E0DE]">
                        <span className="text-[10px] uppercase font-bold text-[#536B72]">Urea (46-0-0)</span>
                        <p className="text-lg font-extrabold text-[#0D2026] tabular-nums">{data.mlAnalysis.dosagePerAcreKg.urea} kg/ac</p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#F7F9F7] border border-[#D5E0DE]">
                        <span className="text-[10px] uppercase font-bold text-[#536B72]">DAP (18-46-0)</span>
                        <p className="text-lg font-extrabold text-[#0D2026] tabular-nums">{data.mlAnalysis.dosagePerAcreKg.dap} kg/ac</p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#F7F9F7] border border-[#D5E0DE]">
                        <span className="text-[10px] uppercase font-bold text-[#536B72]">MOP (0-0-60)</span>
                        <p className="text-lg font-extrabold text-[#0D2026] tabular-nums">{data.mlAnalysis.dosagePerAcreKg.mop} kg/ac</p>
                      </div>
                    </div>
                  )}

                  {data.mlAnalysis?.phAnalysis && (
                    <div className="p-3.5 rounded-xl bg-[#FBF3DE] border border-[#EED59B] text-xs text-[#7A4F07]">
                      <strong>pH Status ({data.mlAnalysis.phAnalysis.status}):</strong> {data.mlAnalysis.phAnalysis.advice}
                    </div>
                  )}

                  {data.assumptions && (
                    <div className="text-xs text-[#536B72] space-y-1">
                      <strong className="text-[#0D2026]">Assumptions:</strong>
                      {data.assumptions.map((a, i) => <p key={i}>• {a}</p>)}
                    </div>
                  )}
                </div>
              )}
            </DSCardContent>
          </DSCard>

          <DSCard>
            <DSCardHeader><h2 className="text-base font-bold text-[#0D2026]">Saved Fertilizer Plans ({plans.length})</h2></DSCardHeader>
            <DSCardContent>
              {plans.length === 0 ? (
                <p className="text-xs text-[#536B72] text-center py-6">No saved plans yet.</p>
              ) : (
                <ul className="divide-y divide-[#E3ECEB]">
                  {plans.map((p) => (
                    <li key={p.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                      <div>
                        <p className="font-semibold text-[#0D2026]">{p.crop} · {p.growthStage}</p>
                        <p className="text-xs text-[#536B72]">{p.recommendation?.fertilizer || 'Plan'} · {new Date(p.createdAt).toLocaleDateString()}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => { await apiService.deleteFertilizerPlan(p.id); loadPlans(); }}
                        className="text-[#B42318] p-1.5 cursor-pointer"
                        aria-label="Delete fertilizer plan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </DSCardContent>
          </DSCard>
        </div>
      </div>
    </div>
  );
}
