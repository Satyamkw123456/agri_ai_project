'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Polygon,
  Tooltip as LeafletTooltip,
  useMapEvents,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import * as turf from '@turf/turf';
import { Crosshair, Trash2, Undo2, Layers, Hand, MapPin, Pentagon, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { clsx } from 'clsx';
import type { FarmRecord } from '@/hooks/useLiveFeeds';

// Clean default Leaflet markers without broken Next.js bundling paths
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const vertexIcon = L.divIcon({
  className: 'agro-vertex-handle',
  html: '<div style="width:18px;height:18px;border-radius:9999px;background:#0E4D5C;border:3px solid #FFFFFF;box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

export type MapMode = 'navigate' | 'pin' | 'draw';
export type MapLayerId = 'standard' | 'satellite' | 'satellite_labels';

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || '';

function getLayerConfig(layer: MapLayerId) {
  if (layer === 'standard') {
    return {
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenStreetMap contributors',
      overlayUrl: null as string | null,
      overlayAttribution: '',
      providerLabel: 'Standard street map',
    };
  }
  if (MAPBOX_TOKEN) {
    if (layer === 'satellite_labels') {
      return {
        url: `https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/tiles/256/{z}/{x}/{y}@2x?access_token=${encodeURIComponent(MAPBOX_TOKEN)}`,
        attribution: '&copy; Mapbox &copy; Maxar &copy; OpenStreetMap',
        overlayUrl: null as string | null,
        overlayAttribution: '',
        providerLabel: 'Mapbox Satellite + Labels',
      };
    }
    return {
      url: `https://api.mapbox.com/v4/mapbox.satellite/{z}/{x}/{y}@2x.jpg90?access_token=${encodeURIComponent(MAPBOX_TOKEN)}`,
      attribution: '&copy; Mapbox &copy; Maxar',
      overlayUrl: null as string | null,
      overlayAttribution: '',
      providerLabel: 'Mapbox Satellite',
    };
  }
  // Esri World Imagery fallback (proper attribution required)
  return {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Sources: Esri, Maxar, Earthstar Geographics, GIS User Community',
    overlayUrl:
      layer === 'satellite_labels'
        ? 'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'
        : null,
    overlayAttribution: 'Esri Boundaries & Places',
    providerLabel: layer === 'satellite_labels' ? 'Satellite + Labels (Esri)' : 'Satellite Imagery (Esri)',
  };
}

function MapRecenter({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom() < 12 ? 15 : map.getZoom());
  }, [center, map]);
  return null;
}

function ClickHandler({
  mode,
  onPickPoint,
}: {
  mode: MapMode;
  onPickPoint: (lat: number, lon: number) => void;
}) {
  useMapEvents({
    click(e) {
      // Only alter pin/polygon when explicitly in Pin or Draw mode (prevents accidental coordinate changes!)
      if (mode === 'navigate') return;
      onPickPoint(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

export function computePolygonMetrics(points: [number, number][]) {
  if (points.length < 3) return null;
  try {
    const ring = [...points, points[0]].map(([lat, lng]) => [lng, lat]);
    const poly = turf.polygon([ring]);
    const kinks = turf.kinks(poly);
    const sqMeters = turf.area(poly);
    const acres = sqMeters / 4046.8564224;
    const hectares = sqMeters / 10000;
    const guntha = acres * 40;
    return {
      sqMeters: Math.round(sqMeters),
      acres: Number(acres.toFixed(2)),
      hectares: Number(hectares.toFixed(2)),
      guntha: Number(guntha.toFixed(1)),
      selfIntersecting: kinks.features.length > 0,
    };
  } catch {
    return null;
  }
}

export default function FarmMapClient({
  farms,
  draftLat,
  draftLon,
  draftPoints,
  mode,
  onModeChange,
  onMapClick,
  onVertexDrag,
  onUndoPoint,
  onClearPolygon,
}: {
  farms: FarmRecord[];
  draftLat: number | null;
  draftLon: number | null;
  draftPoints: [number, number][];
  mode: MapMode;
  onModeChange: (m: MapMode) => void;
  onMapClick: (lat: number, lon: number) => void;
  onVertexDrag: (index: number, lat: number, lon: number) => void;
  onUndoPoint: () => void;
  onClearPolygon: () => void;
}) {
  const { t } = useTranslation();
  const [layer, setLayer] = useState<MapLayerId>('satellite_labels');
  const [tileError, setTileError] = useState(false);

  const activeLayer = getLayerConfig(layer);
  const metrics = useMemo(() => computePolygonMetrics(draftPoints), [draftPoints]);

  const activeCenter: [number, number] = useMemo(() => {
    if (draftLat != null && draftLon != null) return [draftLat, draftLon];
    const withCoords = farms.find((f) => f.latitude != null && f.longitude != null);
    if (withCoords?.latitude != null && withCoords?.longitude != null) {
      return [withCoords.latitude, withCoords.longitude];
    }
    return [19.7515, 75.7139];
  }, [draftLat, draftLon, farms]);

  return (
    <div className="space-y-2.5">
      {/* Touch-friendly Map Mode & Layer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-[#CAD8D4] rounded-[12px] p-2">
        <div role="group" aria-label="Map interaction mode" className="inline-flex flex-wrap gap-1">
          {([
            { id: 'navigate', label: 'Pan', icon: Hand },
            { id: 'pin', label: t('farms.controls.dropPin', 'Drop Pin'), icon: MapPin },
            { id: 'draw', label: t('farms.controls.drawBoundary', 'Draw Boundary'), icon: Pentagon },
          ] as const).map((item) => {
            const Icon = item.icon;
            const selected = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onModeChange(item.id)}
                className={clsx(
                  'inline-flex items-center gap-1.5 min-h-[42px] px-3 rounded-[8px] text-xs font-semibold border transition-colors cursor-pointer',
                  selected
                    ? 'bg-[#0E4D5C] text-white border-[#0E4D5C]'
                    : 'bg-[#F3F6F5] text-[#172D32] border-[#CAD8D4] hover:bg-[#EAF1EF]'
                )}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div role="group" aria-label="Map layer selector" className="inline-flex items-center gap-1 flex-wrap">
          <Layers className="w-4 h-4 text-[#496168] mx-1 hidden sm:block" />
          {([
            { id: 'standard', label: t('farms.layers.standard', 'Standard Map') },
            { id: 'satellite', label: t('farms.layers.satellite', 'Satellite') },
            { id: 'satellite_labels', label: t('farms.layers.satelliteLabels', 'Satellite + Labels') },
          ] as const).map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={layer === l.id}
              onClick={() => { setLayer(l.id); setTileError(false); }}
              className={clsx(
                'min-h-[40px] px-2.5 rounded-[8px] text-xs font-semibold border transition-colors cursor-pointer',
                layer === l.id
                  ? 'bg-[#EAF1EF] text-[#0E4D5C] border-2 border-[#0E4D5C]'
                  : 'bg-white text-[#496168] border-[#CAD8D4] hover:bg-[#F3F6F5]'
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Map Canvas */}
      <div className="relative h-[420px] sm:h-[470px] w-full rounded-[12px] overflow-hidden border border-[#CAD8D4] bg-[#DFE9E8]">
        <MapContainer
          center={activeCenter}
          zoom={draftLat != null ? 16 : 6}
          maxZoom={19}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            key={layer}
            url={activeLayer.url}
            attribution={activeLayer.attribution}
            maxZoom={19}
            eventHandlers={{
              tileerror: () => setTileError(true),
              tileload: () => setTileError(false),
            }}
          />
          {activeLayer.overlayUrl && (
            <TileLayer
              url={activeLayer.overlayUrl}
              attribution={activeLayer.overlayAttribution}
              maxZoom={19}
            />
          )}
          <MapRecenter center={activeCenter} />
          <ClickHandler mode={mode} onPickPoint={onMapClick} />

          {/* Saved farm plots */}
          {farms.map((f) => {
            if (f.polygon?.coordinates?.[0]?.length) {
              const latlngs = f.polygon.coordinates[0].map((c) => [c[1], c[0]] as [number, number]);
              return (
                <Polygon
                  key={f.id}
                  positions={latlngs}
                  pathOptions={{ color: '#FFFFFF', weight: 2.5, fillColor: '#237A3B', fillOpacity: 0.35 }}
                >
                  <LeafletTooltip sticky>
                    <strong>{f.name}</strong>
                    {f.area != null ? ` · ${f.area} ${f.areaUnit || 'acres'}` : ''}
                  </LeafletTooltip>
                </Polygon>
              );
            }
            if (f.latitude != null && f.longitude != null) {
              return (
                <Marker key={f.id} position={[f.latitude, f.longitude]}>
                  <LeafletTooltip>
                    <strong>{f.name}</strong>
                    {f.cropType ? ` (${f.cropType})` : ''}
                  </LeafletTooltip>
                </Marker>
              );
            }
            return null;
          })}

          {/* Draft marker pin */}
          {mode !== 'draw' && draftLat != null && draftLon != null && (
            <Marker position={[draftLat, draftLon]}>
              <LeafletTooltip permanent direction="top">Selected Plot Pin</LeafletTooltip>
            </Marker>
          )}

          {/* Draft boundary polygon */}
          {draftPoints.length >= 2 && (
            <Polygon
              positions={draftPoints}
              pathOptions={{
                color: metrics?.selfIntersecting ? '#B42318' : '#D9A441',
                weight: 3,
                fillColor: metrics?.selfIntersecting ? '#B42318' : '#D9A441',
                fillOpacity: 0.25,
                dashArray: '6 4',
              }}
            />
          )}

          {/* Draggable corner vertices when editing boundary */}
          {mode === 'draw' &&
            draftPoints.map((pt, idx) => (
              <Marker
                key={`v-${idx}`}
                position={pt}
                icon={vertexIcon}
                draggable
                eventHandlers={{
                  dragend: (e) => {
                    const pos = (e.target as L.Marker).getLatLng();
                    onVertexDrag(idx, Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
                  },
                }}
              >
                <LeafletTooltip direction="top">Point {idx + 1} (drag to move)</LeafletTooltip>
              </Marker>
            ))}
        </MapContainer>

        {/* Status / Undo / Clear overlay */}
        <div className="absolute top-3 left-14 right-3 z-[400] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-white/95 border border-[#CAD8D4] shadow-sm text-[11px] font-semibold text-[#172D32]">
            <Crosshair className="w-3.5 h-3.5 text-[#0E4D5C]" />
            {mode === 'navigate'
              ? 'Pan & zoom freely — coordinates locked'
              : mode === 'pin'
                ? 'Tap map to place farm pin'
                : `Tap corners (${draftPoints.length}) or drag dots to refine`}
          </div>

          {draftPoints.length > 0 && (
            <div className="pointer-events-auto inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={onUndoPoint}
                className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-[8px] bg-white/95 border border-[#CAD8D4] text-[#172D32] text-[11px] font-semibold shadow-sm cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" /> {t('farms.controls.undo', 'Undo')}
              </button>
              <button
                type="button"
                onClick={onClearPolygon}
                className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-[8px] bg-white/95 border border-[#FECDCA] text-[#B42318] text-[11px] font-semibold shadow-sm cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> {t('farms.controls.clear', 'Clear')}
              </button>
            </div>
          )}
        </div>

        {/* Tile Error Fallback */}
        {tileError && (
          <div className="absolute bottom-3 left-3 right-3 z-[400] px-3 py-2 rounded-[8px] bg-[#FBF3DE]/95 border border-[#EED59B] text-[#6B4506] text-xs font-medium">
            Imagery tiles could not load (offline or unavailable). Switch to Standard Map or enter latitude/longitude manually.
          </div>
        )}
      </div>

      {/* Live Area Summary & Honest Imagery Metadata */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#496168]">
        <span>
          Layer: <strong className="text-[#172D32]">{activeLayer.providerLabel}</strong>
          {!MAPBOX_TOKEN && layer !== 'standard' && ' · Sub-meter urban / TerraColor rural coverage varies; verify corners on the ground.'}
        </span>
        {metrics && (
          <div className="flex flex-wrap items-center gap-2 font-semibold text-[#0E4D5C] tabular-nums">
            <span className="px-2 py-0.5 rounded bg-[#EAF1EF] border border-[#CAD8D4]">{metrics.acres} ac</span>
            <span className="px-2 py-0.5 rounded bg-[#EAF1EF] border border-[#CAD8D4]">{metrics.hectares} ha</span>
            <span className="px-2 py-0.5 rounded bg-[#EAF1EF] border border-[#CAD8D4]">{metrics.guntha} guntha</span>
          </div>
        )}
      </div>

      {metrics?.selfIntersecting && (
        <div role="alert" className="flex items-center gap-2 px-3 py-2 rounded-[8px] bg-[#FEF3F2] border border-[#FECDCA] text-xs text-[#B42318]">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Boundary lines cross each other. Drag corner dots or undo points to fix the shape before saving.</span>
        </div>
      )}
    </div>
  );
}
