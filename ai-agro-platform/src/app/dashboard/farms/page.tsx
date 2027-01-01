'use client';

import React, { useState, useEffect, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import {
  MapPin,
  Plus,
  Search,
  Navigation,
  Edit3,
  Archive,
  Trash2,
} from 'lucide-react';
import { apiService } from '@/services/apiService';
import { getBrowserPosition } from '@/lib/browserUtils';
import { useFarmerContext } from '@/components/dashboard/FarmerContext';
import type { FarmRecord } from '@/hooks/useLiveFeeds';
import type { MapMode } from '@/components/farms/FarmMapClient';
import { FarmRecordsPanel, type RecordsTab } from '@/components/farms/FarmRecordsPanel';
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
  EmptyState,
  ErrorBanner,
  ConfirmDialog,
  SelectableCard,
  useToast,
} from '@/components/ui/primitives';

const FarmMapClient = dynamic(() => import('@/components/farms/FarmMapClient'), {
  ssr: false,
  loading: () => (
    <div className="h-[460px] rounded-[12px] border border-[#CAD8D4] bg-[#DFE9E8] animate-pulse flex items-center justify-center text-sm text-[#496168]">
      Loading satellite map...
    </div>
  ),
});

function FarmsContent() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const initialTabParam = (searchParams.get('tab') as RecordsTab | null) || 'soil';

  const { farms, selectedFarm, farmsLoading, farmsError, reloadFarms, setSelectedFarmId } = useFarmerContext();
  const { notify } = useToast();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [cropType, setCropType] = useState('Wheat');
  const [area, setArea] = useState('');
  const [areaUnit, setAreaUnit] = useState<'acres' | 'hectares' | 'guntha'>('acres');
  const [locationLabel, setLocationLabel] = useState('');
  const [latStr, setLatStr] = useState('');
  const [lonStr, setLonStr] = useState('');
  const [mapMode, setMapMode] = useState<MapMode>('navigate');
  const [draftPoints, setDraftPoints] = useState<[number, number][]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FarmRecord | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  // Warn before accidental navigation with unsaved farm changes
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCropType('Wheat');
    setArea('');
    setAreaUnit('acres');
    setLocationLabel('');
    setLatStr('');
    setLonStr('');
    setDraftPoints([]);
    setMapMode('navigate');
    setIsDirty(false);
  };

  const populateEdit = (f: FarmRecord) => {
    setEditingId(f.id);
    setName(f.name || '');
    setCropType(f.cropType || '');
    setArea(f.area != null ? String(f.area) : '');
    setAreaUnit((f.areaUnit as 'acres' | 'hectares' | 'guntha') || 'acres');
    setLocationLabel(f.locationLabel || '');
    setLatStr(f.latitude != null ? String(f.latitude) : '');
    setLonStr(f.longitude != null ? String(f.longitude) : '');
    if (f.polygon?.coordinates?.[0]?.length) {
      const ring = f.polygon.coordinates[0];
      setDraftPoints(ring.slice(0, -1).map((c) => [c[1], c[0]] as [number, number]));
      setMapMode('draw');
    } else {
      setDraftPoints([]);
      setMapMode('navigate');
    }
    setIsDirty(false);
  };

  const handleMapClick = (lat: number, lon: number) => {
    setIsDirty(true);
    if (mapMode === 'draw') {
      setDraftPoints((prev) => [...prev, [lat, lon]]);
      if (!latStr) setLatStr(String(lat));
      if (!lonStr) setLonStr(String(lon));
    } else if (mapMode === 'pin') {
      setLatStr(String(lat));
      setLonStr(String(lon));
    }
  };

  const handleVertexDrag = (index: number, lat: number, lon: number) => {
    setIsDirty(true);
    setDraftPoints((prev) => prev.map((pt, i) => (i === index ? [lat, lon] : pt)));
  };

  const handleSearchPlace = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(searchQuery)}`
      );
      if (!res.ok) throw new Error('Geocoding unavailable');
      const data = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
      if (!data.length) {
        notify('Location not found. Try a nearby town or enter coordinates manually.', 'warning');
      } else {
        setLatStr(Number(data[0].lat).toFixed(6));
        setLonStr(Number(data[0].lon).toFixed(6));
        setLocationLabel(data[0].display_name.split(',').slice(0, 3).join(', '));
        notify('Map centered on selected location.', 'info');
      }
    } catch {
      notify('Location search is temporarily unavailable. Enter coordinates manually.', 'warning');
    } finally {
      setSearching(false);
    }
  };

  const handleUseMyLocation = async () => {
    const pos = await getBrowserPosition();
    if ('latitude' in pos) {
      setLatStr(pos.latitude.toFixed(6));
      setLonStr(pos.longitude.toFixed(6));
      setIsDirty(true);
      notify('Current GPS coordinates applied.', 'success');
    } else {
      notify(
        pos.denied
          ? 'Location permission denied. Allow location access in browser settings or draw your boundary manually.'
          : pos.error || 'Unable to read GPS location. Try drawing your boundary manually.',
        'warning'
      );
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      let polygon = null;
      if (draftPoints.length >= 3) {
        const closed = [...draftPoints, draftPoints[0]].map(([la, lo]) => [lo, la]);
        polygon = { type: 'Polygon', coordinates: [closed] };
      }

      const payload = {
        name: name.trim(),
        cropType: cropType.trim() || null,
        area: area ? Number(area) : null,
        areaUnit,
        locationLabel: locationLabel.trim() || null,
        latitude: latStr ? Number(latStr) : null,
        longitude: lonStr ? Number(lonStr) : null,
        polygon,
      };

      if (editingId) {
        await apiService.updateFarm(editingId, payload);
        notify('Farm plot updated.', 'success');
      } else {
        const created = (await apiService.createFarm(payload)) as FarmRecord;
        setSelectedFarmId(created.id);
        notify('Farm plot saved to your account.', 'success');
      }
      resetForm();
      await reloadFarms();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save farm.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (f: FarmRecord) => {
    try {
      await apiService.updateFarm(f.id, { status: 'archived' });
      notify(`${f.name} archived.`, 'success');
      await reloadFarms();
    } catch {
      notify('Unable to archive farm.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiService.deleteFarm(deleteTarget.id);
      notify(`${deleteTarget.name} deleted.`, 'success');
      await reloadFarms();
    } catch {
      notify('Unable to delete farm.', 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  const parsedLat = latStr && Number.isFinite(Number(latStr)) ? Number(latStr) : null;
  const parsedLon = lonStr && Number.isFinite(Number(lonStr)) ? Number(lonStr) : null;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-5 sm:py-6 space-y-6">
      <PageHeader
        breadcrumbs={[{ label: t('dashboard.nav.home', 'Home'), href: '/dashboard' }, { label: t('dashboard.nav.farms', 'My Farms') }]}
        title={t('farms.title', 'My Farms & Field Mapping')}
        description={t('farms.subtitle', 'Pin your plot, view satellite imagery, draw or edit field boundaries, and manage manual soil, fertilizer, and irrigation logs.')}
      />

      {farmsError && <ErrorBanner message={farmsError} onRetry={reloadFarms} />}

      {/* Search + Satellite Map + Form */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-4 h-4 text-[#496168] absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                aria-label="Search village or district"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSearchPlace(); } }}
                placeholder={t('farms.controls.searchPlaceholder', 'Search village, taluka, or district...')}
                className="pl-9"
              />
            </div>
            <DSButton size="md" variant="outline" loading={searching} onClick={handleSearchPlace}>
              {t('farms.controls.find', 'Find')}
            </DSButton>
            <DSButton size="md" variant="secondary" onClick={handleUseMyLocation}>
              <Navigation className="w-4 h-4" /> {t('farms.controls.myGps', 'My GPS')}
            </DSButton>
          </div>

          <FarmMapClient
            farms={farms}
            draftLat={parsedLat}
            draftLon={parsedLon}
            draftPoints={draftPoints}
            mode={mapMode}
            onModeChange={setMapMode}
            onMapClick={handleMapClick}
            onVertexDrag={handleVertexDrag}
            onUndoPoint={() => setDraftPoints((p) => p.slice(0, -1))}
            onClearPolygon={() => setDraftPoints([])}
          />
          <p className="text-[11px] text-[#536B72]">
            Precise plot coordinates remain private to your account and are hidden or aggregated in administrative summaries.
          </p>
        </div>

        <DSCard className="lg:col-span-5">
          <DSCardHeader>
            <h2 className="text-base font-bold text-[#172D32]">
              {editingId ? 'Edit Farm Plot' : 'Register New Farm'}
            </h2>
            {editingId && (
              <DSButton size="sm" variant="ghost" onClick={resetForm}>
                {t('common.cancel', 'Cancel')}
              </DSButton>
            )}
          </DSCardHeader>
          <DSCardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <Label htmlFor="farm-name" required>Farm / Plot Name</Label>
                <Input id="farm-name" value={name} onChange={(e) => { setName(e.target.value); setIsDirty(true); }} placeholder="e.g. East Canal Plot" required />
              </div>
              <div>
                <Label htmlFor="farm-crop">Current Crop</Label>
                <Input id="farm-crop" value={cropType} onChange={(e) => { setCropType(e.target.value); setIsDirty(true); }} placeholder="e.g. Soybean" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Label htmlFor="farm-area">Area (auto from boundary)</Label>
                  <Input id="farm-area" type="number" step="0.01" min="0" value={area} onChange={(e) => { setArea(e.target.value); setIsDirty(true); }} placeholder="Optional" />
                </div>
                <div>
                  <Label htmlFor="farm-unit">Unit</Label>
                  <Select id="farm-unit" value={areaUnit} onChange={(e) => { setAreaUnit(e.target.value as 'acres' | 'hectares' | 'guntha'); setIsDirty(true); }}>
                    <option value="acres">{t('farms.units.acres', 'Acres')}</option>
                    <option value="hectares">{t('farms.units.hectares', 'Hectares')}</option>
                    <option value="guntha">{t('farms.units.guntha', 'Guntha')}</option>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="farm-loc">Location Label</Label>
                <Input id="farm-loc" value={locationLabel} onChange={(e) => { setLocationLabel(e.target.value); setIsDirty(true); }} placeholder="Village, District, State" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="farm-lat">Latitude (-90 to 90)</Label>
                  <Input id="farm-lat" type="number" step="0.000001" value={latStr} onChange={(e) => { setLatStr(e.target.value); setIsDirty(true); }} placeholder="18.5204" />
                </div>
                <div>
                  <Label htmlFor="farm-lon">Longitude (-180 to 180)</Label>
                  <Input id="farm-lon" type="number" step="0.000001" value={lonStr} onChange={(e) => { setLonStr(e.target.value); setIsDirty(true); }} placeholder="73.8567" />
                </div>
              </div>
              {draftPoints.length > 0 && (
                <p className="text-xs text-[#0E4D5C] bg-[#EAF1EF] border border-[#CAD8D4] rounded-[8px] px-3 py-2">
                  Boundary corners recorded: <strong>{draftPoints.length}</strong>{' '}
                  {draftPoints.length < 3 && '(add at least 3 corners)'}
                </p>
              )}
              <DSButton type="submit" size="lg" loading={saving} className="w-full">
                <Plus className="w-4 h-4" /> {editingId ? t('farms.controls.saveChanges', 'Save Changes') : t('farms.controls.saveFarm', 'Save Farm Plot')}
              </DSButton>
            </form>
          </DSCardContent>
        </DSCard>
      </div>

      {/* Saved Farms Selector Grid */}
      <DSCard>
        <DSCardHeader>
          <h2 className="text-base font-bold text-[#172D32]">Saved Farm Plots ({farms.length})</h2>
        </DSCardHeader>
        <DSCardContent>
          {farmsLoading ? (
            <p className="text-sm text-[#496168] py-8 text-center">{t('common.loading', 'Loading...')}</p>
          ) : farms.length === 0 ? (
            <EmptyState
              icon={<MapPin className="w-5 h-5" />}
              title={t('dashboard.empty.noFarms', 'No farms registered yet')}
              description={t('dashboard.empty.noFarmsDesc', 'Pick a point on the satellite map or fill the form above to add your first plot.')}
            />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {farms.map((f) => {
                const isSelected = selectedFarm?.id === f.id;
                return (
                  <div key={f.id} className="space-y-2">
                    <SelectableCard
                      selected={isSelected}
                      onSelect={() => {
                        setSelectedFarmId(f.id);
                        notify(`Active farm set to ${f.name}`, 'info');
                      }}
                      title={f.name || 'Unnamed Plot'}
                      subtitle={
                        f.locationLabel ||
                        (f.latitude != null && f.longitude != null
                          ? `${f.latitude.toFixed(4)}, ${f.longitude.toFixed(4)}`
                          : 'Location unset')
                      }
                      badge={f.cropType ? <Badge tone="sage">{f.cropType}</Badge> : undefined}
                      meta={
                        <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-[#496168]">
                          <span className="px-2 py-0.5 rounded bg-[#F3F6F5] border border-[#CAD8D4]">
                            {f.area != null ? `${f.area} ${f.areaUnit || 'acres'}` : 'Area unset'}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#F3F6F5] border border-[#CAD8D4]">
                            {f._count?.scans ?? 0} scans
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#F3F6F5] border border-[#CAD8D4]">
                            {f._count?.calendarEvents ?? 0} tasks
                          </span>
                        </div>
                      }
                    />
                    <div className="flex items-center justify-end gap-1 px-1">
                      <button
                        type="button"
                        onClick={() => populateEdit(f)}
                        aria-label={`Edit ${f.name}`}
                        className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-[8px] text-xs font-medium text-[#0E4D5C] hover:bg-[#EAF1EF] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArchive(f)}
                        aria-label={`Archive ${f.name}`}
                        className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-[8px] text-xs font-medium text-[#80560A] hover:bg-[#FBF3DE] cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" /> Archive
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(f)}
                        aria-label={`Delete ${f.name}`}
                        className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-[8px] text-xs font-medium text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DSCardContent>
      </DSCard>

      {/* Connected Manual Farm Records for the Active Selected Farm */}
      {selectedFarm && (
        <FarmRecordsPanel
          farm={selectedFarm}
          initialTab={initialTabParam}
          onDataChanged={() => void reloadFarms()}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title={`Delete "${deleteTarget?.name}"?`}
        description="Deleting a farm permanently removes its boundary and manual logs. Linked scans and calendar events remain available."
        confirmLabel="Delete Farm"
        destructive
      />
    </div>
  );
}

export default function FarmsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[#496168]">Loading farms...</div>}>
      <FarmsContent />
    </Suspense>
  );
}
