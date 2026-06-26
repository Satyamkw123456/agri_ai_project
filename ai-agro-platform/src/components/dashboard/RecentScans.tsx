'use client';

import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { CheckCircle, AlertTriangle } from 'lucide-react';

export function RecentScans() {
    const { t } = useTranslation();

    // Mock Data
    const scans = [
        { id: 1, crop: 'Wheat', date: 'Today', status: 'Healthy' },
        { id: 2, crop: 'Tomato', date: 'Yesterday', status: 'Disease Detected' },
    ];

    return (
        <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">{t('dashboard.scans.title')}</h3>
                <Button variant="ghost" size="sm" className="text-green-600">
                    {t('dashboard.scans.viewAll')}
                </Button>
            </div>
            <div className="space-y-4">
                {scans.map((scan) => (
                    <div key={scan.id} className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
                        <div>
                            <div className="font-medium text-gray-900">{scan.crop}</div>
                            <div className="text-xs text-gray-500">{scan.date}</div>
                        </div>
                        <div className="flex items-center gap-2">
                            {scan.status === 'Healthy' ? (
                                <div className="flex items-center gap-1 text-sm font-medium text-green-600">
                                    <CheckCircle className="h-4 w-4" />
                                    {t('dashboard.scans.healthy')}
                                </div>
                            ) : (
                                <div className="flex items-center gap-1 text-sm font-medium text-red-600">
                                    <AlertTriangle className="h-4 w-4" />
                                    {t('dashboard.scans.disease')}
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </Card>
    );
}
