'use client';

import { useTranslation } from 'react-i18next';

export function MissionVision() {
    const { t } = useTranslation();

    return (
        <section className="py-16 bg-white">
            <div className="container mx-auto px-4 md:px-6">
                <div className="grid gap-12 lg:grid-cols-2 lg:gap-8">
                    <div className="flex flex-col justify-center space-y-4">
                        <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl text-green-600">
                            {t('about.mission.title')}
                        </h2>
                        <p className="max-w-[600px] text-gray-500 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                            {t('about.mission.desc')}
                        </p>
                    </div>
                    <div className="flex flex-col justify-center space-y-4">
                        <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl text-blue-600">
                            {t('about.vision.title')}
                        </h2>
                        <p className="max-w-[600px] text-gray-500 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                            {t('about.vision.desc')}
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}
