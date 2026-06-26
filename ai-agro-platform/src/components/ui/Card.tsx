'use client';

import { ReactNode } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { motion } from 'framer-motion';
import { duration, reducedMotion } from '@/lib/motion';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface CardProps {
    children: ReactNode;
    className?: string;
    onClick?: () => void;
    hoverEffect?: boolean;
}

export function Card({ children, className, onClick, hoverEffect = true }: CardProps) {
    const isInteractive = hoverEffect || !!onClick;
    
    return (
        <motion.div
            initial={{ opacity: 0, y: reducedMotion ? 0 : 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: duration.base }}
            whileHover={isInteractive && !reducedMotion ? { scale: 1.01, y: -2 } : undefined}
            whileTap={onClick && !reducedMotion ? { scale: 0.98 } : undefined}
            className={cn(
                'bg-white/40 backdrop-blur-lg border border-white/30 shadow-xl rounded-xl overflow-hidden transition-colors',
                onClick && 'cursor-pointer',
                className
            )}
            onClick={onClick}
        >
            {children}
        </motion.div>
    );
}
