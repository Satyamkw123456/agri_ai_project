export default function Page() {
  return (
    <main className="grow w-full max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-12 gap-gutter px-margin-mobile md:px-margin-desktop py-lg md:py-xl">
{/*  Main Content Area  */}
<div className="md:col-span-8 lg:col-span-9 flex flex-col gap-lg">
{/*  Hero Dashboard  */}
<div className="rounded-2xl hero-glass p-xl text-on-primary shadow-[0px_4px_20px_rgba(27,67,50,0.15)] relative overflow-hidden">
<div className="absolute top-0 right-0 opacity-20 pointer-events-none">
<svg className="animate-[spin_60s_linear_infinite]" height="300" viewBox="0 0 100 100" width="300"><path d="M50 10 L50 90 M10 50 L90 50 M22 22 L78 78 M22 78 L78 22" stroke="white" strokeDasharray="2,2" strokeWidth="0.5"></path></svg>
</div>
<div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-lg">
<div>
<h1 className="font-display-lg text-display-lg mb-base">Precision Earth Intelligence</h1>
<p className="font-body-lg text-body-lg text-primary-fixed-dim">Real-time microclimate data &amp; predictive models for Field Sector Alpha.</p>
</div>
<div className="flex items-center gap-sm bg-primary/40 backdrop-blur-md rounded-lg p-sm border border-primary-fixed/20">
<span className="material-symbols-outlined text-secondary-fixed text-4xl" style={{ fontVariationSettings: "'FILL' 1" }}>partly_cloudy_day</span>
<div>
<div className="font-headline-lg text-headline-lg leading-none">24°C</div>
<div className="font-label-sm text-label-sm text-primary-fixed-dim">Humidity 62%</div>
</div>
</div>
</div>
</div>
{/*  Trend Charts Card  */}
<div className="bg-surface-container-lowest rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] p-lg flex flex-col">
<div className="flex justify-between items-center mb-lg pb-sm border-b border-outline-variant/30">
<h2 className="font-headline-md text-headline-md text-on-surface flex items-center gap-xs">
<span className="material-symbols-outlined text-secondary">trending_up</span>
                        7-Day Microclimate Trends
                    </h2>
<div className="flex gap-sm">
<button className="px-sm py-xs rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm">Temp</button>
<button className="px-sm py-xs rounded-full bg-surface-variant text-on-surface-variant font-label-sm text-label-sm">Moisture</button>
</div>
</div>
<div className="w-full h-64 relative">
{/*  Placeholder for Chart  */}
<svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 1000 200">
<defs>
<linearGradient id="gradient-primary" x1="0" x2="0" y1="0" y2="1">
<stop offset="0%" stopColor="#D4742C" stopOpacity="0.4"></stop>
<stop offset="100%" stopColor="#D4742C" stopOpacity="0"></stop>
</linearGradient>
</defs>
{/*  Grid lines  */}
<line stroke="#e4e2dd" strokeDasharray="4" strokeWidth="1" x1="0" x2="1000" y1="50" y2="50"></line>
<line stroke="#e4e2dd" strokeDasharray="4" strokeWidth="1" x1="0" x2="1000" y1="100" y2="100"></line>
<line stroke="#e4e2dd" strokeDasharray="4" strokeWidth="1" x1="0" x2="1000" y1="150" y2="150"></line>
{/*  Area  */}
<path className="chart-area" d="M0,150 L100,120 L200,130 L300,90 L400,110 L500,60 L600,80 L700,40 L800,70 L900,30 L1000,50 L1000,200 L0,200 Z"></path>
{/*  Line  */}
<path className="chart-line" d="M0,150 L100,120 L200,130 L300,90 L400,110 L500,60 L600,80 L700,40 L800,70 L900,30 L1000,50"></path>
</svg>
{/*  X-Axis Labels  */}
<div className="absolute bottom-0 w-full flex justify-between px-md transform translate-y-full pt-xs text-outline font-label-sm text-label-sm">
<span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
</div>
</div>
</div>
{/*  Bento Grid: Spray Calendar & Alerts  */}
<div className="grid grid-cols-1 lg:grid-cols-2 gap-lg mt-md">
{/*  Spray Calendar  */}
<div className="bg-surface-container-lowest rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] p-lg">
<div className="flex justify-between items-center mb-md pb-sm border-b border-outline-variant/30">
<h3 className="font-headline-md text-headline-md text-on-surface">Optimal Spray Windows</h3>
<span className="material-symbols-outlined text-outline">calendar_month</span>
</div>
<div className="space-y-sm">
<div className="flex items-center justify-between p-sm rounded-lg bg-secondary-container/30 border border-secondary/20">
<div className="flex items-center gap-sm">
<div className="w-2 h-12 bg-[#D4742C] rounded-full"></div>
<div>
<p className="font-label-md text-label-md text-on-surface">Today, 05:00 - 08:00</p>
<p className="font-body-md text-body-md text-on-surface-variant">Low wind (2km/h), High humidity</p>
</div>
</div>
<span className="px-sm py-base bg-[#D4742C]/10 text-[#D4742C] rounded-full font-label-sm text-label-sm font-bold">Ideal</span>
</div>
<div className="flex items-center justify-between p-sm rounded-lg bg-surface-variant/50">
<div className="flex items-center gap-sm">
<div className="w-2 h-12 bg-outline rounded-full"></div>
<div>
<p className="font-label-md text-label-md text-outline">Tomorrow, 14:00 - 17:00</p>
<p className="font-body-md text-body-md text-outline">High wind risk (15km/h)</p>
</div>
</div>
<span className="px-sm py-base bg-error-container text-on-error-container rounded-full font-label-sm text-label-sm font-bold">Avoid</span>
</div>
</div>
</div>
{/*  Crop Alerts  */}
<div className="bg-surface-container-lowest rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] p-lg">
<div className="flex justify-between items-center mb-md pb-sm border-b border-outline-variant/30">
<h3 className="font-headline-md text-headline-md text-on-surface">Risk Radar</h3>
<span className="material-symbols-outlined text-outline">warning</span>
</div>
<ul className="space-y-md">
<li className="flex gap-sm items-start">
<span className="material-symbols-outlined text-error mt-1">pest_control</span>
<div>
<p className="font-label-md text-label-md text-on-surface">Aphid Risk High</p>
<p className="font-body-md text-body-md text-on-surface-variant">Sustained warmth and humidity favor rapid population growth in Sector B.</p>
</div>
</li>
<li className="flex gap-sm items-start">
<span className="material-symbols-outlined text-on-tertiary-container mt-1">water_drop</span>
<div>
<p className="font-label-md text-label-md text-on-surface">Soil Moisture Deficit</p>
<p className="font-body-md text-body-md text-on-surface-variant">Root zone depletion reaching 40% threshold. Recommend irrigation cycle.</p>
</div>
</li>
</ul>
</div>
</div>
</div>
{/*  Sidebar / AI Advisor  */}
<aside className="md:col-span-4 lg:col-span-3 flex flex-col gap-lg">
<div className="bg-surface-container-lowest rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] flex flex-col h-full overflow-hidden">
<div className="bg-primary p-lg text-on-primary">
<div className="flex items-center gap-sm mb-sm">
<span className="material-symbols-outlined text-secondary-fixed text-3xl">smart_toy</span>
<h2 className="font-headline-md text-headline-md">Agro-AI Advisor</h2>
</div>
<p className="font-body-md text-body-md text-primary-fixed-dim">Synthesizing telemetry &amp; satellite data for actionable insights.</p>
</div>
<div className="p-lg grow flex flex-col gap-md overflow-y-auto">
{/*  AI Insight Cards  */}
<div className="bg-surface-container-low rounded-xl p-md border border-outline-variant/30 relative">
<div className="absolute top-md right-md w-2 h-2 rounded-full bg-secondary"></div>
<h4 className="font-label-md text-label-md text-on-surface mb-xs flex items-center gap-xs">
<span className="material-symbols-outlined text-[18px]">psychology</span> Action Recommended
                        </h4>
<p className="font-body-md text-body-md text-on-surface-variant mb-sm">Current thermal units (GDD) indicate optimal timing for second nitrogen application on winter wheat.</p>
<button className="w-full py-sm bg-[#D4742C] text-white rounded-xl font-label-md text-label-md transition hover:bg-[#b86121]">Schedule Application</button>
</div>
<div className="bg-surface-container-low rounded-xl p-md border border-outline-variant/30">
<h4 className="font-label-md text-label-md text-on-surface mb-xs flex items-center gap-xs">
<span className="material-symbols-outlined text-[18px]">eco</span> Crop Health Index
                        </h4>
<div className="flex items-center gap-md my-sm">
<div className="relative w-16 h-16">
<svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
<path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#e4e2dd" strokeWidth="4"></path>
<path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#2c694e" strokeDasharray="92, 100" strokeLinecap="round" strokeWidth="4"></path>
</svg>
<div className="absolute inset-0 flex items-center justify-center font-label-md text-label-md font-bold text-primary">92</div>
</div>
<p className="font-body-md text-body-md text-on-surface-variant flex-1">Vigor remains high. NDVI imagery shows consistent canopy density.</p>
</div>
</div>
</div>
</div>
</aside>
</main>
  );
}