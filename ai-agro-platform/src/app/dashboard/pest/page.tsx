export default function Page() {
  return (
    <main className="flex-1 lg:ml-[280px] p-margin-mobile md:p-xl space-y-lg relative">
{/*  Hero Glassmorphism Overview  */}
<section className="relative rounded-2xl overflow-hidden bg-linear-to-br from-primary to-primary-container p-xl shadow-lg border border-outline-variant/20">
{/*  Abstract decorative background  */}
<div className="absolute inset-0 opacity-10" style={{ backgroundImage: "repeating-linear-gradient(45deg, #ffffff 0, #ffffff 1px, transparent 1px, transparent 10px)" }}></div>
<div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-lg">
<div className="col-span-1 md:col-span-2">
<h1 className="font-headline-lg text-headline-lg text-on-primary mb-sm">Pest Risk Forecast</h1>
<p className="font-body-lg text-body-lg text-primary-fixed-dim max-w-2xl">Real-time predictive analytics based on current hyper-local weather patterns, soil moisture, and historical vector data. High probability of aphid activity in Northern sectors.</p>
</div>
<div className="col-span-1 flex items-center justify-end">
<div className="bg-surface/10 backdrop-blur-md rounded-2xl p-lg border border-on-primary/10 flex items-center gap-md">
<div className="relative w-16 h-16 flex items-center justify-center">
<svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
<path className="text-surface-tint/20" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="100, 100" strokeWidth="4"></path>
<path className="text-on-tertiary-container" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="82, 100" strokeLinecap="round" strokeWidth="4"></path>
</svg>
<span className="absolute font-headline-md text-headline-md text-on-primary font-bold">82%</span>
</div>
<div>
<p className="font-label-sm text-label-sm text-primary-fixed uppercase tracking-wider">Critical Risk Level</p>
<p className="font-headline-md text-headline-md text-on-primary">High Alert</p>
</div>
</div>
</div>
</div>
</section>
{/*  Bento Grid Content  */}
<div className="grid grid-cols-1 md:grid-cols-12 gap-lg">
{/*  Map Area  */}
<div className="col-span-1 md:col-span-8 bg-surface-container-lowest rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] border border-outline-variant/20 overflow-hidden flex flex-col h-[500px]">
<div className="p-lg border-b border-outline-variant/20 flex justify-between items-center bg-surface-container-lowest z-10 relative">
<h2 className="font-headline-md text-headline-md text-on-surface">Regional Heatmap</h2>
<div className="flex gap-sm">
<button className="px-sm py-xs bg-surface-container-high rounded-full font-label-sm text-label-sm text-on-surface hover:bg-surface-variant transition-colors border border-outline-variant/30">Terrain</button>
<button className="px-sm py-xs bg-secondary-container text-on-secondary-container rounded-full font-label-sm text-label-sm font-bold border border-secondary/20">Risk Layers</button>
</div>
</div>
{/*  Map Placeholder  */}
<div className="relative flex-1 w-full bg-surface-dim">
<img className="absolute inset-0 w-full h-full object-cover opacity-80" data-alt="A highly detailed, professional satellite map view of an agricultural region. Top-down perspective. Overlayed with a sophisticated semi-transparent heat map showing areas of high risk in vibrant orange and red tones, blending smoothly into green low-risk areas. UI style is sleek, modern, light mode, utilizing deep forest greens and warm terracotta accents. High resolution, clean corporate SaaS aesthetic." data-location="California" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB18KqPmoKnSDQXFmCY78dYPhKYEPK_5H8ngBZjihiFANEq2pcWSIqn1zBC_jg4GjjI7hnx2QnHjf--rw3Xlrw6FoCaWF-At8ev_o5ARA8YGTMYFRTV0ITlCxbGWHVeBLooi8vLo7rubybOXfzzZzt9XcyDDgjYbpHSxS-xdRKwGV77bWh5V821lKTM8xcwW3QKKPffKn1VZBXVe92PFDzbZTCHbWJxYvnhFfGgpAYrfRXucTjfvEru5n-LrtJojrB32Gn8ftERhcw"/>
{/*  Map Overlays  */}
<div className="absolute top-1/3 left-1/4 animate-pulse">
<div className="w-6 h-6 bg-error/80 rounded-full border-2 border-surface shadow-[0_0_15px_rgba(186,26,26,0.6)]"></div>
</div>
<div className="absolute top-1/2 right-1/3">
<div className="w-4 h-4 bg-on-tertiary-container/80 rounded-full border-2 border-surface shadow-[0_0_10px_rgba(243,140,66,0.6)]"></div>
</div>
</div>
</div>
{/*  AI Reasoning Details  */}
<div className="col-span-1 md:col-span-4 space-y-lg">
{/*  Threat Sectors  */}
<div className="bg-surface-container-lowest rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] border border-outline-variant/20 p-lg">
<h2 className="font-headline-md text-headline-md text-on-surface mb-md">Active Threats</h2>
<div className="space-y-sm">
{/*  Sector Item  */}
<div className="flex items-center justify-between p-sm rounded-lg hover:bg-surface-container transition-colors group cursor-pointer border border-transparent hover:border-outline-variant/20">
<div className="flex items-center gap-sm">
<div className="w-2 h-10 bg-error rounded-full"></div>
<div>
<p className="font-label-md text-label-md text-on-surface group-hover:text-primary transition-colors">Sector 7 - North</p>
<p className="font-label-sm text-label-sm text-on-surface-variant">Corn Rootworm • High</p>
</div>
</div>
<span className="material-symbols-outlined text-outline group-hover:text-primary transition-colors">chevron_right</span>
</div>
{/*  Sector Item  */}
<div className="flex items-center justify-between p-sm rounded-lg hover:bg-surface-container transition-colors group cursor-pointer border border-transparent hover:border-outline-variant/20">
<div className="flex items-center gap-sm">
<div className="w-2 h-10 bg-on-tertiary-container rounded-full"></div>
<div>
<p className="font-label-md text-label-md text-on-surface group-hover:text-primary transition-colors">Sector 3 - East</p>
<p className="font-label-sm text-label-sm text-on-surface-variant">Spider Mites • Elevated</p>
</div>
</div>
<span className="material-symbols-outlined text-outline group-hover:text-primary transition-colors">chevron_right</span>
</div>
</div>
</div>
{/*  AI Analysis Card  */}
<div className="bg-surface-container-lowest rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] border border-outline-variant/20 p-lg relative overflow-hidden">
<div className="absolute top-0 right-0 p-md opacity-10">
<span className="material-symbols-outlined text-[64px]" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
</div>
<h2 className="font-headline-md text-headline-md text-on-surface mb-sm flex items-center gap-xs">
<span className="material-symbols-outlined text-primary">auto_awesome</span>
                            AI Reasoning
                        </h2>
<div className="space-y-sm relative z-10">
<p className="font-body-md text-body-md text-on-surface-variant">
                                Prediction model indicates a <span className="font-bold text-error">92%</span> correlation between the recent temperature spike (avg +4°C) and dropping soil moisture levels in Sector 7.
                            </p>
<div className="bg-surface-container p-sm rounded-lg border border-outline-variant/30 flex items-start gap-sm">
<span className="material-symbols-outlined text-primary mt-1">lightbulb</span>
<div>
<p className="font-label-md text-label-md text-on-surface">Recommendation</p>
<p className="font-label-sm text-label-sm text-on-surface-variant mt-1">Deploy targeted irrigation and schedule drone-based pesticide application within 48 hours.</p>
</div>
</div>
<button className="w-full mt-md bg-[#D4742C] hover:bg-[#b56325] text-white font-label-md text-label-md py-sm rounded-xl transition-colors flex items-center justify-center gap-xs shadow-sm">
<span className="material-symbols-outlined text-[20px]">flight_takeoff</span>
                                Deploy Drone Fleet
                            </button>
</div>
</div>
</div>
</div>
{/*  Data Table Section  */}
<div className="bg-surface-container-lowest rounded-2xl shadow-[0px_4px_20px_rgba(27,67,50,0.08)] border border-outline-variant/20 overflow-hidden">
<div className="p-lg border-b border-outline-variant/20 flex justify-between items-center">
<h2 className="font-headline-md text-headline-md text-on-surface">Detailed Risk Metrics</h2>
<button className="text-secondary font-label-md text-label-md flex items-center gap-xs hover:text-primary transition-colors border border-secondary/30 rounded-lg px-sm py-xs">
<span className="material-symbols-outlined text-[18px]">download</span> Export Data
                    </button>
</div>
<div className="overflow-x-auto">
<table className="w-full text-left border-collapse">
<thead>
<tr className="bg-primary/5 border-b border-outline-variant/30 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
<th className="p-md font-medium">Zone ID</th>
<th className="p-md font-medium">Crop Type</th>
<th className="p-md font-medium">Primary Threat</th>
<th className="p-md font-medium">Probability</th>
<th className="p-md font-medium">Status</th>
</tr>
</thead>
<tbody className="font-body-md text-body-md text-on-surface">
<tr className="border-b border-outline-variant/20 hover:bg-surface/50 transition-colors">
<td className="p-md font-label-md">Z-701</td>
<td className="p-md">Corn</td>
<td className="p-md">Rootworm</td>
<td className="p-md font-medium text-error">92%</td>
<td className="p-md">
<span className="px-sm py-1 rounded-full bg-error/10 text-error font-label-sm text-label-sm">Critical</span>
</td>
</tr>
<tr className="border-b border-outline-variant/20 hover:bg-surface/50 transition-colors">
<td className="p-md font-label-md">Z-304</td>
<td className="p-md">Soybeans</td>
<td className="p-md">Spider Mites</td>
<td className="p-md font-medium text-on-tertiary-container">65%</td>
<td className="p-md">
<span className="px-sm py-1 rounded-full bg-on-tertiary-container/10 text-on-tertiary-container font-label-sm text-label-sm">Warning</span>
</td>
</tr>
<tr className="hover:bg-surface/50 transition-colors">
<td className="p-md font-label-md">Z-102</td>
<td className="p-md">Wheat</td>
<td className="p-md">Rust Fungus</td>
<td className="p-md font-medium text-secondary">15%</td>
<td className="p-md">
<span className="px-sm py-1 rounded-full bg-secondary/10 text-secondary font-label-sm text-label-sm">Stable</span>
</td>
</tr>
</tbody>
</table>
</div>
</div>
</main>
  );
}