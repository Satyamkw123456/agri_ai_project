'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Search, Download, ShoppingCart, RefreshCw } from 'lucide-react';
import { apiService } from '@/services/apiService';
import { nativeFiles } from '@/lib/native/platform';
import type { MarketPriceRecord } from '@/hooks/useLiveFeeds';
import {
  PageHeader,
  DSCard,
  DSCardHeader,
  DSCardContent,
  DSButton,
  DataStatusBadge,
  Input,
  Select,
  InfoBanner,
  ErrorBanner,
  EmptyState,
  TableSkeleton,
} from '@/components/ui/primitives';

function safeCsvCell(v: unknown) {
  const s = String(v ?? '');
  const safe = /^[\s]*[=+\-@\t\r\n]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export default function MarketPage() {
  const [prices, setPrices] = useState<MarketPriceRecord[]>([]);
  const [dataStatus, setDataStatus] = useState('unavailable');
  const [source, setSource] = useState('');
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [states, setStates] = useState<string[]>([]);
  const [crops, setCrops] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL');
  const [cropFilter, setCropFilter] = useState('ALL');
  const [marketFilter, setMarketFilter] = useState('');

  const loadFilters = useCallback(async () => {
    const [st, cr] = await Promise.allSettled([
      apiService.getMarketStates() as Promise<string[]>,
      apiService.getAvailableCrops() as Promise<string[]>,
    ]);
    if (st.status === 'fulfilled') setStates(st.value || []);
    if (cr.status === 'fulfilled') setCrops(cr.value || []);
  }, []);

  const loadPrices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = (await apiService.getMarketPricesMeta({
        state: stateFilter !== 'ALL' ? stateFilter : undefined,
        crop: cropFilter !== 'ALL' ? cropFilter : undefined,
        market: marketFilter || undefined,
        search: search || undefined,
        limit: 150,
      })) as {
        prices: MarketPriceRecord[];
        dataStatus: string;
        source: string;
        lastUpdated: string | null;
      };
      setPrices(res.prices || []);
      setDataStatus(res.dataStatus || 'unavailable');
      setSource(res.source || 'none');
      setLastUpdated(res.lastUpdated || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch market prices.');
    } finally {
      setLoading(false);
    }
  }, [stateFilter, cropFilter, marketFilter, search]);

  useEffect(() => {
    loadFilters();
  }, [loadFilters]);

  useEffect(() => {
    loadPrices();
  }, [loadPrices]);

  const exportCsv = () => {
    if (!prices.length) return;
    const headers = ['Commodity', 'Variety', 'Mandi', 'District', 'State', 'Price', 'Unit', 'Source', 'Status', 'Reported Date'];
    const rows = prices.map((p) =>
      [p.crop, p.variety, p.mandi, p.district, p.state, p.price, p.unit || 'Rs/Quintal', p.source || '', p.dataStatus || '', p.reportedDate || p.date]
        .map(safeCsvCell)
        .join(',')
    );
    const blob = new Blob([`\uFEFF${headers.join(',')}\r\n${rows.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
    void nativeFiles.saveAndShareBlob(blob, `mandi-prices-${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const chartData = useMemo(() => {
    return prices.slice(0, 12).map((p) => ({
      label: `${p.crop} (${p.mandi.slice(0, 10)})`,
      price: p.price,
    }));
  }, [prices]);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Market Prices' }]}
        title="Market & Mandi Prices"
        description="Reported commodity prices from configured Agmarknet feeds with clear source attribution and data freshness labels."
        actions={
          <>
            <DataStatusBadge status={dataStatus} />
            <DSButton size="sm" variant="outline" onClick={loadPrices}>
              <RefreshCw className="w-4 h-4" /> Refresh
            </DSButton>
            <DSButton size="sm" disabled={!prices.length} onClick={exportCsv}>
              <Download className="w-4 h-4" /> Export CSV
            </DSButton>
          </>
        }
      />

      <InfoBanner tone={dataStatus === 'live' ? 'sage' : 'amber'}>
        <strong>Source Attribution:</strong> Source: <strong className="uppercase">{source || 'none'}</strong> · Last sync:{' '}
        <strong>{lastUpdated ? new Date(lastUpdated).toLocaleString() : 'Not synced yet'}</strong>.
        {dataStatus !== 'live' && ' Prices displayed below are not labeled as live real-time quotes.'}
      </InfoBanner>

      {/* Filters */}
      <DSCard>
        <DSCardContent className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#536B72] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              aria-label="Search commodity or mandi"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search crop, variety, mandi..."
              className="pl-9"
            />
          </div>
          <Select aria-label="State filter" value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
            <option value="ALL">All States</option>
            {states.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Select aria-label="Crop filter" value={cropFilter} onChange={(e) => setCropFilter(e.target.value)}>
            <option value="ALL">All Commodities</option>
            {crops.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Input
            aria-label="Market filter"
            value={marketFilter}
            onChange={(e) => setMarketFilter(e.target.value)}
            placeholder="Filter mandi name..."
          />
        </DSCardContent>
      </DSCard>

      {error && <ErrorBanner message={error} onRetry={loadPrices} />}

      {chartData.length > 0 && (
        <DSCard>
          <DSCardHeader>
            <h2 className="text-base font-bold text-[#0D2026]">Reported Modal Price Comparison (₹/Quintal)</h2>
          </DSCardHeader>
          <DSCardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E3ECEB" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#3B5259' }} interval={0} angle={-15} textAnchor="end" height={50} />
                  <YAxis tick={{ fontSize: 11, fill: '#3B5259' }} />
                  <Tooltip />
                  <Bar dataKey="price" fill="#0E4D5C" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </DSCardContent>
        </DSCard>
      )}

      <DSCard className="overflow-hidden">
        <DSCardHeader>
          <h2 className="text-base font-bold text-[#0D2026]">Mandi Price Table ({prices.length})</h2>
        </DSCardHeader>
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : prices.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<ShoppingCart className="w-5 h-5" />}
              title="No market records available"
              description="Market prices appear here once regional mandi feeds are updated. Please check back shortly or contact support."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#EDF3F2] text-[#3B5259] text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 font-semibold">Commodity</th>
                  <th className="px-4 py-3 font-semibold">Mandi / Location</th>
                  <th className="px-4 py-3 font-semibold">Modal Price</th>
                  <th className="px-4 py-3 font-semibold">Source</th>
                  <th className="px-4 py-3 font-semibold">Freshness</th>
                  <th className="px-4 py-3 font-semibold">Reported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3ECEB]">
                {prices.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F7F9F7]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0D2026]">{row.crop}</p>
                      <p className="text-xs text-[#536B72]">{row.variety}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold text-[#0D2026]">{row.mandi}</p>
                      <p className="text-[#536B72]">{row.district}, {row.state}</p>
                    </td>
                    <td className="px-4 py-3 font-bold text-[#0E4D5C] tabular-nums">
                      ₹{row.price.toLocaleString('en-IN')}
                      <span className="text-[10px] font-normal text-[#536B72] block">{row.unit || 'Rs/Quintal'}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#3B5259] uppercase">{row.source || '—'}</td>
                    <td className="px-4 py-3"><DataStatusBadge status={row.dataStatus} /></td>
                    <td className="px-4 py-3 text-xs text-[#536B72] tabular-nums whitespace-nowrap">
                      {new Date(row.reportedDate || row.date).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DSCard>
    </div>
  );
}
