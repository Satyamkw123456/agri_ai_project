import { ButtonHTMLAttributes, forwardRef } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useTheme } from '@/context/ThemeContext';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
    size?: 'sm' | 'md' | 'lg' | 'xl';
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
        const { uiMode } = useTheme();

        const variants = {
            primary: 'bg-green-600 text-white hover:bg-green-700',
            secondary: 'bg-yellow-500 text-white hover:bg-yellow-600',
            outline: 'border-2 border-green-600 text-green-600 hover:bg-green-50',
            ghost: 'hover:bg-gray-100 text-gray-700',
        };

        const sizes = {
            sm: 'px-3 py-1.5 text-sm',
            md: 'px-4 py-2 text-base',
            lg: 'px-6 py-3 text-lg',
            xl: 'px-8 py-4 text-xl',
        };

        // If uiMode is farmer, force it to at least lg size
        const effectiveSize = uiMode === 'farmer' ? (size === 'sm' ? 'lg' : 'xl') : size;

        return (
            <button
                ref={ref}
                className={cn(
                    'inline-flex items-center justify-center rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:pointer-events-none shadow-sm',
                    variants[variant],
                    sizes[effectiveSize as keyof typeof sizes],
                    uiMode === 'farmer' && 'font-bold uppercase tracking-wide border-2',
                    className
                )}
                {...props}
            />
        );
    }
);

Button.displayName = 'Button';

export { Button };

