export default function Page() {
  return (
    <main className="max-w-[1440px] mx-auto px-gutter py-lg grid grid-cols-12 gap-gutter h-[calc(100vh-80px)]">
{/*  Left Sidebar: Input Panel  */}
<aside className="col-span-3 h-full overflow-y-auto bg-surface-container-lowest rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] flex flex-col">
<div className="p-xl border-b border-surface-variant">
<h2 className="font-headline-md text-headline-md text-primary mb-xs">Soil Analysis</h2>
<p className="font-body-md text-body-md text-on-surface-variant">Enter current field metrics for AI prescription.</p>
</div>
<div className="p-xl flex-1 flex flex-col gap-lg">
{/*  NPK Inputs  */}
<div className="space-y-sm">
<label className="font-label-md text-label-md text-primary">Macronutrients (mg/kg)</label>
<div className="grid grid-cols-3 gap-sm">
<div>
<label className="font-label-sm text-label-sm text-on-surface-variant mb-base block">N</label>
<input className="w-full bg-surface rounded-lg border border-outline-variant px-sm py-sm text-body-md focus:border-secondary focus:ring-1 focus:ring-secondary outline-none transition-all" type="number" value="45"/>
</div>
<div>
<label className="font-label-sm text-label-sm text-on-surface-variant mb-base block">P</label>
<input className="w-full bg-surface rounded-lg border border-outline-variant px-sm py-sm text-body-md focus:border-secondary focus:ring-1 focus:ring-secondary outline-none transition-all" type="number" value="22"/>
</div>
<div>
<label className="font-label-sm text-label-sm text-on-surface-variant mb-base block">K</label>
<input className="w-full bg-surface rounded-lg border border-outline-variant px-sm py-sm text-body-md focus:border-secondary focus:ring-1 focus:ring-secondary outline-none transition-all" type="number" value="130"/>
</div>
</div>
</div>
{/*  pH and Soil Type  */}
<div className="space-y-sm">
<div>
<label className="font-label-md text-label-md text-primary mb-base block">Soil pH Level</label>
<div className="flex items-center gap-sm">
<input className="flex-1 accent-secondary" max="14" min="0" step="0.1" type="range" value="6.2"/>
<span className="font-body-md text-body-md font-semibold text-secondary w-8 text-right">6.2</span>
</div>
</div>
</div>
<div className="space-y-sm">
<label className="font-label-md text-label-md text-primary mb-base block">Soil Texture</label>
<select className="w-full bg-surface rounded-lg border border-outline-variant px-sm py-sm text-body-md focus:border-secondary focus:ring-1 focus:ring-secondary outline-none transition-all appearance-none">
<option>Sandy Loam</option>
<option selected={true}>Clay Loam</option>
<option>Silt</option>
</select>
</div>
<div className="space-y-sm">
<label className="font-label-md text-label-md text-primary mb-base block">Target Crop</label>
<select className="w-full bg-surface rounded-lg border border-outline-variant px-sm py-sm text-body-md focus:border-secondary focus:ring-1 focus:ring-secondary outline-none transition-all appearance-none">
<option selected={true}>Winter Wheat</option>
<option>Corn</option>
<option>Soybeans</option>
</select>
</div>
</div>
<div className="p-xl border-t border-surface-variant">
<button className="w-full bg-[#D4742C] hover:bg-[#b56123] text-on-primary rounded-xl py-sm font-label-md text-label-md transition-colors shadow-sm flex items-center justify-center gap-xs">
<span className="material-symbols-outlined">auto_awesome</span>
                    Generate Prescription
                </button>
</div>
</aside>
{/*  Main Content: AI Prescription Canvas  */}
<section className="col-span-9 h-full overflow-y-auto pr-sm pb-xl flex flex-col gap-gutter">
{/*  Hero Summary Glass Card  */}
<div className="hero-gradient rounded-2xl p-xl text-on-primary shadow-lg relative overflow-hidden flex flex-col justify-between min-h-[240px]">
<div className="absolute inset-0 opacity-20 bg-cover bg-center mix-blend-overlay" data-alt="Abstract top-down aerial view of lush green agricultural fields with neat geometric rows, soft morning sunlight creating long shadows, deep forest green and earthy tones, high-end precision agriculture aesthetic."></div>
<div className="relative z-10 flex justify-between items-start">
<div>
<div className="inline-flex items-center gap-xs bg-surface/10 rounded-full px-sm py-base mb-sm backdrop-blur-sm border border-surface/20">
<span className="material-symbols-outlined text-[16px]">check_circle</span>
<span className="font-label-sm text-label-sm">Prescription Ready</span>
</div>
<h1 className="font-display-lg text-display-lg mb-xs">Optimal Yield Plan</h1>
<p className="font-body-lg text-body-lg text-surface-container-low max-w-2xl">Based on your Clay Loam profile (pH 6.2) and Winter Wheat target, we recommend a nitrogen-focused application to correct early-stage deficiencies.</p>
</div>
<div className="text-right">
<p className="font-label-sm text-label-sm text-inverse-primary uppercase tracking-wider mb-base">Est. Yield Increase</p>
<p className="font-display-lg text-display-lg text-secondary-fixed">+14%</p>
</div>
</div>
</div>
{/*  Bento Grid Content  */}
<div className="grid grid-cols-2 gap-gutter">
{/*  Timing & Application Card  */}
<div className="bg-surface-container-lowest rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] p-xl">
<h3 className="font-headline-md text-headline-md text-primary mb-lg flex items-center gap-xs border-b border-surface-variant pb-sm">
<span className="material-symbols-outlined">calendar_clock</span>
                        Application Timing
                    </h3>
<div className="relative pl-md border-l-2 border-surface-variant space-y-lg">
<div className="relative">
<div className="absolute -left-[25px] top-1 w-3 h-3 rounded-full bg-secondary ring-4 ring-surface-container-lowest"></div>
<p className="font-label-sm text-label-sm text-secondary uppercase tracking-wider mb-base">Phase 1: Pre-Planting (Immediate)</p>
<h4 className="font-body-lg text-body-lg font-semibold text-on-surface mb-xs">Urea (46-0-0)</h4>
<p className="font-body-md text-body-md text-on-surface-variant">Apply 50 lbs/acre. Broadcast application recommended to address baseline nitrogen deficit.</p>
</div>
<div className="relative">
<div className="absolute -left-[25px] top-1 w-3 h-3 rounded-full bg-surface-variant ring-4 ring-surface-container-lowest"></div>
<p className="font-label-sm text-label-sm text-outline uppercase tracking-wider mb-base">Phase 2: Top Dress (In 4 weeks)</p>
<h4 className="font-body-lg text-body-lg font-semibold text-on-surface mb-xs">UAN Solution (28% N)</h4>
<p className="font-body-md text-body-md text-on-surface-variant">Apply 30 lbs/acre via fertigation or spray. Monitor soil moisture before application.</p>
</div>
</div>
</div>
{/*  Cost & Alternatives Card  */}
<div className="bg-surface-container-lowest rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] p-xl flex flex-col">
<h3 className="font-headline-md text-headline-md text-primary mb-lg flex items-center gap-xs border-b border-surface-variant pb-sm">
<span className="material-symbols-outlined">payments</span>
                        Cost Estimate &amp; Alternatives
                    </h3>
<div className="bg-surface-container rounded-xl p-sm mb-lg flex justify-between items-center">
<div>
<p className="font-label-sm text-label-sm text-on-surface-variant">Primary Recommendation Total</p>
<p className="font-headline-md text-headline-md text-primary">$42.50 <span className="font-body-md text-body-md text-outline">/ acre</span></p>
</div>
<button className="bg-secondary/10 text-secondary hover:bg-secondary/20 rounded-lg px-sm py-xs font-label-sm text-label-sm transition-colors">
                            View Breakdown
                        </button>
</div>
<h4 className="font-label-md text-label-md text-on-surface-variant mb-sm">Sustainable Alternatives</h4>
<div className="space-y-sm flex-1">
<div className="border border-outline-variant rounded-xl p-sm flex justify-between items-center hover:bg-surface-container-low transition-colors cursor-pointer">
<div>
<p className="font-label-md text-label-md text-on-surface">Composted Poultry Manure</p>
<p className="font-label-sm text-label-sm text-outline">Organic • Slower release</p>
</div>
<div className="text-right">
<p className="font-label-md text-label-md text-on-surface">$38.00 / ac</p>
<p className="font-label-sm text-label-sm text-on-tertiary-container">Slight yield variance</p>
</div>
</div>
</div>
</div>
</div>
{/*  Bottom Chart Area  */}
<div className="bg-surface-container-lowest rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] p-xl">
<h3 className="font-headline-md text-headline-md text-primary mb-lg flex items-center gap-xs border-b border-surface-variant pb-sm">
<span className="material-symbols-outlined">monitoring</span>
                    Soil Health Trend Prediction
                </h3>
<div className="h-48 w-full bg-surface-container rounded-xl flex items-center justify-center border border-outline-variant/50 relative overflow-hidden">
{/*  Placeholder for a chart  */}
<div className="absolute bottom-0 left-0 w-full h-full opacity-30" style={{ backgroundImage: "linear-gradient(to top, #b1f0ce 0%, transparent 100%)" }}></div>
<svg className="absolute bottom-0 left-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
<path d="M0,100 L0,80 Q25,90 50,60 T100,20 L100,100 Z" fill="#b1f0ce" opacity="0.5"></path>
<path d="M0,80 Q25,90 50,60 T100,20" fill="none" stroke="#2c694e" strokeWidth="2"></path>
</svg>
<span className="font-body-md text-body-md text-secondary relative z-10 bg-surface-container-lowest/80 px-sm py-base rounded backdrop-blur">Projected N-Levels over 12 weeks</span>
</div>
</div>
</section>
</main>
  );
}