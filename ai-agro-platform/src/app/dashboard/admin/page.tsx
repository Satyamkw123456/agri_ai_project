"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { apiService } from '@/services/apiService';
import { Users, Activity, MessageSquare, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { useAppSelector } from '@/store/hooks';

export default function AdminDashboardPage() {
  const { user } = useAppSelector((state) => state.auth);
  
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await apiService.getAdminStats();
      setData(res);
      setError('');
    } catch (err: any) {
      setError(err.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  // For demo purposes, we don't strictly block UI if role !== admin, 
  // but we can show a warning
  const isAdmin = user?.role === 'admin';

  return (
    <div className="w-full pb-16 bg-[#fcfaf7] min-h-screen">
      <div className="bg-white border-b border-border py-8 shadow-sm">
        <div className="container-custom flex justify-between items-center">
           <div>
             <div className="flex items-center text-[13px] text-grey mb-5 tracking-widest font-bold uppercase">
               <Link href="/dashboard" className="hover:text-primary transition-colors">Dashboard</Link> 
               <span className="mx-3 text-border">/</span> 
               <span className="text-primary">Admin Panel</span>
             </div>
             <h1 className="heading-h2 text-charcoal">System Analytics</h1>
             <p className="text-body text-grey mt-2 text-lg">Monitor platform usage, active farmers, and AI scan volume.</p>
           </div>
           
           <button 
             onClick={fetchStats}
             disabled={loading}
             className="btn-outline flex items-center gap-2 bg-white"
           >
             <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
           </button>
        </div>
      </div>

      <div className="container-custom mt-12">
        {!isAdmin && (
          <div className="mb-8 bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl flex items-start gap-3">
            <AlertCircle className="text-amber-600 mt-0.5 shrink-0" size={20} />
            <div>
              <h4 className="font-bold text-amber-800 text-sm">Demo Mode Active</h4>
              <p className="text-amber-700 text-sm">You are viewing the admin panel as a standard user for demonstration purposes.</p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="h-64 flex items-center justify-center">
            <Loader2 className="animate-spin text-primary" size={32} />
          </div>
        ) : error ? (
          <div className="text-red-500 text-center py-10 font-medium bg-white card shadow-sm">{error}</div>
        ) : data && (
          <div className="space-y-8 animate-fade-up">
            
            {/* Top Level Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="card p-6 bg-white border-l-4 border-blue-500 shadow-sm flex items-center gap-5">
                <div className="w-14 h-14 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Users size={28} />
                </div>
                <div>
                  <p className="text-sm font-bold text-grey uppercase tracking-widest mb-1">Total Farmers</p>
                  <h3 className="text-3xl font-bold text-charcoal">{data.stats.totalUsers}</h3>
                </div>
              </div>

              <div className="card p-6 bg-white border-l-4 border-green-500 shadow-sm flex items-center gap-5">
                <div className="w-14 h-14 rounded-full bg-green-50 text-green-600 flex items-center justify-center shrink-0">
                  <Activity size={28} />
                </div>
                <div>
                  <p className="text-sm font-bold text-grey uppercase tracking-widest mb-1">AI Crop Scans</p>
                  <h3 className="text-3xl font-bold text-charcoal">{data.stats.totalScans}</h3>
                </div>
              </div>

              <div className="card p-6 bg-white border-l-4 border-purple-500 shadow-sm flex items-center gap-5">
                <div className="w-14 h-14 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <MessageSquare size={28} />
                </div>
                <div>
                  <p className="text-sm font-bold text-grey uppercase tracking-widest mb-1">Doctor Chats</p>
                  <h3 className="text-3xl font-bold text-charcoal">{data.stats.totalChats}</h3>
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-8">
              {/* Recent Users */}
              <div className="card p-0 bg-white shadow-sm overflow-hidden border border-border">
                <div className="p-5 bg-gray-50 border-b border-border">
                  <h3 className="font-bold text-charcoal flex items-center gap-2">
                    <Users size={18} className="text-primary" /> Newest Registrations
                  </h3>
                </div>
                <div className="divide-y divide-border">
                  {data.recentUsers.map((u: any) => (
                    <div key={u.id} className="p-4 flex justify-between items-center hover:bg-gray-50 transition-colors">
                      <div>
                        <p className="font-medium text-charcoal text-sm">{u.name || 'Unknown Farmer'}</p>
                        <p className="text-xs text-grey mt-0.5">{u.phone} • {u.state || 'Location not set'}</p>
                      </div>
                      <span className="text-[11px] font-medium text-grey uppercase tracking-wider">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                  {data.recentUsers.length === 0 && <div className="p-6 text-center text-grey text-sm">No users found.</div>}
                </div>
              </div>

              {/* Recent Scans */}
              <div className="card p-0 bg-white shadow-sm overflow-hidden border border-border">
                <div className="p-5 bg-gray-50 border-b border-border">
                  <h3 className="font-bold text-charcoal flex items-center gap-2">
                    <Activity size={18} className="text-primary" /> Recent AI Scans
                  </h3>
                </div>
                <div className="divide-y divide-border">
                  {data.recentScans.map((s: any) => (
                    <div key={s.id} className="p-4 flex items-center gap-4 hover:bg-gray-50 transition-colors">
                      <img src={`${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000'}${s.imageUrl}`} alt="Scan" className="w-12 h-12 rounded-lg object-cover border border-border" />
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-1">
                          <p className="font-medium text-charcoal text-sm line-clamp-1">{s.diseaseName || 'Unknown'}</p>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                            s.severity === 'Critical' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                          }`}>
                            {s.severity || 'N/A'}
                          </span>
                        </div>
                        <p className="text-xs text-grey">Crop: {s.cropType} • By: {s.user.name || s.user.phone}</p>
                      </div>
                    </div>
                  ))}
                  {data.recentScans.length === 0 && <div className="p-6 text-center text-grey text-sm">No scans found.</div>}
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
