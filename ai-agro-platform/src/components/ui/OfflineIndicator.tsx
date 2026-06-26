'use client';

import React, { useState, useEffect } from 'react';
import { WifiOff, Wifi, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { offlineService } from '@/services/offlineService';

export function OfflineIndicator() {
    const [isOffline, setIsOffline] = useState(false);
    const [showBackOnline, setShowBackOnline] = useState(false);

    const [queueCount, setQueueCount] = useState(0);

    useEffect(() => {
        const handleOnline = () => {
            setIsOffline(false);
            setShowBackOnline(true);
            setTimeout(() => setShowBackOnline(false), 3000);
        };
        const handleOffline = () => {
            setIsOffline(true);
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    // Periodically check queue count when offline
    useEffect(() => {
        if (!isOffline) return;
        const interval = setInterval(async () => {
           const queue = await offlineService.getQueue();
           setQueueCount(queue.length);
        }, 2000);
        return () => clearInterval(interval);
    }, [isOffline]);

    return (
        <AnimatePresence>
            {isOffline && (
                <motion.div
                    initial={{ y: -50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -50, opacity: 0 }}
                    className="fixed top-20 left-1/2 z-[60] -translate-x-1/2 w-full max-w-xs"
                >
                    <div className="mx-4 flex items-center justify-between rounded-full bg-red-600 px-4 py-2 text-white shadow-lg">
                        <div className="flex items-center gap-2 font-bold">
                            <WifiOff className="h-5 w-5" />
                            <span>OFFLINE MODE</span>
                        </div>
                        <span className="text-xs opacity-90 font-medium">{queueCount} in queue</span>
                    </div>
                </motion.div>
            )}

            {showBackOnline && (
                <motion.div
                    initial={{ y: -50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -50, opacity: 0 }}
                    className="fixed top-20 left-1/2 z-[60] -translate-x-1/2 w-full max-w-xs"
                >
                    <div className="mx-4 flex items-center justify-center rounded-full bg-green-600 px-4 py-2 text-white shadow-lg">
                        <div className="flex items-center gap-2 font-bold">
                            <Wifi className="h-5 w-5" />
                            <span>BACK ONLINE</span>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
