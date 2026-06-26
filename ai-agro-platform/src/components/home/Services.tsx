'use client';

import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/Card';
import { Scan, TrendingUp, CloudSun, Users } from 'lucide-react';

export function Services() {
    const { t } = useTranslation();

    const services = [
        {
            icon: <Scan className="h-10 w-10 text-green-600" />,
            title: t('services.disease.title'),
            desc: t('services.disease.desc'),
        },
        {
            icon: <TrendingUp className="h-10 w-10 text-blue-600" />,
            title: t('services.market.title'),
            desc: t('services.market.desc'),
        },
        {
            icon: <CloudSun className="h-10 w-10 text-yellow-500" />,
            title: t('services.weather.title'),
            desc: t('services.weather.desc'),
        },
        {
            icon: <Users className="h-10 w-10 text-purple-600" />,
            title: t('services.expert.title'),
            desc: t('services.expert.desc'),
        },
    ];

    return (
        <section className="py-16 bg-white">
            <div className="container mx-auto px-4 md:px-6">
                <h2 className="mb-12 text-center text-3xl font-bold tracking-tighter sm:text-4xl text-gray-900">
                    {t('services.title')}
                </h2>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {services.map((service, index) => (
                        <Card key={index} className="flex flex-col items-center p-6 text-center hover:shadow-lg transition-shadow">
                            <div className="mb-4 rounded-full bg-gray-50 p-3">
                                {service.icon}
                            </div>
                            <h3 className="mb-2 text-xl font-bold text-gray-900">{service.title}</h3>
                            <p className="text-gray-500">{service.desc}</p>
                        </Card>
                    ))}
                </div>
            </div>
        </section>
    );
}
