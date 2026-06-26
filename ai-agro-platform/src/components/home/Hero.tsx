'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/context/ThemeContext';

export function Hero() {
    const { t } = useTranslation();
    const { uiMode } = useTheme();
    const isFarmer = uiMode === 'farmer';

    return (
        <section className="relative overflow-hidden py-20 sm:py-32 lg:pb-32 xl:pb-36">
            <div className="container mx-auto px-4 text-center sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="bg-black/40 backdrop-blur-md border border-white/10 shadow-lg text-white mx-auto max-w-3xl rounded-2xl p-8 sm:p-12"
                >
                    <motion.h1
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.2, duration: 0.8 }}
                        className={`font-bold tracking-tight text-white ${isFarmer ? 'text-6xl sm:text-7xl md:text-8xl' : 'text-4xl sm:text-5xl md:text-6xl'}`}
                    >
                        {isFarmer ? 'SMART FARMING' : t('hero.title')}
                    </motion.h1>
                    {!isFarmer && (
                        <motion.p
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.4, duration: 0.8 }}
                            className="mx-auto mt-6 max-w-xl text-lg text-gray-200"
                        >
                            {t('hero.subtitle')}
                        </motion.p>
                    )}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.6, duration: 0.8 }}
                        className={`mt-8 flex justify-center gap-x-6 ${isFarmer ? 'flex-col gap-y-4 items-center' : ''}`}
                    >
                        <Link href="/register" className={isFarmer ? 'w-full max-w-sm' : ''}>
                            <Button size={isFarmer ? 'xl' : 'lg'} className={`shadow-lg shadow-green-500/30 ${isFarmer ? 'w-full py-6 text-2xl' : ''}`}>
                                {isFarmer ? 'START NOW' : t('hero.cta')}
                            </Button>
                        </Link>
                        <Link href="/about" className={isFarmer ? 'w-full max-w-sm' : ''}>
                            <Button variant="outline" size={isFarmer ? 'xl' : 'lg'} className={`border-white text-white hover:bg-white/10 ${isFarmer ? 'w-full py-6 text-2xl' : ''}`}>
                                {isFarmer ? 'LEARN MORE' : t('hero.secondaryCta')}
                            </Button>
                        </Link>
                    </motion.div>
                </motion.div>
            </div>
        </section>
    );
}
