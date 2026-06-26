'use client';

import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export function CTA() {
    const { t } = useTranslation();

    return (
        <section className="bg-green-600 py-16 text-white">
            <div className="container mx-auto px-4 text-center md:px-6">
                <div className="flex flex-col items-center space-y-4">
                    <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">
                        {t('cta.title')}
                    </h2>
                    <p className="max-w-[600px] text-green-100 md:text-xl">
                        {t('cta.desc')}
                    </p>
                    <Link href="/signup">
                        <Button size="lg" className="bg-white text-green-600 hover:bg-green-50">
                            {t('cta.button')}
                        </Button>
                    </Link>
                </div>
            </div>
        </section>
    );
}
