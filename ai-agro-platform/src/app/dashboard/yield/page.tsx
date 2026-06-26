export default function Page() {
  return (
    <main className="flex-grow flex flex-col md:flex-row px-margin-desktop gap-gutter py-xl pb-2xl md:pb-xl max-w-[1600px] mx-auto w-full">
{/*  Left Column: Primary Projections  */}
<div className="flex-grow flex flex-col gap-gutter min-w-[60%]">
{/*  Hero Glass Panel  */}
<div className="glass-panel rounded-2xl p-xl relative overflow-hidden shadow-lg border border-surface-container-high bg-gradient-to-br from-surface to-surface-container-low">
{/*  Decorative Background Element  */}
<div className="absolute -right-20 -top-20 w-96 h-96 bg-secondary-fixed/20 rounded-full blur-3xl pointer-events-none"></div>
<div className="relative z-10">
<div className="flex justify-between items-start mb-lg">
<div>
<h1 className="font-headline-lg text-headline-lg text-primary mb-base">Yield Estimation ROI</h1>
<p className="font-body-md text-body-md text-on-surface-variant">North Sector • Q3 Projection compared to Q2</p>
</div>
<div className="flex gap-sm">
<button className="bg-surface border border-outline-variant text-on-surface font-label-md text-label-md px-sm py-xs rounded-lg flex items-center gap-xs hover:bg-surface-container transition-colors">
<span className="material-symbols-outlined text-[18px]">calendar_month</span>
                                Q3 2024
                            </button>
<button className="bg-on-tertiary-container text-on-primary font-label-md text-label-md px-sm py-xs rounded-lg hover:opacity-90 transition-opacity shadow-sm">
                                Export Report
                            </button>
</div>
</div>
{/*  Topline Metrics  */}
<div className="grid grid-cols-1 md:grid-cols-3 gap-gutter mt-xl">
<div className="bg-white/60 p-lg rounded-xl border border-white/40">
<div className="flex items-center gap-sm mb-sm text-on-surface-variant">
<span className="material-symbols-outlined text-secondary">monetization_on</span>
<span className="font-label-sm text-label-sm uppercase tracking-wider">Projected Revenue</span>
</div>
<div className="font-display-lg text-display-lg text-primary">$142.5k</div>
<div className="flex items-center gap-base mt-xs text-secondary font-label-sm text-label-sm">
<span className="material-symbols-outlined text-[16px]">trending_up</span>
                                +12.4% vs last season
                            </div>
</div>
<div className="bg-white/60 p-lg rounded-xl border border-white/40">
<div className="flex items-center gap-sm mb-sm text-on-surface-variant">
<span className="material-symbols-outlined text-on-tertiary-container">payments</span>
<span className="font-label-sm text-label-sm uppercase tracking-wider">Total Expenses</span>
</div>
<div className="font-display-lg text-display-lg text-primary">$48.2k</div>
<div className="flex items-center gap-base mt-xs text-error font-label-sm text-label-sm">
<span className="material-symbols-outlined text-[16px]">trending_up</span>
                                +2.1% vs last season
                            </div>
</div>
<div className="bg-primary-container p-lg rounded-xl shadow-md border border-primary/10 relative overflow-hidden">
<div className="absolute -right-4 -bottom-4 opacity-10">
<span className="material-symbols-outlined text-[120px]">account_balance</span>
</div>
<div className="relative z-10">
<div className="flex items-center gap-sm mb-sm text-primary-fixed">
<span className="material-symbols-outlined">donut_large</span>
<span className="font-label-sm text-label-sm uppercase tracking-wider">Estimated ROI</span>
</div>
<div className="font-display-lg text-display-lg text-on-primary">195%</div>
<div className="flex items-center gap-base mt-xs text-secondary-fixed font-label-sm text-label-sm">
<span className="material-symbols-outlined text-[16px]">check_circle</span>
                                    On track for optimization goal
                                </div>
</div>
</div>
</div>
</div>
</div>
{/*  Crop Comparison Chart  */}
<div className="bg-surface-container-lowest rounded-2xl p-xl shadow-lg border border-surface-container-highest">
<div className="flex justify-between items-center mb-xl">
<h2 className="font-headline-md text-headline-md text-primary">Yield Distribution &amp; Profit Optimization</h2>
<div className="flex gap-md font-label-sm text-label-sm">
<div className="flex items-center gap-xs"><div className="w-3 h-3 rounded-sm bg-on-tertiary-container"></div> Wheat (Winter)</div>
<div className="flex items-center gap-xs"><div className="w-3 h-3 rounded-sm bg-secondary"></div> Soybeans (Rotation)</div>
</div>
</div>
{/*  Mock Bar Chart Area  */}
<div className="h-[300px] w-full flex items-end justify-between px-md pt-lg relative border-b border-l border-outline-variant/50 pb-sm">
{/*  Y Axis Lines  */}
<div className="absolute w-full top-0 left-0 border-t border-outline-variant/20 border-dashed"></div>
<div className="absolute w-full top-1/4 left-0 border-t border-outline-variant/20 border-dashed"></div>
<div className="absolute w-full top-2/4 left-0 border-t border-outline-variant/20 border-dashed"></div>
<div className="absolute w-full top-3/4 left-0 border-t border-outline-variant/20 border-dashed"></div>
{/*  Y Axis Labels  */}
<div className="absolute -left-12 bottom-0 font-label-sm text-label-sm text-outline-variant">0k</div>
<div className="absolute -left-14 top-3/4 -translate-y-1/2 font-label-sm text-label-sm text-outline-variant">25k</div>
<div className="absolute -left-14 top-2/4 -translate-y-1/2 font-label-sm text-label-sm text-outline-variant">50k</div>
<div className="absolute -left-14 top-1/4 -translate-y-1/2 font-label-sm text-label-sm text-outline-variant">75k</div>
<div className="absolute -left-14 top-0 -translate-y-1/2 font-label-sm text-label-sm text-outline-variant">100k</div>
{/*  Bars  */}
<div className="relative w-16 h-full flex items-end justify-center group z-10 cursor-pointer">
<div className="absolute -bottom-8 font-label-sm text-label-sm text-on-surface-variant">Field A</div>
<div className="w-6 chart-bar-wheat rounded-t-sm h-[60%] mr-1 hover:brightness-110 transition-all shadow-sm"></div>
<div className="w-6 chart-bar-soy rounded-t-sm h-[40%] hover:brightness-110 transition-all shadow-sm"></div>
<div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-inverse-surface text-inverse-on-surface font-label-sm text-label-sm p-xs rounded whitespace-nowrap z-20">Total: 85k (Opt: Wheat)</div>
</div>
<div className="relative w-16 h-full flex items-end justify-center group z-10 cursor-pointer">
<div className="absolute -bottom-8 font-label-sm text-label-sm text-on-surface-variant">Field B</div>
<div className="w-6 chart-bar-wheat rounded-t-sm h-[30%] mr-1 hover:brightness-110 transition-all shadow-sm"></div>
<div className="w-6 chart-bar-soy rounded-t-sm h-[80%] hover:brightness-110 transition-all shadow-sm"></div>
<div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-inverse-surface text-inverse-on-surface font-label-sm text-label-sm p-xs rounded whitespace-nowrap z-20">Total: 92k (Opt: Soy)</div>
</div>
<div className="relative w-16 h-full flex items-end justify-center group z-10 cursor-pointer">
<div className="absolute -bottom-8 font-label-sm text-label-sm text-on-surface-variant">Field C</div>
<div className="w-6 chart-bar-wheat rounded-t-sm h-[75%] mr-1 hover:brightness-110 transition-all shadow-sm"></div>
<div className="w-6 chart-bar-soy rounded-t-sm h-[20%] hover:brightness-110 transition-all shadow-sm"></div>
</div>
<div className="relative w-16 h-full flex items-end justify-center group z-10 cursor-pointer">
<div className="absolute -bottom-8 font-label-sm text-label-sm text-on-surface-variant">Field D</div>
<div className="w-6 chart-bar-wheat rounded-t-sm h-[45%] mr-1 hover:brightness-110 transition-all shadow-sm"></div>
<div className="w-6 chart-bar-soy rounded-t-sm h-[65%] hover:brightness-110 transition-all shadow-sm"></div>
</div>
<div className="relative w-16 h-full flex items-end justify-center group z-10 cursor-pointer">
<div className="absolute -bottom-8 font-label-sm text-label-sm text-on-surface-variant">Field E</div>
<div className="w-6 chart-bar-wheat rounded-t-sm h-[85%] mr-1 hover:brightness-110 transition-all shadow-sm"></div>
<div className="w-6 chart-bar-soy rounded-t-sm h-[10%] hover:brightness-110 transition-all shadow-sm"></div>
</div>
</div>
</div>
</div>
{/*  Right Column: Details & Breakdown  */}
<div className="flex flex-col gap-gutter w-full md:w-[350px] shrink-0">
{/*  Expense Breakdown  */}
<div className="bg-surface-container-lowest rounded-2xl p-lg shadow-sm border border-surface-container-highest">
<h3 className="font-headline-md text-headline-md text-primary mb-lg flex items-center gap-sm">
<span className="material-symbols-outlined text-secondary">pie_chart</span>
                    Expense Breakdown
                </h3>
<div className="space-y-sm">
{/*  Seed Costs  */}
<div>
<div className="flex justify-between font-label-md text-label-md mb-base">
<span className="text-on-surface">Seed &amp; Fertilizers</span>
<span className="text-primary">$18.5k</span>
</div>
<div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
<div className="bg-secondary h-full" style={{ width: '38%' }}></div>
</div>
</div>
{/*  Labor  */}
<div>
<div className="flex justify-between font-label-md text-label-md mb-base">
<span className="text-on-surface">Labor</span>
<span className="text-primary">$12.0k</span>
</div>
<div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
<div className="bg-on-tertiary-container h-full" style={{ width: '25%' }}></div>
</div>
</div>
{/*  Machinery & Fuel  */}
<div>
<div className="flex justify-between font-label-md text-label-md mb-base">
<span className="text-on-surface">Machinery &amp; Fuel</span>
<span className="text-primary">$9.8k</span>
</div>
<div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
<div className="bg-outline h-full" style={{ width: '20%' }}></div>
</div>
</div>
{/*  Irrigation & Water  */}
<div>
<div className="flex justify-between font-label-md text-label-md mb-base">
<span className="text-on-surface">Irrigation</span>
<span className="text-primary">$7.9k</span>
</div>
<div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
<div className="bg-inverse-primary h-full" style={{ width: '17%' }}></div>
</div>
</div>
</div>
<div className="mt-lg pt-sm border-t border-outline-variant/30 text-center">
<button className="text-secondary font-label-md text-label-md hover:text-primary transition-colors">View Detailed Ledger</button>
</div>
</div>
{/*  Market Trends  */}
<div className="bg-surface-container-lowest rounded-2xl p-lg shadow-sm border border-surface-container-highest flex-grow">
<h3 className="font-headline-md text-headline-md text-primary mb-lg flex items-center gap-sm">
<span className="material-symbols-outlined text-on-tertiary-container">query_stats</span>
                    Market Trends
                </h3>
<div className="space-y-md">
{/*  Trend Item 1  */}
<div className="flex items-start gap-sm p-sm rounded-lg bg-surface-container-low border border-outline-variant/20 hover:bg-surface-container transition-colors cursor-pointer">
<div className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
<span className="material-symbols-outlined">grass</span>
</div>
<div>
<div className="font-label-md text-label-md text-on-surface">Wheat Futures (Dec)</div>
<div className="font-body-md text-body-md text-on-surface-variant flex items-center gap-xs">
                                $6.45/bu 
                                <span className="text-secondary font-label-sm text-label-sm flex items-center"><span className="material-symbols-outlined text-[14px]">arrow_upward</span> 0.12</span>
</div>
</div>
</div>
{/*  Trend Item 2  */}
<div className="flex items-start gap-sm p-sm rounded-lg bg-surface-container-low border border-outline-variant/20 hover:bg-surface-container transition-colors cursor-pointer">
<div className="w-10 h-10 rounded-full bg-tertiary-container text-on-tertiary flex items-center justify-center shrink-0">
<span className="material-symbols-outlined">eco</span>
</div>
<div>
<div className="font-label-md text-label-md text-on-surface">Soybean Demand</div>
<div className="font-body-md text-body-md text-on-surface-variant flex items-center gap-xs">
                                High Export Vol.
                                <span className="text-secondary font-label-sm text-label-sm flex items-center"><span className="material-symbols-outlined text-[14px]">arrow_upward</span></span>
</div>
</div>
</div>
{/*  AI Insight  */}
<div className="mt-lg p-sm rounded-xl bg-inverse-surface text-inverse-on-surface relative overflow-hidden group">
<div className="absolute right-0 top-0 w-16 h-16 bg-gradient-to-bl from-primary to-transparent opacity-20 group-hover:opacity-40 transition-opacity"></div>
<div className="flex items-center gap-xs mb-xs text-secondary-fixed">
<span className="material-symbols-outlined text-[18px]">psychology</span>
<span className="font-label-sm text-label-sm uppercase tracking-wider">AI Suggestion</span>
</div>
<p className="font-body-md text-body-md text-sm">Shift 15% of Field D allocation to Winter Wheat based on predicted Q4 moisture levels and current market trajectory.</p>
<button className="mt-sm font-label-md text-label-md text-primary-fixed hover:text-white transition-colors flex items-center gap-xs">
                            Apply Optimization <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
</button>
</div>
</div>
</div>
</div>
</main>
  );
}