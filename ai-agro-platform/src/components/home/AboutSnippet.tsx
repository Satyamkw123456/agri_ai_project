'use client';

import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export function AboutSnippet() {
    const { t } = useTranslation();

    return (
        <section className="bg-gray-50 py-16">
            <div className="container mx-auto px-4 md:px-6">
                <div className="flex flex-col items-center text-center">
                    <h2 className="mb-4 text-3xl font-bold tracking-tighter sm:text-4xl text-gray-900">
                        {t('about.title')}
                    </h2>
                    <p className="mb-8 max-w-[800px] text-gray-500 md:text-lg">
                        {t('about.desc')}
                    </p>
                    <Link href="/about">
                        <Button variant="outline">{t('about.cta')}</Button>
                    </Link>
                </div>
            </div>
        </section>
    );
}
