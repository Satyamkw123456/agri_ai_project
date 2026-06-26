export default function Page() {
  return (
    <main className="grow pt-[100px] pb-24 md:pb-12 px-margin-mobile md:px-margin-desktop max-w-[1600px] mx-auto w-full flex flex-col md:flex-row gap-gutter">
{/*  Sidebar Filters (Fixed Desktop)  */}
<aside className="hidden md:flex flex-col w-[280px] shrink-0 sticky top-[100px] h-[calc(100vh-120px)] overflow-y-auto custom-scrollbar pr-xs">
<div className="bg-surface-container-lowest rounded-2xl p-lg shadow-[0px_4px_20px_rgba(27,67,50,0.04)] border border-surface-variant/50 flex flex-col gap-lg">
<div>
<h3 className="font-headline-md text-headline-md text-on-surface mb-md">Filters</h3>
<div className="relative">
<span className="material-symbols-outlined absolute left-sm top-1/2 -translate-y-1/2 text-outline">search</span>
<input className="w-full pl-xl pr-sm py-sm rounded-lg bg-surface-container border border-outline-variant/50 text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary transition-all outline-none" placeholder="Search schemes..." type="text"/>
</div>
</div>
<div className="h-px bg-outline-variant/30 w-full"></div>
{/*  Filter Category: State  */}
<div className="flex flex-col gap-sm">
<h4 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Region</h4>
<select className="w-full p-sm rounded-lg bg-surface border border-outline-variant/50 text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary transition-all outline-none appearance-none">
<option value="">All States</option>
<option value="mh">Maharashtra</option>
<option value="gj">Gujarat</option>
<option value="ka">Karnataka</option>
</select>
</div>
{/*  Filter Category: Crop Type  */}
<div className="flex flex-col gap-sm">
<h4 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Crop Focus</h4>
<div className="flex flex-col gap-xs">
<label className="flex items-center gap-sm cursor-pointer group">
<input className="w-5 h-5 rounded border-outline-variant text-primary focus:ring-primary" type="checkbox"/>
<span className="font-body-md text-body-md text-on-surface group-hover:text-primary transition-colors">Cotton</span>
</label>
<label className="flex items-center gap-sm cursor-pointer group">
<input className="w-5 h-5 rounded border-outline-variant text-primary focus:ring-primary" type="checkbox"/>
<span className="font-body-md text-body-md text-on-surface group-hover:text-primary transition-colors">Wheat</span>
</label>
<label className="flex items-center gap-sm cursor-pointer group">
<input className="w-5 h-5 rounded border-outline-variant text-primary focus:ring-primary" type="checkbox"/>
<span className="font-body-md text-body-md text-on-surface group-hover:text-primary transition-colors">Soybean</span>
</label>
</div>
</div>
{/*  Filter Category: Status  */}
<div className="flex flex-col gap-sm">
<h4 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Application Status</h4>
<div className="flex flex-wrap gap-xs">
<button className="px-sm py-1 rounded-full border border-primary text-primary font-label-md text-label-sm hover:bg-primary/5 transition-colors">Eligible</button>
<button className="px-sm py-1 rounded-full border border-outline-variant text-on-surface-variant font-label-md text-label-sm hover:bg-surface-container transition-colors">Applied</button>
<button className="px-sm py-1 rounded-full border border-outline-variant text-on-surface-variant font-label-md text-label-sm hover:bg-surface-container transition-colors">Closed</button>
</div>
</div>
<div className="mt-auto pt-lg">
<button className="w-full py-sm rounded-lg bg-surface-container-high text-on-surface font-label-md text-label-md hover:bg-surface-variant transition-colors flex justify-center items-center gap-xs">
<span className="material-symbols-outlined text-[18px]" data-icon="refresh">refresh</span>
                        Reset Filters
                    </button>
</div>
</div>
</aside>
{/*  Main Content Area  */}
<div className="grow flex flex-col gap-xl">
{/*  Dashboard Hero: Potential Savings  */}
<section className="rounded-2xl hero-glass p-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-lg shadow-lg relative overflow-hidden">
{/*  Decorative background pattern  */}
<div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: "radial-gradient(circle at 2px 2px, white 1px, transparent 0)", backgroundSize: "24px 24px" }}></div>
<div className="relative z-10 flex flex-col gap-sm text-white">
<div className="flex items-center gap-sm">
<span className="material-symbols-outlined text-secondary-fixed" data-icon="savings">savings</span>
<h2 className="font-label-md text-label-md text-secondary-fixed uppercase tracking-wider">Estimated Potential Value</h2>
</div>
<div className="font-display-lg text-display-lg font-bold">₹ 1,45,000</div>
<p className="font-body-md text-body-md text-white/80 max-w-md">Based on your current land registry and crop profile, you are highly eligible for 3 active schemes.</p>
</div>
<div className="relative z-10 shrink-0">
<button className="px-lg py-sm rounded-xl bg-[#D4742C] text-white font-label-md text-label-md hover:bg-[#b86121] transition-colors shadow-md flex items-center gap-sm">
                        Auto-Apply Eligible
                        <span className="material-symbols-outlined text-[18px]" data-icon="arrow_forward">arrow_forward</span>
