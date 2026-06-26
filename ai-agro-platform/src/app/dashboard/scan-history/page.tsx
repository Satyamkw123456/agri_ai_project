"use client";

import { useEffect, useState, useMemo } from 'react';
import { apiService } from '@/services/apiService';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Bot, ShieldCheck, Loader2, AlertTriangle, Calendar, Activity } from 'lucide-react';
import Image from 'next/image';

interface Scan {
  id: string;
  createdAt: string;
  cropType: string;
  diseaseName: string;
  severity: string;
}

interface AnalysisResult {
  pattern: string;
  recommendation: string;
}

export default function ScanHistoryPage() {
  const [scans, setScans] = useState<Scan[]>([]);
  const [loading, setLoading] = useState(true);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    fetchScans();
  }, []);

  const fetchScans = async () => {
    try {
      setLoading(true);
      const res = await apiService.getScanHistory(1, 50);
      setScans(res.scans || []);
      if (res.scans && res.scans.length > 0) {
        generateInsight(res.scans.slice(0, 10));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const generateInsight = async (recentScans: Scan[]) => {
    try {
      setAnalyzing(true);
      const token = localStorage.getItem('accessToken');
      const res = await fetch('/api/scan-analysis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ scans: recentScans })
      });
      if (res.ok) {
        const data = await res.json();
        setAnalysis(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAnalyzing(false);
    }
  };

  // Group scans by month for Recharts BarChart
  const chartData = useMemo(() => {
    const counts: Record<string, number> = {};
    scans.forEach((scan) => {
      const month = new Date(scan.createdAt).toLocaleString('default', { month: 'short' });
      counts[month] = (counts[month] || 0) + 1;
    });
    return Object.entries(counts).map(([name, Issues]) => ({ name, Issues })).reverse();
  }, [scans]);

  return (
    <div className="w-full pb-16 bg-[#fcfaf7] min-h-screen">
      <div className="bg-white border-b border-border py-8 shadow-sm">
        <div className="container-custom">
           <h1 className="heading-h2 text-charcoal">Scan History & Analytics</h1>
           <p className="text-body text-grey mt-2">Track crop health trends and review AI disease detections over time.</p>
        </div>
      </div>

      <div className="container-custom mt-8 grid lg:grid-cols-3 gap-8">
        
        {/* Left Column: AI Insight & Charts */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* AI Insight Card */}
          <div className="card p-6 bg-gradient-to-br from-primary/10 to-green-50 border border-primary/20 shadow-sm relative overflow-hidden">
            <div className="absolute -right-4 -top-4 text-primary/10">
               <Bot size={120} />
            </div>
            <h3 className="heading-h4 text-primary mb-4 flex items-center gap-2 relative z-10">
              <Bot size={20} /> AI Trend Analysis
            </h3>
            
            {analyzing ? (
              <div className="flex items-center gap-2 text-sm text-grey font-medium relative z-10">
                <Loader2 className="animate-spin text-primary" size={16} /> Analyzing your recent scans...
              </div>
            ) : analysis ? (
              <div className="relative z-10 space-y-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-primary/70 mb-1 block">Detected Pattern</span>
                  <p className="text-sm font-medium text-charcoal leading-relaxed">{analysis.pattern}</p>
                </div>
                <div className="bg-white/80 p-3 rounded-lg border border-primary/20">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary/70 mb-1 flex items-center gap-1">
                     <AlertTriangle size={12} /> Recommendation
                  </span>
                  <p className="text-sm font-medium text-charcoal leading-relaxed">{analysis.recommendation}</p>
                </div>
              </div>
            ) : (
               <p className="text-sm text-grey relative z-10">Not enough data to form an analysis.</p>
            )}
          </div>

          {/* Recharts Bar Chart */}
          <div className="card p-6 border border-border bg-white shadow-sm">
            <h3 className="heading-h4 text-charcoal mb-6 flex items-center gap-2">
              <Activity size={18} className="text-primary"/> Disease Frequency
            </h3>
            <div className="h-64 w-full">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <Tooltip cursor={{fill: '#f3f4f6'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                    <Bar dataKey="Issues" fill="#16a34a" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-sm text-grey">No chart data available</div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Timeline */}
        <div className="lg:col-span-2">
          <div className="card p-6 border border-border bg-white shadow-sm">
             <h3 className="heading-h4 text-charcoal mb-6 flex items-center gap-2">
                <Calendar size={20} className="text-primary" /> Scan Timeline
             </h3>
             
             {loading ? (
               <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-primary" size={32} /></div>
             ) : scans.length === 0 ? (
               <div className="py-12 text-center text-grey text-sm">No scans recorded yet.</div>
             ) : (
               <div className="space-y-4">
                 {scans.map((scan) => (
                   <div key={scan.id} className="flex gap-4 p-4 rounded-xl border border-gray-100 hover:border-primary/30 transition-colors bg-gray-50/50 group">
                     <div className="w-16 h-16 rounded-lg bg-gray-200 shrink-0 relative overflow-hidden">
                       <Image src="https://images.unsplash.com/photo-1599940824399-b87987ceb72a?auto=format&fit=crop&q=80&w=200" alt="Crop" fill className="object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                     </div>
                     <div className="flex-1">
                       <div className="flex justify-between items-start">
                         <h4 className="font-bold text-charcoal text-base">{scan.diseaseName}</h4>
                         <span className="text-xs text-grey font-medium">{new Date(scan.createdAt).toLocaleDateString()}</span>
                       </div>
                       <p className="text-sm text-grey mt-1">Crop: <span className="font-medium text-charcoal">{scan.cropType}</span></p>
                       <div className="mt-3 flex gap-2">
                          <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded-md ${
                            scan.severity === 'High' ? 'bg-red-100 text-red-700' :
                            scan.severity === 'Medium' ? 'bg-amber-100 text-amber-700' :
                            'bg-green-100 text-green-700'
                          }`}>
                            {scan.severity} Severity
                          </span>
                       </div>
                     </div>
                   </div>
                 ))}
               </div>
             )}
          </div>
        </div>

      </div>
    </div>
  );
}
