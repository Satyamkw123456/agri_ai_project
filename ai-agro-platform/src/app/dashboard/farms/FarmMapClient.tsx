"use client";

import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, FeatureGroup, Polygon, Tooltip as LeafletTooltip } from 'react-leaflet';
import { EditControl } from 'react-leaflet-draw';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw/dist/leaflet.draw.css';
import { Loader2, Save, Trash2, MapPin } from 'lucide-react';
import { useAppSelector } from '@/store/hooks';

interface Plot {
  id: string;
  name: string;
  cropType: string;
  area: number;
  polygon: any;
}

// Fix for default Leaflet icons in Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function FarmMapClient() {
  const { user } = useAppSelector(state => state.auth);
  const [plots, setPlots] = useState<Plot[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const featureGroupRef = useRef<any>(null);

  useEffect(() => {
    fetchPlots();
  }, []);

  const fetchPlots = async () => {
    try {
      const res = await fetch('/api/farms');
      if (res.ok) {
        const data = await res.json();
        const parsedPlots = data.plots.map((p: any) => ({
          ...p,
          polygon: JSON.parse(p.polygon),
        }));
        setPlots(parsedPlots);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreated = async (e: any) => {
    const { layerType, layer } = e;
    if (layerType === 'polygon') {
      const geojson = layer.toGeoJSON();
      // Calculate rough area in acres (Leaflet geometryutil would be better, but we will mock a static value for demo if needed)
      // For real calculation, one would use turf.js
      const area = 2.5; // Mocked area

      setSaving(true);
      try {
        const res = await fetch('/api/farms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: `Plot ${plots.length + 1}`,
            cropType: user?.mainCrops?.split(',')[0] || 'Unknown',
            area,
            polygon: geojson.geometry,
          })
        });
        if (res.ok) {
          const newPlot = await res.json();
          setPlots(prev => [{...newPlot.plot, polygon: JSON.parse(newPlot.plot.polygon)}, ...prev]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setSaving(false);
        // Remove the drawn layer since we render it via state now
        featureGroupRef.current?.removeLayer(layer);
      }
    }
  };

  const center: [number, number] = [20.5937, 78.9629]; // Default India center

  return (
    <div className="card p-4 h-[600px] relative border border-border shadow-sm flex flex-col">
       <div className="flex justify-between items-center mb-4">
          <h3 className="heading-h4 text-charcoal flex items-center gap-2"><MapPin className="text-primary" size={18}/> Geospatial Farm Boundaries</h3>
          {saving && <span className="text-sm font-medium text-primary flex items-center gap-1"><Loader2 size={14} className="animate-spin"/> Saving Plot...</span>}
       </div>
       
       <div className="flex-1 rounded-xl overflow-hidden border border-border">
          <MapContainer center={center} zoom={5} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              attribution="Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EAP, and the GIS User Community"
            />
            <FeatureGroup ref={featureGroupRef}>
              <EditControl
                position="topright"
                onCreated={handleCreated}
                draw={{
                  rectangle: false,
                  circle: false,
                  circlemarker: false,
                  marker: false,
                  polyline: false,
                  polygon: {
                    allowIntersection: false,
                    drawError: { color: '#e1e100', message: '<strong>Oh snap!<strong> you can\'t draw that!' },
                    shapeOptions: { color: '#16a34a' }
                  }
                }}
              />
              {plots.map((plot) => {
                 // GeoJSON coordinates are [lng, lat], Leaflet wants [lat, lng]
                 const latlngs = plot.polygon.coordinates[0].map((coord: number[]) => [coord[1], coord[0]]);
                 return (
                   <Polygon key={plot.id} positions={latlngs} pathOptions={{ color: '#16a34a', fillColor: '#16a34a', fillOpacity: 0.4 }}>
                      <LeafletTooltip direction="center" permanent className="bg-white/90 border-none shadow-md font-bold text-charcoal text-xs p-1 rounded">
                         {plot.name}<br/><span className="text-primary">{plot.cropType}</span>
                      </LeafletTooltip>
                   </Polygon>
                 )
              })}
            </FeatureGroup>
          </MapContainer>
       </div>
    </div>
  );
}
