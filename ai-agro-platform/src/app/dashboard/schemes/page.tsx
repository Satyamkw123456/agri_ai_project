'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Landmark, ExternalLink, Search, Sparkles } from 'lucide-react';
import { apiService } from '@/services/apiService';
import { useSchemeAI } from '@/hooks/useLiveFeeds';
import {
  PageHeader,
  DSCard,
  DSCardContent,
  DSButton,
  Badge,
  Input,
  Label,
  Select,
  InfoBanner,
  ErrorBanner,
  EmptyState,
} from '@/components/ui/primitives';

interface CuratedScheme {
  id: string;
  name: string;
  description: string;
  scope: string;
  state?: string | null;
  cropCategories?: string | null;
  eligibilitySummary: string;
  benefits: string;
  officialSourceUrl?: string | null;
  applicationUrl?: string | null;
  lastReviewedAt?: string | null;
}

export default function SchemesPage() {
  const [tab, setTab] = useState<'directory' | 'finder'>('directory');
  const [schemes, setSchemes] = useState<CuratedScheme[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [search, setSearch] = useState('');
  const [scope, setScope] = useState('all');

  const { data: aiSchemes, disclaimer, loading: aiLoading, error: aiError, findSchemes } = useSchemeAI();
  const [form, setForm] = useState({ state: 'Maharashtra', farmSize: '2.5', crop: 'Onion', category: 'General', gender: 'Male' });

  const loadDirectory = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = (await apiService.getSchemesList({ search: search || undefined, scope })) as { schemes: CuratedScheme[] };
      setSchemes(res.schemes || []);
    } catch {
      setSchemes([]);
    } finally {
      setLoadingList(false);
    }
  }, [search, scope]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Government Schemes' }]}
        title="Government Schemes"
        description="Explore curated national and state scheme summaries with official .gov.in portal links and review dates."
      />

      <InfoBanner tone="amber">
        <strong>Verify Officially:</strong> Scheme eligibility, subsidy amounts, and application deadlines change frequently. Always confirm details directly on the official government portal or at your local CSC center.
      </InfoBanner>

      <div className="inline-flex p-1 rounded-xl bg-[#EAF1EF] border border-[#CAD8D4]">
        <button type="button" onClick={() => setTab('directory')} className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${tab === 'directory' ? 'bg-[#0E4D5C] text-white' : 'text-[#496168]'}`}>
          Curated Directory
        </button>
        <button type="button" onClick={() => setTab('finder')} className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${tab === 'finder' ? 'bg-[#0E4D5C] text-white' : 'text-[#496168]'}`}>
          <Sparkles className="w-3.5 h-3.5" /> AI Match Helper
        </button>
      </div>

      {tab === 'directory' ? (
        <>
          <DSCard>
            <DSCardContent className="grid sm:grid-cols-3 gap-3">
              <div className="relative sm:col-span-2">
                <Search className="w-4 h-4 text-[#536B72] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input aria-label="Search schemes" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search PM-KISAN, insurance, credit..." className="pl-9" />
              </div>
              <Select aria-label="Scheme scope" value={scope} onChange={(e) => setScope(e.target.value)}>
                <option value="all">All Scopes</option>
                <option value="national">National</option>
                <option value="state">State-level</option>
              </Select>
            </DSCardContent>
          </DSCard>

          {loadingList ? (
            <p className="text-sm text-[#536B72] py-8 text-center">Loading schemes...</p>
          ) : schemes.length === 0 ? (
            <EmptyState
              icon={<Landmark className="w-5 h-5" />}
              title="No published schemes match your search"
              description="Schemes published by content editors in the Admin Portal appear here. You can also try the AI Match Helper tab."
            />
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {schemes.map((s) => (
                <DSCard key={s.id} className="p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={s.scope === 'national' ? 'forest' : 'sage'}>{s.scope}</Badge>
                      {s.lastReviewedAt && (
                        <span className="text-[10px] text-[#536B72]">Reviewed {new Date(s.lastReviewedAt).toLocaleDateString()}</span>
                      )}
                    </div>
                    <h2 className="font-bold text-base text-[#172D32]">{s.name}</h2>
                    <p className="text-xs text-[#496168] leading-relaxed">{s.description}</p>
                    <div className="p-3 rounded-xl bg-[#F3F6F5] border border-[#DCE7E4] text-xs space-y-1">
                      <p><strong>Eligibility:</strong> {s.eligibilitySummary}</p>
                      <p><strong>Benefits:</strong> {s.benefits}</p>
                    </div>
                  </div>
                  {(s.applicationUrl || s.officialSourceUrl) && (
                    <a
                      href={s.applicationUrl || s.officialSourceUrl || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 w-full h-9 rounded-xl bg-[#0E4D5C] text-white text-xs font-semibold hover:bg-[#0D3B46]"
                    >
                      Visit Official Portal <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </DSCard>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-6">
          <DSCard>
            <DSCardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  findSchemes({ ...form, farmSize: Number(form.farmSize) });
                }}
                className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
              >
                <div><Label htmlFor="s-state">State</Label><Input id="s-state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
                <div><Label htmlFor="s-size">Farm Size (ac)</Label><Input id="s-size" type="number" step="0.1" value={form.farmSize} onChange={(e) => setForm({ ...form, farmSize: e.target.value })} /></div>
                <div><Label htmlFor="s-crop">Crop</Label><Input id="s-crop" value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })} /></div>
                <div><Label htmlFor="s-cat">Category</Label><Select id="s-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option>General</option><option>OBC</option><option>SC/ST</option></Select></div>
                <div><Label htmlFor="s-gen">Gender</Label><Select id="s-gen" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option>Male</option><option>Female</option><option>Other</option></Select></div>
                <DSButton type="submit" loading={aiLoading}>Match</DSButton>
              </form>
            </DSCardContent>
          </DSCard>
          {aiError && <ErrorBanner message={aiError.message} />}
          {disclaimer && <InfoBanner tone="amber">{disclaimer}</InfoBanner>}
          {aiSchemes && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {aiSchemes.map((s, idx) => (
                <DSCard key={idx} className="p-5 space-y-2">
                  <Badge tone="amber">Needs Official Verification</Badge>
                  <h3 className="font-bold text-base text-[#172D32]">{s.name}</h3>
                  <p className="text-xs text-[#496168]"><strong>Eligibility:</strong> {s.eligibility}</p>
                  <p className="text-xs text-[#496168]"><strong>Benefits:</strong> {Array.isArray(s.benefits) ? s.benefits.join(', ') : s.benefits}</p>
                  <p className="text-xs text-[#536B72] italic">{s.applicationProcess}</p>
                </DSCard>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