</button>
</div>
</section>
{/*  Grid Header  */}
<div className="flex justify-between items-end border-b border-outline-variant/30 pb-sm">
<div>
<h1 className="font-headline-lg text-headline-lg text-on-surface">Available Subsidies</h1>
<p className="font-body-md text-body-md text-on-surface-variant">Showing 12 matching schemes</p>
</div>
<div className="hidden md:flex gap-sm">
<button className="p-xs rounded bg-surface-container-high text-primary hover:bg-surface-variant transition-colors"><span className="material-symbols-outlined" data-icon="grid_view">grid_view</span></button>
<button className="p-xs rounded text-outline hover:bg-surface-container transition-colors"><span className="material-symbols-outlined" data-icon="view_list">view_list</span></button>
</div>
</div>
{/*  Bento Grid Layout for Schemes  */}
<div className="grid grid-cols-1 lg:grid-cols-2 gap-lg">
{/*  Scheme Card 1 (Highly Eligible Detail View)  */}
<article className="bg-surface-container-lowest rounded-2xl p-xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] border border-surface-variant/50 flex flex-col gap-lg col-span-1 lg:col-span-2 relative overflow-hidden group">
<div className="absolute top-0 right-0 w-32 h-32 bg-primary-fixed/20 rounded-bl-full -z-10 group-hover:scale-110 transition-transform duration-500"></div>
<div className="flex flex-col md:flex-row justify-between gap-lg">
<div className="flex flex-col gap-sm max-w-2xl">
<div className="flex items-center gap-sm">
<span className="px-sm py-1 rounded-full bg-secondary-fixed/20 text-secondary font-label-sm text-label-sm flex items-center gap-xs">
<span className="w-2 h-2 rounded-full bg-secondary"></span> 95% Match
                                </span>
<span className="px-sm py-1 rounded-full bg-surface-container text-on-surface-variant font-label-sm text-label-sm">Equipment</span>
</div>
<h3 className="font-headline-md text-headline-md text-primary">Pradhan Mantri Krishi Sinchayee Yojana (PMKSY)</h3>
<p className="font-body-lg text-body-lg text-on-surface-variant">Micro-irrigation subsidy program designed to enhance water use efficiency. You qualify for the maximum bracket based on your recent soil moisture data.</p>
</div>
<div className="flex flex-col items-start md:items-end gap-xs shrink-0">
<div className="font-headline-md text-headline-md text-primary font-bold">Up to ₹50,000</div>
<div className="font-label-sm text-label-sm text-outline">Closes in 14 days</div>
</div>
</div>
<div className="h-px bg-outline-variant/30 w-full"></div>
{/*  Detail Data Row  */}
<div className="flex flex-col md:flex-row gap-lg md:gap-2xl">
<div className="flex flex-col gap-xs flex-1">
<h4 className="font-label-md text-label-md text-on-surface-variant flex items-center gap-xs">
<span className="material-symbols-outlined text-[16px]" data-icon="check_circle">check_circle</span> Eligibility Reasoning
                            </h4>
