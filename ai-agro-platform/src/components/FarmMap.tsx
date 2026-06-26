"use client";

import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Polygon, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Trash2, Save, MapPin } from 'lucide-react';

// Fix for default marker icons in Leaflet with Next.js
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Component to handle clicks and draw polygon
function MapEvents({ points, setPoints, isDrawing }: { points: [number, number][], setPoints: any, isDrawing: boolean }) {
  useMapEvents({
    click(e) {
      if (!isDrawing) return;
      setPoints([...points, [e.latlng.lat, e.latlng.lng]]);
    },
  });
  return null;
}

export default function FarmMap({ initialCoordinates = [] }: { initialCoordinates?: [number, number][] }) {
  const [points, setPoints] = useState<[number, number][]>(initialCoordinates);
  const [isDrawing, setIsDrawing] = useState(false);
  const [center, setCenter] = useState<[number, number]>([19.7515, 75.7139]); // Default Maharashtra

  // Try to get user location
  useEffect(() => {
    if (initialCoordinates.length === 0 && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setCenter([pos.coords.latitude, pos.coords.longitude]);
      });
    } else if (initialCoordinates.length > 0) {
      setCenter(initialCoordinates[0]);
    }
  }, [initialCoordinates]);

  // Calculate approximate area in acres (very rough estimation based on simple polygon)
  const calculateArea = (pts: [number, number][]) => {
    if (pts.length < 3) return 0;
    // Simple spherical polygon area formula (approximate)
    const earthRadius = 6371000; // meters
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      const lat1 = (p1[0] * Math.PI) / 180;
      const lat2 = (p2[0] * Math.PI) / 180;
      const lon1 = (p1[1] * Math.PI) / 180;
      const lon2 = (p2[1] * Math.PI) / 180;
      area += (lon2 - lon1) * (2 + Math.sin(lat1) + Math.sin(lat2));
    }
    area = Math.abs((area * earthRadius * earthRadius) / 2);
    const acres = area * 0.000247105;
    return acres.toFixed(2);
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl shadow-sm border border-border overflow-hidden">
      
      {/* Map Controls */}
      <div className="p-4 bg-gray-50 border-b border-border flex flex-wrap gap-4 justify-between items-center z-10 relative">
        <div className="flex items-center gap-3">
          <MapPin className="text-primary" size={20} />
          <div>
            <h3 className="font-bold text-charcoal text-sm">Farm Boundary</h3>
            <p className="text-xs text-grey">
              {points.length < 3 ? 'Click on map to draw farm perimeter' : `Estimated Area: ${calculateArea(points)} Acres`}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          {isDrawing ? (
            <button 
              onClick={() => setIsDrawing(false)}
              className="px-4 py-2 bg-charcoal text-white text-sm font-medium rounded-lg hover:bg-black transition-colors"
            >
              Stop Drawing
            </button>
          ) : (
            <button 
              onClick={() => setIsDrawing(true)}
              className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-600 transition-colors shadow-sm"
            >
              {points.length > 0 ? 'Edit Boundary' : 'Draw Boundary'}
            </button>
          )}

          <button 
            onClick={() => setPoints([])}
            disabled={points.length === 0}
            className="px-3 py-2 bg-red-50 text-red-600 border border-red-200 text-sm font-medium rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Clear Map"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {/* Map Container */}
      <div className="h-[500px] w-full relative z-0">
        <MapContainer 
          center={center} 
          zoom={13} 
          scrollWheelZoom={true} 
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapEvents points={points} setPoints={setPoints} isDrawing={isDrawing} />
          
          {points.length > 0 && (
            <Polygon 
              positions={points} 
              pathOptions={{ color: '#2e7d32', fillColor: '#4caf50', fillOpacity: 0.4, weight: 3 }} 
            />
          )}

          {points.map((pt, i) => (
            <Marker key={i} position={pt}>
              <Popup>Boundary Point {i + 1}</Popup>
            </Marker>
          ))}
        </MapContainer>

        {isDrawing && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[1000] bg-charcoal/90 text-white px-4 py-2 rounded-full text-sm font-medium shadow-lg backdrop-blur-sm flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            Click map to add boundary points
          </div>
        )}
      </div>

      {/* Save Button (Mock functionality for now) */}
      <div className="p-4 bg-white border-t border-border flex justify-end z-10 relative">
        <button 
          disabled={points.length < 3}
          className="btn-primary py-2.5 px-6 flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={() => alert(`Farm coordinates saved! Area: ${calculateArea(points)} acres.`)}
        >
          <Save size={16} /> Save Farm Profile
        </button>
      </div>

    </div>
  );
}
