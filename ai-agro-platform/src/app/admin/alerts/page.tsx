'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { apiService } from '@/services/apiService';
import {
  PageHeader, DSCard, DSButton, Badge, Input, Label, Select, Textarea, Modal, ErrorBanner, TableSkeleton, useToast,
} from '@/components/ui/primitives';

interface AlertRow {
  id: string;
  title: string;
  description: string;
  sourceType: string;
  sourceName: string | null;
  state: string | null;
  severity: string;
  status: string;
  deliveryCount: number;
  expiresAt: string | null;
  createdAt: string;
}

export default function AdminAlertsPage() {
  const { notify } = useToast();
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    sourceType: 'platform_suggestion',
    sourceName: '',
    state: '',
    severity: 'medium',
    expiresAt: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await apiService.getAdminAlerts()) as { alerts: AlertRow[] };
      setAlerts(res.alerts || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load alerts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiService.createAdminAlert({ ...form, state: form.state || null, expiresAt: form.expiresAt || null });
      notify('Alert draft created.', 'success');
      setOpen(false);
      setForm({ title: '', description: '', sourceType: 'platform_suggestion', sourceName: '', state: '', severity: 'medium', expiresAt: '' });
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create alert.', 'error');
    }
  };

  const transition = async (id: string, status: string) => {
    try {
      await apiService.updateAdminAlertStatus(id, status);
      notify(`Alert moved to ${status}.`, 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Action not permitted.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agricultural Alerts Management"
        description="Draft, approve, publish, and expire official warnings vs. platform-generated suggestions."
        actions={<DSButton size="sm" onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> New Alert Draft</DSButton>}
      />
      {error && <ErrorBanner message={error} onRetry={load} />}
      <DSCard className="overflow-hidden">
        {loading ? <TableSkeleton rows={4} cols={6} /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#EDF3F2] uppercase text-xs text-[#3B5259]">
                <tr>
                  <th className="px-4 py-3">Alert</th>
                  <th className="px-4 py-3">Source Type</th>
                  <th className="px-4 py-3">Region</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Delivered</th>
                  <th className="px-4 py-3 text-right">Workflow</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3ECEB]">
                {alerts.length === 0 ? <tr><td colSpan={6} className="p-8 text-center text-[#536B72]">No alerts created yet.</td></tr> : alerts.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 max-w-xs"><p className="font-semibold">{a.title}</p><p className="text-[11px] text-[#536B72] line-clamp-2">{a.description}</p></td>
                    <td className="px-4 py-3"><Badge tone={a.sourceType === 'official_warning' ? 'danger' : 'amber'}>{a.sourceType === 'official_warning' ? 'Official Warning' : 'Suggestion'}</Badge></td>
                    <td className="px-4 py-3 text-xs">{a.state || 'All India'}</td>
                    <td className="px-4 py-3"><Badge tone={a.status === 'published' ? 'sage' : 'neutral'}>{a.status}</Badge></td>
                    <td className="px-4 py-3 tabular-nums text-xs">{a.deliveryCount}</td>
                    <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                      {a.status === 'draft' && <DSButton size="sm" variant="outline" onClick={() => transition(a.id, 'approved')}>Approve</DSButton>}
                      {a.status === 'approved' && <DSButton size="sm" onClick={() => transition(a.id, 'published')}>Publish</DSButton>}
                      {a.status === 'published' && <DSButton size="sm" variant="outline" onClick={() => transition(a.id, 'expired')}>Expire</DSButton>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DSCard>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Agricultural Alert Draft">
        <form onSubmit={handleCreate} className="space-y-4">
          <div><Label htmlFor="al-title" required>Title</Label><Input id="al-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
          <div><Label htmlFor="al-desc" required>Description</Label><Textarea id="al-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required /></div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div><Label htmlFor="al-src">Classification</Label><Select id="al-src" value={form.sourceType} onChange={(e) => setForm({ ...form, sourceType: e.target.value })}><option value="platform_suggestion">Platform Suggestion</option><option value="official_warning">Official Warning</option></Select></div>
            <div><Label htmlFor="al-sev">Severity</Label><Select id="al-sev" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}><option value="info">Info</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></Select></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div><Label htmlFor="al-state">State (blank = All)</Label><Input id="al-state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
            <div><Label htmlFor="al-exp">Expiration Date</Label><Input id="al-exp" type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2"><DSButton variant="outline" onClick={() => setOpen(false)}>Cancel</DSButton><DSButton type="submit">Save Draft</DSButton></div>
        </form>
      </Modal>
    </div>
  );
}
