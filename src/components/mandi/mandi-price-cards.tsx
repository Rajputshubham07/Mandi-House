'use client';

import React from 'react';
import { MandiPriceRecord } from '@/types/mandi';
import { formatINR, formatQuintals, formatDate } from '@/lib/utils';
import { useLanguage } from '../common/language-context';
import { MapPin, Calendar, TrendingUp, ShieldCheck, BarChart3, Truck } from 'lucide-react';

interface PriceCardsProps {
  records: MandiPriceRecord[];
  onSelectMandiForChart?: (record: MandiPriceRecord) => void;
  onSelectMandiForMap?: (record: MandiPriceRecord) => void;
}

export const MandiPriceCards: React.FC<PriceCardsProps> = ({
  records,
  onSelectMandiForChart,
  onSelectMandiForMap,
}) => {
  const { language, t } = useLanguage();

  if (records.length === 0) {
    return (
      <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center shadow-sm">
        <div className="w-16 h-16 mx-auto rounded-full bg-stone-100 flex items-center justify-center text-stone-400 mb-4">
          <Truck className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-stone-800">
          {language === 'hi' ? 'कोई मंडी भाव नहीं मिला' : 'No Mandi Records Found'}
        </h3>
        <p className="text-sm text-stone-500 max-w-md mx-auto mt-1">
          {language === 'hi'
            ? 'कृपया चुने गए राज्य, ज़िले या फ़सल फ़िल्टर को बदलकर दोबारा प्रयास करें।'
            : 'Try adjusting your state, district, or commodity filters to see market prices.'}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {records.map((record) => {
        // Calculate price spread percentage
        const spread = record.max_price_inr - record.min_price_inr;
        const spreadPercent = record.min_price_inr > 0
          ? Math.round((spread / record.min_price_inr) * 100)
          : 0;

        return (
          <div
            key={record.id}
            className="bg-white border border-emerald-900/10 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between group relative overflow-hidden"
          >
            {/* Top Header: Mandi & Location */}
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 mb-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    <span>{record.district}, {record.state}</span>
                  </div>
                  <h3 className="text-base font-bold text-stone-900 group-hover:text-emerald-800 transition-colors leading-snug">
                    {record.mandi_name}
                  </h3>
                </div>

                {/* Verified Gov Badge */}
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex-shrink-0"
                  title="Official AGMARKNET data.gov.in Source"
                >
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  AGMARKNET
                </span>
              </div>

              {/* Commodity & Variety Tag */}
              <div className="mt-3 flex items-center justify-between py-1.5 px-3 bg-stone-50 rounded-xl border border-stone-200/70">
                <span className="text-xs font-bold text-stone-800">
                  {record.commodity_name}
                </span>
                <span className="text-xs font-medium text-stone-500 bg-white px-2 py-0.5 rounded-md border border-stone-200">
                  {record.variety}
                </span>
              </div>

              {/* Main Modal Price Display */}
              <div className="mt-4 pt-3 border-t border-stone-100">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider">
                    {t('card.modal_price')}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    ±{spreadPercent}% spread
                  </span>
                </div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-3xl font-extrabold text-emerald-950 font-sans tracking-tight">
                    {formatINR(record.modal_price_inr)}
                  </span>
                  <span className="text-xs font-semibold text-stone-500">
                    / Quintal
                  </span>
                </div>
              </div>

              {/* Min - Max Spread Bar */}
              <div className="mt-3 bg-emerald-50/70 rounded-xl p-3 border border-emerald-100">
                <div className="flex items-center justify-between text-xs font-medium text-stone-700 mb-1.5">
                  <span className="text-stone-500">Min: <strong className="text-stone-800">{formatINR(record.min_price_inr)}</strong></span>
                  <span className="text-stone-500">Max: <strong className="text-stone-800">{formatINR(record.max_price_inr)}</strong></span>
                </div>
                <div className="w-full bg-stone-200 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-emerald-500 to-emerald-700 h-1.5 rounded-full"
                    style={{
                      width: `${Math.min(100, Math.max(15, ((record.modal_price_inr - record.min_price_inr) / (spread || 1)) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Daily Arrival Quantity & Reporting Date */}
              <div className="mt-3.5 grid grid-cols-2 gap-2 text-xs">
                <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                  <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                    {t('card.arrivals')}
                  </span>
                  <span className="font-bold text-stone-800 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                    {record.arrival_tonnes > 0
                      ? formatQuintals(record.arrival_tonnes, true)
                      : 'Regular Flow'}
                  </span>
                </div>

                <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                  <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                    {t('card.reporting_date')}
                  </span>
                  <span className="font-bold text-stone-800 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-stone-500" />
                    {formatDate(record.arrival_date)}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Actions: View Chart & Locate on Map */}
            <div className="mt-4 pt-3 border-t border-stone-100 flex items-center gap-2">
              <button
                onClick={() => onSelectMandiForChart && onSelectMandiForChart(record)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-all active:scale-95"
              >
                <BarChart3 className="w-3.5 h-3.5 text-emerald-700" />
                <span>{t('card.view_chart')}</span>
              </button>

              <button
                onClick={() => onSelectMandiForMap && onSelectMandiForMap(record)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 border border-stone-200 transition-all active:scale-95"
              >
                <MapPin className="w-3.5 h-3.5 text-stone-600" />
                <span>{t('card.view_map')}</span>
              </button>
            </div>

          </div>
        );
      })}
    </div>
  );
};

