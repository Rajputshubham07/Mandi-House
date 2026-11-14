'use client';

import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { HistoricalPricePoint } from '@/types/mandi';
import { formatINR, formatDate } from '@/lib/utils';
import { useLanguage } from '../common/language-context';
import { TrendingUp, X } from 'lucide-react';

interface ChartProps {
  data: HistoricalPricePoint[];
  commodityName?: string;
  mandiName?: string;
  onClose?: () => void;
}

export const PriceHistoryChart: React.FC<ChartProps> = ({
  data,
  commodityName = 'Wheat (Gehun)',
  mandiName = 'Indore APMC',
  onClose,
}) => {
  const { language, t } = useLanguage();

  if (!data || data.length === 0) {
    return (
      <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center text-stone-500">
        No historical trend data available for this market.
      </div>
    );
  }

  // Calculate high/low extremes for Y-Axis padding
  const minPriceVal = Math.min(...data.map((d) => d.min_price));
  const maxPriceVal = Math.max(...data.map((d) => d.max_price));
  const yMin = Math.max(0, Math.floor((minPriceVal * 0.92) / 100) * 100);
  const yMax = Math.ceil((maxPriceVal * 1.05) / 100) * 100;

  return (
    <div className="bg-white border border-emerald-900/10 rounded-2xl p-6 shadow-md relative">
      
      {/* Header */}
      <div className="flex items-start justify-between pb-4 border-b border-stone-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
              <TrendingUp className="w-4 h-4" />
            </span>
            <h3 className="text-lg font-bold text-stone-900">
              {t('chart.title')}
            </h3>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            <strong className="text-emerald-900">{commodityName}</strong> • {mandiName} ({t('chart.subtitle')})
          </p>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Recharts Container */}
      <div className="h-80 w-full mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 15, right: 20, left: 10, bottom: 20 }}
          >
            <defs>
              <linearGradient id="priceSpread" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0.02} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />

            <XAxis
              dataKey="date"
              tickFormatter={(d) => formatDate(d).split(' ')[0] + ' ' + formatDate(d).split(' ')[1]}
              stroke="#94a3b8"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#e2e8f0' }}
            />

            {/* Left Y Axis for Prices */}
            <YAxis
              yAxisId="price"
              domain={[yMin, yMax]}
              tickFormatter={(val) => `₹${val}`}
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#e2e8f0' }}
            />

            {/* Right Y Axis for Daily Arrivals */}
            <YAxis
              yAxisId="arrival"
              orientation="right"
              tickFormatter={(val) => `${val}T`}
              stroke="#94a3b8"
              fontSize={10}
              tickLine={false}
              axisLine={false}
            />

            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const p = payload[0].payload as HistoricalPricePoint;
                  return (
                    <div className="bg-stone-900/95 text-white p-3 rounded-xl shadow-xl text-xs backdrop-blur-sm border border-stone-700/50">
                      <p className="font-bold text-emerald-400 border-b border-stone-800 pb-1 mb-1.5">
                        {formatDate(p.date)}
                      </p>
                      <div className="space-y-1">
                        <div className="flex justify-between gap-4">
                          <span className="text-stone-300">Modal Price:</span>
                          <strong className="text-white font-mono">{formatINR(p.modal_price)}</strong>
                        </div>
                        <div className="flex justify-between gap-4 text-stone-400">
                          <span>Min Price:</span>
                          <span className="font-mono">{formatINR(p.min_price)}</span>
                        </div>
                        <div className="flex justify-between gap-4 text-stone-400">
                          <span>Max Price:</span>
                          <span className="font-mono">{formatINR(p.max_price)}</span>
                        </div>
                        {p.arrival_tonnes && (
                          <div className="flex justify-between gap-4 text-amber-400 pt-1 border-t border-stone-800 mt-1">
                            <span>Arrivals:</span>
                            <span className="font-mono font-bold">{p.arrival_tonnes} Tonnes</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />

            <Legend
              verticalAlign="top"
              align="right"
              iconType="circle"
              wrapperStyle={{ fontSize: 11, paddingBottom: 10 }}
            />

            {/* Arrival Volume Bar */}
            <Bar
              yAxisId="arrival"
              dataKey="arrival_tonnes"
              name={t('chart.volume')}
              fill="#cbd5e1"
              opacity={0.4}
              radius={[4, 4, 0, 0]}
              maxBarSize={24}
            />

            {/* Price Spread Range Area */}
            <Area
              yAxisId="price"
              type="monotone"
              dataKey="max_price"
              name="Max Price Envelope"
              stroke="transparent"
              fill="url(#priceSpread)"
            />

            {/* Modal Price Primary Line */}
            <Line
              yAxisId="price"
              type="monotone"
              dataKey="modal_price"
              name={t('chart.modal')}
              stroke="#15803d"
              strokeWidth={3}
              dot={{ r: 4, fill: '#15803d', stroke: '#ffffff', strokeWidth: 2 }}
              activeDot={{ r: 6, fill: '#16a34a' }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

    </div>
  );
};

