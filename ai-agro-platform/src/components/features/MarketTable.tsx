'use client';

import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/Card';
import { Search, TrendingUp, TrendingDown, Minus, Loader2, MapPin } from 'lucide-react';
import { clsx } from 'clsx';
import { apiService } from '@/services/apiService';

interface MarketData {
  id: string;
  state: string;
  district: string;
  mandi: string;
  crop: string;
  variety: string;
  price: number;
  change: number;
  date: string;
}

export function MarketTable() {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [marketData, setMarketData] = useState<MarketData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [crops, setCrops] = useState<string[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [selectedCrop, setSelectedCrop] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');

  useEffect(() => {
    const fetchFilters = async () => {
      try {
        const [cropsRes, distRes] = await Promise.all([
          apiService.getAvailableCrops(),
          apiService.getAvailableDistricts(),
        ]);
        setCrops(Array.isArray(cropsRes) ? cropsRes : []);
        setDistricts(Array.isArray(distRes) ? distRes : []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchFilters();
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const rows = (await apiService.getMarketPrices(
        'Maharashtra',
        selectedDistrict || undefined,
        selectedCrop || undefined
      )) as MarketData[];
      setMarketData(Array.isArray(rows) ? rows : []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load market prices');
    } finally {
      setLoading(false);
    }
  }, [selectedCrop, selectedDistrict]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredData = marketData.filter(
    (item) =>
      item.crop.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.mandi.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Card className="overflow-hidden bg-white shadow-sm border border-border">
      <div className="p-4 sm:p-6 border-b border-border bg-[#fcfaf7]">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h3 className="heading-h4 text-charcoal">{t('market.title') || 'Live Mandi Prices'}</h3>

          <div className="flex gap-3 w-full sm:w-auto">
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="px-3 py-2 border border-border rounded-lg text-sm focus:border-primary focus:ring-1 focus:ring-primary w-full sm:w-40 bg-white text-charcoal"
            >
              <option value="">All Districts</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={selectedCrop}
              onChange={(e) => setSelectedCrop(e.target.value)}
              className="px-3 py-2 border border-border rounded-lg text-sm focus:border-primary focus:ring-1 focus:ring-primary w-full sm:w-40 bg-white text-charcoal"
            >
              <option value="">All Crops</option>
              {crops.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-grey" />
          <input
            type="text"
            placeholder={t('market.search') || 'Search by crop or mandi...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-border pl-10 pr-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
          />
        </div>
      </div>

      <div className="overflow-x-auto min-h-[300px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-[300px] text-primary">
            <Loader2 className="animate-spin mb-2" size={32} />
            <span className="text-sm font-medium">Fetching live prices...</span>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-500 font-medium">{error}</div>
        ) : filteredData.length === 0 ? (
          <div className="p-8 text-center text-grey">No prices found for the selected criteria.</div>
        ) : (
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-gray-50 text-grey border-b border-border">
              <tr>
                <th className="px-6 py-4 font-semibold">{t('market.table.crop') || 'Crop'}</th>
                <th className="px-6 py-4 font-semibold">{t('market.table.mandi') || 'Mandi (Market)'}</th>
                <th className="px-6 py-4 font-semibold">{t('market.table.price') || 'Price (per Quintal)'}</th>
                <th className="px-6 py-4 font-semibold">{t('market.table.change') || 'Change'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredData.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-charcoal">{item.crop}</div>
                    <div className="text-xs text-grey">{item.variety}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-charcoal flex items-center gap-1.5 font-medium">
                      <MapPin size={14} className="text-primary/70" /> {item.mandi}
                    </div>
                    <div className="text-xs text-grey ml-5">
                      {item.district}, {item.state}
                    </div>
                  </td>
                  <td className="px-6 py-4 font-bold text-charcoal text-[15px]">
                    ₹{item.price.toLocaleString('en-IN')}
                  </td>
                  <td className="px-6 py-4">
                    <div
                      className={clsx(
                        'items-center gap-1.5 font-bold px-2.5 py-1 rounded-full inline-flex text-xs',
                        item.change > 0
                          ? 'text-green-700 bg-green-100'
                          : item.change < 0
                            ? 'text-red-700 bg-red-100'
                            : 'text-gray-600 bg-gray-100'
                      )}
                    >
                      {item.change > 0 ? (
                        <TrendingUp className="h-3.5 w-3.5" />
                      ) : item.change < 0 ? (
                        <TrendingDown className="h-3.5 w-3.5" />
                      ) : (
                        <Minus className="h-3.5 w-3.5" />
                      )}
                      {Math.abs(item.change)}%
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Card>
  );
}
