'use client';

import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/Card';
import { AlertTriangle, AlertOctagon, Loader2 } from 'lucide-react';
import { useSelector } from 'react-redux';
import { RootState } from '@/store/store';
import { useEffect, useState } from 'react';

export function WeatherAlerts() {
    const { t } = useTranslation();
    const { lat, lon } = useSelector((state: RootState) => state.weather);
    const [alerts, setAlerts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!lat || !lon) return;

        fetch(`/api/weather?lat=${lat}&lon=${lon}`)
            .then(res => res.json())
            .then(data => {
                if (data.aiAdvice?.weekAlerts) {
                    setAlerts(data.aiAdvice.weekAlerts);
                }
            })
            .catch(console.error)
            .finally(() => setLoading(false));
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

            {alerts.map((alert, index) => (
                <Card
                    key={index}
                    className={`relative overflow-hidden border-l-4 p-4 ${alert.severity === 'HIGH' || alert.severity === 'CRITICAL'
                            ? 'border-l-red-500 bg-red-50'
                            : 'border-l-yellow-500 bg-yellow-50'
                        }`}
                >
                    <div className="flex gap-3">
                        <div className="mt-0.5">
                            {alert.severity === 'HIGH' || alert.severity === 'CRITICAL' ? (
                                <AlertOctagon className="h-5 w-5 text-red-600" />
                            ) : (
                                <AlertTriangle className="h-5 w-5 text-yellow-600" />
                            )}
                        </div>
                        <div className="flex-1">
                            <h4 className={`text-sm font-bold ${alert.severity === 'HIGH' || alert.severity === 'CRITICAL' ? 'text-red-900' : 'text-yellow-900'
                                }`}>
                                {alert.severity} ALERT - {alert.day}
                            </h4>
                            <p className={`mt-1 text-sm ${alert.severity === 'HIGH' || alert.severity === 'CRITICAL' ? 'text-red-700' : 'text-yellow-700'
                                }`}>
                                {alert.alert}
                            </p>
                        </div>
                    </div>
                </Card>
            ))}
        </div>
    );
}
