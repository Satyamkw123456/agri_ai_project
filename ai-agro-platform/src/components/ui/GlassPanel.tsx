'use client';

import { ReactNode, useRef, useState } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { motion, AnimatePresence } from 'framer-motion';
import { duration, reducedMotion } from '@/lib/motion';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface GlassPanelProps {
    children: ReactNode;
    className?: string;
    onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
    interactive?: boolean;
}

export function GlassPanel({ children, className, onClick, interactive = false }: GlassPanelProps) {
    const [ripples, setRipples] = useState<{ id: number, x: number, y: number }[]>([]);
    const panelRef = useRef<HTMLDivElement>(null);

    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (onClick) onClick(e);
        
        if (interactive && panelRef.current && !reducedMotion) {
            const rect = panelRef.current.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const newRipple = { id: Date.now(), x, y };
            setRipples((prev) => [...prev, newRipple]);
            
            // Clean up ripple
            setTimeout(() => {
                setRipples((prev) => prev.filter(r => r.id !== newRipple.id));
            }, duration.base * 1000 + 100);
        }
    };

    return (
        <motion.div
            ref={panelRef}
            className={cn('glass-panel relative overflow-hidden', className, interactive && 'cursor-pointer')}
            onClick={handleClick}
            whileHover={interactive && !reducedMotion ? { scale: 1.01, y: -2 } : undefined}
            whileTap={interactive && !reducedMotion ? { scale: 0.98 } : undefined}
            transition={{ duration: duration.fast }}
        >
            <AnimatePresence>
                {ripples.map((ripple) => (
                    <motion.div
                        key={ripple.id}
                        initial={{ opacity: 0.5, scale: 0 }}
                        animate={{ opacity: 0, scale: 2 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: duration.base, ease: 'easeOut' }}
                        className="absolute bg-white/40 rounded-full pointer-events-none"
                        style={{
                            left: ripple.x,
                            top: ripple.y,
                            width: 100,
                            height: 100,
                            transform: 'translate(-50%, -50%)'
                        }}
                    />
                ))}
            </AnimatePresence>
            {children}
        </motion.div>
    );
}
