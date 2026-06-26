'use client';

import { useTranslation } from 'react-i18next';
import { CloudSun, Droplets, CloudRain, Sun, Cloud, Snowflake, CloudFog, CloudLightning, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { useSelector } from 'react-redux';
import { RootState } from '@/store/store';
import { useEffect, useState } from 'react';

const ICON_MAP: Record<string, any> = {
  'sun': Sun,
  'cloud-sun': CloudSun,
  'cloud': Cloud,
  'cloud-rain': CloudRain,
  'cloud-lightning': CloudLightning,
  'snowflake': Snowflake,
  'cloud-fog': CloudFog,
  'cloud-drizzle': CloudRain,
};

export function WeatherWidget() {
    const { t } = useTranslation();
    const { lat, lon } = useSelector((state: RootState) => state.weather);
    const [weather, setWeather] = useState<any>(null);

    useEffect(() => {
        if (!lat || !lon) return;
        fetch(`/api/weather?lat=${lat}&lon=${lon}`)
            .then(res => res.json())
            .then(data => setWeather(data.current))
            .catch(console.error);
    }, [lat, lon]);

    if (!weather) {
        return (
            <Card className="p-6 flex items-center justify-center h-[120px]">
                <Loader2 className="animate-spin text-gray-400" size={24} />
            </Card>
        );
    }

    const CurrentIcon = weather.icon ? ICON_MAP[weather.icon] || CloudSun : CloudSun;

    return (
        <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">{t('dashboard.weather.title')}</h3>
                <span className="text-xs text-gray-500">Local</span>
            </div>
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <CurrentIcon className="h-12 w-12 text-yellow-500" />
                    <div>
                        <div className="text-3xl font-bold text-gray-900">{Math.round(weather.temperature)}°C</div>
                        <div className="text-sm text-gray-500">{weather.condition}</div>
                    </div>
                </div>
                <div className="text-right">
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                        <Droplets className="h-4 w-4" />
                        <span>{weather.humidity}%</span>
                    </div>
                    <div className="text-xs text-gray-400">{t('dashboard.weather.humidity')}</div>
                </div>
            </div>
        </Card>
    );
}
