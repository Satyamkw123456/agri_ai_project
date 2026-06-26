export default function Page() {
  return (
    <main className="flex-1 min-w-0 flex flex-col gap-lg h-full overflow-y-auto pb-xl pr-xs">
{/*  Commodity Insights Hero (Glassmorphism + Dark Gradient)  */}
<section className="bg-linear-to-br from-primary to-primary-container text-on-primary rounded-2xl p-xl relative overflow-hidden shadow-lg shrink-0 group">
{/*  Background decorative elements  */}
<div className="absolute inset-0 opacity-10 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMSIgZmlsbD0iI0ZGRiIvPjwvc3ZnPg==')] pointer-events-none"></div>
<div className="absolute -right-20 -top-20 w-64 h-64 bg-secondary rounded-full blur-[80px] opacity-50"></div>
<div className="relative z-10 glass-hero bg-surface-container-lowest/5 border border-surface-container-lowest/10 rounded-xl p-lg flex flex-col md:flex-row gap-lg justify-between items-start md:items-center">
<div className="flex flex-col gap-sm max-w-md">
<div className="flex items-center gap-xs">
<span className="material-symbols-outlined text-secondary-fixed">trending_up</span>
<span className="font-label-sm text-label-sm text-secondary-fixed tracking-wider uppercase">Live Market Pulse</span>
</div>
<h2 className="font-headline-lg text-headline-lg font-bold">Commodity Insights</h2>
<p className="font-body-md text-body-md text-primary-fixed-dim opacity-90">Real-time analysis of Wheat and Rice pricing across major national mandis. Volatility is currently low.</p>
</div>
{/*  Trend Sparklines (Simulated)  */}
<div className="flex gap-md w-full md:w-auto">
<div className="bg-surface-container-lowest/10 rounded-lg p-sm border border-surface-container-lowest/20 flex-1 md:w-40 flex flex-col gap-xs">
<div className="flex justify-between items-center">
<span className="font-label-sm text-label-sm text-surface-container-lowest opacity-80">Wheat (Premium)</span>
<span className="font-label-sm text-label-sm text-secondary-container">+1.2%</span>
</div>
<span className="font-headline-md text-headline-md font-bold">₹2,840<span className="text-label-sm font-normal opacity-70">/q</span></span>
{/*  SVG Sparkline  */}
<svg className="w-full h-8 mt-1" preserveAspectRatio="none" viewBox="0 0 100 30">
<path d="M0 25 Q 20 15, 40 20 T 70 10 T 100 5" fill="none" stroke="#aeeecb" strokeLinecap="round" strokeWidth="2"></path>
</svg>
</div>
<div className="bg-surface-container-lowest/10 rounded-lg p-sm border border-surface-container-lowest/20 flex-1 md:w-40 flex flex-col gap-xs">
<div className="flex justify-between items-center">
<span className="font-label-sm text-label-sm text-surface-container-lowest opacity-80">Rice (Basmati)</span>
<span className="font-label-sm text-label-sm text-error-container">-0.5%</span>
</div>
<span className="font-headline-md text-headline-md font-bold">₹4,120<span className="text-label-sm font-normal opacity-70">/q</span></span>
{/*  SVG Sparkline  */}
<svg className="w-full h-8 mt-1" preserveAspectRatio="none" viewBox="0 0 100 30">
<path d="M0 10 Q 20 20, 40 15 T 70 25 T 100 20" fill="none" stroke="#ffdad6" strokeLinecap="round" strokeWidth="2"></path>
</svg>
</div>
</div>
</div>
</section>
{/*  Interactive Data Table  */}
<section className="bg-surface-container-lowest rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] flex-1 flex flex-col overflow-hidden border border-outline-variant/10">
<div className="p-lg border-b border-outline-variant/20 flex justify-between items-center">
<h3 className="font-headline-md text-[20px] font-bold text-on-surface">Active Mandi Rates</h3>
<button className="text-primary hover:bg-surface-container rounded-lg p-xs transition-colors flex items-center gap-xs font-label-sm text-label-sm">
<span className="material-symbols-outlined text-[18px]">download</span> Export
                    </button>
</div>
<div className="overflow-x-auto flex-1">
<table className="w-full text-left border-collapse">
<thead className="bg-primary/5 text-primary sticky top-0 backdrop-blur-sm z-10">
<tr>
<th className="py-sm px-lg font-label-md text-label-md font-semibold border-b border-outline-variant/20">Mandi</th>
<th className="py-sm px-lg font-label-md text-label-md font-semibold border-b border-outline-variant/20">Location</th>
<th className="py-sm px-lg font-label-md text-label-md font-semibold border-b border-outline-variant/20">Price (₹/q)</th>
<th className="py-sm px-lg font-label-md text-label-md font-semibold border-b border-outline-variant/20">24h Change</th>
<th className="py-sm px-lg font-label-md text-label-md font-semibold border-b border-outline-variant/20 text-right">Action</th>
</tr>
</thead>
<tbody className="font-body-md text-body-md text-on-surface-variant divide-y divide-outline-variant/20">
{/*  Row 1  */}
<tr className="hover:bg-surface-container-lowest/50 transition-colors group">
<td className="py-md px-lg font-medium text-on-surface flex items-center gap-xs">
<span className="w-2 h-2 rounded-full bg-secondary"></span> Azadpur
                                </td>
<td className="py-md px-lg">New Delhi, DL</td>
<td className="py-md px-lg font-semibold text-on-surface">₹2,850</td>
<td className="py-md px-lg">
<span className="inline-flex items-center gap-base px-2 py-1 rounded-full bg-secondary/10 text-secondary font-label-sm text-label-sm">
<span className="material-symbols-outlined text-[14px]">arrow_upward</span> 2.4%
                                    </span>
</td>
<td className="py-md px-lg text-right">
<button className="bg-on-tertiary-container text-surface-container-lowest font-label-md text-label-md px-sm py-xs rounded-xl hover:bg-tertiary-container transition-colors shadow-sm opacity-90 group-hover:opacity-100">
                                        Sell Now
                                    </button>
</td>
</tr>
{/*  Row 2  */}
<tr className="hover:bg-surface-container-lowest/50 transition-colors group">
<td className="py-md px-lg font-medium text-on-surface flex items-center gap-xs">
<span className="w-2 h-2 rounded-full bg-outline-variant"></span> Lasalgaon
                                </td>
<td className="py-md px-lg">Nashik, MH</td>
<td className="py-md px-lg font-semibold text-on-surface">₹2,420</td>
<td className="py-md px-lg">
<span className="inline-flex items-center gap-base px-2 py-1 rounded-full bg-error/10 text-error font-label-sm text-label-sm">
<span className="material-symbols-outlined text-[14px]">arrow_downward</span> 1.1%
                                    </span>
</td>
<td className="py-md px-lg text-right">
<button className="bg-on-tertiary-container text-surface-container-lowest font-label-md text-label-md px-sm py-xs rounded-xl hover:bg-tertiary-container transition-colors shadow-sm opacity-90 group-hover:opacity-100">
                                        Sell Now
                                    </button>
</td>
</tr>
{/*  Row 3  */}
<tr className="hover:bg-surface-container-lowest/50 transition-colors group">
<td className="py-md px-lg font-medium text-on-surface flex items-center gap-xs">
<span className="w-2 h-2 rounded-full bg-secondary"></span> Unjha
                                </td>
<td className="py-md px-lg">Mehsana, GJ</td>
<td className="py-md px-lg font-semibold text-on-surface">₹3,100</td>
<td className="py-md px-lg">
<span className="inline-flex items-center gap-base px-2 py-1 rounded-full bg-secondary/10 text-secondary font-label-sm text-label-sm">
<span className="material-symbols-outlined text-[14px]">arrow_upward</span> 0.8%
                                    </span>
</td>
<td className="py-md px-lg text-right">
<button className="bg-on-tertiary-container text-surface-container-lowest font-label-md text-label-md px-sm py-xs rounded-xl hover:bg-tertiary-container transition-colors shadow-sm opacity-90 group-hover:opacity-100">
                                        Sell Now
                                    </button>
</td>
</tr>
{/*  Row 4  */}
<tr className="hover:bg-surface-container-lowest/50 transition-colors group">
<td className="py-md px-lg font-medium text-on-surface flex items-center gap-xs">
<span className="w-2 h-2 rounded-full bg-secondary"></span> Vashi APMC
                                </td>
<td className="py-md px-lg">Mumbai, MH</td>
<td className="py-md px-lg font-semibold text-on-surface">₹2,980</td>
<td className="py-md px-lg">
<span className="inline-flex items-center gap-base px-2 py-1 rounded-full bg-secondary/10 text-secondary font-label-sm text-label-sm">
<span className="material-symbols-outlined text-[14px]">arrow_upward</span> 4.2%
                                    </span>
</td>
<td className="py-md px-lg text-right">
<button className="bg-on-tertiary-container text-surface-container-lowest font-label-md text-label-md px-sm py-xs rounded-xl hover:bg-tertiary-container transition-colors shadow-sm opacity-90 group-hover:opacity-100">
                                        Sell Now
                                    </button>
</td>
</tr>
{/*  Row 5  */}
<tr className="hover:bg-surface-container-lowest/50 transition-colors group">
<td className="py-md px-lg font-medium text-on-surface flex items-center gap-xs">
<span className="w-2 h-2 rounded-full bg-outline-variant"></span> Narela
                                </td>
<td className="py-md px-lg">Delhi, DL</td>
<td className="py-md px-lg font-semibold text-on-surface">₹2,750</td>
<td className="py-md px-lg">
<span className="inline-flex items-center gap-base px-2 py-1 rounded-full bg-surface-variant text-on-surface-variant font-label-sm text-label-sm">
<span className="material-symbols-outlined text-[14px]">horizontal_rule</span> 0.0%
                                    </span>
</td>
<td className="py-md px-lg text-right">
<button className="border-[1.5px] border-primary text-primary font-label-md text-label-md px-sm py-xs rounded-xl hover:bg-primary/5 transition-colors opacity-90 group-hover:opacity-100">
                                        Details
                                    </button>
</td>
</tr>
</tbody>
</table>
</div>
</section>
</main>
  );
}