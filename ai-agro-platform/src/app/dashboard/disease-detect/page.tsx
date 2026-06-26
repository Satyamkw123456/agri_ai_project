'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useAppSelector } from '@/store/hooks';
import { offlineService } from '@/services/offlineService';
import { apiService } from '@/services/apiService';
import { useRouter } from 'next/navigation';

export default function DiseaseDetectPage() {
    const { isAuthenticated } = useAppSelector((state) => state.auth);
    const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
    const router = useRouter();
    const [progress, setProgress] = useState(0);
    const [scanState, setScanState] = useState<'IDLE' | 'SCANNING' | 'RESULTS'>('IDLE');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isOffline, setIsOffline] = useState(false);
    
    useEffect(() => {
        if (!isAuthenticated) router.push('/login');
        setIsOffline(!navigator.onLine);
        const handleOffline = () => setIsOffline(true);
        const handleOnline = () => setIsOffline(false);
        window.addEventListener('offline', handleOffline);
        window.addEventListener('online', handleOnline);
        return () => {
            window.removeEventListener('offline', handleOffline);
            window.removeEventListener('online', handleOnline);
        };
    }, [isAuthenticated, router]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setSelectedFile(e.target.files[0]);
        }
    };

    const handleScan = async () => {
        if (!selectedFile) return;

        setScanState('SCANNING');
        
        if (isOffline) {
            // Queue offline
            const reader = new FileReader();
            reader.readAsDataURL(selectedFile);
            reader.onload = async () => {
                await offlineService.queueMessage('DISEASE_SCAN', { 
                    image: reader.result, 
                    cropType: 'Rice',
                    token: token 
                });
                alert('You are offline. Scan has been queued and will upload when connectivity is restored.');
                setScanState('IDLE');
                setSelectedFile(null);
            };
            return;
        }

        // Simulate network or real call if connected
        try {
            // we can call apiService.detectDisease here, but for now we simulate the Stitch result
            setTimeout(() => {
                setScanState('RESULTS');
                setTimeout(() => setProgress(94), 300);
            }, 1500);
        } catch (err) {
            console.error('Scan error:', err);
            setScanState('IDLE');
        }
    };

    const radius = 50;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (progress / 100 * circumference);

    if (scanState === 'IDLE' || scanState === 'SCANNING') {
        return (
            <div className="bg-background min-h-screen text-on-surface font-body-md pt-8 px-margin-mobile md:px-margin-desktop">
                <div className="max-w-2xl mx-auto bg-white p-xl rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] border border-outline-variant/20 mt-12">
                    <h2 className="font-headline-lg text-headline-lg text-primary mb-md">New Field Scan</h2>
                    <p className="font-body-md text-on-surface-variant mb-lg">Upload a photo of your crop to analyze for diseases and anomalies.</p>
                    
                    <div className="border-2 border-dashed border-outline-variant rounded-xl p-xl flex flex-col items-center justify-center bg-surface-container-low mb-lg">
                        <span className="material-symbols-outlined text-4xl text-secondary mb-md">add_a_photo</span>
                        <input type="file" accept="image/*" onChange={handleFileChange} className="mb-md text-sm text-on-surface-variant" />
                        {selectedFile && <p className="font-label-sm text-secondary">Selected: {selectedFile.name}</p>}
                    </div>
                    
                    <button 
                        onClick={handleScan}
                        disabled={!selectedFile || scanState === 'SCANNING'}
                        className="w-full bg-primary text-white py-md rounded-xl font-label-md hover:bg-primary-container disabled:opacity-50 transition-all flex items-center justify-center gap-xs"
                    >
                        {scanState === 'SCANNING' ? 'Analyzing...' : (isOffline ? 'Queue Offline Scan' : 'Run Analysis')}
                        {scanState !== 'SCANNING' && <span className="material-symbols-outlined text-[18px]">document_scanner</span>}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-background min-h-screen text-on-surface font-body-md pb-24">
            <main className="pt-8 max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop space-y-lg animate-fade-in">
                {/* Hero Header */}
                <section className="relative w-full h-[300px] md:h-[400px] rounded-2xl overflow-hidden shadow-lg">
                    <div 
                        className="absolute inset-0 bg-cover bg-center" 
                        style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuB-chImhr5WTkN3xankG-j6RjWRKgSsZlfueQOoOUgZiXYF6QwsYG3xREOHR12hfky1zdpTvFPVZy_KSCj7a24R3kMt_WaPyXxXYTaF3JUlFUTKVcXEdUSHZiYU8XmLwAEkeP6eHBkrSsqaUtuE9aO5nALYFlwnuaUuwHCJpW12w97GX-oljUv9yp_Lx7UgtAhnlbWLH8JB_far1r_AMj6EbPcQESu59FwKZ2Wr72LAKcZhZQ2VuqxGfdmUKxYTZG5pus_hKtahpxI')" }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-primary/80 to-transparent"></div>
                    <div className="absolute bottom-0 left-0 p-xl flex flex-col md:flex-row md:items-end justify-between w-full gap-lg z-10">
                        <div className="text-white">
                            <span className="bg-error text-white px-4 py-1 rounded-full font-label-md text-label-md mb-2 inline-block">High Severity</span>
                            <h2 className="font-display-lg text-display-lg leading-tight">Leaf Blast Detected</h2>
                            <p className="font-body-lg text-body-lg opacity-90">Magnaporthe oryzae • Rice Paddy Field #04</p>
                        </div>
                        <div className="flex gap-md">
                            <button className="bg-[#D4742C] text-white px-lg py-sm rounded-xl font-label-md hover:brightness-110 transition-all flex items-center gap-2">
                                <span className="material-symbols-outlined">description</span> Export Report
                            </button>
                            <button onClick={() => setScanState('IDLE')} className="bg-white/20 backdrop-blur text-white px-lg py-sm rounded-xl font-label-md hover:bg-white/30 transition-all flex items-center gap-2">
                                <span className="material-symbols-outlined">refresh</span> New Scan
                            </button>
                        </div>
                    </div>
                </section>

                {/* Analysis Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
                    {/* Confidence & Prediction Bento */}
                    <div className="lg:col-span-4 space-y-gutter">
                        <div className="bg-surface-container-lowest p-xl rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] border border-outline-variant/30 flex flex-col items-center justify-center text-center">
                            <h3 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider mb-lg">AI Confidence</h3>
                            <div className="relative w-[120px] h-[120px]">
                                <svg className="-rotate-90 transform-origin-center" height="120" width="120">
                                    <circle className="text-surface-container-high" cx="60" cy="60" fill="transparent" r={radius} stroke="currentColor" strokeWidth="10"></circle>
                                    <circle 
                                        className="text-secondary transition-all duration-1000 ease-out" 
                                        cx="60" cy="60" fill="transparent" r={radius} 
                                        stroke="currentColor" 
                                        strokeDasharray={circumference} 
                                        strokeDashoffset={offset} 
                                        strokeLinecap="round" 
                                        strokeWidth="10"
                                    ></circle>
                                </svg>
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <span className="font-headline-md text-headline-md text-primary">{progress}%</span>
                                </div>
                            </div>
                            <p className="mt-md text-on-surface-variant font-body-md px-4">Our neural network confirms the presence of fungal spores with high precision.</p>
                        </div>

                        <div className="bg-surface-container-highest p-xl rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] border border-outline-variant/30">
                            <div className="flex items-center gap-3 mb-md">
                                <span className="material-symbols-outlined text-error text-[32px]">trending_down</span>
                                <h3 className="font-headline-md text-headline-md">Economic Impact</h3>
                            </div>
                            <div className="space-y-sm">
                                <div className="flex justify-between items-center">
                                    <span className="text-on-surface-variant">Untreated Loss</span>
                                    <span className="text-error font-bold">15-20% Yield</span>
                                </div>
                                <div className="w-full bg-outline-variant/30 h-3 rounded-full overflow-hidden">
                                    <div className="bg-error h-full w-[20%]"></div>
                                </div>
                                <p className="text-label-sm text-on-surface-variant italic">Estimated revenue reduction: ₹35,000 - ₹48,000 per acre.</p>
                            </div>
                        </div>
                    </div>

                    {/* Treatment Plan */}
                    <div className="lg:col-span-8 space-y-gutter">
                        <div className="bg-surface-container-lowest rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] border border-outline-variant/30 overflow-hidden">
                            <div className="p-xl border-b border-outline-variant/30 bg-surface-container-low/50">
                                <h3 className="font-headline-md text-headline-md flex items-center gap-2 text-primary">
                                    <span className="material-symbols-outlined text-secondary">medical_services</span>
                                    Recommended Treatment Plan
                                </h3>
                            </div>
                            <div className="p-xl grid grid-cols-1 md:grid-cols-2 gap-xl">
                                <div className="space-y-md">
                                    <h4 className="font-label-md text-[#D4742C] uppercase tracking-wide">Fungicides (Immediate)</h4>
                                    <ul className="space-y-md">
                                        <li className="flex items-start gap-3">
                                            <span className="material-symbols-outlined text-on-surface-variant mt-1 text-[20px]">check_circle</span>
                                            <div>
                                                <p className="font-label-md">Tricyclazole 75% WP</p>
                                                <p className="text-label-sm text-on-surface-variant">Apply 120g/acre diluted in 200L water.</p>
                                            </div>
                                        </li>
                                        <li className="flex items-start gap-3">
                                            <span className="material-symbols-outlined text-on-surface-variant mt-1 text-[20px]">check_circle</span>
                                            <div>
                                                <p className="font-label-md">Azoxystrobin + Difenoconazole</p>
                                                <p className="text-label-sm text-on-surface-variant">Broad spectrum preventive measure.</p>
                                            </div>
                                        </li>
                                    </ul>
                                </div>
                                <div className="space-y-md">
                                    <h4 className="font-label-md text-secondary uppercase tracking-wide">Organic Alternatives</h4>
                                    <ul className="space-y-md">
                                        <li className="flex items-start gap-3">
                                            <span className="material-symbols-outlined text-secondary mt-1 text-[20px]">eco</span>
                                            <div>
                                                <p className="font-label-md">Neem Oil Spray</p>
                                                <p className="text-label-sm text-on-surface-variant">5ml per liter of water. Apply at dusk.</p>
                                            </div>
                                        </li>
                                    </ul>
                                </div>
                            </div>
                            <div className="p-xl bg-secondary-container/20 border-t border-outline-variant/30 flex flex-col md:flex-row items-center justify-between gap-md">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container">
                                        <span className="material-symbols-outlined">smart_toy</span>
                                    </div>
                                    <p className="text-label-md">Was this analysis accurate for your field condition?</p>
                                </div>
                                <div className="flex gap-sm">
                                    <button className="flex items-center gap-2 px-md py-xs rounded-full border border-outline hover:bg-surface-container-high transition-all text-on-surface-variant">
                                        <span className="material-symbols-outlined text-[18px]">thumb_up</span> Correct
                                    </button>
                                    <button className="flex items-center gap-2 px-md py-xs rounded-full border border-outline hover:bg-surface-container-high transition-all text-on-surface-variant">
                                        <span className="material-symbols-outlined text-[18px]">thumb_down</span> Incorrect
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
                            <button className="bg-primary text-white p-lg rounded-2xl flex items-center justify-between group hover:shadow-xl transition-all">
                                <div className="flex items-center gap-4 text-left">
                                    <span className="material-symbols-outlined text-[36px] text-primary-fixed">calendar_today</span>
                                    <div>
                                        <h4 className="font-label-md">Schedule Treatment</h4>
                                        <p className="text-label-sm opacity-80">Add to farm operations calendar</p>
                                    </div>
                                </div>
                                <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">arrow_forward</span>
                            </button>
                            <button className="bg-white border-2 border-primary text-primary p-lg rounded-2xl flex items-center justify-between group hover:bg-primary/5 transition-all">
                                <div className="flex items-center gap-4 text-left">
                                    <span className="material-symbols-outlined text-[36px]">local_pharmacy</span>
                                    <div>
                                        <h4 className="font-label-md">Order Supplies</h4>
                                        <p className="text-label-sm text-on-surface-variant">Quick buy recommended fungicides</p>
                                    </div>
                                </div>
                                <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">arrow_forward</span>
                            </button>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
