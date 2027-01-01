'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  FlaskConical,
  Droplets,
  Sprout,
  Layers,
  Clock,
  Plus,
  Trash2,
  Edit3,
  AlertTriangle,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { apiService } from '@/services/apiService';
import { offlineService } from '@/services/offlineService';
import { useAppSelector } from '@/store/hooks';
import type { FarmRecord } from '@/hooks/useLiveFeeds';
import {
  DSCard,
  DSCardHeader,
  DSCardContent,
  DSButton,
  Badge,
  Input,
  Label,
  Select,
  Textarea,
  EmptyState,
  Modal,
  useToast,
} from '@/components/ui/primitives';

export type RecordsTab = 'soil' | 'fertilizer' | 'irrigation' | 'cycles' | 'timeline';

interface SoilRow {
  id: string;
  soilType?: string | null;
  testDate: string;
  ph?: number | null;
  nitrogen?: number | null;
  phosphorus?: number | null;
  potassium?: number | null;
  nutrientUnit: string;
  labName?: string | null;
  notes?: string | null;
}

interface FertRow {
  id: string;
  productName: string;
  nutrientComposition?: string | null;
  concentration?: string | null;
  quantity: number;
  quantityUnit: string;
  areaTreated?: number | null;
  areaUnit: string;
  applicationDate: string;
  applicationMethod?: string | null;
  status: string;
  calendarEventId?: string | null;
  notes?: string | null;
}

interface IrrRow {
  id: string;
  irrigatedAt: string;
  method: string;
  durationMinutes?: number | null;
  waterQuantity?: number | null;
  waterUnit?: string | null;
  status: string;
  notes?: string | null;
}

interface CycleRow {
  id: string;
  crop: string;
  variety?: string | null;
  season?: string | null;
  sowingDate?: string | null;
  growthStage: string;
  status: string;
  actualHarvestYield?: number | null;
  actualHarvestUnit?: string | null;
  actualHarvestDate?: string | null;
  notes?: string | null;
}

interface TimelineRow {
  id: string;
  module: string;
  action: string;
  summary: string;
  changedFields?: string[];
  createdAt: string;
}

