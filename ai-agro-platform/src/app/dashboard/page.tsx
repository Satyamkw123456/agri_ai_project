export default function Page() {
  return (
    <main className="flex-1 p-margin-mobile md:p-margin-desktop bg-background overflow-x-hidden">
<div className="max-w-[1440px] mx-auto space-y-xl">
{/*  Hero Section  */}
<div className="relative rounded-2xl overflow-hidden min-h-[280px] shadow-lg">
<div className="absolute inset-0 bg-cover bg-center" data-alt="A stunning, high-resolution aerial view of a lush, expansive rice field. The perspective is top-down, showing the geometric precision of agricultural plots. The lighting is golden hour, casting long, soft shadows and highlighting the vibrant, earthy greens of the crops against rich soil. The aesthetic is premium, modern agricultural intelligence." style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuAP7JpE4f0Imj2rJWa-dQXPmHG3p3TTZIeWoDIYJBPd0QRXTRHiw7pjE7w4zCJybIqL7F41ODgEIlNU2qXEPC0eXfrwoshjmGjQUr-Dl00SpSSPloyc8-aTLnFliXftsQVcQAhYPJI-gZz4e60qeKr2Dpru0zwgnJMCMgfWjcVVnYIOnAR3M1bn1QtqJHnC4aDe9Yf_OfBSeaxedPEaMTcP1GxZkPaaeyEXknLpeMEZP2X3r7QJNnwSzqKGGwAS-U03OP4xkjX8FoI')" }}></div>
<div className="absolute inset-0 glass-hero"></div>
<div className="relative h-full p-xl flex flex-col justify-end text-on-primary">
<div className="flex justify-between items-end">
<div>
<h1 className="font-display-lg text-display-lg text-white mb-xs">Satyam Farms</h1>
<p className="font-body-lg text-body-lg text-white/80 flex items-center">
<span className="material-symbols-outlined mr-xs text-sm">location_on</span>
                                    Karnal, Haryana • 12.5 Acres Active
                                </p>
</div>
<div className="flex space-x-sm">
<div className="bg-surface-container-lowest/20 backdrop-blur-md border border-white/20 rounded-xl p-md text-center">
<span className="block font-label-sm text-label-sm text-white/70 uppercase tracking-wider mb-base">Current Crop</span>
<span className="font-headline-md text-headline-md text-white">Basmati Rice</span>
</div>
<div className="bg-surface-container-lowest/20 backdrop-blur-md border border-white/20 rounded-xl p-md text-center">
<span className="block font-label-sm text-label-sm text-white/70 uppercase tracking-wider mb-base">Growth Stage</span>
<span className="font-headline-md text-headline-md text-secondary-fixed">Vegetative</span>
</div>
</div>
</div>
</div>
</div>
{/*  Row 1: Season Progress & Priority Tasks  */}
<div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
{/*  Season Progress  */}
<div className="bg-surface-container-lowest rounded-2xl p-lg shadow-[0px_4px_20px_rgba(27,67,50,0.08)]">
<div className="flex justify-between items-center mb-lg border-b border-outline-variant/30 pb-sm">
<h2 className="font-headline-md text-headline-md text-on-surface">Season Progress</h2>
<button className="text-primary hover:text-primary-container"><span className="material-symbols-outlined">more_horiz</span></button>
</div>
<div className="flex items-center justify-center h-[200px] relative">
{/*  Placeholder for Donut Chart  */}
<svg className="w-40 h-40 transform -rotate-90" viewBox="0 0 100 100">
<circle cx="50" cy="50" fill="none" r="40" stroke="#f0eee9" strokeLinecap="round" strokeWidth="12"></circle>
<circle cx="50" cy="50" fill="none" r="40" stroke="#2c694e" strokeDasharray="251.2" strokeDashoffset="87.92" strokeLinecap="round" strokeWidth="12"></circle> {/*  65% complete  */}
</svg>
<div className="absolute flex flex-col items-center justify-center">
<span className="font-headline-lg text-headline-lg text-on-surface">65%</span>
<span className="font-label-sm text-label-sm text-on-surface-variant">Day 78 / 120</span>
</div>
</div>
<div className="mt-md text-center">
<p className="font-body-md text-body-md text-on-surface-variant">Next phase: <strong className="text-on-surface">Flowering</strong> in 12 days</p>
</div>
</div>
{/*  Priority Tasks  */}
<div className="lg:col-span-2 bg-surface-container-lowest rounded-2xl p-lg shadow-[0px_4px_20px_rgba(27,67,50,0.08)]">
<div className="flex justify-between items-center mb-lg border-b border-outline-variant/30 pb-sm">
<h2 className="font-headline-md text-headline-md text-on-surface">Today's Priority Tasks</h2>
<span className="bg-primary/10 text-primary font-label-sm text-label-sm px-sm py-base rounded-full">3 Pending</span>
</div>
<div className="space-y-sm">
<div className="flex items-start p-md rounded-xl hover:bg-surface-container-low transition-colors border border-transparent hover:border-outline-variant/30">
<input className="mt-1 w-5 h-5 rounded border-outline-variant text-primary focus:ring-primary" type="checkbox"/>
<div className="ml-md flex-1">
<div className="flex justify-between items-start">
<h3 className="font-label-md text-label-md text-on-surface">Apply Nitrogen Top Dressing</h3>
<span className="bg-error/10 text-error font-label-sm text-label-sm px-xs py-base rounded">High Priority</span>
</div>
<p className="font-body-md text-body-md text-on-surface-variant mt-xs">Field A • Requires 50kg Urea per acre based on latest soil scan.</p>
</div>
</div>
<div className="flex items-start p-md rounded-xl hover:bg-surface-container-low transition-colors border border-transparent hover:border-outline-variant/30">
<input className="mt-1 w-5 h-5 rounded border-outline-variant text-primary focus:ring-primary" type="checkbox"/>
<div className="ml-md flex-1">
<div className="flex justify-between items-start">
<h3 className="font-label-md text-label-md text-on-surface">Check Irrigation Moisture Levels</h3>
<span className="bg-secondary/10 text-secondary font-label-sm text-label-sm px-xs py-base rounded">Medium</span>
</div>
<p className="font-body-md text-body-md text-on-surface-variant mt-xs">North Block • Weather forecast predicts dry spell next 48h.</p>
</div>
</div>
<div className="flex items-start p-md rounded-xl hover:bg-surface-container-low transition-colors border border-transparent hover:border-outline-variant/30">
<input className="mt-1 w-5 h-5 rounded border-outline-variant text-primary focus:ring-primary" type="checkbox"/>
<div className="ml-md flex-1">
<div className="flex justify-between items-start">
<h3 className="font-label-md text-label-md text-on-surface">Scout for Stem Borer</h3>
<span className="bg-surface-variant text-on-surface-variant font-label-sm text-label-sm px-xs py-base rounded">Routine</span>
</div>
<p className="font-body-md text-body-md text-on-surface-variant mt-xs">Field B • Weekly visual inspection required per IPM schedule.</p>
</div>
</div>
</div>
<button className="mt-md w-full py-sm text-center font-label-md text-label-md text-primary border border-primary/30 rounded-lg hover:bg-primary/5 transition-colors">View All Tasks</button>
</div>
</div>
{/*  Row 2: Recent Field Scans  */}
<div className="bg-surface-container-lowest rounded-2xl p-lg shadow-[0px_4px_20px_rgba(27,67,50,0.08)]">
<div className="flex justify-between items-center mb-lg border-b border-outline-variant/30 pb-sm">
<h2 className="font-headline-md text-headline-md text-on-surface">Recent Field Scans</h2>
<a className="text-primary font-label-md text-label-md hover:underline flex items-center" href="#">Open Scanner <span className="material-symbols-outlined ml-xs text-sm">open_in_new</span></a>
</div>
<div className="flex overflow-x-auto pb-md space-x-md snap-x">
{/*  Scan Card 1 (Alert)  */}
<div className="min-w-[280px] border border-error/30 rounded-xl overflow-hidden snap-start bg-error/5">
<div className="h-32 bg-surface-container relative">
<div className="absolute inset-0 bg-cover bg-center opacity-80" data-alt="A close-up macro photograph of a rice plant leaf showing early signs of yellowing and small brown spots, indicative of a fungal disease. The image is taken outdoors in natural light. A subtle red, digital scanning overlay or reticle is superimposed on the diseased area, emphasizing the 'detection' aspect of an AI agricultural app." style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuAYgAHtFQC1Pt6VqnwIyOQLIPHS853BXFFXSwC1RbPP-ENTBF3Mt7C0zwIJ8LpVHZimKqs2Anl5dHRdEKQplR8o_dk8O6HQL7VOoYZaY8iWnyq3qa3emBG2-mowoUTrZkNPJwvA5GYznEdrtX4QxkkOZ9N6fSi2EEMGabYNNa_xBBVJoM3TazynyRV4ocd2RhIGYSrAk_cncD6T6QGdR9265O_oe1vzfwwqHoZlhbVGJ4b09vQRwAeAD2pEJjnra8Qh3JUUmuHklmU')" }}></div>
<div className="absolute top-sm right-sm bg-error text-white font-label-sm text-label-sm px-xs py-base rounded flex items-center">
<span className="material-symbols-outlined text-[14px] mr-base">warning</span> Alert Detected
                                </div>
</div>
<div className="p-md">
<h3 className="font-label-md text-label-md text-on-surface mb-xs">Suspected Brown Spot</h3>
<p className="font-body-md text-body-md text-on-surface-variant mb-md text-sm">Field A • Scanned 2h ago</p>
<button className="w-full bg-[#D4742C] text-white font-label-md text-label-md py-xs rounded-lg hover:bg-[#b56325] transition-colors">View Treatment</button>
</div>
</div>
{/*  Scan Card 2 (Healthy)  */}
<div className="min-w-[280px] border border-outline-variant/30 rounded-xl overflow-hidden snap-start bg-surface">
<div className="h-32 bg-surface-container relative">
<div className="absolute inset-0 bg-cover bg-center" data-alt="A macro shot of vibrant, healthy green rice stalks swaying slightly in the breeze. The leaves are pristine, showing no signs of pest or disease. The lighting is bright and cheerful, conveying optimal crop health. A subtle green digital checkmark or scanning line might be visible, indicating a 'clean bill of health'." style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuCaxWd_IQEeGR7JWEQvd0FrsHMvWrjLB93CHB6dNSsDNsCFjoXW3--1mFsuWsokhuC_XA_vv0t--JzhwQcMSrYBrMDmQnKAzXY-6SJ6Lozb6r4lW7yXMxu12ZpkJhAGnoQNaOwFCLJJht3yRhnUmtI2RRrQV8JeoWrCuY3dT9rfxYRcpIr3uvDTo37qbVK6AFhUIbzWyhUuTWjliTlMsD9hYQ4KvYW7LYbp__9a0oK0U2k7nWFo74o0fmXqFZeM8TOUl4jXVOITvZ0')" }}></div>
<div className="absolute top-sm right-sm bg-secondary text-white font-label-sm text-label-sm px-xs py-base rounded flex items-center">
<span className="material-symbols-outlined text-[14px] mr-base">check_circle</span> Healthy
                                </div>
</div>
<div className="p-md">
<h3 className="font-label-md text-label-md text-on-surface mb-xs">Routine Check: Sector 4</h3>
<p className="font-body-md text-body-md text-on-surface-variant mb-md text-sm">Field B • Scanned Yesterday</p>
<button className="w-full border border-outline-variant text-on-surface font-label-md text-label-md py-xs rounded-lg hover:bg-surface-container-low transition-colors">View Details</button>
</div>
</div>
{/*  Scan Card 3 (Healthy)  */}
<div className="min-w-[280px] border border-outline-variant/30 rounded-xl overflow-hidden snap-start bg-surface">
<div className="h-32 bg-surface-container relative">
<div className="absolute inset-0 bg-cover bg-center" data-alt="A drone's eye view looking down at a section of a crop field. The image is processed with an NDVI (Normalized Difference Vegetation Index) false-color filter, showing varying shades of green and slight yellow patches to indicate biomass density. It looks highly technical and professional, suited for a precision agriculture dashboard." style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuBi5zh13C-dOkUnTHeP4IRE5wxA7ToDGOsfMaJz3v3zdHrJu6hcVPbkbJHPyLqPxrWBcJZlKFLBPkPaVf4voTwSJQ7zAwVGIoW-JTBDyb1N6akNyrxU19LIBiu--EgupH89yu1LfoWNYCYy4hZlZ0SisRZB45kw-J4VqShrgQ6TxMm39lHny0Bvd3AT8ZF52-NSJzZlHa5wkrAJXCkrJ-05OFZVVvFo-Rt_EAbmDat8oOT2TeTgvYwmWL1dYb6G1ICtiWBXxtjdM2o')" }}></div>
<div className="absolute top-sm right-sm bg-secondary-container text-on-secondary-container font-label-sm text-label-sm px-xs py-base rounded flex items-center">
<span className="material-symbols-outlined text-[14px] mr-base">analytics</span> Drone Map
                                </div>
</div>
<div className="p-md">
<h3 className="font-label-md text-label-md text-on-surface mb-xs">NDVI Biomass Scan</h3>
<p className="font-body-md text-body-md text-on-surface-variant mb-md text-sm">Full Farm • Scanned 3 days ago</p>
<button className="w-full border border-outline-variant text-on-surface font-label-md text-label-md py-xs rounded-lg hover:bg-surface-container-low transition-colors">Open Map Viewer</button>
</div>
</div>
</div>
</div>
</div>
</main>
  );
}