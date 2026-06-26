'use client';

import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/Card';
import { User } from 'lucide-react';

export function Team() {
    const { t } = useTranslation();

    const team = [
        {
            name: t('about.team.members.ceo'),
            role: t('about.team.members.ceoRole'),
        },
        {
            name: t('about.team.members.cto'),
            role: t('about.team.members.ctoRole'),
        },
        {
            name: t('about.team.members.expert'),
            role: t('about.team.members.expertRole'),
        },
    ];

    return (
        <section className="bg-gray-50 py-16">
            <div className="container mx-auto px-4 md:px-6">
                <h2 className="mb-12 text-center text-3xl font-bold tracking-tighter sm:text-4xl text-gray-900">
                    {t('about.team.title')}
                </h2>
                <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                    {team.map((member, index) => (
                        <Card key={index} className="flex flex-col items-center p-6 text-center">
                            <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-green-100">
                                <User className="h-12 w-12 text-green-600" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900">{member.name}</h3>
                            <p className="text-gray-600">{member.role}</p>
                        </Card>
                    ))}
                </div>
            </div>
        </section>
    );
}
