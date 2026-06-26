'use client';

import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/Card';
import { Sprout } from 'lucide-react';

interface RecommendationCardProps {
    recommendation: {
        fertilizer: string;
        description: string;
    } | null;
}

export function RecommendationCard({ recommendation }: RecommendationCardProps) {
    const { t } = useTranslation();

    if (!recommendation) return null;

    return (
        <Card className="overflow-hidden border-orange-100 bg-orange-50">
            <div className="flex items-center gap-3 border-b border-orange-100 p-4">
                <div className="rounded-full bg-orange-100 p-2 text-orange-600">
                    <Sprout className="h-6 w-6" />
                </div>
                <h3 className="font-semibold text-gray-900">{t('ai.fertilizer.recommendation')}</h3>
            </div>
            <div className="p-6">
                <h4 className="text-xl font-bold text-gray-900">{recommendation.fertilizer}</h4>
                <p className="mt-2 text-gray-700">{recommendation.description}</p>
            </div>
        </Card>
    );
}
