'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { FertilizerFormData } from '@/types';

interface FertilizerFormProps {
    onCalculate: (data: FertilizerFormData) => void;
}

export function FertilizerForm({ onCalculate }: FertilizerFormProps) {
    const { t } = useTranslation();
    const [formData, setFormData] = useState({
        nitrogen: '',
        phosphorus: '',
        potassium: '',
        soilType: 'loam',
        crop: '',
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onCalculate(formData);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900">{t('ai.fertilizer.title')}</h3>

            <div className="grid gap-4 sm:grid-cols-3">
                <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">{t('ai.fertilizer.nitrogen')}</label>
                    <input
                        type="number"
                        name="nitrogen"
                        value={formData.nitrogen}
                        onChange={handleChange}
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                        required
                        placeholder="0-100"
                    />
                </div>
                <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">{t('ai.fertilizer.phosphorus')}</label>
                    <input
                        type="number"
                        name="phosphorus"
                        value={formData.phosphorus}
                        onChange={handleChange}
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                        required
                        placeholder="0-100"
                    />
                </div>
                <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">{t('ai.fertilizer.potassium')}</label>
                    <input
                        type="number"
                        name="potassium"
                        value={formData.potassium}
                        onChange={handleChange}
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                        required
                        placeholder="0-100"
                    />
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">{t('ai.fertilizer.soilType')}</label>
                    <select
                        name="soilType"
                        value={formData.soilType}
                        onChange={handleChange}
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                    >
                        <option value="clay">{t('ai.fertilizer.soils.clay')}</option>
                        <option value="sandy">{t('ai.fertilizer.soils.sandy')}</option>
                        <option value="loam">{t('ai.fertilizer.soils.loam')}</option>
                        <option value="black">{t('ai.fertilizer.soils.black')}</option>
                    </select>
                </div>
                <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">{t('ai.fertilizer.crop')}</label>
                    <input
                        type="text"
                        name="crop"
                        value={formData.crop}
                        onChange={handleChange}
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                        required
                        placeholder="e.g. Wheat, Rice"
                    />
                </div>
            </div>

            <Button type="submit" className="w-full">
                {t('ai.fertilizer.calculate')}
            </Button>
        </form>
    );
}
