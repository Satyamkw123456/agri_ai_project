'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { LayoutDashboard, FlaskConical, ShoppingCart, Settings, LogOut, CloudSun, Bug, CalendarDays, LineChart, Landmark, Map as MapIcon, MessageSquare, Shield, History, Menu, X, Bot } from 'lucide-react';
import { clsx } from 'clsx';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { logoutUser } from '@/store/authSlice';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ease } from '@/lib/motion';

export function Sidebar() {
    const pathname = usePathname();
    const { t } = useTranslation();
    const { user } = useAppSelector((state) => state.auth);
    const dispatch = useAppDispatch();
    const router = useRouter();

    const [drawerOpen, setDrawerOpen] = useState(false);
    const [isHovered, setIsHovered] = useState(false);

    const handleLogout = () => {
        dispatch(logoutUser());
        router.push('/login');
    };

    const linkGroups = [
        {
            label: 'AI Tools',
            links: [
                { name: 'Crop AI', shortName: 'Crop AI', href: '/dashboard/crop-ai', icon: Bot },
                { name: 'Crop Calendar', shortName: 'Calendar', href: '/dashboard/calendar', icon: CalendarDays },
            ]
        },
        {
            label: 'Farm Data',
            links: [
                { name: t('dashboard.nav.home') || 'Dashboard', shortName: 'Home', href: '/dashboard', icon: LayoutDashboard },
                { name: 'Scan History', shortName: 'History', href: '/dashboard/scan-history', icon: History },
                { name: 'Yield Estimator', shortName: 'Yield', href: '/dashboard/yield', icon: LineChart },
                { name: 'Farm Mapping', shortName: 'Farms', href: '/dashboard/farms', icon: MapIcon },
                { name: 'Govt Schemes', shortName: 'Schemes', href: '/dashboard/schemes', icon: Landmark },
            ]
        },
        {
            label: 'Market & Info',
            links: [
                { name: t('dashboard.market.title') || 'Market Prices', shortName: 'Market', href: '/dashboard/market', icon: ShoppingCart },
                { name: t('dashboard.weatherPage.pageTitle') || 'Weather', shortName: 'Weather', href: '/dashboard/weather', icon: CloudSun },
                ...(user?.role === 'admin' ? [{ name: 'Admin Panel', shortName: 'Admin', href: '/dashboard/admin', icon: Shield }] : []),
                { name: t('dashboard.nav.settings') || 'Settings', shortName: 'Settings', href: '/dashboard/settings', icon: Settings },
            ]
        }
    ];

    const allLinks = linkGroups.flatMap(g => g.links);
    const BOTTOM_NAV = allLinks.filter(l => ['/dashboard', '/dashboard/chat', '/dashboard/disease-detect', '/dashboard/weather', '/dashboard/market'].includes(l.href));

    return (
        <>
            {/* Desktop Sidebar */}
            <motion.aside
                initial={{ width: 80 }}
                animate={{ width: isHovered ? 256 : 80 }}
                transition={{ type: "spring", damping: 20, stiffness: 200 }}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                className="fixed left-4 top-24 bottom-4 z-40 hidden lg:flex flex-col glass-panel shadow-2xl rounded-3xl border border-white/20 bg-white/10 backdrop-blur-xl overflow-hidden"
            >
                <div className="flex-1 py-6 overflow-y-auto overflow-x-hidden flex flex-col [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    <div className="mb-6 px-6 whitespace-nowrap overflow-hidden">
                        <motion.h2 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: isHovered ? 1 : 0 }}
                            className="text-xs font-bold uppercase tracking-widest text-white/70"
                        >
                            Navigation
                        </motion.h2>
                    </div>
                    
                    <div className="font-medium flex-1">
                        {linkGroups.map((group, groupIdx) => (
                            <div key={group.label} className={groupIdx > 0 ? "mt-6" : ""}>
                                <div className="mb-2 px-6 whitespace-nowrap overflow-hidden h-4">
                                    <motion.div 
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: isHovered ? 1 : 0 }}
                                        className="text-[10px] tracking-widest text-white/50 uppercase"
                                    >
                                        {group.label}
                                    </motion.div>
                                </div>
                                <ul className="space-y-1 px-3">
                                    {group.links.map((link) => {
                                        const Icon = link.icon;
                                        const isActive = pathname === link.href;
                                        return (
                                            <li key={link.href} className="relative">
                                                <Link
                                                    href={link.href}
                                                    className={clsx(
                                                        'flex items-center rounded-xl p-3 transition-all duration-300 group',
                                                        isActive
                                                            ? 'bg-white/20 text-white shadow-[0_4px_12px_rgba(0,0,0,0.1)] border border-white/20'
                                                            : 'text-white/70 hover:bg-white/10 hover:text-white'
                                                    )}
                                                >
                                                    <div className="flex items-center justify-center min-w-lg">
                                                        <Icon className={clsx('h-5 w-5 transition-transform duration-300 group-hover:scale-110', isActive ? 'text-white' : 'text-white/70')} />
                                                    </div>
                                                    <motion.span 
                                                        initial={{ opacity: 0, x: -10 }}
                                                        animate={{ opacity: isHovered ? 1 : 0, x: isHovered ? 0 : -10 }}
                                                        transition={{ duration: 0.2 }}
                                                        className="ml-4 whitespace-nowrap font-semibold tracking-wide"
                                                    >
                                                        {link.name}
                                                    </motion.span>
                                                </Link>
                                                {isActive && isHovered && (
                                                    <motion.div 
                                                        layoutId="sidebar-active-pill"
                                                        className="absolute -left-3 top-1/2 -translate-y-1/2 h-8 w-1.5 rounded-r-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" 
                                                    />
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                                {groupIdx < linkGroups.length - 1 && <hr className="mt-4 border-white/10 mx-6" />}
                            </div>
                        ))}
                    </div>

                    <div className="mt-auto pt-4 px-3 w-full">
                        <div className={clsx("rounded-2xl transition-all duration-300 border border-white/10 overflow-hidden", isHovered ? "bg-white/10 p-4 shadow-lg" : "bg-transparent p-2 flex justify-center")}>
                            <div className="flex items-center gap-3 w-full">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-white/30 to-white/10 text-white shadow-inner font-bold border border-white/20">
                                    {user?.name?.charAt(0) || 'U'}
                                </div>
                                <motion.div 
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: isHovered ? 1 : 0 }}
                                    className="whitespace-nowrap overflow-hidden"
                                >
                                    <p className="text-sm font-bold text-white truncate">{user?.name || 'User'}</p>
                                    <p className="text-xs text-white/60 truncate">{user?.village || user?.district || user?.state || 'Farmer'}</p>
                                </motion.div>
                            </div>
                            
                            <motion.button
                                initial={{ opacity: 0, height: 0, marginTop: 0 }}
                                animate={{ opacity: isHovered ? 1 : 0, height: isHovered ? 'auto' : 0, marginTop: isHovered ? 12 : 0 }}
                                onClick={handleLogout}
                                className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-red-400 hover:bg-red-500/20 hover:text-red-300 transition-all border border-transparent hover:border-red-500/30 overflow-hidden"
                            >
                                <LogOut className="h-4 w-4 shrink-0" />
                                <span className="whitespace-nowrap">Logout</span>
                            </motion.button>
                        </div>
                    </div>
                </div>
            </motion.aside>

            {/* Mobile Bottom Navigation */}
            <div className="lg:hidden fixed bottom-0 left-0 w-full bg-white border-t border-gray-200 z-50 flex justify-around items-center py-2 px-1 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_10px_rgba(0,0,0,0.05)]">
                {BOTTOM_NAV.map((link) => {
                    const Icon = link.icon;
                    const isActive = pathname === link.href;
                    return (
                        <Link key={link.href} href={link.href} className={clsx("flex flex-col items-center gap-1 p-2 w-16", isActive ? "text-primary" : "text-gray-500")}>
                            <Icon size={24} className={isActive ? "text-primary fill-primary/10" : "text-gray-500"} />
                            <span className="text-[10px] font-medium tracking-tight text-center leading-tight">{link.shortName}</span>
                        </Link>
                    );
                })}
                <button onClick={() => setDrawerOpen(true)} className="flex flex-col items-center gap-1 p-2 w-16 text-gray-500">
                    <Menu size={24} />
                    <span className="text-[10px] font-medium tracking-tight text-center leading-tight">More</span>
                </button>
            </div>

            {/* Mobile Drawer Overlay */}
            {drawerOpen && (
                <>
                    <div className="lg:hidden fixed inset-0 bg-black/50 z-60 transition-opacity" onClick={() => setDrawerOpen(false)} />
                    <div className="lg:hidden fixed bottom-0 left-0 w-full bg-white rounded-t-3xl z-70 max-h-[85vh] flex flex-col animate-slide-up shadow-2xl">
                        <div className="flex justify-between items-center p-5 border-b border-gray-100">
                            <h3 className="font-heading font-bold text-xl text-charcoal">Navigation</h3>
                            <button onClick={() => setDrawerOpen(false)} className="p-2 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="overflow-y-auto p-4 space-y-1 pb-[env(safe-area-inset-bottom)] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                            {linkGroups.map((group, groupIdx) => (
                                <div key={group.label}>
                                    <div className="text-[10px] tracking-widest text-gray-400 uppercase mb-2 mt-4 px-3">{group.label}</div>
                                    {group.links.map((link) => {
                                        const Icon = link.icon;
                                        const isActive = pathname === link.href;
                                        return (
                                            <Link key={link.href} href={link.href} onClick={() => setDrawerOpen(false)} className={clsx("flex items-center gap-3 p-3.5 rounded-xl transition-colors", isActive ? "bg-green-50 text-green-700 font-medium" : "text-gray-700 hover:bg-gray-50")}>
                                                <div className={clsx("p-2 rounded-lg", isActive ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-500")}>
                                                    <Icon size={20} />
                                                </div>
                                                <span className="text-base">{link.name}</span>
                                            </Link>
                                        );
                                    })}
                                    {groupIdx < linkGroups.length - 1 && <hr className="mt-4 border-gray-100 mx-2" />}
                                </div>
                            ))}
                            <div className="mt-4 pt-4 border-t border-gray-100 px-2 pb-4">
                                <button onClick={handleLogout} className="flex items-center gap-3 w-full p-3.5 rounded-xl text-red-600 hover:bg-red-50 transition-colors font-medium">
                                    <div className="p-2 rounded-lg bg-red-50 text-red-600">
                                        <LogOut size={20} />
                                    </div>
                                    <span className="text-base">Logout</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </>
    );
}
