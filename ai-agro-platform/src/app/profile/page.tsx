"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchProfile, updateProfile, logoutUser } from '@/store/authSlice';
import { User, MapPin, Wheat, Ruler, LogOut, Save, Loader2, CheckCircle2 } from 'lucide-react';

const MAHARASHTRA_DISTRICTS = [
  'Ahmednagar', 'Akola', 'Amravati', 'Aurangabad', 'Beed', 'Bhandara', 'Buldhana',
  'Chandrapur', 'Dhule', 'Gadchiroli', 'Gondia', 'Hingoli', 'Jalgaon', 'Jalna',
  'Kolhapur', 'Latur', 'Mumbai', 'Nagpur', 'Nanded', 'Nandurbar', 'Nashik',
  'Osmanabad', 'Palghar', 'Parbhani', 'Pune', 'Raigad', 'Ratnagiri', 'Sangli',
  'Satara', 'Sindhudurg', 'Solapur', 'Thane', 'Wardha', 'Washim', 'Yavatmal',
];

const CROPS = [
  'Wheat', 'Rice', 'Sugarcane', 'Soybean', 'Cotton', 'Onion', 'Tomato',
  'Potato', 'Maize', 'Jowar', 'Bajra', 'Turmeric', 'Grapes', 'Pomegranate',
  'Banana', 'Mango', 'Groundnut', 'Chilli', 'Chickpea', 'Pigeon Pea',
];

const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

export default function ProfilePage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  const [form, setForm] = useState({
    name: '', village: '', taluka: '', district: '', state: 'Maharashtra',
    language: 'en', farmSize: '', mainCrops: [] as string[],
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    dispatch(fetchProfile());
  }, [isAuthenticated, dispatch, router]);

  useEffect(() => {
    if (!user) return;
    const id = requestAnimationFrame(() => {
      setForm({
        name: user.name || '',
        village: user.village || '',
        taluka: user.taluka || '',
        district: user.district || '',
        state: user.state || 'Maharashtra',
        language: user.language || 'en',
        farmSize: user.farmSize ? String(user.farmSize) : '',
        mainCrops: user.mainCrops ? user.mainCrops.split(',').map(c => c.trim()) : [],
      });
    });
    return () => cancelAnimationFrame(id);
  }, [user]);

  const handleChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setSaved(false);
  };

  const toggleCrop = (crop: string) => {
    setForm(prev => ({
      ...prev,
      mainCrops: prev.mainCrops.includes(crop)
        ? prev.mainCrops.filter(c => c !== crop)
        : [...prev.mainCrops, crop],
    }));
    setSaved(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await dispatch(updateProfile({
      name: form.name || null,
      village: form.village || null,
      taluka: form.taluka || null,
      district: form.district || null,
      state: form.state || null,
      language: form.language,
      farmSize: form.farmSize ? parseFloat(form.farmSize) : null,
      mainCrops: form.mainCrops.join(', ') || null,
    }));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleLogout = async () => {
    await dispatch(logoutUser());
    router.push('/login');
  };

  if (!isAuthenticated) return null;

  return (
    <div className="w-full pb-16 bg-[#fcfaf7] min-h-screen">
      {/* Header */}
      <div className="bg-white border-b border-border py-8 shadow-sm">
        <div className="container-custom flex justify-between items-center">
          <div>
            <h1 className="heading-h2 text-charcoal mb-1">Farmer Profile</h1>
            <p className="text-body text-grey">Manage your farm details for personalized AI advice</p>
          </div>
          <button onClick={handleLogout} className="btn-outline flex items-center gap-2 text-red-600 border-red-200 hover:bg-red-50">
            <LogOut size={18} /> Logout
          </button>
        </div>
      </div>

      <div className="container-custom mt-8 max-w-3xl">
        <form onSubmit={handleSave} className="space-y-8">
          
          {/* Personal Info */}
          <div className="card p-8">
            <div className="flex items-center gap-3 mb-6">
              <User className="text-primary" size={22} />
              <h3 className="heading-h4 text-charcoal">Personal Information</h3>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-label text-grey mb-2">Full Name</label>
                <input type="text" value={form.name} onChange={e => handleChange('name', e.target.value)}
                  className="w-full border border-border rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="Enter your name" />
              </div>
              <div>
                <label className="block text-label text-grey mb-2">Phone</label>
                <input type="text" value={user?.phone || ''} disabled
                  className="w-full border border-border rounded-lg px-4 py-3 text-sm bg-gray-50 text-grey" />
              </div>
              <div>
                <label className="block text-label text-grey mb-2">Preferred Language</label>
                <select value={form.language} onChange={e => handleChange('language', e.target.value)}
                  className="w-full border border-border rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary">
                  <option value="en">English</option>
                  <option value="hi">हिंदी (Hindi)</option>
                  <option value="mr">मराठी (Marathi)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="card p-8">
            <div className="flex items-center gap-3 mb-6">
              <MapPin className="text-primary" size={22} />
              <h3 className="heading-h4 text-charcoal">Location Details</h3>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-label text-grey mb-2">Village</label>
                <input type="text" value={form.village} onChange={e => handleChange('village', e.target.value)}
                  className="w-full border border-border rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="Enter village name" />
              </div>
              <div>
                <label className="block text-label text-grey mb-2">Taluka</label>
                <input type="text" value={form.taluka} onChange={e => handleChange('taluka', e.target.value)}
                  className="w-full border border-border rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="Enter taluka" />
              </div>
              <div>
                <label className="block text-label text-grey mb-2">District</label>
                <select value={form.district} onChange={e => handleChange('district', e.target.value)}
                  className="w-full border border-border rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary">
                  <option value="">Select district</option>
                  {MAHARASHTRA_DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-label text-grey mb-2">State</label>
                <select value={form.state} onChange={e => handleChange('state', e.target.value)}
                  className="w-full border border-border rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary">
                  {STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Farm Details */}
          <div className="card p-8">
            <div className="flex items-center gap-3 mb-6">
              <Ruler className="text-primary" size={22} />
              <h3 className="heading-h4 text-charcoal">Farm Details</h3>
            </div>
            <div className="mb-6">
              <label className="block text-label text-grey mb-2">Farm Size (Acres)</label>
              <input type="number" step="0.5" min="0" value={form.farmSize} onChange={e => handleChange('farmSize', e.target.value)}
                className="w-full max-w-xs border border-border rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                placeholder="e.g. 5" />
            </div>
            <div>
              <div className="flex items-center gap-3 mb-4">
                <Wheat className="text-primary" size={22} />
                <label className="text-label text-grey">Main Crops (select all that apply)</label>
              </div>
              <div className="flex flex-wrap gap-2">
                {CROPS.map(crop => (
                  <button key={crop} type="button" onClick={() => toggleCrop(crop)}
                    className={`px-4 py-2 rounded-full text-sm font-medium border transition-all ${
                      form.mainCrops.includes(crop)
                        ? 'bg-primary text-white border-primary shadow-sm'
                        : 'bg-white text-grey border-border hover:border-primary hover:text-primary'
                    }`}>
                    {crop}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex items-center gap-4">
            <button type="submit" disabled={saving}
              className="btn-primary flex items-center gap-2 px-8 py-4 text-base shadow-md">
              {saving ? (
                <><Loader2 className="animate-spin" size={18} /> Saving...</>
              ) : saved ? (
                <><CheckCircle2 size={18} /> Saved!</>
              ) : (
                <><Save size={18} /> Save Profile</>
              )}
            </button>
            {saved && <span className="text-primary font-medium animate-fade-up">Profile updated successfully!</span>}
          </div>
        </form>
      </div>
    </div>
  );
}
