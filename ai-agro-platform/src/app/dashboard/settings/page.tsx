"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { fetchProfile } from '@/store/authSlice';
import { Loader2, Save, Check } from 'lucide-react';

export default function SettingsPage() {
  const { user, accessToken } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  
  const [formData, setFormData] = useState({
    name: '',
    language: 'en',
    village: '',
    taluka: '',
    district: '',
    state: '',
    farmSize: '',
    mainCrops: '',
  });

  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        language: user.language || 'en',
        village: user.village || '',
        taluka: user.taluka || '',
        district: user.district || '',
        state: user.state || '',
        farmSize: user.farmSize ? String(user.farmSize) : '',
        mainCrops: user.mainCrops || '',
      });
    }
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const token = accessToken || localStorage.getItem('accessToken');
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          farmSize: formData.farmSize ? parseFloat(formData.farmSize) : null,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to update your profile');
      }

      await dispatch(fetchProfile());
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: Error | unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred while saving.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full pb-16 bg-[#fcfaf7] min-h-screen">
      <div className="bg-white border-b border-border py-8 shadow-sm">
        <div className="container-custom">
           <div className="flex items-center text-[13px] text-grey mb-5 tracking-widest font-bold uppercase">
             <Link href="/dashboard" className="hover:text-primary transition-colors">Dashboard</Link> 
             <span className="mx-3 text-border">/</span> 
             <span className="text-primary">Settings</span>
           </div>
           <h1 className="heading-h2 text-charcoal">Account Settings</h1>
           <p className="text-body text-grey mt-2 text-lg max-w-2xl">
             Manage your personal details, farm location, and application preferences.
           </p>
        </div>
      </div>

      <div className="container-custom mt-12">
        <div className="max-w-3xl mx-auto">
          <div className="card">
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Personal Details Section */}
              <div>
                <h3 className="heading-h4 text-charcoal mb-4 border-b border-border pb-2">Personal Details</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-label text-grey mb-1">Phone Number</label>
                    <input 
                      type="text" 
                      value={user?.phone || ''} 
                      disabled 
                      className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-gray-100 text-gray-500 cursor-not-allowed" 
                    />
                  </div>
                  <div>
                    <label className="block text-label text-grey mb-1">Full Name</label>
                    <input 
                      type="text" 
                      name="name"
                      value={formData.name} 
                      onChange={handleChange}
                      className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary text-charcoal" 
                      placeholder="e.g. Rajesh Kumar" 
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-label text-grey mb-1">Preferred Language</label>
                    <select 
                      name="language"
                      value={formData.language} 
                      onChange={handleChange}
                      className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary text-charcoal bg-white"
                    >
                      <option value="en">English</option>
                      <option value="hi">Hindi (हिंदी)</option>
                      <option value="mr">Marathi (मराठी)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Location Section */}
              <div>
                <h3 className="heading-h4 text-charcoal mb-4 border-b border-border pb-2">Location</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-label text-grey mb-1">Village</label>
                    <input 
                      type="text" 
                      name="village"
                      value={formData.village} 
                      onChange={handleChange}
                      className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary text-charcoal" 
                      placeholder="e.g. Rampur" 
                    />
                  </div>
                  <div>
                    <label className="block text-label text-grey mb-1">Taluka / Tehsil</label>
                    <input 
                      type="text" 
                      name="taluka"
                      value={formData.taluka} 
                      onChange={handleChange}
                      className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary text-charcoal" 
                      placeholder="e.g. Haveli" 
                    />
                  </div>
                  <div>
                    <label className="block text-label text-grey mb-1">District</label>
                    <input 
                      type="text" 
                      name="district"
                      value={formData.district} 
                      onChange={handleChange}
                      className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary text-charcoal" 
                      placeholder="e.g. Pune" 
                    />
                  </div>
                  <div>
                    <label className="block text-label text-grey mb-1">State</label>
                    <input 
                      type="text" 
                      name="state"
                      value={formData.state} 
                      onChange={handleChange}
                      className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary text-charcoal" 
                      placeholder="e.g. Maharashtra" 
                    />
                  </div>
                </div>
              </div>

              {/* Farm Details Section */}
              <div>
                <h3 className="heading-h4 text-charcoal mb-4 border-b border-border pb-2">Farm Details</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-label text-grey mb-1">Farm Size (Acres)</label>
                    <input 
                      type="number" 
                      step="0.1"
                      name="farmSize"
                      value={formData.farmSize} 
                      onChange={handleChange}
                      className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary text-charcoal" 
                      placeholder="e.g. 5.5" 
                    />
                  </div>
                  <div>
                    <label className="block text-label text-grey mb-1">Main Crops (Comma separated)</label>
                    <input 
                      type="text" 
                      name="mainCrops"
                      value={formData.mainCrops} 
                      onChange={handleChange}
                      className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary text-charcoal" 
                      placeholder="e.g. Wheat, Soyabean, Cotton" 
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button 
                  type="submit" 
                  disabled={loading || saved} 
                  className="btn-primary min-w-[140px] flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <><Loader2 className="animate-spin" size={18} /> Saving...</>
                  ) : saved ? (
                    <><Check size={18} /> Saved!</>
                  ) : (
                    <><Save size={18} /> Save Changes</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