<ul className="font-body-md text-body-md text-on-surface space-y-1 list-disc list-inside marker:text-primary">
<li>Land holding &lt; 5 Hectares verified</li>
<li>Registered as primary cultivator in MH</li>
<li>Drip irrigation plan drafted (AI generated)</li>
</ul>
</div>
<div className="flex flex-col gap-xs flex-1">
<h4 className="font-label-md text-label-md text-on-surface-variant flex items-center gap-xs">
<span className="material-symbols-outlined text-[16px]" data-icon="description">description</span> Required Documents
                            </h4>
<div className="flex flex-wrap gap-xs">
<span className="px-xs py-0.5 rounded bg-surface-container text-on-surface text-sm border border-outline-variant/30">Aadhar</span>
<span className="px-xs py-0.5 rounded bg-surface-container text-on-surface text-sm border border-outline-variant/30">7/12 Extract</span>
<span className="px-xs py-0.5 rounded bg-surface-container text-on-surface text-sm border border-outline-variant/30">Bank Details</span>
</div>
</div>
<div className="flex items-center md:items-end shrink-0">
<button className="px-lg py-sm rounded-xl bg-primary text-white font-label-md text-label-md hover:bg-primary-container transition-colors shadow-md w-full md:w-auto">
                                Start Application
                            </button>
</div>
</div>
</article>
{/*  Standard Cards  */}
<article className="bg-surface-container-lowest rounded-2xl p-lg shadow-[0px_4px_20px_rgba(27,67,50,0.08)] border border-surface-variant/50 flex flex-col gap-md hover:shadow-lg transition-shadow cursor-pointer">
<div className="flex justify-between items-start mb-xs">
<span className="px-sm py-1 rounded-full bg-secondary-fixed/20 text-secondary font-label-sm text-label-sm">80% Match</span>
<span className="material-symbols-outlined text-outline hover:text-primary transition-colors" data-icon="bookmark_border">bookmark_border</span>
</div>
<h3 className="font-headline-md text-headline-md text-primary leading-tight">Soil Health Card Scheme</h3>
<p className="font-body-md text-body-md text-on-surface-variant line-clamp-2">Financial assistance for detailed soil testing and micronutrient recommendations tailored to your specific plot.</p>
<div className="mt-auto pt-md flex justify-between items-center border-t border-outline-variant/20">
<div className="font-label-md text-label-md text-primary">Fully Funded</div>
<span className="text-primary font-label-md text-label-sm flex items-center hover:underline">View Details <span className="material-symbols-outlined text-[16px]" data-icon="chevron_right">chevron_right</span></span>
</div>
</article>
<article className="bg-surface-container-lowest rounded-2xl p-lg shadow-[0px_4px_20px_rgba(27,67,50,0.08)] border border-surface-variant/50 flex flex-col gap-md hover:shadow-lg transition-shadow cursor-pointer">
<div className="flex justify-between items-start mb-xs">
<span className="px-sm py-1 rounded-full bg-surface-container text-on-surface-variant font-label-sm text-label-sm">In Progress</span>
<span className="material-symbols-outlined text-primary" data-icon="bookmark" style={{ fontVariationSettings: "'FILL' 1" }}>bookmark</span>
</div>
<h3 className="font-headline-md text-headline-md text-primary leading-tight">National Food Security Mission</h3>
<p className="font-body-md text-body-md text-on-surface-variant line-clamp-2">Subsidy for high-yielding variety seeds. Application submitted on Oct 12. Awaiting district approval.</p>
{/*  Simple Progress Bar  */}
<div className="w-full bg-surface-variant rounded-full h-1.5 mt-sm">
<div className="bg-[#D4742C] h-1.5 rounded-full" style={{ width: '60%' }}></div>
</div>
<div className="mt-auto pt-md flex justify-between items-center border-t border-outline-variant/20">
<div className="font-label-md text-label-md text-on-surface-variant">Step 2 of 3</div>
<span className="text-primary font-label-md text-label-sm flex items-center hover:underline">Check Status <span className="material-symbols-outlined text-[16px]" data-icon="chevron_right">chevron_right</span></span>
</div>
</article>
</div>
</div>
</main>
  );
}