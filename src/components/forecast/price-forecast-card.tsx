'use client';

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../common/language-context';
import { CommodityForecastResult } from '@/types/forecast';
import { formatINR, formatDate } from '@/lib/utils';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  ShieldCheck,
  Calendar,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Target,
  BarChart2,
  CheckCircle,
} from 'lucide-react';

interface ForecastCardProps {
  initialCommodity?: string;
  initialMandi?: string;
}

export const PriceForecastCard: React.FC<ForecastCardProps> = ({
  initialCommodity = 'cmd-wheat-001',
  initialMandi = 'mandi-mp-indore',
}) => {
  const { language } = useLanguage();
  const [commodity, setCommodity] = useState<string>(initialCommodity);
  const [mandi, setMandi] = useState<string>(initialMandi);
  const [forecast, setForecast] = useState<CommodityForecastResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchForecast = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/forecast?commodity=${commodity}&mandi=${mandi}`);
        const json = await res.json();
        if (json.success && json.data) {
          setForecast(json.data);
        }
      } catch (err) {
        console.error('Failed to load forecast:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchForecast();
  }, [commodity, mandi]);

  return (
    <div className="bg-white border border-emerald-900/10 rounded-3xl p-6 shadow-sm space-y-5">
      
      {/* Header with Crop Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-100">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-800">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-stone-900">
                {language === 'hi' ? '3 एवं 7-दिवसीय मूल्य पूर्वानुमान' : '3-Day & 7-Day Price Forecasting'}
              </h3>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                Python ML Backtested
              </span>
            </div>
            <p className="text-xs text-stone-500">
              {language === 'hi'
                ? 'आधिकारिक मंडी आवक व ऑटो-रिग्रेसिव लग्स पर आधारित वैज्ञानिक मॉडल'
                : 'Walk-forward validated Ridge regression using historical APMC arrivals and price lags'}
            </p>
          </div>
        </div>

        {/* Commodity Selector */}
        <div className="flex items-center gap-2">
          <select
            value={commodity}
            onChange={(e) => setCommodity(e.target.value)}
            className="p-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold text-stone-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
          >
            <option value="cmd-wheat-001">Wheat (गेहूं)</option>
            <option value="cmd-soyabean-003">Soyabean (सोयाबीन)</option>
            <option value="cmd-onion-008">Onion (प्याज)</option>
            <option value="cmd-chana-005">Gram (चना)</option>
            <option value="cmd-garlic-011">Garlic (लहसुन)</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="h-56 bg-stone-50 rounded-2xl animate-pulse flex items-center justify-center text-xs text-stone-400">
          Running Python Ridge Regression Model...
        </div>
      ) : forecast ? (
        <div className="space-y-6">
          
          {/* Current Benchmark vs 3D & 7D Predictions Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Current Modal Benchmark */}
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">
                  CURRENT APMC BENCHMARK
                </span>
                <span className="text-2xl font-black text-stone-900 block my-1">
                  {formatINR(forecast.current_modal_price)}
                  <span className="text-xs font-medium text-stone-500"> / Qtl</span>
                </span>
                <span className="text-xs text-stone-500 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-stone-400" />
                  As of {formatDate(forecast.as_of_date)}
                </span>
              </div>
              <div className="mt-3 pt-2 border-t border-stone-200/80 text-[11px] text-stone-600">
                7-Day Moving Avg: <b>{formatINR(forecast.historical_context.rolling_7d_avg)}</b>
              </div>
            </div>

            {/* 3-Day Ahead Forecast */}
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                    3-DAY OUTLOOK (+3D)
                  </span>
                  <span
                    className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      forecast.forecast_3day.direction === 'up'
                        ? 'bg-emerald-600 text-white'
                        : forecast.forecast_3day.direction === 'down'
                        ? 'bg-red-600 text-white'
                        : 'bg-stone-200 text-stone-700'
                    }`}
                  >
                    {forecast.forecast_3day.direction === 'up' ? (
                      <ArrowUpRight className="w-3 h-3" />
                    ) : forecast.forecast_3day.direction === 'down' ? (
                      <ArrowDownRight className="w-3 h-3" />
                    ) : (
                      <Minus className="w-3 h-3" />
                    )}
                    {forecast.forecast_3day.direction.toUpperCase()}
                  </span>
                </div>

                <span className="text-2xl font-black text-emerald-950 block my-1">
                  {formatINR(forecast.forecast_3day.predicted_modal_price)}
                  <span className="text-xs font-medium text-emerald-700"> / Qtl</span>
                </span>

                <span className="text-xs text-emerald-800 font-medium block">
                  Target: {formatDate(forecast.forecast_3day.target_date)}
                </span>
              </div>

              <div className="mt-3 pt-2 border-t border-emerald-200 text-[11px] flex justify-between text-emerald-900">
                <span>95% Confidence:</span>
                <span className="font-mono font-bold">
                  {formatINR(forecast.forecast_3day.confidence_lower)} - {formatINR(forecast.forecast_3day.confidence_upper)}
                </span>
              </div>
            </div>

            {/* 7-Day Ahead Forecast */}
            <div className="p-4 rounded-2xl bg-green-50/70 border border-green-200 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-green-900 uppercase tracking-wider">
                    7-DAY OUTLOOK (+7D)
                  </span>
                  <span
                    className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      forecast.forecast_7day.direction === 'up'
                        ? 'bg-emerald-600 text-white'
                        : forecast.forecast_7day.direction === 'down'
                        ? 'bg-red-600 text-white'
                        : 'bg-stone-200 text-stone-700'
                    }`}
                  >
                    {forecast.forecast_7day.direction === 'up' ? (
                      <ArrowUpRight className="w-3 h-3" />
                    ) : forecast.forecast_7day.direction === 'down' ? (
                      <ArrowDownRight className="w-3 h-3" />
                    ) : (
                      <Minus className="w-3 h-3" />
                    )}
                    {forecast.forecast_7day.direction.toUpperCase()}
                  </span>
                </div>

                <span className="text-2xl font-black text-green-950 block my-1">
                  {formatINR(forecast.forecast_7day.predicted_modal_price)}
                  <span className="text-xs font-medium text-green-800"> / Qtl</span>
                </span>

                <span className="text-xs text-green-900 font-medium block">
                  Target: {formatDate(forecast.forecast_7day.target_date)}
                </span>
              </div>

              <div className="mt-3 pt-2 border-t border-green-200 text-[11px] flex justify-between text-green-900">
                <span>Confidence Band:</span>
                <span className="font-mono font-bold">
                  {formatINR(forecast.forecast_7day.confidence_lower)} - {formatINR(forecast.forecast_7day.confidence_upper)}
                </span>
              </div>
            </div>

          </div>

          {/* Model Backtesting & Telemetry Verification Box */}
          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-emerald-600" />
                Walk-Forward Backtesting Accuracy Metrics
              </span>
              <span className="text-[11px] font-mono text-stone-500">
                Model: {forecast.backtest.benchmark_model}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2 border-t border-stone-200">
              <div className="bg-white p-2 rounded-xl border border-stone-200">
                <span className="text-[10px] text-stone-400 block font-bold">TEST SAMPLES</span>
                <span className="font-bold text-stone-800">{forecast.backtest.sample_size} historical days</span>
              </div>
              <div className="bg-white p-2 rounded-xl border border-stone-200">
                <span className="text-[10px] text-stone-400 block font-bold">MAE (MEAN ABS ERROR)</span>
                <span className="font-bold text-stone-800">₹{forecast.backtest.mae_inr} / Qtl</span>
              </div>
              <div className="bg-white p-2 rounded-xl border border-stone-200">
                <span className="text-[10px] text-stone-400 block font-bold">RMSE ERROR</span>
                <span className="font-bold text-stone-800">₹{forecast.backtest.rmse_inr}</span>
              </div>
              <div className="bg-white p-2 rounded-xl border border-stone-200">
                <span className="text-[10px] text-stone-400 block font-bold">MAPE ACCURACY</span>
                <span className="font-bold text-emerald-700">{forecast.backtest.mape_percent}% error</span>
              </div>
            </div>
          </div>

        </div>
      ) : null}

    </div>
  );
};