export function FarmRecordsPanel({
  farm,
  initialTab = 'soil',
  onDataChanged,
}: {
  farm: FarmRecord;
  initialTab?: RecordsTab;
  onDataChanged?: () => void;
}) {
  const { t } = useTranslation();
  const { user } = useAppSelector((s) => s.auth);
  const { notify } = useToast();
  const [tab, setTab] = useState<RecordsTab>(initialTab);

  const [soilRows, setSoilRows] = useState<SoilRow[]>([]);
  const [fertRows, setFertRows] = useState<FertRow[]>([]);
  const [irrRows, setIrrRows] = useState<IrrRow[]>([]);
  const [cycleRows, setCycleRows] = useState<CycleRow[]>([]);
  const [timelineRows, setTimelineRows] = useState<TimelineRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingFert, setEditingFert] = useState<FertRow | null>(null);
  const [fertForm, setFertForm] = useState({
    productName: '',
    nutrientComposition: '',
    concentration: '',
    quantity: '',
    quantityUnit: 'kg',
    areaTreated: farm.area != null ? String(farm.area) : '',
    applicationDate: new Date().toISOString().slice(0, 10),
    applicationMethod: 'basal',
    status: 'completed',
    syncToCalendar: true,
    notes: '',
  });

  const [soilForm, setSoilForm] = useState({
    soilType: farm.soilType || 'Loamy',
    testDate: new Date().toISOString().slice(0, 10),
    ph: '',
    nitrogen: '',
    phosphorus: '',
    potassium: '',
    nutrientUnit: 'kg/ha',
    labName: '',
    notes: '',
  });

  const [irrForm, setIrrForm] = useState({
    irrigatedAt: new Date().toISOString().slice(0, 10),
    method: 'drip',
    durationMinutes: '',
    waterQuantity: '',
    waterUnit: 'L',
    notes: '',
  });

  const [cycleForm, setCycleForm] = useState({
    crop: farm.cropType || '',
    variety: '',
    season: 'kharif',
    sowingDate: new Date().toISOString().slice(0, 10),
    growthStage: 'sowing',
    notes: '',
  });

  const [harvestModal, setHarvestModal] = useState<CycleRow | null>(null);
  const [harvestYield, setHarvestYield] = useState('');
  const [harvestUnit, setHarvestUnit] = useState<'Quintals' | 'Tonnes' | 'kg'>('Quintals');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [s, f, i, c, tl] = await Promise.allSettled([
      apiService.getSoilRecords(farm.id) as Promise<{ records: SoilRow[] }>,
      apiService.getFertilizerApps(farm.id) as Promise<{ records: FertRow[] }>,
      apiService.getIrrigationRecords(farm.id) as Promise<{ records: IrrRow[] }>,
      apiService.getCropCycles(farm.id) as Promise<{ cycles: CycleRow[] }>,
      apiService.getFarmTimeline(farm.id, 30) as Promise<{ activities: TimelineRow[] }>,
    ]);
    if (s.status === 'fulfilled') setSoilRows(s.value.records || []);
    if (f.status === 'fulfilled') setFertRows(f.value.records || []);
    if (i.status === 'fulfilled') setIrrRows(i.value.records || []);
    if (c.status === 'fulfilled') setCycleRows(c.value.cycles || []);
    if (tl.status === 'fulfilled') setTimelineRows(tl.value.activities || []);
    setLoading(false);
  }, [farm.id]);

  useEffect(() => {
    const id = setTimeout(() => void loadAll(), 0);
    return () => clearTimeout(id);
  }, [loadAll]);

  const notifySynced = (msg: string) => {
    notify(msg, 'success');
    void loadAll();
    onDataChanged?.();
  };

  const submitSoil = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      farmId: farm.id,
      ...soilForm,
      ph: soilForm.ph ? Number(soilForm.ph) : null,
      nitrogen: soilForm.nitrogen ? Number(soilForm.nitrogen) : null,
      phosphorus: soilForm.phosphorus ? Number(soilForm.phosphorus) : null,
      potassium: soilForm.potassium ? Number(soilForm.potassium) : null,
    };
    if (!navigator.onLine && user?.id) {
      await offlineService.queueJsonMutation({
        userId: user.id,
        type: 'SOIL_RECORD',
        endpoint: '/farm-records/soil',
        label: `Soil test (${farm.name})`,
        payload,
      });
      notify(t('offline.savedLocally', 'Saved locally — waiting to sync.'), 'warning');
      return;
    }
    try {
      await apiService.createSoilRecord(payload);
      setSoilForm({ ...soilForm, ph: '', nitrogen: '', phosphorus: '', potassium: '', labName: '', notes: '' });
      notifySynced('Soil record saved. Affected yield estimates marked for review.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save soil record.', 'error');
    }
  };

  const submitFert = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      farmId: farm.id,
      productName: fertForm.productName,
      nutrientComposition: fertForm.nutrientComposition || null,
      concentration: fertForm.concentration || null,
      quantity: Number(fertForm.quantity),
      quantityUnit: fertForm.quantityUnit,
      areaTreated: fertForm.areaTreated ? Number(fertForm.areaTreated) : null,
      areaUnit: farm.areaUnit || 'acres',
      applicationDate: fertForm.applicationDate,
      applicationMethod: fertForm.applicationMethod,
      status: fertForm.status,
      syncToCalendar: fertForm.syncToCalendar,
      notes: fertForm.notes || null,
    };

    if (!navigator.onLine && user?.id && !editingFert) {
      await offlineService.queueJsonMutation({
        userId: user.id,
        type: 'FERTILIZER_RECORD',
        endpoint: '/farm-records/fertilizer',
        label: `Fertilizer: ${payload.productName}`,
        payload,
      });
      notify(t('offline.savedLocally', 'Saved locally — waiting to sync.'), 'warning');
      return;
    }

    try {
      if (editingFert) {
        await apiService.updateFertilizerApp(editingFert.id, payload);
        setEditingFert(null);
        notifySynced('Fertilizer record updated. Timeline, linked calendar task, and yield review flags synchronized.');
      } else {
        await apiService.createFertilizerApp(payload);
        notifySynced('Fertilizer application recorded and linked to farm timeline.');
      }
      setFertForm({
        productName: '',
        nutrientComposition: '',
        concentration: '',
        quantity: '',
        quantityUnit: 'kg',
        areaTreated: farm.area != null ? String(farm.area) : '',
        applicationDate: new Date().toISOString().slice(0, 10),
        applicationMethod: 'basal',
        status: 'completed',
        syncToCalendar: true,
        notes: '',
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save fertilizer record.', 'error');
    }
  };

  const submitIrrigation = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      farmId: farm.id,
      irrigatedAt: irrForm.irrigatedAt,
      method: irrForm.method,
      durationMinutes: irrForm.durationMinutes ? Number(irrForm.durationMinutes) : null,
      waterQuantity: irrForm.waterQuantity ? Number(irrForm.waterQuantity) : null,
      waterUnit: irrForm.waterQuantity ? irrForm.waterUnit : null,
      notes: irrForm.notes || null,
    };
    if (!navigator.onLine && user?.id) {
      await offlineService.queueJsonMutation({
        userId: user.id,
        type: 'IRRIGATION_RECORD',
        endpoint: '/farm-records/irrigation',
        label: `Irrigation (${irrForm.method})`,
        payload,
      });
      notify(t('offline.savedLocally', 'Saved locally — waiting to sync.'), 'warning');
      return;
    }
    try {
      await apiService.createIrrigationRecord(payload);
      setIrrForm({ ...irrForm, durationMinutes: '', waterQuantity: '', notes: '' });
      notifySynced('Irrigation record logged and connected to farm timeline.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save irrigation record.', 'error');
    }
  };

  const submitCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiService.createCropCycle({ farmId: farm.id, ...cycleForm });
      notifySynced('Active crop cycle updated. Prior yield estimates preserved as historical.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save crop cycle.', 'error');
    }
  };

  const recordHarvest = async () => {
    if (!harvestModal || !harvestYield) return;
    try {
      await apiService.updateCropCycle(harvestModal.id, {
        status: 'harvested',
        actualHarvestYield: Number(harvestYield),
        actualHarvestUnit: harvestUnit,
        actualHarvestDate: new Date().toISOString().slice(0, 10),
      });
      setHarvestModal(null);
      setHarvestYield('');
      notifySynced('Actual harvest record saved separately from yield estimates.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save harvest record.', 'error');
    }
  };

  const tabs: Array<{ id: RecordsTab; label: string; icon: React.ComponentType<{ className?: string }>; count?: number }> = [
    { id: 'soil', label: t('farms.records.soil', 'Soil Records'), icon: Layers, count: soilRows.length },
    { id: 'fertilizer', label: t('farms.records.fertilizer', 'Fertilizer Records'), icon: FlaskConical, count: fertRows.length },
    { id: 'irrigation', label: t('farms.records.irrigation', 'Irrigation Records'), icon: Droplets, count: irrRows.length },
    { id: 'cycles', label: t('farms.records.cropCycles', 'Crop Cycles'), icon: Sprout, count: cycleRows.length },
    { id: 'timeline', label: t('farms.records.timeline', 'Activity Timeline'), icon: Clock, count: timelineRows.length },
  ];

  return (
    <DSCard>
      <DSCardHeader className="flex-col sm:flex-row sm:items-center items-start gap-3">
        <div>
          <h2 className="text-base font-bold text-[#172D32]">
            Connected Manual Records — {farm.name}
          </h2>
          <p className="text-xs text-[#496168]">
            Manual farmer-entered logs synced across your timeline, calendar, advisor context, and yield review flags.
          </p>
        </div>
      </DSCardHeader>

      {/* Scrollable Tabs */}
      <div className="px-4 pt-3 border-b border-[#CAD8D4] flex gap-1.5 overflow-x-auto custom-scroll">
        {tabs.map((tb) => {
          const Icon = tb.icon;
          const active = tab === tb.id;
          return (
            <button
              key={tb.id}
              type="button"
              onClick={() => setTab(tb.id)}
              className={clsx(
                'inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-t-[8px] text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer',
                active
                  ? 'border-[#0E4D5C] text-[#0E4D5C] bg-[#EAF1EF]'
                  : 'border-transparent text-[#496168] hover:text-[#172D32]'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tb.label}</span>
              {typeof tb.count === 'number' && (
                <span className="px-1.5 py-0.5 rounded bg-white/80 text-[10px] tabular-nums">{tb.count}</span>
              )}
            </button>
          );
        })}
      </div>

      <DSCardContent className="space-y-6">
        {loading ? (
          <p className="text-sm text-[#496168] py-8 text-center">{t('common.loading', 'Loading...')}</p>
        ) : (
          <>
            {/* SOIL TAB */}
            {tab === 'soil' && (
              <div className="grid lg:grid-cols-12 gap-6">
                <form onSubmit={submitSoil} className="lg:col-span-5 space-y-3 bg-[#F3F6F5] p-4 rounded-[12px] border border-[#CAD8D4]">
                  <h3 className="text-sm font-bold text-[#172D32]">Add Manual Soil Record</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="sr-date" required>Test Date</Label>
                      <Input id="sr-date" type="date" value={soilForm.testDate} onChange={(e) => setSoilForm({ ...soilForm, testDate: e.target.value })} required />
                    </div>
                    <div>
                      <Label htmlFor="sr-type">Soil Type</Label>
                      <Select id="sr-type" value={soilForm.soilType} onChange={(e) => setSoilForm({ ...soilForm, soilType: e.target.value })}>
                        {['Loamy', 'Black', 'Clay', 'Sandy', 'Red', 'Silt'].map((s) => <option key={s} value={s}>{s}</option>)}
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <div><Label htmlFor="sr-ph">pH</Label><Input id="sr-ph" type="number" step="0.1" min="0" max="14" value={soilForm.ph} onChange={(e) => setSoilForm({ ...soilForm, ph: e.target.value })} /></div>
                    <div><Label htmlFor="sr-n">N</Label><Input id="sr-n" type="number" min="0" value={soilForm.nitrogen} onChange={(e) => setSoilForm({ ...soilForm, nitrogen: e.target.value })} /></div>
                    <div><Label htmlFor="sr-p">P</Label><Input id="sr-p" type="number" min="0" value={soilForm.phosphorus} onChange={(e) => setSoilForm({ ...soilForm, phosphorus: e.target.value })} /></div>
                    <div><Label htmlFor="sr-k">K</Label><Input id="sr-k" type="number" min="0" value={soilForm.potassium} onChange={(e) => setSoilForm({ ...soilForm, potassium: e.target.value })} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="sr-unit">Nutrient Unit</Label>
                      <Select id="sr-unit" value={soilForm.nutrientUnit} onChange={(e) => setSoilForm({ ...soilForm, nutrientUnit: e.target.value })}>
                        <option value="kg/ha">kg/ha</option>
                        <option value="ppm">ppm</option>
                        <option value="mg/kg">mg/kg</option>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="sr-lab">Lab / Source</Label>
                      <Input id="sr-lab" value={soilForm.labName} onChange={(e) => setSoilForm({ ...soilForm, labName: e.target.value })} placeholder="Optional" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="sr-notes">Notes</Label>
                    <Textarea id="sr-notes" rows={2} value={soilForm.notes} onChange={(e) => setSoilForm({ ...soilForm, notes: e.target.value })} />
                  </div>
                  <DSButton type="submit" className="w-full"><Plus className="w-4 h-4" /> Save Soil Record</DSButton>
                </form>

                <div className="lg:col-span-7">
                  {soilRows.length === 0 ? (
                    <EmptyState icon={<Layers className="w-5 h-5" />} title="No soil records logged" description="Add Soil Health Card or manual lab readings for this plot." />
                  ) : (
                    <ul className="divide-y divide-[#EAF1EF]">
                      {soilRows.map((s) => (
                        <li key={s.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <strong className="text-sm text-[#172D32]">{new Date(s.testDate).toLocaleDateString()}</strong>
                              {s.soilType && <Badge tone="sage">{s.soilType}</Badge>}
                              <Badge tone="neutral">Manual</Badge>
                            </div>
                            <p className="text-[#496168] mt-1 tabular-nums">
                              pH: <strong>{s.ph ?? '—'}</strong> · N: <strong>{s.nitrogen ?? '—'}</strong> · P: <strong>{s.phosphorus ?? '—'}</strong> · K: <strong>{s.potassium ?? '—'}</strong> {s.nutrientUnit}
                            </p>
                            {s.labName && <p className="text-[#536B72] mt-0.5">Lab: {s.labName}</p>}
                          </div>
                          <button
                            type="button"
                            aria-label="Delete soil record"
                            onClick={async () => { await apiService.deleteSoilRecord(s.id); notifySynced('Soil record removed.'); }}
                            className="p-2 rounded-[8px] text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* FERTILIZER TAB */}
            {tab === 'fertilizer' && (
              <div className="grid lg:grid-cols-12 gap-6">
                <form onSubmit={submitFert} className="lg:col-span-5 space-y-3 bg-[#F3F6F5] p-4 rounded-[12px] border border-[#CAD8D4]">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#172D32]">
                      {editingFert ? `Edit: ${editingFert.productName}` : 'Record Fertilizer Application'}
                    </h3>
                    {editingFert && (
                      <button type="button" onClick={() => setEditingFert(null)} className="text-xs font-semibold text-[#0E4D5C] hover:underline cursor-pointer">
                        Cancel
                      </button>
                    )}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div><Label htmlFor="fa-prod" required>Product Name</Label><Input id="fa-prod" value={fertForm.productName} onChange={(e) => setFertForm({ ...fertForm, productName: e.target.value })} placeholder="e.g. Urea, DAP, 19-19-19" required /></div>
                    <div><Label htmlFor="fa-comp">Nutrient Ratio</Label><Input id="fa-comp" value={fertForm.nutrientComposition} onChange={(e) => setFertForm({ ...fertForm, nutrientComposition: e.target.value })} placeholder="e.g. 46-0-0" /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div><Label htmlFor="fa-conc">Concentration</Label><Input id="fa-conc" value={fertForm.concentration} onChange={(e) => setFertForm({ ...fertForm, concentration: e.target.value })} placeholder="e.g. 2.5 g/L" /></div>
                    <div><Label htmlFor="fa-qty" required>Quantity</Label><Input id="fa-qty" type="number" step="0.01" min="0.01" value={fertForm.quantity} onChange={(e) => setFertForm({ ...fertForm, quantity: e.target.value })} required /></div>
                    <div>
                      <Label htmlFor="fa-unit">Unit</Label>
                      <Select id="fa-unit" value={fertForm.quantityUnit} onChange={(e) => setFertForm({ ...fertForm, quantityUnit: e.target.value })}>
                        <option value="kg">kg</option><option value="g">g</option><option value="L">L</option><option value="ml">ml</option><option value="bag">bag</option>
                      </Select>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div><Label htmlFor="fa-date" required>Application Date</Label><Input id="fa-date" type="date" value={fertForm.applicationDate} onChange={(e) => setFertForm({ ...fertForm, applicationDate: e.target.value })} required /></div>
                    <div>
                      <Label htmlFor="fa-method">Method</Label>
                      <Select id="fa-method" value={fertForm.applicationMethod} onChange={(e) => setFertForm({ ...fertForm, applicationMethod: e.target.value })}>
                        <option value="basal">Basal</option><option value="top_dress">Top dressing</option><option value="foliar">Foliar spray</option><option value="fertigation">Fertigation / Drip</option><option value="broadcast">Broadcast</option>
                      </Select>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="fa-status">Status</Label>
                      <Select id="fa-status" value={fertForm.status} onChange={(e) => setFertForm({ ...fertForm, status: e.target.value })}>
                        <option value="completed">Completed</option><option value="planned">Planned</option>
                      </Select>
                    </div>
                    <div><Label htmlFor="fa-area">Area Treated ({farm.areaUnit || 'ac'})</Label><Input id="fa-area" type="number" step="0.1" value={fertForm.areaTreated} onChange={(e) => setFertForm({ ...fertForm, areaTreated: e.target.value })} /></div>
                  </div>
                  {fertForm.status === 'planned' && !editingFert && (
                    <label className="flex items-center gap-2 text-xs text-[#172D32] cursor-pointer">
                      <input type="checkbox" checked={fertForm.syncToCalendar} onChange={(e) => setFertForm({ ...fertForm, syncToCalendar: e.target.checked })} className="w-4 h-4 accent-[#0E4D5C]" />
                      Also add planned reminder to Calendar
                    </label>
                  )}
                  <DSButton type="submit" className="w-full"><Plus className="w-4 h-4" /> {editingFert ? 'Update & Sync Records' : 'Save Fertilizer Record'}</DSButton>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  <p className="text-[11px] text-[#496168] bg-[#EAF1EF] border border-[#CAD8D4] rounded-[8px] p-2.5 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-[#0E4D5C] mt-0.5" />
                    Editing concentration, quantity, or status updates your farm timeline, any linked planned calendar task, and flags active yield estimates for review. Higher fertilizer dose does not automatically raise predicted yield.
                  </p>
                  {fertRows.length === 0 ? (
                    <EmptyState icon={<FlaskConical className="w-5 h-5" />} title="No fertilizer applications logged" description="Track planned and completed fertilizer doses manually." />
                  ) : (
                    <ul className="divide-y divide-[#EAF1EF]">
                      {fertRows.map((f) => (
                        <li key={f.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <strong className="text-sm text-[#172D32]">{f.productName}</strong>
                              <Badge tone={f.status === 'completed' ? 'sage' : 'amber'}>{f.status}</Badge>
                              {f.concentration && <Badge tone="info">{f.concentration}</Badge>}
                            </div>
                            <p className="text-[#496168] mt-1 tabular-nums">
                              {f.quantity} {f.quantityUnit}{f.nutrientComposition ? ` (${f.nutrientComposition})` : ''} · {f.applicationMethod?.replace('_', ' ') || '—'} · {new Date(f.applicationDate).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label={`Edit ${f.productName}`}
                              onClick={() => {
                                setEditingFert(f);
                                setFertForm({
                                  productName: f.productName,
                                  nutrientComposition: f.nutrientComposition || '',
                                  concentration: f.concentration || '',
                                  quantity: String(f.quantity),
                                  quantityUnit: f.quantityUnit,
                                  areaTreated: f.areaTreated != null ? String(f.areaTreated) : '',
                                  applicationDate: new Date(f.applicationDate).toISOString().slice(0, 10),
                                  applicationMethod: f.applicationMethod || 'basal',
                                  status: f.status,
                                  syncToCalendar: false,
                                  notes: f.notes || '',
                                });
                              }}
                              className="p-2 rounded-[8px] text-[#0E4D5C] hover:bg-[#EAF1EF] cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${f.productName}`}
                              onClick={async () => { await apiService.deleteFertilizerApp(f.id); notifySynced('Fertilizer record removed.'); }}
                              className="p-2 rounded-[8px] text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* IRRIGATION TAB */}
            {tab === 'irrigation' && (
              <div className="grid lg:grid-cols-12 gap-6">
                <form onSubmit={submitIrrigation} className="lg:col-span-5 space-y-3 bg-[#F3F6F5] p-4 rounded-[12px] border border-[#CAD8D4]">
                  <h3 className="text-sm font-bold text-[#172D32]">Record Irrigation</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label htmlFor="ir-date" required>Date</Label><Input id="ir-date" type="date" value={irrForm.irrigatedAt} onChange={(e) => setIrrForm({ ...irrForm, irrigatedAt: e.target.value })} required /></div>
                    <div>
                      <Label htmlFor="ir-method">Method</Label>
                      <Select id="ir-method" value={irrForm.method} onChange={(e) => setIrrForm({ ...irrForm, method: e.target.value })}>
                        <option value="drip">Drip</option><option value="sprinkler">Sprinkler</option><option value="flood">Flood</option><option value="furrow">Furrow</option><option value="manual">Manual</option><option value="rainfed">Rainfed</option>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div><Label htmlFor="ir-dur">Duration (min)</Label><Input id="ir-dur" type="number" min="1" value={irrForm.durationMinutes} onChange={(e) => setIrrForm({ ...irrForm, durationMinutes: e.target.value })} /></div>
                    <div><Label htmlFor="ir-qty">Water Qty</Label><Input id="ir-qty" type="number" step="0.1" value={irrForm.waterQuantity} onChange={(e) => setIrrForm({ ...irrForm, waterQuantity: e.target.value })} /></div>
                    <div>
                      <Label htmlFor="ir-unit">Unit</Label>
                      <Select id="ir-unit" value={irrForm.waterUnit} onChange={(e) => setIrrForm({ ...irrForm, waterUnit: e.target.value })}>
                        <option value="L">Liters</option><option value="kL">kL</option><option value="mm">mm</option><option value="hours">hours</option>
                      </Select>
                    </div>
                  </div>
                  <div><Label htmlFor="ir-notes">Notes</Label><Textarea id="ir-notes" rows={2} value={irrForm.notes} onChange={(e) => setIrrForm({ ...irrForm, notes: e.target.value })} /></div>
                  <DSButton type="submit" className="w-full"><Plus className="w-4 h-4" /> Save Irrigation Log</DSButton>
                </form>

                <div className="lg:col-span-7">
                  {irrRows.length === 0 ? (
                    <EmptyState icon={<Droplets className="w-5 h-5" />} title="No irrigation records logged" description="Track manual irrigation events with method, duration, and water volume." />
                  ) : (
                    <ul className="divide-y divide-[#EAF1EF]">
                      {irrRows.map((r) => (
                        <li key={r.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                          <div>
                            <div className="flex items-center gap-2">
                              <strong className="text-sm text-[#172D32] capitalize">{r.method}</strong>
                              <span className="text-[#536B72]">{new Date(r.irrigatedAt).toLocaleDateString()}</span>
                            </div>
                            <p className="text-[#496168] mt-0.5 tabular-nums">
                              {r.durationMinutes ? `${r.durationMinutes} min` : 'Duration unset'}
                              {r.waterQuantity ? ` · ${r.waterQuantity} ${r.waterUnit || 'L'}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            aria-label="Delete irrigation record"
                            onClick={async () => { await apiService.deleteIrrigationRecord(r.id); notifySynced('Irrigation record removed.'); }}
                            className="p-2 rounded-[8px] text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* CROP CYCLES & ACTUAL HARVEST TAB */}
            {tab === 'cycles' && (
              <div className="grid lg:grid-cols-12 gap-6">
                <form onSubmit={submitCycle} className="lg:col-span-5 space-y-3 bg-[#F3F6F5] p-4 rounded-[12px] border border-[#CAD8D4]">
                  <h3 className="text-sm font-bold text-[#172D32]">Start / Update Crop Cycle</h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div><Label htmlFor="cc-crop" required>Crop</Label><Input id="cc-crop" value={cycleForm.crop} onChange={(e) => setCycleForm({ ...cycleForm, crop: e.target.value })} required /></div>
                    <div><Label htmlFor="cc-var">Variety</Label><Input id="cc-var" value={cycleForm.variety} onChange={(e) => setCycleForm({ ...cycleForm, variety: e.target.value })} placeholder="Optional" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="cc-season">Season</Label>
                      <Select id="cc-season" value={cycleForm.season} onChange={(e) => setCycleForm({ ...cycleForm, season: e.target.value })}>
                        <option value="kharif">Kharif</option><option value="rabi">Rabi</option><option value="zaid">Zaid</option><option value="perennial">Perennial</option>
                      </Select>
                    </div>
                    <div><Label htmlFor="cc-sow">Sowing Date</Label><Input id="cc-sow" type="date" value={cycleForm.sowingDate} onChange={(e) => setCycleForm({ ...cycleForm, sowingDate: e.target.value })} /></div>
                  </div>
                  <div>
                    <Label htmlFor="cc-stage">Growth Stage</Label>
                    <Select id="cc-stage" value={cycleForm.growthStage} onChange={(e) => setCycleForm({ ...cycleForm, growthStage: e.target.value })}>
                      <option value="sowing">Sowing</option><option value="vegetative">Vegetative</option><option value="flowering">Flowering</option><option value="fruiting">Fruiting</option><option value="maturity">Maturity</option>
                    </Select>
                  </div>
                  <DSButton type="submit" className="w-full"><Plus className="w-4 h-4" /> Save Crop Cycle</DSButton>
                </form>

                <div className="lg:col-span-7">
                  {cycleRows.length === 0 ? (
                    <EmptyState icon={<Sprout className="w-5 h-5" />} title="No crop cycles logged" description="Start a crop cycle to link soil, fertilizer, irrigation, and actual harvest totals." />
                  ) : (
                    <ul className="divide-y divide-[#EAF1EF]">
                      {cycleRows.map((c) => (
                        <li key={c.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <strong className="text-sm text-[#172D32]">{c.crop} {c.variety ? `(${c.variety})` : ''}</strong>
                              <Badge tone={c.status === 'active' ? 'sage' : 'neutral'}>{c.status}</Badge>
                              <Badge tone="info">{c.growthStage}</Badge>
                            </div>
                            <p className="text-[#496168] mt-1">
                              {c.season ? `${c.season} · ` : ''}{c.sowingDate ? `Sown ${c.sowingDate}` : 'Sowing date unset'}
                              {c.actualHarvestYield != null && (
                                <strong className="text-[#237A3B] ml-2">
                                  Actual Harvest: {c.actualHarvestYield} {c.actualHarvestUnit || 'Quintals'}
                                </strong>
                              )}
                            </p>
                          </div>
                          {c.status === 'active' && (
                            <DSButton size="sm" variant="outline" onClick={() => setHarvestModal(c)}>
                              Log Actual Harvest
                            </DSButton>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* TIMELINE TAB */}
            {tab === 'timeline' && (
              <div>
                {timelineRows.length === 0 ? (
                  <EmptyState icon={<Clock className="w-5 h-5" />} title="No activity yet" description="Every manual record, edit, calendar task, and yield review shows up here." />
                ) : (
                  <ul className="space-y-3">
                    {timelineRows.map((tRow) => (
                      <li key={tRow.id} className="p-3.5 rounded-[10px] border border-[#CAD8D4] bg-[#FAFDFC] text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <Badge tone="forest">{tRow.module.replace('_', ' ')}</Badge>
                            <span className="uppercase font-bold text-[10px] text-[#496168]">{tRow.action}</span>
                          </div>
                          <span className="text-[#536B72]">{new Date(tRow.createdAt).toLocaleString()}</span>
                        </div>
                        <p className="text-sm text-[#172D32] font-medium">{tRow.summary}</p>
                        {tRow.changedFields && tRow.changedFields.length > 0 && (
                          <p className="text-[11px] text-[#496168]">Changed: {tRow.changedFields.join(' · ')}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </>
        )}
      </DSCardContent>

      <Modal
        open={Boolean(harvestModal)}
        onClose={() => setHarvestModal(null)}
        title={`Log Actual Harvest — ${harvestModal?.crop || ''}`}
        description="Recorded separately from heuristic yield estimates so historical comparisons stay accurate."
        size="sm"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <Label htmlFor="hv-qty" required>Actual Yield</Label>
              <Input id="hv-qty" type="number" step="0.1" min="0" value={harvestYield} onChange={(e) => setHarvestYield(e.target.value)} required />
            </div>
            <div>
              <Label htmlFor="hv-unit">Unit</Label>
              <Select id="hv-unit" value={harvestUnit} onChange={(e) => setHarvestUnit(e.target.value as 'Quintals' | 'Tonnes' | 'kg')}>
                <option value="Quintals">Quintals</option><option value="Tonnes">Tonnes</option><option value="kg">kg</option>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <DSButton variant="outline" onClick={() => setHarvestModal(null)}>Cancel</DSButton>
            <DSButton onClick={recordHarvest}>Save Actual Harvest</DSButton>
          </div>
        </div>
      </Modal>
    </DSCard>
  );
}
