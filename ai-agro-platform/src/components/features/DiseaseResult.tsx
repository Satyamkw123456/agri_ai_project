'use client';

import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/Card';
import { AlertTriangle, CheckCircle } from 'lucide-react';

interface DiseaseResultProps {
    result: {
        disease: string;
        confidence: number;
        cure: string;
    } | null;
}

export function DiseaseResult({ result }: DiseaseResultProps) {
    const { t } = useTranslation();

    if (!result) return null;

    const isHealthy = result.disease.toLowerCase() === 'healthy';

    return (
        <Card className="overflow-hidden border-0 shadow-lg">
            <div className={`p-4 ${isHealthy ? 'bg-green-600' : 'bg-red-600'} text-white`}>
                <div className="flex items-center gap-2">
                    {isHealthy ? (
                        <CheckCircle className="h-6 w-6" />
                    ) : (
                        <AlertTriangle className="h-6 w-6" />
                    )}
                    <h3 className="text-xl font-bold">{t('ai.disease.result')}</h3>
                </div>
            </div>

            <div className="space-y-4 p-6">
                <div>
                    <label className="text-sm font-medium text-gray-500">Disease Detected</label>
                    <p className="text-2xl font-bold text-gray-900">{result.disease}</p>
                </div>

                <div>
                    <label className="text-sm font-medium text-gray-500">{t('ai.disease.confidence')}</label>
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-gray-100">
                        <div
                            className={`h-full ${isHealthy ? 'bg-green-500' : 'bg-red-500'}`}
                            style={{ width: `${result.confidence * 100}%` }}
                        />
                    </div>
                    <p className="mt-1 text-sm font-medium text-gray-700">
                        {(result.confidence * 100).toFixed(1)}%
                    </p>
                </div>

                {!isHealthy && (
                    <div className="rounded-lg bg-yellow-50 p-4">
                        <label className="text-sm font-medium text-yellow-800">{t('ai.disease.cure')}</label>
                        <p className="mt-1 text-gray-700">{result.cure}</p>
                    </div>
                )}
            </div>
        </Card>
    );
}
