'use client';

import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/Card';
import { AlertTriangle, AlertOctagon, Loader2 } from 'lucide-react';
import { useSelector } from 'react-redux';
import { RootState } from '@/store/store';
import { useEffect, useState } from 'react';
import { apiService } from '@/services/apiService';

interface WeatherAlert {
  severity: 'HIGH' | 'CRITICAL' | 'MEDIUM' | 'LOW';
  day: string;
  alert: string;
}

interface SprayResponse {
  safe: boolean;
  reasons?: string[];
  recommendation?: string;
}

export function WeatherAlerts() {
  const { t } = useTranslation();
  const { lat, lon } = useSelector((state: RootState) => state.weather);
  const [alerts, setAlerts] = useState<WeatherAlert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const activeLat = lat || 18.52;
    const activeLon = lon || 73.86;
    let active = true;

    apiService
      .getSprayWindow(activeLat, activeLon)
      .then((raw) => {
        const res = raw as SprayResponse;
        if (!active) return;
        if (res && !res.safe && Array.isArray(res.reasons) && res.reasons.length > 0) {
          setAlerts(
            res.reasons.map((reason) => ({
              severity: 'HIGH',
              day: 'Next 6 Hours',
              alert: reason,
            }))
          );
        } else {
          setAlerts([]);
        }
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [lat, lon]);

  if (loading) {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900">{t('weatherPage.alerts')}</h3>
        <Card className="p-6 flex justify-center">
          <Loader2 className="animate-spin text-gray-400" size={24} />
        </Card>
      </div>
    );
  }

  if (alerts.length === 0) {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900">{t('weatherPage.alerts')}</h3>
        <Card className="p-4 text-center text-gray-500 text-sm">
          No critical weather alerts for this week.
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">{t('weatherPage.alerts')}</h3>

      {alerts.map((alert, index) => {
        const isHigh = alert.severity === 'HIGH' || alert.severity === 'CRITICAL';
        return (
          <Card
            key={index}
            className={`relative overflow-hidden border-l-4 p-4 ${
              isHigh ? 'border-l-red-500 bg-red-50' : 'border-l-yellow-500 bg-yellow-50'
            }`}
          >
            <div className="flex gap-3">
              <div className="mt-0.5">
                {isHigh ? (
                  <AlertOctagon className="h-5 w-5 text-red-600" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-yellow-600" />
                )}
              </div>
              <div className="flex-1">
                <h4 className={`text-sm font-bold ${isHigh ? 'text-red-900' : 'text-yellow-900'}`}>
                  {alert.severity} ALERT - {alert.day}
                </h4>
                <p className={`mt-1 text-sm ${isHigh ? 'text-red-700' : 'text-yellow-700'}`}>
                  {alert.alert}
                </p>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
