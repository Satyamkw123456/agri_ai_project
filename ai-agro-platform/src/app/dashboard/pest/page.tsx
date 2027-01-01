'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Bug, Plus, Trash2 } from 'lucide-react';
import { apiService } from '@/services/apiService';
import { usePestAI } from '@/hooks/useLiveFeeds';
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
  Textarea,
  InfoBanner,
  ErrorBanner,
  EmptyState,
  Modal,
  useToast,
} from '@/components/ui/primitives';

interface Observation {
  id: string;
  crop: string;
  pestName: string;
  observationType: string;
  severity: string;
  description?: string | null;
  locationLabel?: string | null;
  status: string;
  reviewStatus: string;
  observedAt: string;
}

export default function PestMonitoringPage() {
  const { farms, selectedFarmId } = useFarmerContext();
  const { data, loading, error, predictPest } = usePestAI();
  const { notify } = useToast();

  const [riskForm, setRiskForm] = useState({
    temperature: '28',
    humidity: '75',
    rainfall: '20',
    crop: 'Cotton',
    growthStage: 'Flowering',
  });

  const [observations, setObservations] = useState<Observation[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [obsForm, setObsForm] = useState({
    crop: 'Cotton',
    pestName: '',
    severity: 'medium',
    description: '',
    locationLabel: '',
    farmId: selectedFarmId || '',
  });
  const [savingObs, setSavingObs] = useState(false);

  const loadObservations = useCallback(async () => {
    try {
      const res = (await apiService.getPestObservations()) as { observations: Observation[] };
      setObservations(res.observations || []);
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    loadObservations();
  }, [loadObservations]);

  const handleLogObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingObs(true);
    try {
      await apiService.createPestObservation(obsForm);
      notify('Field observation logged (marked as User Report — unverified).', 'success');
      setModalOpen(false);
      setObsForm({ crop: 'Cotton', pestName: '', severity: 'medium', description: '', locationLabel: '', farmId: selectedFarmId || '' });
      loadObservations();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save observation.', 'error');
    } finally {
      setSavingObs(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Pest Monitoring' }]}
        title="Pest Monitoring & Risk Scoring"
        description="Evaluate weather-modeled pest pressure and track your own field observations separately from verified agricultural findings."
        actions={
          <DSButton size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" /> Log Observation
          </DSButton>
        }
      />

      <InfoBanner tone="info">
        Unverified scans and user-reported observations are <strong>never</strong> presented as confirmed regional outbreaks. Conduct physical scouting or consult your local KVK.
      </InfoBanner>

      <div className="grid lg:grid-cols-12 gap-6">
        <DSCard className="lg:col-span-5">
          <DSCardHeader><h2 className="text-base font-bold text-[#172D32]">Weather-Based Risk Check</h2></DSCardHeader>
          <DSCardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                predictPest({
                  ...riskForm,
                  temperature: Number(riskForm.temperature),
                  humidity: Number(riskForm.humidity),
                  rainfall: Number(riskForm.rainfall),
                }).catch(() => {});
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label htmlFor="p-temp">Temp (°C)</Label>
                  <Input id="p-temp" type="number" value={riskForm.temperature} onChange={(e) => setRiskForm({ ...riskForm, temperature: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="p-hum">Humidity %</Label>
                  <Input id="p-hum" type="number" min="0" max="100" value={riskForm.humidity} onChange={(e) => setRiskForm({ ...riskForm, humidity: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="p-rain">Rain (mm)</Label>
                  <Input id="p-rain" type="number" min="0" value={riskForm.rainfall} onChange={(e) => setRiskForm({ ...riskForm, rainfall: e.target.value })} />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="p-crop">Crop</Label>
                  <Input id="p-crop" value={riskForm.crop} onChange={(e) => setRiskForm({ ...riskForm, crop: e.target.value })} required />
                </div>
                <div>
                  <Label htmlFor="p-stage">Growth Stage</Label>
                  <Select id="p-stage" value={riskForm.growthStage} onChange={(e) => setRiskForm({ ...riskForm, growthStage: e.target.value })}>
                    {['Seedling', 'Vegetative', 'Flowering', 'Fruiting'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </Select>
                </div>
              </div>
              {error && <ErrorBanner message={error.message} />}
              <DSButton type="submit" loading={loading} className="w-full">
                <Bug className="w-4 h-4" /> Assess Risk
              </DSButton>
            </form>
          </DSCardContent>
        </DSCard>

        <DSCard className="lg:col-span-7">
          <DSCardHeader><h2 className="text-base font-bold text-[#172D32]">Modeled Risk Output</h2></DSCardHeader>
          <DSCardContent>
            {!data ? (
              <EmptyState
                icon={<Bug className="w-5 h-5" />}
                title="No assessment run yet"
                description="Enter local temperature, humidity, and rainfall to calculate epidemiological pest pressure."
              />
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 p-4 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4]">
                  <div>
                    <Badge tone={data.riskLevel === 'High' ? 'danger' : data.riskLevel === 'Medium' ? 'amber' : 'sage'}>
                      {data.riskLevel} Risk
                    </Badge>
                    <h3 className="text-lg font-bold text-[#172D32] mt-1">{data.pestName}</h3>
                    <p className="text-xs text-[#536B72]">Window: {data.timeframe}</p>
                  </div>
                  {data.mlAnalysis?.riskScore != null && (
                    <span className="text-2xl font-extrabold text-[#0E4D5C] tabular-nums">{data.mlAnalysis.riskScore}/100</span>
                  )}
                </div>
                <p className="text-sm text-[#496168] leading-relaxed">{data.reasoning}</p>
                {data.preventiveMeasures && (
                  <div className="text-xs space-y-1">
                    <strong className="text-[#172D32] uppercase text-[11px]">Scouting & Prevention</strong>
                    {data.preventiveMeasures.map((m, i) => <p key={i} className="text-[#496168]">• {m}</p>)}
                  </div>
                )}
                <p className="text-xs text-[#7A4F07] bg-[#FBF3DE] border border-[#EED59B] rounded-xl p-3">
                  {data.disclaimer || 'Modeled estimate only — confirm via physical field scouting.'}
                </p>
              </div>
            )}
          </DSCardContent>
        </DSCard>
      </div>

      {/* Logged Observations */}
      <DSCard>
        <DSCardHeader>
          <h2 className="text-base font-bold text-[#172D32]">Field Observations Log ({observations.length})</h2>
        </DSCardHeader>
        <DSCardContent>
          {observations.length === 0 ? (
            <EmptyState
              icon={<Bug className="w-5 h-5" />}
              title="No observations logged"
              description="Record pest sightings with dates and severity to track trends across your plots."
              action={<DSButton size="sm" onClick={() => setModalOpen(true)}>Log First Observation</DSButton>}
            />
          ) : (
            <ul className="divide-y divide-[#DCE7E4]">
              {observations.map((obs) => (
                <li key={obs.id} className="py-3.5 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="text-sm text-[#172D32]">{obs.pestName}</strong>
                      <Badge tone={obs.observationType === 'verified_finding' ? 'sage' : 'neutral'}>
                        {obs.observationType === 'verified_finding' ? 'Verified Finding' : 'User Report'}
                      </Badge>
                      <Badge tone={obs.severity === 'high' || obs.severity === 'critical' ? 'danger' : 'amber'}>{obs.severity}</Badge>
                    </div>
                    <p className="text-xs text-[#536B72] mt-1">
                      {obs.crop} · {new Date(obs.observedAt).toLocaleDateString()} {obs.locationLabel ? `· ${obs.locationLabel}` : ''}
                    </p>
                    {obs.description && <p className="text-xs text-[#496168] mt-1">{obs.description}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={async () => { await apiService.deletePestObservation(obs.id); loadObservations(); }}
                    className="p-1.5 text-[#B42318] hover:bg-[#FEF3F2] rounded-lg cursor-pointer"
                    aria-label="Delete observation"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </DSCardContent>
      </DSCard>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Pest Observation">
        <form onSubmit={handleLogObservation} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="o-crop" required>Crop</Label>
              <Input id="o-crop" value={obsForm.crop} onChange={(e) => setObsForm({ ...obsForm, crop: e.target.value })} required />
            </div>
            <div>
              <Label htmlFor="o-sev">Severity</Label>
              <Select id="o-sev" value={obsForm.severity} onChange={(e) => setObsForm({ ...obsForm, severity: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="o-pest" required>Observed Pest or Symptom</Label>
            <Input id="o-pest" value={obsForm.pestName} onChange={(e) => setObsForm({ ...obsForm, pestName: e.target.value })} placeholder="e.g. Whitefly clusters on underside of leaves" required />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="o-farm">Farm Plot</Label>
              <Select id="o-farm" value={obsForm.farmId} onChange={(e) => setObsForm({ ...obsForm, farmId: e.target.value })}>
                <option value="">Optional</option>
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </Select>
            </div>
            <div>
              <Label htmlFor="o-loc">Location Note</Label>
              <Input id="o-loc" value={obsForm.locationLabel} onChange={(e) => setObsForm({ ...obsForm, locationLabel: e.target.value })} placeholder="Block / Village" />
            </div>
          </div>
          <div>
            <Label htmlFor="o-desc">Description</Label>
            <Textarea id="o-desc" rows={3} value={obsForm.description} onChange={(e) => setObsForm({ ...obsForm, description: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <DSButton variant="outline" onClick={() => setModalOpen(false)}>Cancel</DSButton>
            <DSButton type="submit" loading={savingObs}>Save Report</DSButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
