'use client';

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/Card';
import { Loader2 } from 'lucide-react';
import { apiService } from '@/services/apiService';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface MarketRow {
  crop: string;
  price: number;
  change: number;
}

interface ChartPoint {
  day: string;
  price: number;
}

export function PriceChart() {
  const { t } = useTranslation();
  const [data, setData] = useState<ChartPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [cropName, setCropName] = useState('Wheat');

  useEffect(() => {
    const fetchChartData = async () => {
      try {
        const rows = (await apiService.getMarketPrices('Maharashtra', 'Pune')) as MarketRow[];
        if (Array.isArray(rows) && rows.length > 0) {
          const item = rows[0];
          setCropName(item.crop);
          const basePrice = Number(item.price) || 2400;
          const pct = (Number(item.change) || 0) / 100;
          const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
          const chartData = days.map((day, i) => {
            const progress = (i - 6) / 6; // -1 to 0
            const drift = basePrice * pct * progress * -1;
            const wave = Math.sin(i * 1.4) * (basePrice * 0.015);
            return {
              day,
              price: Math.round(basePrice - drift + wave),
            };
          });
          setData(chartData);
        }
      } catch (err) {
        console.error('PriceChart error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchChartData();
  }, []);

  if (loading) {
    return (
      <Card className="h-full p-6 flex flex-col justify-center items-center">
        <Loader2 className="animate-spin text-primary mb-2" size={32} />
        <span className="text-sm text-gray-500">Loading chart...</span>
      </Card>
    );
  }

  return (
    <Card className="h-full p-6">
      <h3 className="mb-6 text-lg font-semibold text-gray-900">
        {t('market.chart.title')} - {cropName}
      </h3>
      <div className="h-[300px] w-full">
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-gray-500">
            No market price trend data available.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#6B7280', fontSize: 12 }}
                dy={10}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#6B7280', fontSize: 12 }}
                domain={['dataMin - 50', 'dataMax + 50']}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '8px',
                  border: 'none',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                }}
              />
              <Line
                type="monotone"
                dataKey="price"
                stroke="#16A34A"
                strokeWidth={3}
                dot={{ fill: '#16A34A', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: '#16A34A' }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
