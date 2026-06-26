export default function Page() {
  return (
    <main className="grow flex flex-col md:flex-row px-margin-mobile md:px-margin-desktop py-xl gap-gutter">
{/*  Left Column: Gantt Chart Area  */}
<section className="grow flex flex-col gap-lg">
{/*  Context Header  */}
<div className="flex justify-between items-end">
<div>
<h2 className="font-headline-lg text-headline-lg text-primary">Winter Wheat 2024</h2>
<p className="font-body-md text-body-md text-on-surface-variant mt-xs">Field Alpha • Projected Harvest: Mid-July</p>
</div>
<div className="flex gap-sm">
<button className="bg-surface-container-high text-on-surface-variant px-sm py-xs rounded-lg font-label-md text-label-md flex items-center gap-xs border border-outline-variant/50 hover:bg-surface-variant transition-colors">
<span className="material-symbols-outlined text-[18px]">calendar_month</span>
                        Export
                    </button>
<button className="bg-[#D4742C] text-white px-lg py-sm rounded-xl font-label-md text-label-md shadow-sm hover:bg-[#b86122] transition-colors">
                        Add Phase
                    </button>
</div>
</div>
{/*  Gantt Chart Container  */}
<div className="bg-white rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] p-lg grow flex flex-col relative overflow-hidden border border-outline-variant/20">
{/*  Timeline Header  */}
<div className="grid grid-cols-6 gap-xs border-b border-[#E5E7EB] pb-sm mb-sm sticky top-0 bg-white/90 backdrop-blur-sm z-10">
<div className="font-label-sm text-label-sm text-on-surface-variant text-center">March</div>
<div className="font-label-sm text-label-sm text-on-surface-variant text-center">April</div>
<div className="font-label-sm text-label-sm text-on-surface-variant text-center">May</div>
<div className="font-label-sm text-label-sm text-on-surface-variant text-center">June</div>
<div className="font-label-sm text-label-sm text-on-surface-variant text-center">July</div>
<div className="font-label-sm text-label-sm text-on-surface-variant text-center">August</div>
</div>
{/*  Chart Rows  */}
<div className="relative grow flex flex-col gap-sm overflow-y-auto">
{/*  Grid Lines (Background)  */}
<div className="absolute inset-0 grid grid-cols-6 pointer-events-none">
<div className="border-r border-[#E5E7EB] h-full"></div>
<div className="border-r border-[#E5E7EB] h-full"></div>
<div className="border-r border-[#E5E7EB] h-full"></div>
<div className="border-r border-[#E5E7EB] h-full"></div>
<div className="border-r border-[#E5E7EB] h-full"></div>
<div className="h-full"></div>
</div>
{/*  Row 1: Sowing  */}
<div className="relative h-12 flex items-center z-10 group cursor-pointer hover:bg-surface-container/50 rounded-lg transition-colors px-xs">
<div className="absolute left-0 w-1/6 bg-primary-container text-on-primary-container h-8 rounded-full flex items-center px-sm shadow-sm group-hover:scale-[1.02] transition-transform">
<span className="font-label-md text-label-md truncate">Preparation &amp; Sowing</span>
</div>
</div>
{/*  Row 2: Vegetative Growth  */}
<div className="relative h-12 flex items-center z-10 group cursor-pointer hover:bg-surface-container/50 rounded-lg transition-colors px-xs">
<div className="absolute left-[16.66%] w-2/6 bg-secondary text-on-secondary h-8 rounded-full flex items-center px-sm shadow-sm group-hover:scale-[1.02] transition-transform">
<span className="font-label-md text-label-md truncate">Vegetative Phase</span>
</div>
{/*  Milestone  */}
<div className="absolute left-[33%] w-4 h-4 bg-tertiary-container rounded-full border-2 border-white shadow-md z-20" title="First N Application"></div>
</div>
{/*  Row 3: Heading  */}
<div className="relative h-12 flex items-center z-10 group cursor-pointer hover:bg-surface-container/50 rounded-lg transition-colors px-xs">
<div className="absolute left-[50%] w-[16.66%] bg-surface-tint text-on-primary h-8 rounded-full flex items-center px-sm shadow-sm group-hover:scale-[1.02] transition-transform">
<span className="font-label-md text-label-md truncate">Heading / Flowering</span>
</div>
</div>
{/*  Row 4: Ripening  */}
<div className="relative h-12 flex items-center z-10 group cursor-pointer hover:bg-surface-container/50 rounded-lg transition-colors px-xs">
<div className="absolute left-[66.66%] w-[16.66%] bg-[#D4742C] text-white h-8 rounded-full flex items-center px-sm shadow-sm group-hover:scale-[1.02] transition-transform opacity-60 border-2 border-dashed border-[#D4742C]" style={{ backgroundColor: "transparent" }}>
<span className="font-label-md text-label-md truncate text-[#D4742C]">Ripening (Projected)</span>
</div>
</div>
{/*  Row 5: Harvest  */}
<div className="relative h-12 flex items-center z-10 group cursor-pointer hover:bg-surface-container/50 rounded-lg transition-colors px-xs">
<div className="absolute left-[83.33%] w-[16.66%] bg-outline-variant text-on-surface-variant h-8 rounded-full flex items-center px-sm shadow-sm group-hover:scale-[1.02] transition-transform opacity-40">
<span className="font-label-md text-label-md truncate">Harvest</span>
</div>
</div>
{/*  Current Date Marker  */}
<div className="absolute top-0 bottom-0 left-[25%] w-px bg-error z-30 pointer-events-none">
<div className="absolute top-0 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-error"></div>
<div className="absolute bottom-0 -translate-x-1/2 translate-y-full font-label-sm text-label-sm text-error bg-white px-xs rounded shadow-sm border border-error/20">Today</div>
</div>
</div>
</div>
</section>
{/*  Right Column: Detail Panel  */}
<aside className="w-full md:w-[320px] lg:w-[380px] shrink-0 flex flex-col gap-lg">
{/*  Selected Phase Card  */}
<div className="bg-white rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] p-lg border border-outline-variant/20 relative overflow-hidden">
{/*  Glassmorphism accent  */}
<div className="absolute top-0 right-0 w-32 h-32 bg-secondary/10 rounded-full blur-2xl -mr-16 -mt-16 pointer-events-none"></div>
<div className="flex justify-between items-start mb-md">
<div>
<div className="font-label-sm text-label-sm text-secondary uppercase tracking-wider mb-base">Current Phase</div>
<h3 className="font-headline-md text-headline-md text-primary">Vegetative Phase</h3>
</div>
<span className="bg-secondary-container/30 text-on-secondary-container px-sm py-base rounded-full font-label-sm text-label-sm border border-secondary/20">Days 30-75</span>
</div>
<p className="font-body-md text-body-md text-on-surface-variant mb-lg">
                    Focus on maintaining optimal soil moisture. Nitrogen application recommended in the next 5 days based on soil scans.
                </p>
<div className="border-t border-[#E5E7EB] pt-sm mb-md">
<h4 className="font-label-md text-label-md text-primary mb-sm">AI Recommendations</h4>
<div className="flex items-start gap-sm bg-surface-container-low p-sm rounded-lg border border-primary/10">
<span className="material-symbols-outlined text-tertiary-container mt-base" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
<div>
<p className="font-body-md text-body-md text-on-surface">Apply 50kg/ha Nitrogen fertilizer before incoming rain system on Thursday.</p>
</div>
</div>
</div>
<button className="w-full border-[1.5px] border-secondary text-secondary font-label-md text-label-md py-sm rounded-xl hover:bg-secondary/5 transition-colors">
                    View Soil Scans
                </button>
</div>
{/*  Tasks Card  */}
<div className="bg-white rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] p-lg border border-outline-variant/20 grow">
<div className="flex justify-between items-center mb-md border-b border-[#E5E7EB] pb-sm">
<h4 className="font-headline-md text-headline-md text-primary text-[20px]">Phase Tasks</h4>
<span className="material-symbols-outlined text-on-surface-variant cursor-pointer hover:text-primary transition-colors">add_circle</span>
</div>
<div className="flex flex-col gap-sm">
{/*  Task Item  */}
<label className="flex items-center gap-md p-sm rounded-lg hover:bg-surface-container-low cursor-pointer transition-colors border border-transparent hover:border-outline-variant/30">
<input className="w-5 h-5 rounded border-outline text-secondary focus:ring-secondary/50" type="checkbox"/>
<div className="grow">
<p className="font-label-md text-label-md text-on-surface">Pest Scouting</p>
<p className="font-body-md text-body-md text-[14px] text-on-surface-variant">Check Sector B for aphids.</p>
</div>
<span className="font-label-sm text-label-sm text-error bg-error/10 px-xs py-base rounded">Today</span>
</label>
{/*  Task Item (Done)  */}
<label className="flex items-center gap-md p-sm rounded-lg hover:bg-surface-container-low cursor-pointer transition-colors border border-transparent hover:border-outline-variant/30 opacity-60">
<input defaultChecked={true} className="w-5 h-5 rounded border-outline text-secondary focus:ring-secondary/50" type="checkbox"/>
<div className="grow line-through">
<p className="font-label-md text-label-md text-on-surface">Irrigation System Check</p>
<p className="font-body-md text-body-md text-[14px] text-on-surface-variant">Verify drip lines.</p>
</div>
</label>
</div>
</div>
</aside>
</main>
  );
}