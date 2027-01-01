'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { apiService } from '@/services/apiService';
import {
  PageHeader, DSCard, DSCardHeader, DSButton, Badge, Input, Label, Select, Textarea, Modal, ErrorBanner, TableSkeleton, useToast,
} from '@/components/ui/primitives';

interface SchemeRow { id: string; name: string; scope: string; status: string; version: number; lastReviewedAt: string | null; }
interface ItemRow { id: string; title: string; type: string; status: string; version: number; updatedAt: string; }
interface RevRow { id: string; contentType: string; title: string; version: number; changeNote: string | null; createdAt: string; }

export default function AdminContentPage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<'schemes' | 'items' | 'revisions'>('schemes');
  const [schemes, setSchemes] = useState<SchemeRow[]>([]);
  const [items, setItems] = useState<ItemRow[]>([]);
  const [revisions, setRevisions] = useState<RevRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [schemeModal, setSchemeModal] = useState(false);
  const [sf, setSf] = useState({ slug: '', name: '', description: '', scope: 'national', state: '', eligibilitySummary: '', benefits: '', officialSourceUrl: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await apiService.getAdminContent()) as { schemes: SchemeRow[]; items: ItemRow[]; revisions: RevRow[] };
      setSchemes(res.schemes || []);
      setItems(res.items || []);
      setRevisions(res.revisions || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load content.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const createScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiService.createAdminScheme({ ...sf, state: sf.state || null, officialSourceUrl: sf.officialSourceUrl || null });
      notify('Scheme draft saved.', 'success');
      setSchemeModal(false);
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create scheme.', 'error');
    }
  };

  const transitionScheme = async (id: string, status: string) => {
    try {
      await apiService.updateAdminSchemeStatus(id, status);
      notify(`Scheme status updated to ${status}.`, 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Insufficient permission to publish.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Content & Government Schemes CMS"
        description="Draft -> review -> publish workflow with revision history and restricted publishing permissions."
        actions={<DSButton size="sm" onClick={() => setSchemeModal(true)}><Plus className="w-4 h-4" /> New Scheme Draft</DSButton>}
      />
      {error && <ErrorBanner message={error} onRetry={load} />}
      <div className="inline-flex p-1 rounded-xl bg-white border border-[#D5E0DE]">
        <button type="button" onClick={() => setTab('schemes')} className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${tab === 'schemes' ? 'bg-[#0E4D5C] text-white' : 'text-[#3B5259]'}`}>Schemes ({schemes.length})</button>
        <button type="button" onClick={() => setTab('items')} className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${tab === 'items' ? 'bg-[#0E4D5C] text-white' : 'text-[#3B5259]'}`}>Articles & FAQs ({items.length})</button>
        <button type="button" onClick={() => setTab('revisions')} className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${tab === 'revisions' ? 'bg-[#0E4D5C] text-white' : 'text-[#3B5259]'}`}>Revisions</button>
      </div>

      <DSCard className="overflow-hidden">
        {loading ? <TableSkeleton rows={5} cols={4} /> : tab === 'schemes' ? (
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#EDF3F2] uppercase text-xs text-[#3B5259]">
              <tr><th className="px-4 py-3">Scheme</th><th className="px-4 py-3">Scope</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Workflow</th></tr>
            </thead>
            <tbody className="divide-y divide-[#E3ECEB]">
              {schemes.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-semibold">{s.name} <span className="text-[10px] text-[#536B72]">v{s.version}</span></td>
                  <td className="px-4 py-3 text-xs capitalize">{s.scope}</td>
                  <td className="px-4 py-3"><Badge tone={s.status === 'published' ? 'sage' : 'amber'}>{s.status}</Badge></td>
                  <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                    {s.status === 'draft' && <DSButton size="sm" variant="outline" onClick={() => transitionScheme(s.id, 'in_review')}>Submit Review</DSButton>}
                    {(s.status === 'draft' || s.status === 'in_review') && <DSButton size="sm" onClick={() => transitionScheme(s.id, 'published')}>Publish</DSButton>}
                    {s.status === 'published' && <DSButton size="sm" variant="outline" onClick={() => transitionScheme(s.id, 'archived')}>Archive</DSButton>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : tab === 'items' ? (
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#EDF3F2] uppercase text-xs text-[#3B5259]">
              <tr><th className="px-4 py-3">Title</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-[#E3ECEB]">
              {items.map((it) => (
                <tr key={it.id}>
                  <td className="px-4 py-3 font-semibold">{it.title} <span className="text-[10px] text-[#536B72]">v{it.version}</span></td>
                  <td className="px-4 py-3 uppercase text-xs">{it.type}</td>
                  <td className="px-4 py-3"><Badge tone={it.status === 'published' ? 'sage' : 'neutral'}>{it.status}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    {it.status !== 'published' && <DSButton size="sm" onClick={async () => { await apiService.updateAdminContentItemStatus(it.id, 'published'); load(); }}>Publish</DSButton>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <>
            <DSCardHeader><h2 className="text-sm font-bold">Recent Revision History</h2></DSCardHeader>
            <ul className="divide-y divide-[#E3ECEB] text-xs">
              {revisions.map((r) => (
                <li key={r.id} className="px-5 py-3 flex justify-between gap-2">
                  <div><strong>{r.title}</strong> ({r.contentType} v{r.version}) — {r.changeNote}</div>
                  <span className="text-[#536B72] tabular-nums">{new Date(r.createdAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </DSCard>

      <Modal open={schemeModal} onClose={() => setSchemeModal(false)} title="Create Government Scheme Draft" size="lg">
        <form onSubmit={createScheme} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div><Label htmlFor="cs-slug" required>Slug (lowercase-hyphen)</Label><Input id="cs-slug" value={sf.slug} onChange={(e) => setSf({ ...sf, slug: e.target.value })} placeholder="pm-kusum-solar" required /></div>
            <div><Label htmlFor="cs-scope">Scope</Label><Select id="cs-scope" value={sf.scope} onChange={(e) => setSf({ ...sf, scope: e.target.value })}><option value="national">National</option><option value="state">State</option></Select></div>
          </div>
          <div><Label htmlFor="cs-name" required>Scheme Name</Label><Input id="cs-name" value={sf.name} onChange={(e) => setSf({ ...sf, name: e.target.value })} required /></div>
          <div><Label htmlFor="cs-desc" required>Description</Label><Textarea id="cs-desc" rows={2} value={sf.description} onChange={(e) => setSf({ ...sf, description: e.target.value })} required /></div>
          <div><Label htmlFor="cs-elig" required>Eligibility Summary</Label><Textarea id="cs-elig" rows={2} value={sf.eligibilitySummary} onChange={(e) => setSf({ ...sf, eligibilitySummary: e.target.value })} required /></div>
          <div><Label htmlFor="cs-ben" required>Benefits</Label><Textarea id="cs-ben" rows={2} value={sf.benefits} onChange={(e) => setSf({ ...sf, benefits: e.target.value })} required /></div>
          <div><Label htmlFor="cs-url">Official Source URL (https://)</Label><Input id="cs-url" type="url" value={sf.officialSourceUrl} onChange={(e) => setSf({ ...sf, officialSourceUrl: e.target.value })} placeholder="https://..." /></div>
          <div className="flex justify-end gap-2 pt-2"><DSButton variant="outline" onClick={() => setSchemeModal(false)}>Cancel</DSButton><DSButton type="submit">Save Draft</DSButton></div>
        </form>
      </Modal>
    </div>
  );
}
