"use client";

import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';

const FarmMapClient = dynamic(() => import('./FarmMapClient'), {
  ssr: false,
  loading: () => (
    <div className="h-[600px] w-full flex flex-col items-center justify-center bg-gray-50 border border-border rounded-xl">
       <Loader2 className="animate-spin text-primary mb-4" size={40} />
       <p className="text-grey font-medium">Loading Map Interface...</p>
    </div>
  )
});

export default function FarmsPage() {
  return (
    <div className="w-full pb-16 bg-[#fcfaf7] min-h-screen">
      <div className="bg-white border-b border-border py-8 shadow-sm">
        <div className="container-custom">
           <h1 className="heading-h2 text-charcoal">Geospatial Farm Mapping</h1>
           <p className="text-body text-grey mt-2">Draw and save your farm boundaries using high-resolution satellite imagery.</p>
        </div>
      </div>

      <div className="container-custom mt-8">
         <FarmMapClient />
      </div>
    </div>
  );
}
