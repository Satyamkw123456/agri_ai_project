'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Download, Trash2, Shield, LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { updateProfile, logoutUser } from '@/store/authSlice';
import { useFarmerContext } from '@/components/dashboard/FarmerContext';
import { apiService } from '@/services/apiService';
import { downloadBlob } from '@/lib/browserUtils';
import {
  PageHeader,
  DSCard,
  DSCardHeader,
  DSCardContent,
  DSButton,
  Input,
  Label,
  Select,
  ErrorBanner,
  ConfirmDialog,
  useToast,
} from '@/components/ui/primitives';

interface SessionRow {
  id: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}

export default function SettingsPage() {
  const { user } = useAppSelector((state) => state.auth);
  const { farms } = useFarmerContext();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { i18n } = useTranslation();
  const { notify } = useToast();

  const [form, setForm] = useState({
    name: '',
    email: '',
    village: '',
    taluka: '',
    district: '',
    state: '',
    language: 'en' as 'en' | 'hi' | 'mr',
    farmSize: '',
    mainCrops: '',
    areaUnit: 'acres' as 'acres' | 'hectares' | 'guntha',
    tempUnit: 'C' as 'C' | 'F',
    defaultFarmId: '',
    weatherAlerts: true,
    calendarReminders: true,
    pestAlerts: true,
    marketAlerts: false,
    consentAnalytics: true,
    consentDataRetention: true,
    consentMarketing: false,
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<SessionRow[]>([]);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      email: user.email || '',
      village: user.village || '',
      taluka: user.taluka || '',
      district: user.district || '',
      state: user.state || '',
      language: ((user.language || 'en').slice(0, 2) as 'en' | 'hi' | 'mr') || 'en',
      farmSize: user.farmSize != null ? String(user.farmSize) : '',
      mainCrops: user.mainCrops || '',
      areaUnit: user.areaUnit || 'acres',
      tempUnit: user.tempUnit || 'C',
      defaultFarmId: user.defaultFarmId || '',
      weatherAlerts: user.notificationPrefs?.weatherAlerts ?? true,
      calendarReminders: user.notificationPrefs?.calendarReminders ?? true,
      pestAlerts: user.notificationPrefs?.pestAlerts ?? true,
      marketAlerts: user.notificationPrefs?.marketAlerts ?? false,
      consentAnalytics: user.consentPrefs?.analytics ?? true,
      consentDataRetention: user.consentPrefs?.dataRetention ?? true,
      consentMarketing: user.consentPrefs?.marketing ?? false,
    });
  }, [user]);

  const loadSessions = useCallback(async () => {
    try {
      const res = (await apiService.getSessions()) as { sessions: SessionRow[] };
      setSessions(res.sessions || []);
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await dispatch(
      updateProfile({
        name: form.name,
        email: form.email || undefined,
        village: form.village,
        taluka: form.taluka,
        district: form.district,
        state: form.state,
        language: form.language,
        farmSize: form.farmSize ? parseFloat(form.farmSize) : null,
        mainCrops: form.mainCrops,
        areaUnit: form.areaUnit,
        tempUnit: form.tempUnit,
        defaultFarmId: form.defaultFarmId || null,
        notificationPrefs: {
          weatherAlerts: form.weatherAlerts,
          calendarReminders: form.calendarReminders,
          pestAlerts: form.pestAlerts,
          marketAlerts: form.marketAlerts,
        },
        consentPrefs: {
          analytics: form.consentAnalytics,
          dataRetention: form.consentDataRetention,
          marketing: form.consentMarketing,
        },
      })
    );
    setSaving(false);
    if (updateProfile.fulfilled.match(res)) {
      i18n.changeLanguage(form.language);
      if (typeof window !== 'undefined') {
        localStorage.setItem('agro_lang', form.language);
      }
      document.documentElement.lang = form.language;
      notify('Settings saved successfully.', 'success');
    } else {
      setError((res.payload as string) || 'Failed to save settings.');
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwSaving(true);
    try {
      await apiService.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      notify('Password updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update password.', 'error');
    } finally {
      setPwSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      const { blob, filename } = await apiService.exportMyData();
      const ok = downloadBlob(blob, filename);
      notify(ok ? 'Your personal data export is ready.' : 'Could not save export file.', ok ? 'success' : 'error');
    } catch {
      notify('Could not export your data right now.', 'error');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await apiService.deleteMyAccount(deleteConfirmText);
      await dispatch(logoutUser());
      router.replace('/');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Type DELETE exactly to confirm.', 'error');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Settings' }]}
        title="Profile & Settings"
        description="Manage your personal information, units, notification preferences, active sessions, and privacy controls."
      />

      {error && <ErrorBanner message={error} />}

      <form onSubmit={handleSave} className="space-y-6">
        <DSCard>
          <DSCardHeader><h2 className="text-base font-bold text-[#172D32]">Profile & Region</h2></DSCardHeader>
          <DSCardContent className="grid sm:grid-cols-2 gap-4">
            <div><Label htmlFor="st-phone">Phone (login ID)</Label><Input id="st-phone" value={user?.phone || ''} disabled /></div>
            <div><Label htmlFor="st-name">Full Name</Label><Input id="st-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label htmlFor="st-email">Email Address</Label><Input id="st-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div>
              <Label htmlFor="st-lang">Preferred Language</Label>
              <Select id="st-lang" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value as 'en' | 'hi' | 'mr' })}>
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="mr">Marathi (मराठी)</option>
              </Select>
            </div>
            <div><Label htmlFor="st-vil">Village</Label><Input id="st-vil" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} /></div>
            <div><Label htmlFor="st-tal">Taluka</Label><Input id="st-tal" value={form.taluka} onChange={(e) => setForm({ ...form, taluka: e.target.value })} /></div>
            <div><Label htmlFor="st-dist">District</Label><Input id="st-dist" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} /></div>
            <div><Label htmlFor="st-state">State</Label><Input id="st-state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
          </DSCardContent>
        </DSCard>

        <DSCard>
          <DSCardHeader><h2 className="text-base font-bold text-[#172D32]">Farming Preferences</h2></DSCardHeader>
          <DSCardContent className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="st-aunit">Area Unit</Label>
              <Select id="st-aunit" value={form.areaUnit} onChange={(e) => setForm({ ...form, areaUnit: e.target.value as 'acres' | 'hectares' | 'guntha' })}>
                <option value="acres">Acres</option>
                <option value="hectares">Hectares</option>
                <option value="guntha">Guntha</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="st-tunit">Temperature Unit</Label>
              <Select id="st-tunit" value={form.tempUnit} onChange={(e) => setForm({ ...form, tempUnit: e.target.value as 'C' | 'F' })}>
                <option value="C">Celsius (°C)</option>
                <option value="F">Fahrenheit (°F)</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="st-def-farm">Default Active Farm</Label>
              <Select id="st-def-farm" value={form.defaultFarmId} onChange={(e) => setForm({ ...form, defaultFarmId: e.target.value })}>
                <option value="">None</option>
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </Select>
            </div>
            <div>
              <Label htmlFor="st-crops">Preferred Crops (comma-separated)</Label>
              <Input id="st-crops" value={form.mainCrops} onChange={(e) => setForm({ ...form, mainCrops: e.target.value })} placeholder="Wheat, Soybean, Onion" />
            </div>
          </DSCardContent>
        </DSCard>

        <DSCard>
          <DSCardHeader><h2 className="text-base font-bold text-[#172D32]">Notifications & Consent</h2></DSCardHeader>
          <DSCardContent className="grid sm:grid-cols-2 gap-3 text-sm">
            {[
              { key: 'weatherAlerts', label: 'Weather alerts & rain advisories' },
              { key: 'calendarReminders', label: 'Calendar task reminders' },
              { key: 'pestAlerts', label: 'Pest monitoring alerts' },
              { key: 'marketAlerts', label: 'Mandi price updates' },
              { key: 'consentAnalytics', label: 'Allow anonymized usage analytics' },
              { key: 'consentDataRetention', label: 'Retain scan history for trends' },
            ].map((item) => (
              <label key={item.key} className="flex items-center gap-3 p-3 rounded-xl bg-[#F3F6F5] border border-[#DCE7E4] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form[item.key as keyof typeof form])}
                  onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
                  className="w-4 h-4 accent-[#0E4D5C]"
                />
                <span className="text-xs font-medium text-[#172D32]">{item.label}</span>
              </label>
            ))}
          </DSCardContent>
        </DSCard>

        <div className="flex justify-end">
          <DSButton type="submit" size="lg" loading={saving}>
            <Save className="w-4 h-4" /> Save All Preferences
          </DSButton>
        </div>
      </form>

      {/* Password & Sessions */}
      <DSCard>
        <DSCardHeader>
          <h2 className="text-base font-bold text-[#172D32] flex items-center gap-2"><Shield className="w-4 h-4 text-[#0E4D5C]" /> Security & Active Sessions</h2>
        </DSCardHeader>
        <DSCardContent className="space-y-6">
          <form onSubmit={handlePasswordChange} className="grid sm:grid-cols-3 gap-3 items-end">
            {user?.hasPassword && (
              <div><Label htmlFor="pw-cur">Current Password</Label><Input id="pw-cur" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required /></div>
            )}
            <div><Label htmlFor="pw-new">New Password (min 8 chars)</Label><Input id="pw-new" type="password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required /></div>
            <DSButton type="submit" loading={pwSaving} variant="secondary">Update Password</DSButton>
          </form>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#536B72] mb-2">Active Sessions ({sessions.length})</h3>
            {sessions.length === 0 ? (
              <p className="text-xs text-[#536B72]">No session list returned.</p>
            ) : (
              <ul className="divide-y divide-[#DCE7E4] text-xs">
                {sessions.map((s) => (
                  <li key={s.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#172D32] truncate">{s.userAgent || 'Browser session'}</p>
                      <p className="text-[#536B72]">{s.ipAddress || 'IP hidden'} · {new Date(s.createdAt).toLocaleString()}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => { await apiService.revokeSession(s.id); loadSessions(); notify('Session revoked.', 'info'); }}
                      className="text-[#B42318] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Revoke
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </DSCardContent>
      </DSCard>

      {/* Data Portability & Erasure */}
      <DSCard className="border-[#FECDCA]">
        <DSCardHeader><h2 className="text-base font-bold text-[#172D32]">Privacy & Account Data</h2></DSCardHeader>
        <DSCardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-[#496168] max-w-md">
            Download a copy of your profile, farms, scans, tasks, and saved records — or permanently delete your account.{' '}
            <a href="/privacy" className="text-[#0E4D5C] underline font-semibold">Read Privacy Policy</a>
          </p>
          <div className="flex flex-wrap gap-2 shrink-0">
            <DSButton variant="outline" size="sm" onClick={handleExport}>
              <Download className="w-4 h-4" /> Export My Data
            </DSButton>
            <DSButton variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="w-4 h-4" /> Delete Account
            </DSButton>
          </div>
        </DSCardContent>
      </DSCard>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteAccount}
        title="Permanently Delete Account?"
        description="This permanently erases your account, farms, scans, calendar tasks, and advisor history. Type DELETE below to confirm."
        confirmLabel="Permanently Delete"
        destructive
      />
      {deleteOpen && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[110] bg-white p-3 rounded-xl shadow-xl border border-[#FECDCA]">
          <Input
            aria-label="Type DELETE to confirm"
            placeholder="Type DELETE"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            className="w-48"
          />
        </div>
      )}
    </div>
  );
}
