'use client';

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { setLocation, setLocationError } from '@/store/weatherSlice';
import { RootState } from '@/store/store';
import { Card } from '@/components/ui/Card';
import { apiService } from '@/services/apiService';
import {
  CloudSun,
  CloudRain,
  Sun,
  Wind,
  Droplets,
  Gauge,
  CloudLightning,
  Snowflake,
  CloudFog,
  Cloud,
  MapPin,
  Loader2,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  sun: Sun,
  'cloud-sun': CloudSun,
  cloud: Cloud,
  'cloud-rain': CloudRain,
  'cloud-lightning': CloudLightning,
  snowflake: Snowflake,
  'cloud-fog': CloudFog,
  'cloud-drizzle': CloudRain,
};

interface CurrentWeather {
  temperature: number;
  humidity: number;
  windSpeed: number;
  precipitation: number;
  condition: string;
  icon: string;
}

interface ForecastDay {
  date: string;
  tempMax: number;
  tempMin: number;
  desc: string;
  icon: string;
}

interface SprayWindow {
  safe: boolean;
  status?: string;
  recommendation?: string;
  reasons?: string[];
}

export function WeatherForecast() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { lat, lon } = useSelector((state: RootState) => state.weather);
  const [current, setCurrent] = useState<CurrentWeather | null>(null);
  const [forecast, setForecast] = useState<ForecastDay[]>([]);
  const [sprayWindow, setSprayWindow] = useState<SprayWindow | null>(null);
  const [loading, setLoading] = useState(true);
  const [locationName, setLocationName] = useState('Fetching location...');

  useEffect(() => {
    const defaultLat = 18.52;
    const defaultLon = 73.86;

    if (!lat || !lon) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            dispatch(setLocation({ lat: position.coords.latitude, lon: position.coords.longitude }));
          },
          (error) => {
            dispatch(setLocationError(error.message));
            dispatch(setLocation({ lat: defaultLat, lon: defaultLon }));
          }
        );
      } else {
        dispatch(setLocationError('Geolocation not supported'));
        dispatch(setLocation({ lat: defaultLat, lon: defaultLon }));
      }
    }
  }, [dispatch, lat, lon]);

  useEffect(() => {
    if (!lat || !lon) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const [cur, fc, spray] = await Promise.all([
          apiService.getCurrentWeather(lat, lon) as Promise<CurrentWeather>,
          apiService.getWeatherForecast(lat, lon) as Promise<{ forecast: ForecastDay[] }>,
          apiService.getSprayWindow(lat, lon) as Promise<SprayWindow>,
        ]);

        setCurrent(cur);
        setForecast((fc.forecast || []).slice(0, 5));
        setSprayWindow(spray);

        try {
          const locRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
          );
          const locData = (await locRes.json()) as {
            address?: { city?: string; town?: string; village?: string; county?: string };
          };
          const addr = locData.address;
          setLocationName(addr?.city || addr?.town || addr?.village || addr?.county || 'Your Farm');
        } catch {
          setLocationName('Your Farm');
        }
      } catch (err) {
        console.error('Failed to fetch weather:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [lat, lon]);

  if (loading) {
    return (
      <Card className="p-6 h-[400px] flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </Card>
    );
  }

  const CurrentIcon = current?.icon ? ICON_MAP[current.icon] || CloudSun : CloudSun;

  return (
    <Card className="p-0 overflow-hidden bg-white">
      <div className="bg-gradient-to-br from-blue-500 to-blue-700 p-6 text-white relative">
        <div className="absolute top-4 right-4 flex items-center gap-1 bg-white/20 px-3 py-1 rounded-full text-sm backdrop-blur-sm">
          <MapPin size={14} /> {locationName}
        </div>

        <h3 className="mb-6 text-lg font-semibold text-blue-50">
          {t('weatherPage.pageTitle') || 'Live Weather & Spray Window'}
        </h3>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <CurrentIcon className="h-16 w-16 text-yellow-300 drop-shadow-md" />
            <div>
              <div className="text-5xl font-bold">{Math.round(current?.temperature ?? 0)}°C</div>
              <div className="text-blue-100 font-medium text-lg capitalize">{current?.condition}</div>
            </div>
          </div>

          <div className="flex gap-6 border-t border-blue-400/30 pt-4 sm:border-0 sm:pt-0">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-blue-200 mb-1">
                <Wind className="h-4 w-4" /> <span className="text-xs">{t('weatherPage.wind') || 'Wind'}</span>
              </div>
              <div className="font-semibold text-lg">{(current?.windSpeed ?? 0).toFixed(1)} km/h</div>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-blue-200 mb-1">
                <Droplets className="h-4 w-4" /> <span className="text-xs">{t('weatherPage.humidity') || 'Humidity'}</span>
              </div>
              <div className="font-semibold text-lg">{current?.humidity ?? 0}%</div>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-blue-200 mb-1">
                <CloudRain className="h-4 w-4" /> <span className="text-xs">Precip</span>
              </div>
              <div className="font-semibold text-lg">{current?.precipitation ?? 0} mm</div>
            </div>
          </div>
        </div>
      </div>

      {sprayWindow && (
        <div className={`p-4 border-b ${sprayWindow.safe ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
          <div className="flex items-start gap-3">
            <div className={`mt-0.5 shrink-0 ${sprayWindow.safe ? 'text-green-600' : 'text-red-600'}`}>
              <Gauge size={20} />
            </div>
            <div>
              <h4 className={`font-semibold ${sprayWindow.safe ? 'text-green-800' : 'text-red-800'}`}>
                {sprayWindow.status || (sprayWindow.safe ? 'Good time to spray' : 'Not recommended to spray')}
              </h4>
              <p className={`text-sm mt-1 ${sprayWindow.safe ? 'text-green-700' : 'text-red-700'}`}>
                {sprayWindow.recommendation}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="p-6">
        <h4 className="mb-4 font-medium text-charcoal">{t('weatherPage.forecast') || '5-Day Forecast'}</h4>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {forecast.map((day, index) => {
            const date = new Date(day.date);
            const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
            const DayIcon = ICON_MAP[day.icon] || CloudSun;

            return (
              <div
                key={day.date}
                className="flex flex-col items-center rounded-xl border border-border bg-gray-50/50 p-4 text-center hover:bg-white hover:border-primary/30 transition-colors shadow-sm"
              >
                <span className="mb-3 text-sm font-medium text-grey uppercase tracking-wider">
                  {index === 0 ? 'Today' : dayName}
                </span>
                <DayIcon className="mb-3 h-8 w-8 text-primary" />
                <span className="font-bold text-charcoal text-lg mb-1">
                  {Math.round(day.tempMax)}°{' '}
                  <span className="text-grey font-normal text-sm">{Math.round(day.tempMin)}°</span>
                </span>
                <span className="text-[11px] font-medium text-grey/80 uppercase tracking-widest">
                  {day.desc}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
