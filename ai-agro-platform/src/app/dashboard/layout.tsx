'use client';

import { Sidebar } from '@/components/dashboard/Sidebar';
import { useAppSelector } from '@/store/hooks';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { KisanAIWidget } from '@/components/chat/KisanAIWidget';
import { AnimatePresence, motion } from 'framer-motion';
import { duration, ease } from '@/lib/motion';

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { isAuthenticated, isLoading } = useAppSelector((state) => state.auth);
    const router = useRouter();
    const pathname = usePathname();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (mounted && !isAuthenticated && !isLoading) {
            router.replace('/login');
        }
    }, [isAuthenticated, isLoading, router, mounted]);

    if (!mounted) {
        return null; // Prevents hydration mismatch
    }

    if (!isAuthenticated) {
        return null; // Or a loading spinner
    }

    return (
        <div className="flex min-h-screen bg-white w-full relative">
            <Sidebar />
            <main className="flex-1 w-full lg:ml-28 relative pb-20 lg:pb-0 overflow-hidden px-4 md:px-8 py-6">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={pathname}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: duration.base, ease: ease.standard }}
                        className="w-full min-h-full"
                    >
                        {children}
                    </motion.div>
                </AnimatePresence>
            </main>
            <KisanAIWidget />
        </div>
    );
}